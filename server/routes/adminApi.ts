import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { getDb, getDbPath } from '../db';
import {
  encryptSecretsRecord,
  generateSecureToken,
  isProductionEncryptionKeyConfigured,
  maskSecretsRecord,
  sha256Hex,
} from '../security/crypto';
import {
  ALL_PERMISSIONS,
  hasAdminPermission,
  isValidAdminRole,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
} from '../security/rbac';
import { validateExternalIntegrationUrl } from '../security/ssrf';
import {
  loadIntegration,
  RazorpayAdapter,
  ShiprocketAdapter,
  ShopifyFutureAdapter,
  WhatsAppCloudAdapter,
  WooCommerceAdapter,
  type ProviderId,
} from '../integrations/adapters';
import { createAdminNotification, writeAuditLog } from '../services/audit';
import {
  processPendingBackgroundJobs,
  triggerBusinessEvent,
} from '../services/automationEngine';
import {
  createAuthoritativeOrder,
  createDatabaseBackup,
  getAllCombinationsWithStock,
  getAllVariants,
  getBusinessSetting,
  saveBusinessSetting,
  validateAndCalculateCoupon,
} from '../services/commerceEngine';
import { toSafeCsv } from '../utils/csv';
import { validateOrderTransition } from '../utils/orderWorkflow';
import {
  getClientIp,
  requireAdminAuth,
  requirePermission,
  verifyAdminCurrentPassword,
  type AdminRequest,
} from './adminAuth';

function resolveDateCutoff(range: string): { fromIso: string | null; toIso: string | null } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch (range) {
    case 'today':
      return { fromIso: startOfToday.toISOString(), toIso: null };
    case 'yesterday': {
      const y = new Date(startOfToday.getTime() - 86400000);
      return { fromIso: y.toISOString(), toIso: startOfToday.toISOString() };
    }
    case '7d':
      return { fromIso: new Date(now.getTime() - 7 * 86400000).toISOString(), toIso: null };
    case '30d':
      return { fromIso: new Date(now.getTime() - 30 * 86400000).toISOString(), toIso: null };
    case 'this_month':
      return { fromIso: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(), toIso: null };
    case 'last_month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 1);
      return { fromIso: start.toISOString(), toIso: end.toISOString() };
    }
    default:
      return { fromIso: null, toIso: null };
  }
}

export function createAdminApiRouter(): Router {
  const router = Router();
  router.use(requireAdminAuth);

  // =========================================================================
  // 1. BUSINESS OVERVIEW DASHBOARD & TODAY / NEEDS ATTENTION
  // =========================================================================
  router.get(
    '/dashboard',
    requirePermission('dashboard:read'),
    (req: AdminRequest, res) => {
      const db = getDb();
      const range = String(req.query.range || '30d');
      const includeTest = req.query.includeTest === '1';
      const customFrom = typeof req.query.from === 'string' && req.query.from ? req.query.from : null;
      const customTo = typeof req.query.to === 'string' && req.query.to ? req.query.to : null;
      const { fromIso, toIso } =
        range === 'custom'
          ? { fromIso: customFrom, toIso: customTo }
          : resolveDateCutoff(range);

      const envFilter = includeTest ? '' : `AND env_mode = 'production'`;
      const allOrders = db
        .prepare(
          `SELECT * FROM orders WHERE 1=1 ${envFilter} ORDER BY created_at DESC`,
        )
        .all() as Array<Record<string, any>>;

      const filteredOrders = allOrders.filter((o) => {
        if (fromIso && o.created_at < fromIso) return false;
        if (toIso && o.created_at > toIso) return false;
        return true;
      });

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayIso = todayStart.toISOString();

      let todaysSalesPaise = 0;
      let todaysOrders = 0;
      let grossSalesPaise = 0;
      let collectedPaymentsPaise = 0;
      let pendingCodPaise = 0;
      let pendingPaymentsCount = 0;
      let confirmedOrders = 0;
      let awaitingPacking = 0;
      let awaitingDispatch = 0;
      let activeShipments = 0;
      let deliveredOrders = 0;
      let cancelledOrders = 0;
      let codCount = 0;
      let prepaidCount = 0;

      const dailyMap = new Map<string, { date: string; salesPaise: number; orders: number }>();
      const productPerfMap = new Map<string, { id: string; name: string; units: number; revenuePaise: number }>();

      for (const o of filteredOrders) {
        const isCancelled = o.order_status === 'cancelled';
        if (o.created_at >= todayIso && !isCancelled) {
          todaysSalesPaise += o.total_paise;
          todaysOrders += 1;
        }
        if (!isCancelled) {
          grossSalesPaise += o.total_paise;
        }
        if (o.payment_status === 'captured' || o.payment_status === 'cod_collected') {
          collectedPaymentsPaise += o.total_paise;
        }
        if (
          o.payment_method === 'cod' &&
          !isCancelled &&
          o.payment_status !== 'cod_collected'
        ) {
          pendingCodPaise += o.total_paise;
        }
        if (o.payment_status === 'pending' || o.payment_status === 'cod_pending_approval') {
          pendingPaymentsCount += 1;
        }
        if (o.order_status === 'confirmed' || o.order_status === 'processing') {
          confirmedOrders += 1;
        }
        if (o.fulfilment_status === 'awaiting_packing' || o.fulfilment_status === 'packing') {
          awaitingPacking += 1;
        }
        if (o.fulfilment_status === 'ready_for_dispatch') {
          awaitingDispatch += 1;
        }
        if (
          o.shipment_status === 'shipment_created' ||
          o.shipment_status === 'awb_assigned' ||
          o.shipment_status === 'pickup_scheduled' ||
          o.shipment_status === 'in_transit' ||
          o.shipment_status === 'out_for_delivery'
        ) {
          activeShipments += 1;
        }
        if (o.shipment_status === 'delivered' || o.fulfilment_status === 'delivered') {
          deliveredOrders += 1;
        }
        if (isCancelled) cancelledOrders += 1;
        if (o.payment_method === 'cod') codCount += 1;
        else prepaidCount += 1;

        const dayKey = String(o.created_at).slice(0, 10);
        const existingDay = dailyMap.get(dayKey) ?? { date: dayKey, salesPaise: 0, orders: 0 };
        if (!isCancelled) existingDay.salesPaise += o.total_paise;
        existingDay.orders += 1;
        dailyMap.set(dayKey, existingDay);

        if (!isCancelled) {
          const items = JSON.parse(o.items_json || '[]') as Array<{
            id: string;
            name: string;
            packName: string;
            quantity: number;
            lineTotalPaise: number;
          }>;
          for (const it of items) {
            const key = `${it.id}`;
            const cur = productPerfMap.get(key) ?? {
              id: it.id,
              name: `${it.name} (${it.packName})`,
              units: 0,
              revenuePaise: 0,
            };
            cur.units += it.quantity;
            cur.revenuePaise += it.lineTotalPaise;
            productPerfMap.set(key, cur);
          }
        }
      }

      const refundAgg = db
        .prepare(
          `SELECT COALESCE(SUM(amount_paise), 0) as total, COUNT(*) as cnt FROM refunds WHERE status IN ('processed', 'completed', 'initiated')`,
        )
        .get() as { total: number; cnt: number };

      const returnAgg = db
        .prepare(`SELECT COUNT(*) as cnt FROM returns_rto`)
        .get() as { cnt: number };

      const lowStockVariants = db
        .prepare(
          `SELECT variant_id, product_name, pack_size, stock_available, low_stock_threshold FROM products_variants WHERE stock_available <= low_stock_threshold`,
        )
        .all();

      const customerCounts = db
        .prepare(`
          SELECT
            COUNT(*) as total_customers,
            SUM(CASE WHEN order_cnt = 1 THEN 1 ELSE 0 END) as new_customers,
            SUM(CASE WHEN order_cnt > 1 THEN 1 ELSE 0 END) as returning_customers
          FROM (
            SELECT c.id, COUNT(o.id) as order_cnt
            FROM customers c
            LEFT JOIN orders o ON o.customer_id = c.id ${includeTest ? '' : "AND o.env_mode = 'production'"}
            GROUP BY c.id
          )
        `)
        .get() as {
        total_customers: number;
        new_customers: number | null;
        returning_customers: number | null;
      };

      const pendingInquiries = db
        .prepare(`SELECT COUNT(*) as cnt FROM whatsapp_conversations WHERE status = 'open' AND unread_count > 0`)
        .get() as { cnt: number };

      const integrations = db
        .prepare('SELECT provider, enabled, mode, status, last_synced_at, webhook_health, last_error FROM integrations')
        .all() as Array<Record<string, unknown>>;

      const nonCancelledCount = filteredOrders.filter((o) => o.order_status !== 'cancelled').length;
      const netSalesPaise = Math.max(0, grossSalesPaise - (refundAgg.total || 0));
      const aovPaise = nonCancelledCount > 0 ? Math.round(grossSalesPaise / nonCancelledCount) : 0;

      const testOrdersCount = (
        db.prepare(`SELECT COUNT(*) as cnt FROM orders WHERE env_mode = 'test'`).get() as {
          cnt: number;
        }
      ).cnt;

      const setupWizard = getBusinessSetting(db, 'setup_wizard', {
        completedSteps: [] as number[],
        dismissed: false,
        liveReadyApproved: false,
      });

      const variantsForProgress = getAllVariants(db);
      const businessProfile = getBusinessSetting(db, 'business_profile', {
        supportEmail: '',
        legalEntityName: '',
        businessAddress: '',
        fssaiLicense: '',
        liveOperationsEnabled: false,
      });
      const wooRow = integrations.find((i) => i.provider === 'woocommerce');
      const rpRow = integrations.find((i) => i.provider === 'razorpay');
      const srRow = integrations.find((i) => i.provider === 'shiprocket');
      const waRow = integrations.find((i) => i.provider === 'whatsapp');

      const setupProgress = [
        {
          id: 'admin_secured',
          label: 'Administrator account secured',
          completed: !req.admin!.mustChangePassword,
          optional: false,
          targetModule: 'settings',
        },
        {
          id: 'database_configured',
          label: 'Database configured',
          completed: true,
          optional: false,
          targetModule: 'system-health',
        },
        {
          id: 'woocommerce_connected',
          label: 'WooCommerce connected',
          completed: wooRow?.status === 'connected',
          optional: false,
          targetModule: 'integrations',
        },
        {
          id: 'catalog_synchronized',
          label: 'Product catalogue synchronized',
          completed: variantsForProgress.every((v) => Boolean(v.woo_variation_id)),
          optional: false,
          targetModule: 'integrations',
        },
        {
          id: 'inventory_configured',
          label: 'Inventory configured',
          completed: variantsForProgress.every((v) => v.stock_available >= 0 && Boolean(v.sku_verified)),
          optional: false,
          targetModule: 'inventory',
        },
        {
          id: 'payment_connected',
          label: 'Payment gateway connected',
          completed: rpRow?.status === 'connected',
          optional: true,
          targetModule: 'integrations',
        },
        {
          id: 'shipping_connected',
          label: 'Shipping provider connected',
          completed: srRow?.status === 'connected',
          optional: true,
          targetModule: 'integrations',
        },
        {
          id: 'whatsapp_connected',
          label: 'WhatsApp connected',
          completed: waRow?.status === 'connected',
          optional: true,
          targetModule: 'integrations',
        },
        {
          id: 'business_info',
          label: 'Business information configured',
          completed: Boolean(businessProfile.supportEmail && businessProfile.fssaiLicense),
          optional: false,
          targetModule: 'settings',
        },
        {
          id: 'test_order',
          label: 'Test order completed',
          completed: testOrdersCount > 0,
          optional: false,
          targetModule: 'orders',
        },
        {
          id: 'production_readiness',
          label: 'Production readiness reviewed',
          completed: Boolean(setupWizard.liveReadyApproved || businessProfile.liveOperationsEnabled),
          optional: false,
          targetModule: 'system-health',
        },
      ];

      res.json({
        range,
        includeTest,
        lastSynchronizedAt: new Date().toISOString(),
        testOrdersCount,
        setupWizard,
        setupProgress,
        metrics: {
          todaysSalesPaise,
          todaysOrders,
          grossSalesPaise,
          netSalesPaise,
          collectedPaymentsPaise,
          pendingCodPaise,
          averageOrderValuePaise: aovPaise,
          newCustomers: customerCounts.new_customers ?? 0,
          returningCustomers: customerCounts.returning_customers ?? 0,
          totalCustomers: customerCounts.total_customers ?? 0,
          pendingPaymentsCount,
          confirmedOrders,
          awaitingPacking,
          awaitingDispatch,
          activeShipments,
          deliveredOrders,
          cancelledOrders,
          returnsCount: returnAgg.cnt ?? 0,
          refundsCount: refundAgg.cnt ?? 0,
          refundsTotalPaise: refundAgg.total ?? 0,
          lowStockCount: lowStockVariants.length,
          pendingInquiriesCount: pendingInquiries.cnt ?? 0,
        },
        needsAttention: {
          newOrdersToReview: filteredOrders.filter((o) => o.order_status === 'received').length,
          ordersToPack: awaitingPacking,
          shipmentsAwaitingPickup: awaitingDispatch,
          messagesAwaitingReply: pendingInquiries.cnt ?? 0,
          paymentsPendingReconciliation: pendingPaymentsCount,
          lowStockVariants,
          integrationIssues: integrations.filter(
            (i) =>
              i.status === 'action_required' ||
              i.status === 'connection_failed' ||
              i.status === 'degraded',
          ),
        },
        charts: {
          salesTrend: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
          productPerformance: Array.from(productPerfMap.values()).sort(
            (a, b) => b.revenuePaise - a.revenuePaise,
          ),
          paymentMix: {
            cod: codCount,
            prepaid: prepaidCount,
          },
        },
        integrations,
      });
    },
  );

  // =========================================================================
  // 2. GLOBAL PERMISSION-AWARE SEARCH
  // =========================================================================
  router.get('/search', (req: AdminRequest, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      res.json({ orders: [], customers: [], products: [], payments: [], shipments: [] });
      return;
    }
    const like = `%${q}%`;
    const admin = req.admin!;

    const orders = hasAdminPermission(admin.role, admin.permissions, 'orders:read')
      ? db
          .prepare(
            `SELECT id, order_number, customer_name, total_paise, order_status, payment_status FROM orders WHERE order_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? LIMIT 6`,
          )
          .all(like, like, like)
      : [];

    const customers = hasAdminPermission(admin.role, admin.permissions, 'customers:read')
      ? db
          .prepare(
            `SELECT id, name, email, phone FROM customers WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? LIMIT 6`,
          )
          .all(like, like, like)
      : [];

    const products = hasAdminPermission(admin.role, admin.permissions, 'products:read')
      ? db
          .prepare(
            `SELECT variant_id, product_name, pack_name, pack_size, sku, price_paise FROM products_variants WHERE product_name LIKE ? OR sku LIKE ? OR pack_name LIKE ? LIMIT 6`,
          )
          .all(like, like, like)
      : [];

    const payments = hasAdminPermission(admin.role, admin.permissions, 'payments:read')
      ? db
          .prepare(
            `SELECT id, order_number, provider_payment_id, amount_paise, capture_status FROM payments WHERE order_number LIKE ? OR provider_payment_id LIKE ? OR provider_order_id LIKE ? LIMIT 5`,
          )
          .all(like, like, like)
      : [];

    const shipments = hasAdminPermission(admin.role, admin.permissions, 'shipping:read')
      ? db
          .prepare(
            `SELECT id, order_number, awb_number, courier_name, status FROM shipments WHERE awb_number LIKE ? OR order_number LIKE ? LIMIT 5`,
          )
          .all(like, like)
      : [];

    res.json({ orders, customers, products, payments, shipments });
  });

  // =========================================================================
  // 3. ORDER MANAGEMENT SYSTEM (5 STATE MACHINES + TIMELINE + MANUAL ORDERS)
  // =========================================================================
  router.get('/orders', requirePermission('orders:read'), (req, res) => {
    const db = getDb();
    const status = String(req.query.status || '');
    const env = String(req.query.env || 'all');
    const search = String(req.query.search || '').trim();

    let sql = `
      SELECT o.*, s.awb_number, s.courier_name, s.tracking_url
      FROM orders o
      LEFT JOIN shipments s ON s.order_id = o.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];
    if (status && status !== 'all') {
      sql += ' AND o.order_status = ?';
      params.push(status);
    }
    if (env === 'production' || env === 'test') {
      sql += ' AND o.env_mode = ?';
      params.push(env);
    }
    if (search) {
      sql +=
        ' AND (o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_email LIKE ? OR o.customer_phone LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY o.created_at DESC LIMIT 200';

    const rows = db.prepare(sql).all(...params) as Array<Record<string, any>>;
    res.json({
      orders: rows.map((r) => ({
        ...r,
        items: JSON.parse(r.items_json || '[]'),
        shippingAddress: JSON.parse(r.shipping_address_json || '{}'),
        billingAddress: JSON.parse(r.billing_address_json || '{}'),
        notes: JSON.parse(r.notes_json || '[]'),
        timeline: JSON.parse(r.timeline_json || '[]'),
      })),
    });
  });

  router.post('/orders/manual', requirePermission('orders:write'), (req: AdminRequest, res) => {
    const db = getDb();
    try {
      const created = createAuthoritativeOrder(db, {
        ...req.body,
        actor: {
          id: req.admin!.id,
          email: req.admin!.email,
          role: req.admin!.role,
        },
      });
      res.status(201).json({ order: created });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to create order.',
      });
    }
  });

  router.patch('/orders/:id/state', requirePermission('orders:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    const order = db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(req.params.id) as Record<string, any> | undefined;
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const { orderStatus, paymentStatus, fulfilmentStatus, shipmentStatus, returnStatus, reason } =
      req.body ?? {};

    if (
      orderStatus === 'cancelled' &&
      !hasAdminPermission(req.admin!.role, req.admin!.permissions, 'orders:cancel')
    ) {
      res.status(403).json({ error: 'You do not have permission to cancel orders.' });
      return;
    }

    const validation = validateOrderTransition(
      {
        orderStatus: order.order_status,
        paymentStatus: order.payment_status,
        fulfilmentStatus: order.fulfilment_status,
        shipmentStatus: order.shipment_status,
        returnStatus: order.return_status,
      },
      { orderStatus, paymentStatus, fulfilmentStatus, shipmentStatus, returnStatus },
    );

    if (!validation.valid) {
      res.status(400).json({ error: validation.reason });
      return;
    }

    const nowIso = new Date().toISOString();
    const nextOrderStatus = orderStatus ?? order.order_status;
    const nextPaymentStatus = paymentStatus ?? order.payment_status;
    const nextFulfilmentStatus = fulfilmentStatus ?? order.fulfilment_status;
    const nextShipmentStatus = shipmentStatus ?? order.shipment_status;
    const nextReturnStatus = returnStatus ?? order.return_status;

    const timeline = JSON.parse(order.timeline_json || '[]') as Array<Record<string, unknown>>;
    timeline.push({
      at: nowIso,
      event: 'order.state_updated',
      label: reason
        ? `Updated status (${reason})`
        : `Status updated → Order: ${nextOrderStatus}, Payment: ${nextPaymentStatus}, Fulfilment: ${nextFulfilmentStatus}`,
      actor: req.admin!.email,
    });

    db.prepare(`
      UPDATE orders
      SET order_status = ?, payment_status = ?, fulfilment_status = ?, shipment_status = ?, return_status = ?,
          timeline_json = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextOrderStatus,
      nextPaymentStatus,
      nextFulfilmentStatus,
      nextShipmentStatus,
      nextReturnStatus,
      JSON.stringify(timeline),
      nowIso,
      order.id,
    );

    // If cancelled, release reserved stock back to available atomically
    if (nextOrderStatus === 'cancelled' && order.order_status !== 'cancelled') {
      const items = JSON.parse(order.items_json || '[]') as Array<{
        kind: string;
        id: string;
        quantity: number;
        components?: Array<{ variantId: string; quantity: number }>;
      }>;
      for (const item of items) {
        const pairs =
          item.kind === 'combination' && item.components
            ? item.components.map((c) => ({ variantId: c.variantId, qty: c.quantity * item.quantity }))
            : [{ variantId: item.id, qty: item.quantity }];
        for (const p of pairs) {
          db.prepare(`
            UPDATE products_variants
            SET stock_available = stock_available + ?, stock_reserved = MAX(0, stock_reserved - ?), updated_at = ?
            WHERE variant_id = ?
          `).run(p.qty, p.qty, nowIso, p.variantId);
        }
      }
    }

    // If marked delivered, move reserved stock to sold
    if (nextFulfilmentStatus === 'delivered' && order.fulfilment_status !== 'delivered') {
      const items = JSON.parse(order.items_json || '[]') as Array<{
        kind: string;
        id: string;
        quantity: number;
        components?: Array<{ variantId: string; quantity: number }>;
      }>;
      for (const item of items) {
        const pairs =
          item.kind === 'combination' && item.components
            ? item.components.map((c) => ({ variantId: c.variantId, qty: c.quantity * item.quantity }))
            : [{ variantId: item.id, qty: item.quantity }];
        for (const p of pairs) {
          db.prepare(`
            UPDATE products_variants
            SET stock_reserved = MAX(0, stock_reserved - ?), stock_sold = stock_sold + ?, updated_at = ?
            WHERE variant_id = ?
          `).run(p.qty, p.qty, nowIso, p.variantId);
        }
      }
    }

    if (nextPaymentStatus === 'cod_collected') {
      db.prepare(`
        UPDATE payments SET capture_status = 'captured', auth_status = 'authorized', reconciliation_status = 'matched', updated_at = ?
        WHERE order_id = ?
      `).run(nowIso, order.id);
    }

    let wooSyncNote: string | null = null;
    if (order.woo_order_id && orderStatus) {
      const wooRec = loadIntegration(db, 'woocommerce');
      if (wooRec.enabled && wooRec.status === 'connected') {
        const wooPush = await new WooCommerceAdapter(wooRec).pushOrderStatusToWoo(
          String(order.woo_order_id),
          String(nextOrderStatus),
        );
        wooSyncNote = wooPush.message;
      }
    }

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: 'order.state_changed',
      entityType: 'order',
      entityId: order.order_number,
      previous: {
        orderStatus: order.order_status,
        paymentStatus: order.payment_status,
        fulfilmentStatus: order.fulfilment_status,
      },
      next: {
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        fulfilmentStatus: nextFulfilmentStatus,
        reason: reason || '',
        wooSyncNote,
      },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, wooSyncNote });
  });

  router.post('/orders/:id/notes', requirePermission('orders:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const text = String(req.body?.note || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Note text is required.' });
      return;
    }
    const order = db
      .prepare('SELECT id, order_number, notes_json FROM orders WHERE id = ?')
      .get(req.params.id) as { id: string; order_number: string; notes_json: string } | undefined;
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const notes = JSON.parse(order.notes_json || '[]') as Array<Record<string, string>>;
    notes.push({
      id: `note_${crypto.randomUUID()}`,
      at: new Date().toISOString(),
      author: req.admin!.email,
      text,
    });
    db.prepare('UPDATE orders SET notes_json = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(notes),
      new Date().toISOString(),
      order.id,
    );
    res.json({ ok: true, notes });
  });

  router.get('/orders/export.csv', requirePermission('orders:read'), (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC')
      .all() as Array<Record<string, any>>;
    const csv = toSafeCsv(
      [
        'Order Number',
        'Environment',
        'Created At',
        'Customer Name',
        'Email',
        'Phone',
        'Subtotal (INR)',
        'Discount (INR)',
        'Total (INR)',
        'Payment Method',
        'Order Status',
        'Payment Status',
        'Fulfilment Status',
        'Shipment Status',
      ],
      rows.map((r) => [
        r.order_number,
        r.env_mode,
        r.created_at,
        r.customer_name,
        r.customer_email,
        r.customer_phone,
        (r.subtotal_paise / 100).toFixed(2),
        (r.discount_paise / 100).toFixed(2),
        (r.total_paise / 100).toFixed(2),
        r.payment_method,
        r.order_status,
        r.payment_status,
        r.fulfilment_status,
        r.shipment_status,
      ]),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="happime-orders.csv"');
    res.send(csv);
  });

  // =========================================================================
  // 4. PRODUCT MANAGEMENT (OFFICIAL 6 VARIANTS)
  // =========================================================================
  router.get('/products', requirePermission('products:read'), (_req, res) => {
    const db = getDb();
    res.json({ variants: getAllVariants(db) });
  });

  router.patch('/products/:variantId', requirePermission('products:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM products_variants WHERE variant_id = ?')
      .get(req.params.variantId) as Record<string, any> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product variant not found.' });
      return;
    }

    const body = req.body ?? {};
    const pricePaise =
      body.pricePaise !== undefined ? Math.max(100, Math.round(Number(body.pricePaise))) : existing.price_paise;
    const mrpPaise =
      body.mrpPaise === null || body.mrpPaise === ''
        ? null
        : body.mrpPaise !== undefined
          ? Math.round(Number(body.mrpPaise))
          : existing.mrp_paise;
    const costPaise =
      body.costPaise === null || body.costPaise === ''
        ? null
        : body.costPaise !== undefined
          ? Math.round(Number(body.costPaise))
          : existing.cost_paise;

    // Protect 3D GLB models: never allow .glb or javascript: paths into 2D image_url
    let imageUrl = existing.image_url;
    if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
      const cleanUrl = body.imageUrl.trim();
      if (/\.glb$/i.test(cleanUrl) || /^javascript:/i.test(cleanUrl)) {
        res.status(400).json({ error: 'Invalid product image asset URL.' });
        return;
      }
      imageUrl = cleanUrl;
    }

    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE products_variants
      SET product_name = ?, pack_name = ?, sku = ?, sku_verified = ?, barcode = ?,
          price_paise = ?, mrp_paise = ?, cost_paise = ?, emotional_tagline = ?,
          description = ?, net_weight_g = ?, shipping_weight_g = ?, dimensions_json = ?,
          tax_class = ?, visibility = ?, publish_status = ?, low_stock_threshold = ?,
          image_url = ?, updated_at = ?
      WHERE variant_id = ?
    `).run(
      String(body.productName ?? existing.product_name).trim(),
      String(body.packName ?? existing.pack_name).trim(),
      String(body.sku ?? existing.sku).trim(),
      body.skuVerified !== undefined ? (body.skuVerified ? 1 : 0) : existing.sku_verified,
      String(body.barcode ?? existing.barcode).trim(),
      pricePaise,
      mrpPaise,
      costPaise,
      String(body.emotionalTagline ?? existing.emotional_tagline).trim(),
      String(body.description ?? existing.description).trim(),
      body.netWeightG !== undefined ? (body.netWeightG ? Number(body.netWeightG) : null) : existing.net_weight_g,
      body.shippingWeightG !== undefined ? (body.shippingWeightG ? Number(body.shippingWeightG) : null) : existing.shipping_weight_g,
      body.dimensions ? JSON.stringify(body.dimensions) : existing.dimensions_json,
      String(body.taxClass ?? existing.tax_class),
      String(body.visibility ?? existing.visibility),
      String(body.publishStatus ?? existing.publish_status),
      body.lowStockThreshold !== undefined ? Math.max(0, Number(body.lowStockThreshold)) : existing.low_stock_threshold,
      imageUrl,
      nowIso,
      existing.variant_id,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'product.updated',
      entityType: 'product_variant',
      entityId: existing.variant_id,
      previous: { pricePaise: existing.price_paise, sku: existing.sku, publishStatus: existing.publish_status },
      next: { pricePaise, sku: body.sku ?? existing.sku, publishStatus: body.publishStatus ?? existing.publish_status },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // 5. INVENTORY MANAGEMENT + BATCH/EXPIRY FEFO + MOVEMENTS
  // =========================================================================
  router.get('/inventory', requirePermission('inventory:read'), (_req, res) => {
    const db = getDb();
    const variants = getAllVariants(db);
    const batches = db
      .prepare('SELECT * FROM inventory_batches ORDER BY expires_at ASC, created_at DESC')
      .all();
    const movements = db
      .prepare('SELECT * FROM inventory_movements ORDER BY created_at DESC LIMIT 80')
      .all();
    res.json({ variants, batches, movements });
  });

  router.post('/inventory/adjust', requirePermission('inventory:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { variantId, bucket, delta, reason } = req.body ?? {};
    const qtyDelta = Math.trunc(Number(delta));
    if (!variantId || !Number.isFinite(qtyDelta) || qtyDelta === 0 || !String(reason || '').trim()) {
      res.status(400).json({ error: 'Variant, non-zero quantity delta, and reason are required.' });
      return;
    }

    const variant = db
      .prepare('SELECT * FROM products_variants WHERE variant_id = ?')
      .get(String(variantId)) as Record<string, any> | undefined;
    if (!variant) {
      res.status(404).json({ error: 'Variant not found.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const targetBucket = ['available', 'damaged', 'returned'].includes(String(bucket))
      ? String(bucket)
      : 'available';

    const col =
      targetBucket === 'damaged'
        ? 'stock_damaged'
        : targetBucket === 'returned'
          ? 'stock_returned'
          : 'stock_available';

    const nextVal = Math.max(0, Number(variant[col]) + qtyDelta);
    db.prepare(`UPDATE products_variants SET ${col} = ?, updated_at = ? WHERE variant_id = ?`).run(
      nextVal,
      nowIso,
      variant.variant_id,
    );

    db.prepare(`
      INSERT INTO inventory_movements (
        id, variant_id, delta_available, delta_damaged, delta_returned, reason, reference_type, reference_id, actor_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'manual_adjustment', ?, ?, ?)
    `).run(
      `mov_${crypto.randomUUID()}`,
      variant.variant_id,
      targetBucket === 'available' ? qtyDelta : 0,
      targetBucket === 'damaged' ? qtyDelta : 0,
      targetBucket === 'returned' ? qtyDelta : 0,
      String(reason).trim(),
      req.admin!.email,
      req.admin!.id,
      nowIso,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'inventory.adjusted',
      entityType: 'product_variant',
      entityId: variant.variant_id,
      previous: { [col]: variant[col] },
      next: { [col]: nextVal, reason: String(reason).trim() },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, variantId: variant.variant_id, [col]: nextVal });
  });

  router.post('/inventory/batches', requirePermission('inventory:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { variantId, batchCode, quantityAvailable, manufacturedAt, expiresAt, notes } = req.body ?? {};
    const qty = Math.max(0, Math.floor(Number(quantityAvailable)));
    if (!variantId || !String(batchCode || '').trim() || qty <= 0) {
      res.status(400).json({ error: 'Variant, batch code, and positive quantity are required.' });
      return;
    }

    const id = `bat_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const isExpired = expiresAt && Date.parse(String(expiresAt)) <= Date.now();
    db.prepare(`
      INSERT INTO inventory_batches (
        id, variant_id, batch_code, quantity_available, manufactured_at, expires_at, status, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      String(variantId),
      String(batchCode).trim(),
      qty,
      manufacturedAt ? String(manufacturedAt) : null,
      expiresAt ? String(expiresAt) : null,
      isExpired ? 'expired' : 'active',
      String(notes || '').trim(),
      nowIso,
    );

    // Only add non-expired stock to available sellable inventory!
    if (!isExpired) {
      db.prepare(
        'UPDATE products_variants SET stock_available = stock_available + ?, updated_at = ? WHERE variant_id = ?',
      ).run(qty, nowIso, String(variantId));
    }

    res.status(201).json({ id, status: isExpired ? 'expired' : 'active' });
  });

  router.get('/inventory/export.csv', requirePermission('inventory:read'), (_req, res) => {
    const db = getDb();
    const variants = getAllVariants(db);
    const csv = toSafeCsv(
      ['Variant ID', 'SKU', 'Product', 'Pack', 'Available', 'Reserved', 'Sold', 'Damaged', 'Returned', 'Low Stock Threshold'],
      variants.map((v) => [
        v.variant_id,
        v.sku,
        v.product_name,
        `${v.pack_size} Bites (${v.pack_name})`,
        v.stock_available,
        v.stock_reserved,
        v.stock_sold,
        v.stock_damaged,
        v.stock_returned,
        v.low_stock_threshold,
      ]),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="happime-inventory.csv"');
    res.send(csv);
  });

  // =========================================================================
  // 6. COMBINATION MANAGEMENT (OFFICIAL 4 COMBINATIONS, COMPONENT-LINKED)
  // =========================================================================
  router.get('/combos', requirePermission('combos:read'), (_req, res) => {
    const db = getDb();
    res.json({ combinations: getAllCombinationsWithStock(db) });
  });

  router.patch('/combos/:id', requirePermission('combos:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM combinations WHERE id = ?')
      .get(req.params.id) as Record<string, any> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Combination not found.' });
      return;
    }

    const body = req.body ?? {};
    const pricePaise =
      body.pricePaise === null || body.pricePaise === ''
        ? null
        : body.pricePaise !== undefined
          ? Math.max(100, Math.round(Number(body.pricePaise)))
          : existing.price_paise;
    const pricingStatus = pricePaise !== null && pricePaise > 0 ? 'configured' : 'unconfigured';
    const availability =
      pricingStatus === 'configured'
        ? String(body.availability ?? existing.availability)
        : 'draft';

    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE combinations
      SET name = ?, tagline = ?, description = ?, price_paise = ?, pricing_status = ?,
          availability = ?, display_order = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(body.name ?? existing.name).trim(),
      String(body.tagline ?? existing.tagline).trim(),
      String(body.description ?? existing.description).trim(),
      pricePaise,
      pricingStatus,
      availability,
      body.displayOrder !== undefined ? Number(body.displayOrder) : existing.display_order,
      nowIso,
      existing.id,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'combination.updated',
      entityType: 'combination',
      entityId: existing.id,
      previous: { pricePaise: existing.price_paise, availability: existing.availability },
      next: { pricePaise, pricingStatus, availability },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, pricingStatus, availability });
  });

  // =========================================================================
  // 7. CUSTOMERS CRM (NO PASSWORDS, NO INFERRED HEALTH SEGMENTATION)
  // =========================================================================
  router.get('/customers', requirePermission('customers:read'), (req, res) => {
    const db = getDb();
    const search = String(req.query.search || '').trim();
    const like = `%${search}%`;
    const rows = db
      .prepare(`
        SELECT c.id, c.email, c.phone, c.name, c.is_guest, c.addresses_json,
               c.whatsapp_consent, c.marketing_consent, c.consent_updated_at,
               c.account_status, c.notes, c.created_at,
               COUNT(o.id) as order_count,
               COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' AND o.env_mode = 'production' THEN o.total_paise ELSE 0 END), 0) as total_spent_paise
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id
        WHERE (? = '' OR c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)
        GROUP BY c.id
        ORDER BY c.created_at DESC
        LIMIT 200
      `)
      .all(search, like, like, like) as Array<Record<string, any>>;

    res.json({
      customers: rows.map((r) => ({
        ...r,
        addresses: JSON.parse(r.addresses_json || '[]'),
      })),
    });
  });

  router.patch('/customers/:id', requirePermission('customers:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const existing = db
      .prepare('SELECT id, name, phone, notes, account_status, whatsapp_consent, marketing_consent FROM customers WHERE id = ?')
      .get(req.params.id) as Record<string, any> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }

    const body = req.body ?? {};
    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE customers
      SET name = ?, phone = ?, notes = ?, account_status = ?,
          whatsapp_consent = ?, marketing_consent = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(body.name ?? existing.name).trim(),
      String(body.phone ?? existing.phone).trim(),
      String(body.notes ?? existing.notes),
      ['active', 'disabled'].includes(String(body.accountStatus))
        ? String(body.accountStatus)
        : existing.account_status,
      body.whatsappConsent !== undefined ? (body.whatsappConsent ? 1 : 0) : existing.whatsapp_consent,
      body.marketingConsent !== undefined ? (body.marketingConsent ? 1 : 0) : existing.marketing_consent,
      nowIso,
      existing.id,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'customer.updated',
      entityType: 'customer',
      entityId: existing.id,
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true });
  });

  router.get('/customers/export.csv', requirePermission('customers:read'), (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare('SELECT id, name, email, phone, is_guest, whatsapp_consent, marketing_consent, account_status, created_at FROM customers ORDER BY created_at DESC')
      .all() as Array<Record<string, any>>;
    const csv = toSafeCsv(
      ['Customer ID', 'Name', 'Email', 'Phone', 'Type', 'WhatsApp Consent', 'Marketing Consent', 'Status', 'Created At'],
      rows.map((r) => [
        r.id,
        r.name,
        r.email,
        r.phone,
        r.is_guest ? 'Guest' : 'Registered',
        r.whatsapp_consent ? 'Yes' : 'No',
        r.marketing_consent ? 'Yes' : 'No',
        r.account_status,
        r.created_at,
      ]),
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="happime-customers.csv"');
    res.send(csv);
  });

  // =========================================================================
  // 8. PAYMENTS & REFUNDS MANAGEMENT
  // =========================================================================
  router.get('/payments', requirePermission('payments:read'), (_req, res) => {
    const db = getDb();
    const payments = db
      .prepare(`
        SELECT p.*, o.customer_name, o.customer_email, o.order_status
        FROM payments p
        JOIN orders o ON o.id = p.order_id
        ORDER BY p.created_at DESC
        LIMIT 200
      `)
      .all();
    res.json({ payments });
  });

  router.get('/refunds', requirePermission('refunds:read'), (_req, res) => {
    const db = getDb();
    const refunds = db
      .prepare('SELECT * FROM refunds ORDER BY created_at DESC LIMIT 200')
      .all();
    res.json({ refunds });
  });

  router.post('/refunds', requirePermission('refunds:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    const { paymentId, amountPaise, reason } = req.body ?? {};
    const requestedAmount = Math.round(Number(amountPaise));
    if (!paymentId || !Number.isFinite(requestedAmount) || requestedAmount <= 0 || !String(reason || '').trim()) {
      res.status(400).json({ error: 'Payment ID, positive refund amount, and reason are required.' });
      return;
    }

    const payment = db
      .prepare('SELECT * FROM payments WHERE id = ?')
      .get(String(paymentId)) as Record<string, any> | undefined;
    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    if (payment.capture_status !== 'captured') {
      res.status(400).json({ error: 'Only captured payments can be refunded.' });
      return;
    }
    const refundableRemaining = payment.amount_paise - payment.refunded_paise;
    if (requestedAmount > refundableRemaining) {
      res.status(400).json({
        error: `Duplicate/excess refund blocked. Maximum refundable balance is ₹${(refundableRemaining / 100).toFixed(2)}.`,
      });
      return;
    }

    let providerRefundId: string | null = null;
    let status = 'initiated';
    if (payment.provider === 'razorpay' && payment.provider_payment_id) {
      const rpRec = loadIntegration(db, 'razorpay');
      const adapter = new RazorpayAdapter(rpRec);
      if (adapter.isConfigured()) {
        try {
          const rpRef = await adapter.createRefund(
            payment.provider_payment_id,
            requestedAmount,
            String(reason).trim(),
          );
          providerRefundId = rpRef.id;
          status = rpRef.status === 'processed' ? 'completed' : 'initiated';
        } catch (err) {
          res.status(502).json({
            error: err instanceof Error ? err.message : 'Razorpay refund API error.',
          });
          return;
        }
      }
    } else {
      status = 'completed';
    }

    const nowIso = new Date().toISOString();
    const refundId = `ref_${crypto.randomUUID()}`;
    const nextRefunded = payment.refunded_paise + requestedAmount;
    const isFull = nextRefunded >= payment.amount_paise;

    db.prepare(`
      INSERT INTO refunds (id, payment_id, order_id, order_number, provider_refund_id, amount_paise, reason, status, initiated_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      refundId,
      payment.id,
      payment.order_id,
      payment.order_number,
      providerRefundId,
      requestedAmount,
      String(reason).trim(),
      status,
      req.admin!.email,
      nowIso,
      nowIso,
    );

    db.prepare('UPDATE payments SET refunded_paise = ?, updated_at = ? WHERE id = ?').run(
      nextRefunded,
      nowIso,
      payment.id,
    );
    db.prepare('UPDATE orders SET payment_status = ?, updated_at = ? WHERE id = ?').run(
      isFull ? 'refunded' : 'partially_refunded',
      nowIso,
      payment.order_id,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: isFull ? 'refund.full_created' : 'refund.partial_created',
      entityType: 'refund',
      entityId: refundId,
      next: { orderNumber: payment.order_number, amountPaise: requestedAmount, reason },
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ id: refundId, status, providerRefundId });
  });

  // =========================================================================
  // 9. SHIPPING & SHIPROCKET FULFILMENT + RETURNS / RTO
  // =========================================================================
  router.get('/shipments', requirePermission('shipping:read'), (_req, res) => {
    const db = getDb();
    const shipments = db
      .prepare('SELECT * FROM shipments ORDER BY created_at DESC LIMIT 200')
      .all() as Array<Record<string, any>>;
    const eligibleOrders = db
      .prepare(`
        SELECT o.id, o.order_number, o.customer_name, o.shipping_address_json, o.total_paise, o.payment_method, o.order_status, o.fulfilment_status
        FROM orders o
        LEFT JOIN shipments s ON s.order_id = o.id AND s.status != 'cancelled'
        WHERE s.id IS NULL AND o.order_status IN ('confirmed', 'processing')
        ORDER BY o.created_at ASC
      `)
      .all() as Array<Record<string, any>>;

    res.json({
      shipments: shipments.map((s) => ({
        ...s,
        trackingEvents: JSON.parse(s.tracking_events_json || '[]'),
      })),
      eligibleOrders: eligibleOrders.map((o) => ({
        ...o,
        shippingAddress: JSON.parse(o.shipping_address_json || '{}'),
      })),
    });
  });

  router.post('/shipments/serviceability', requirePermission('shipping:read'), async (req, res) => {
    const db = getDb();
    const { deliveryPincode, weightKg, cod } = req.body ?? {};
    const shiprocketRec = loadIntegration(db, 'shiprocket');
    if (!shiprocketRec.enabled || shiprocketRec.status !== 'connected') {
      res.status(400).json({
        error: 'Shiprocket is not connected. Configure and test Shiprocket in Integration Centre first.',
      });
      return;
    }
    const warehouse = getBusinessSetting(db, 'warehouse_config', { pincode: '' });
    if (!/^\d{6}$/.test(warehouse.pincode || '')) {
      res.status(400).json({ error: 'Configure a 6-digit warehouse pickup pincode in Business Settings first.' });
      return;
    }
    try {
      const adapter = new ShiprocketAdapter(shiprocketRec);
      const couriers = await adapter.checkServiceability({
        pickupPincode: warehouse.pincode,
        deliveryPincode: String(deliveryPincode || ''),
        weightKg: Number(weightKg || 0.5),
        cod: Boolean(cod),
      });
      res.json({ couriers });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Shiprocket serviceability lookup failed.',
      });
    }
  });

  router.post('/shipments', requirePermission('shipping:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    const { orderId, weightG, dimensions, courierName, awbNumber, useShiprocketApi } = req.body ?? {};
    const order = db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(String(orderId || '')) as Record<string, any> | undefined;
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    // Prevent duplicate active shipments for same order
    const existingShipment = db
      .prepare(`SELECT id FROM shipments WHERE order_id = ? AND status != 'cancelled'`)
      .get(order.id);
    if (existingShipment) {
      res.status(409).json({ error: 'An active shipment already exists for this order.' });
      return;
    }

    const safeWeightG = Math.round(Number(weightG || 0));
    if (safeWeightG <= 0) {
      res.status(400).json({ error: 'Actual package weight in grams is required.' });
      return;
    }

    let shiprocketOrderId: string | null = null;
    let shiprocketShipmentId: string | null = null;
    let resolvedAwb: string | null = awbNumber ? String(awbNumber).trim() : null;
    let resolvedCourier: string | null = courierName ? String(courierName).trim() : null;

    if (useShiprocketApi) {
      const srRec = loadIntegration(db, 'shiprocket');
      if (!srRec.enabled || srRec.status !== 'connected') {
        res.status(400).json({ error: 'Shiprocket integration is not connected.' });
        return;
      }
      const addr = JSON.parse(order.shipping_address_json || '{}');
      const items = JSON.parse(order.items_json || '[]') as Array<any>;
      const adapter = new ShiprocketAdapter(srRec);
      try {
        const srRes = await adapter.createAdhocOrder({
          order_id: order.order_number,
          order_date: order.created_at.slice(0, 10),
          pickup_location: String(srRec.config.defaultPickupLocation || 'Primary'),
          billing_customer_name: order.customer_name,
          billing_last_name: '',
          billing_address: addr.line1 || '',
          billing_city: addr.city || '',
          billing_pincode: addr.pincode || '',
          billing_state: addr.state || '',
          billing_country: 'India',
          billing_email: order.customer_email,
          billing_phone: order.customer_phone,
          shipping_is_billing: true,
          order_items: items.map((it) => ({
            name: `${it.name} (${it.packName})`,
            sku: it.sku,
            units: it.quantity,
            selling_price: (it.unitPricePaise / 100).toFixed(2),
          })),
          payment_method: order.payment_method === 'cod' ? 'COD' : 'Prepaid',
          sub_total: Number((order.total_paise / 100).toFixed(2)),
          length: Number(dimensions?.lengthCm || 18),
          breadth: Number(dimensions?.widthCm || 14),
          height: Number(dimensions?.heightCm || 12),
          weight: Number((safeWeightG / 1000).toFixed(3)),
        });
        shiprocketOrderId = srRes.order_id ? String(srRes.order_id) : null;
        shiprocketShipmentId = srRes.shipment_id ? String(srRes.shipment_id) : null;
        resolvedAwb = srRes.awb_code || resolvedAwb;
        resolvedCourier = srRes.courier_name || resolvedCourier;
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Shiprocket API shipment creation failed.',
        });
        return;
      }
    }

    const shipmentId = `shp_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const status = resolvedAwb ? 'awb_assigned' : 'shipment_created';

    db.prepare(`
      INSERT INTO shipments (
        id, order_id, order_number, woo_order_id, shiprocket_order_id, shiprocket_shipment_id,
        awb_number, courier_name, weight_g, dimensions_json, cod_amount_paise,
        status, tracking_events_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      shipmentId,
      order.id,
      order.order_number,
      order.woo_order_id,
      shiprocketOrderId,
      shiprocketShipmentId,
      resolvedAwb,
      resolvedCourier,
      safeWeightG,
      JSON.stringify(dimensions || {}),
      order.payment_method === 'cod' ? order.total_paise : 0,
      status,
      JSON.stringify([{ at: nowIso, status, location: 'Warehouse' }]),
      nowIso,
      nowIso,
    );

    db.prepare(
      `UPDATE orders SET shipment_status = ?, fulfilment_status = 'ready_for_dispatch', updated_at = ? WHERE id = ?`,
    ).run(status, nowIso, order.id);

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'shipment.created',
      entityType: 'shipment',
      entityId: shipmentId,
      next: { orderNumber: order.order_number, awbNumber: resolvedAwb, courierName: resolvedCourier },
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ id: shipmentId, status, awbNumber: resolvedAwb });
  });

  router.get('/returns', requirePermission('returns:read'), (_req, res) => {
    const db = getDb();
    const items = db.prepare('SELECT * FROM returns_rto ORDER BY created_at DESC LIMIT 200').all();
    res.json({ returns: items });
  });

  router.post('/returns', requirePermission('returns:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { orderId, type, reason, notes } = req.body ?? {};
    const order = db
      .prepare('SELECT id, order_number FROM orders WHERE id = ?')
      .get(String(orderId || '')) as { id: string; order_number: string } | undefined;
    if (!order || !String(reason || '').trim()) {
      res.status(400).json({ error: 'Valid order and reason are required.' });
      return;
    }
    const id = `ret_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const caseType = ['return', 'ndr', 'rto'].includes(String(type)) ? String(type) : 'return';
    db.prepare(`
      INSERT INTO returns_rto (id, order_id, order_number, type, reason, status, inspection_status, disposition, refund_eligible, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'open', 'pending', 'pending', 0, ?, ?, ?)
    `).run(id, order.id, order.order_number, caseType, String(reason).trim(), String(notes || '').trim(), nowIso, nowIso);

    db.prepare('UPDATE orders SET return_status = ?, updated_at = ? WHERE id = ?').run(
      caseType === 'rto' ? 'return_in_transit' : 'return_requested',
      nowIso,
      order.id,
    );
    res.status(201).json({ id });
  });

  router.patch('/returns/:id', requirePermission('returns:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM returns_rto WHERE id = ?')
      .get(req.params.id) as Record<string, any> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Return/RTO record not found.' });
      return;
    }
    const { status, inspectionStatus, disposition, refundEligible, notes } = req.body ?? {};
    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE returns_rto
      SET status = ?, inspection_status = ?, disposition = ?, refund_eligible = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(status ?? existing.status),
      String(inspectionStatus ?? existing.inspection_status),
      String(disposition ?? existing.disposition),
      refundEligible !== undefined ? (refundEligible ? 1 : 0) : existing.refund_eligible,
      String(notes ?? existing.notes),
      nowIso,
      existing.id,
    );
    res.json({ ok: true });
  });

  // =========================================================================
  // 10. WHATSAPP CLOUD API — TEMPLATES, INBOX & SUPPRESSION
  // =========================================================================
  router.get('/whatsapp', requirePermission('whatsapp:read'), (_req, res) => {
    const db = getDb();
    const templates = db.prepare('SELECT * FROM whatsapp_templates ORDER BY name ASC').all();
    const conversations = db
      .prepare('SELECT * FROM whatsapp_conversations ORDER BY last_message_at DESC LIMIT 100')
      .all();
    const suppression = db
      .prepare('SELECT * FROM whatsapp_suppression ORDER BY opted_out_at DESC LIMIT 100')
      .all();
    const integration = loadIntegration(db, 'whatsapp');
    res.json({
      connected: integration.enabled && integration.status === 'connected',
      templates,
      conversations,
      suppression,
    });
  });

  router.get('/whatsapp/conversations/:id/messages', requirePermission('whatsapp:read'), (req, res) => {
    const db = getDb();
    const messages = db
      .prepare('SELECT * FROM whatsapp_messages WHERE conversation_id = ? ORDER BY created_at ASC')
      .all(req.params.id);
    db.prepare('UPDATE whatsapp_conversations SET unread_count = 0 WHERE id = ?').run(req.params.id);
    res.json({ messages });
  });

  router.post('/whatsapp/templates', requirePermission('whatsapp:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { name, category, language, bodyText, variables, automationEvent } = req.body ?? {};
    const cleanName = String(name || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!cleanName || !String(bodyText || '').trim()) {
      res.status(400).json({ error: 'Template name and body text are required.' });
      return;
    }
    const id = `tpl_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    db.prepare(`
      INSERT INTO whatsapp_templates (
        id, name, category, language, body_text, variables_json, approval_status, automation_event, enabled, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, 0, ?)
    `).run(
      id,
      cleanName,
      String(category || 'UTILITY'),
      String(language || 'en'),
      String(bodyText).trim(),
      JSON.stringify(Array.isArray(variables) ? variables : []),
      automationEvent ? String(automationEvent) : null,
      nowIso,
    );
    res.status(201).json({ id, approvalStatus: 'draft' });
  });

  router.post('/whatsapp/templates/sync', requirePermission('whatsapp:write'), async (_req, res) => {
    const db = getDb();
    const integration = loadIntegration(db, 'whatsapp');
    if (!integration.enabled || integration.status !== 'connected') {
      res.status(400).json({
        error: 'Connect and verify Meta WhatsApp Cloud API in Integration Centre before syncing templates.',
      });
      return;
    }
    try {
      const adapter = new WhatsAppCloudAdapter(integration);
      const remote = await adapter.syncTemplates();
      const nowIso = new Date().toISOString();
      for (const tpl of remote) {
        db.prepare(`
          UPDATE whatsapp_templates
          SET approval_status = ?, meta_template_id = ?, updated_at = ?
          WHERE name = ?
        `).run(tpl.status.toLowerCase(), tpl.id, nowIso, tpl.name);
      }
      res.json({ ok: true, syncedCount: remote.length });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Meta template sync failed.' });
    }
  });

  router.post('/whatsapp/conversations/:id/reply', requirePermission('whatsapp:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    const conv = db
      .prepare('SELECT * FROM whatsapp_conversations WHERE id = ?')
      .get(req.params.id) as Record<string, any> | undefined;
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const suppressed = db
      .prepare('SELECT phone FROM whatsapp_suppression WHERE phone = ?')
      .get(conv.phone);
    if (suppressed) {
      res.status(400).json({ error: 'Recipient has opted out of WhatsApp messages.' });
      return;
    }

    const integration = loadIntegration(db, 'whatsapp');
    if (!integration.enabled || integration.status !== 'connected') {
      res.status(400).json({
        error: 'Meta WhatsApp Cloud API is not connected. Cannot send live WhatsApp messages until verified.',
      });
      return;
    }

    const { body, templateName, templateParams } = req.body ?? {};
    const adapter = new WhatsAppCloudAdapter(integration);
    try {
      const apiRes = await adapter.sendMessage({
        to: conv.phone,
        type: templateName ? 'template' : 'text',
        textBody: body,
        templateName,
        templateParams,
      });
      const providerId = apiRes.messages?.[0]?.id ?? '';
      const nowIso = new Date().toISOString();
      db.prepare(`
        INSERT INTO whatsapp_messages (
          id, conversation_id, direction, message_type, template_name, body, provider_message_id, delivery_status, actor_id, created_at
        ) VALUES (?, ?, 'outbound', ?, ?, ?, ?, 'sent_to_provider', ?, ?)
      `).run(
        `wam_${crypto.randomUUID()}`,
        conv.id,
        templateName ? 'template' : 'text',
        templateName || null,
        String(body || `[Template: ${templateName}]`),
        providerId,
        req.admin!.id,
        nowIso,
      );
      db.prepare('UPDATE whatsapp_conversations SET last_message_at = ? WHERE id = ?').run(nowIso, conv.id);
      res.json({ ok: true, providerMessageId: providerId, deliveryStatus: 'sent_to_provider' });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'WhatsApp delivery failed.' });
    }
  });

  // =========================================================================
  // 11. COUPONS & OFFERS
  // =========================================================================
  router.get('/coupons', requirePermission('coupons:read'), (_req, res) => {
    const db = getDb();
    res.json({ coupons: db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all() });
  });

  router.post('/coupons', requirePermission('coupons:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { code, type, value, applicableScope, applicableIds, minOrderPaise, maxUses, freeShipping, startsAt, expiresAt } =
      req.body ?? {};
    const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const numericVal = Math.round(Number(value));
    if (!cleanCode || !['percentage', 'fixed'].includes(String(type)) || !Number.isFinite(numericVal) || numericVal <= 0) {
      res.status(400).json({ error: 'Valid coupon code, type, and positive discount value are required.' });
      return;
    }
    if (type === 'percentage' && numericVal > 90) {
      res.status(400).json({ error: 'Percentage coupon cannot exceed 90%.' });
      return;
    }
    const id = `cpn_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    try {
      db.prepare(`
        INSERT INTO coupons (
          id, code, type, value, applicable_scope, applicable_ids_json,
          min_order_paise, max_uses, free_shipping, starts_at, expires_at, active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(
        id,
        cleanCode,
        String(type),
        numericVal,
        String(applicableScope || 'all'),
        JSON.stringify(Array.isArray(applicableIds) ? applicableIds : []),
        Math.max(0, Math.round(Number(minOrderPaise || 0))),
        maxUses ? Math.max(1, Math.floor(Number(maxUses))) : null,
        freeShipping ? 1 : 0,
        startsAt || null,
        expiresAt || null,
        nowIso,
      );
      writeAuditLog(db, {
        actorId: req.admin!.id,
        actorEmail: req.admin!.email,
        actorRole: req.admin!.role,
        action: 'coupon.created',
        entityType: 'coupon',
        entityId: cleanCode,
        ipAddress: getClientIp(req),
      });
      res.status(201).json({ id, code: cleanCode });
    } catch {
      res.status(409).json({ error: 'A coupon with this code already exists.' });
    }
  });

  router.patch('/coupons/:id', requirePermission('coupons:write'), (req, res) => {
    const db = getDb();
    const active = req.body?.active ? 1 : 0;
    db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(active, req.params.id);
    res.json({ ok: true });
  });

  router.post('/coupons/preview', requirePermission('coupons:read'), (req, res) => {
    const db = getDb();
    res.json(
      validateAndCalculateCoupon(
        db,
        String(req.body?.code || ''),
        Number(req.body?.subtotalPaise || 0),
        Array.isArray(req.body?.itemIds) ? req.body.itemIds : [],
      ),
    );
  });

  // =========================================================================
  // 12. WEBSITE CONTENT MANAGEMENT (DRAFT / PUBLISH / REVISION / ROLLBACK)
  // =========================================================================
  router.get('/content', requirePermission('content:read'), (_req, res) => {
    const db = getDb();
    const records = db.prepare('SELECT * FROM cms_content ORDER BY section ASC, content_key ASC').all();
    const revisions = db
      .prepare('SELECT * FROM cms_revisions ORDER BY created_at DESC LIMIT 60')
      .all();
    res.json({ records, revisions });
  });

  router.patch('/content/:key', requirePermission('content:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const key = req.params.key;
    const existing = db
      .prepare('SELECT * FROM cms_content WHERE content_key = ?')
      .get(key) as Record<string, any> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Content record not found.' });
      return;
    }

    // Strip any script/HTML injection attempts — plain text only
    const cleanValue = String(req.body?.value ?? '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<\/?[^>]+(>|$)/g, '')
      .trim();
    const publish = Boolean(req.body?.publish);
    const nowIso = new Date().toISOString();

    db.prepare(`
      UPDATE cms_content
      SET draft_value = ?, published_value = ?, updated_by = ?, updated_at = ?
      WHERE content_key = ?
    `).run(
      cleanValue,
      publish ? cleanValue : existing.published_value,
      req.admin!.email,
      nowIso,
      key,
    );

    db.prepare(`
      INSERT INTO cms_revisions (id, content_key, value, action, actor_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      `rev_${crypto.randomUUID()}`,
      key,
      cleanValue,
      publish ? 'published' : 'draft_saved',
      req.admin!.email,
      nowIso,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: publish ? 'content.published' : 'content.draft_saved',
      entityType: 'cms_content',
      entityId: key,
      previous: { published: existing.published_value },
      next: { value: cleanValue, published: publish },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true });
  });

  router.post('/content/rollback/:revisionId', requirePermission('content:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const rev = db
      .prepare('SELECT * FROM cms_revisions WHERE id = ?')
      .get(req.params.revisionId) as { content_key: string; value: string } | undefined;
    if (!rev) {
      res.status(404).json({ error: 'Revision not found.' });
      return;
    }
    const nowIso = new Date().toISOString();
    db.prepare(
      'UPDATE cms_content SET draft_value = ?, published_value = ?, updated_by = ?, updated_at = ? WHERE content_key = ?',
    ).run(rev.value, rev.value, req.admin!.email, nowIso, rev.content_key);
    db.prepare(`
      INSERT INTO cms_revisions (id, content_key, value, action, actor_id, created_at)
      VALUES (?, ?, ?, 'rollback', ?, ?)
    `).run(`rev_${crypto.randomUUID()}`, rev.content_key, rev.value, req.admin!.email, nowIso);
    res.json({ ok: true });
  });

  // =========================================================================
  // 13. ANALYTICS & FINANCIAL REPORTING (EXACT COST-AWARE CALCULATIONS)
  // =========================================================================
  router.get('/analytics', requirePermission('analytics:read'), (req, res) => {
    const db = getDb();
    const includeTest = req.query.includeTest === '1';
    const envClause = includeTest ? '' : `WHERE env_mode = 'production'`;
    const orders = db
      .prepare(`SELECT * FROM orders ${envClause} ORDER BY created_at DESC`)
      .all() as Array<Record<string, any>>;
    const variants = getAllVariants(db);
    const costByVariant = new Map(variants.map((v) => [v.variant_id, v.cost_paise]));

    let grossRevenuePaise = 0;
    let discountsPaise = 0;
    let codTotalPaise = 0;
    let codCollectedPaise = 0;
    let prepaidTotalPaise = 0;
    let estimatedCostPaise = 0;
    let allItemsHaveCosts = orders.length > 0;

    for (const o of orders) {
      if (o.order_status === 'cancelled') continue;
      grossRevenuePaise += o.subtotal_paise;
      discountsPaise += o.discount_paise;
      if (o.payment_method === 'cod') {
        codTotalPaise += o.total_paise;
        if (o.payment_status === 'cod_collected') codCollectedPaise += o.total_paise;
      } else {
        prepaidTotalPaise += o.total_paise;
      }
      const items = JSON.parse(o.items_json || '[]') as Array<{
        kind: string;
        id: string;
        quantity: number;
      }>;
      for (const it of items) {
        const unitCost = costByVariant.get(it.id);
        if (unitCost === null || unitCost === undefined) {
          allItemsHaveCosts = false;
        } else {
          estimatedCostPaise += unitCost * it.quantity;
        }
      }
    }

    const refundsPaise = (
      db
        .prepare(`SELECT COALESCE(SUM(amount_paise), 0) as total FROM refunds`)
        .get() as { total: number }
    ).total;
    const shippingExpensesPaise = (
      db
        .prepare(`SELECT COALESCE(SUM(shipping_cost_paise), 0) as total FROM shipments`)
        .get() as { total: number }
    ).total;

    const netRevenuePaise = Math.max(0, grossRevenuePaise - discountsPaise - refundsPaise);
    const estimatedProfitPaise = allItemsHaveCosts
      ? netRevenuePaise - estimatedCostPaise - shippingExpensesPaise
      : null;

    res.json({
      grossRevenuePaise,
      discountsPaise,
      refundsPaise,
      netRevenuePaise,
      prepaidTotalPaise,
      codTotalPaise,
      codCollectedPaise,
      codPendingRemittancePaise: Math.max(0, codTotalPaise - codCollectedPaise),
      shippingExpensesPaise,
      costDataComplete: allItemsHaveCosts,
      estimatedProfitPaise,
    });
  });

  // =========================================================================
  // 14. INTEGRATION CENTRE (ENCRYPTED SECRETS, MASKED OUTPUT, REAUTH, REAL TEST)
  // =========================================================================
  router.get('/integrations', requirePermission('integrations:read'), (_req, res) => {
    const db = getDb();
    const providers: ProviderId[] = ['woocommerce', 'razorpay', 'shiprocket', 'whatsapp', 'shopify'];
    const list = providers.map((p) => {
      const rec = loadIntegration(db, p);
      return {
        provider: rec.provider,
        enabled: rec.enabled,
        mode: rec.mode,
        status: rec.status,
        configSource: rec.configSource,
        config: rec.config,
        maskedSecrets: maskSecretsRecord(rec.secrets),
        hasSecrets: Object.keys(rec.secrets).length > 0 || rec.configSource === 'environment',
        lastTestedAt: rec.lastTestedAt,
        lastSyncedAt: rec.lastSyncedAt,
        webhookHealth: rec.webhookHealth,
        lastError: rec.lastError,
      };
    });
    res.json({ integrations: list });
  });

  router.put('/integrations/:provider', requirePermission('integrations:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const provider = req.params.provider as ProviderId;
    if (!['woocommerce', 'razorpay', 'shiprocket', 'whatsapp', 'shopify'].includes(provider)) {
      res.status(400).json({ error: 'Unknown integration provider.' });
      return;
    }
    if (provider === 'shopify') {
      res.status(400).json({
        error: 'Shopify adapter is an optional future module and is not active. Use WooCommerce as the free-first commerce engine.',
      });
      return;
    }

    const existing = loadIntegration(db, provider);
    const body = req.body ?? {};
    const incomingSecrets =
      body.secrets && typeof body.secrets === 'object'
        ? Object.entries(body.secrets as Record<string, unknown>).filter(
            ([, v]) => typeof v === 'string' && v.trim() && !v.includes('••••'),
          )
        : [];

    // Require Super Admin current password reauthentication whenever modifying or rotating secrets
    if (incomingSecrets.length > 0 || body.requireReauth) {
      const currentPassword = String(body.currentPassword || '');
      if (!verifyAdminCurrentPassword(req.admin!.id, currentPassword)) {
        res.status(401).json({
          error: 'Confirm your current Super Admin password to save or rotate integration credentials.',
        });
        return;
      }
    }

    const nextConfig = { ...existing.config, ...(body.config || {}) };

    // SSRF + HTTPS validation on WooCommerce store URL
    if (provider === 'woocommerce' && nextConfig.storeUrl) {
      const urlCheck = validateExternalIntegrationUrl(String(nextConfig.storeUrl));
      if (!urlCheck.valid) {
        res.status(400).json({ error: urlCheck.reason });
        return;
      }
      nextConfig.storeUrl = urlCheck.normalizedUrl;
    }

    // Merge secrets: blank or masked fields preserve existing encrypted value
    const nextSecrets: Record<string, string> = { ...existing.secrets };
    for (const [k, v] of incomingSecrets) {
      nextSecrets[k] = String(v).trim();
    }

    const nextMode = body.mode === 'live' ? 'live' : 'test';
    const nextEnabled = body.enabled !== undefined ? (body.enabled ? 1 : 0) : existing.enabled ? 1 : 0;
    const nowIso = new Date().toISOString();

    const hasAnySecret = Object.keys(nextSecrets).length > 0;
    const nextStatus = !nextEnabled
      ? hasAnySecret
        ? 'disabled'
        : 'not_configured'
      : hasAnySecret
        ? 'action_required'
        : 'not_configured';

    db.prepare(`
      UPDATE integrations
      SET enabled = ?, mode = ?, config_json = ?, secrets_enc = ?,
          status = ?, last_error = NULL, updated_at = ?
      WHERE provider = ?
    `).run(
      nextEnabled,
      nextMode,
      JSON.stringify(nextConfig),
      hasAnySecret ? encryptSecretsRecord(nextSecrets) : null,
      nextStatus,
      nowIso,
      provider,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: `integration.configured:${provider}`,
      entityType: 'integration',
      entityId: provider,
      next: {
        mode: nextMode,
        enabled: Boolean(nextEnabled),
        secretsUpdated: incomingSecrets.length > 0,
      },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, status: nextStatus });
  });

  router.post('/integrations/:provider/toggle', requirePermission('integrations:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const provider = req.params.provider as ProviderId;
    if (!['woocommerce', 'razorpay', 'shiprocket', 'whatsapp'].includes(provider)) {
      res.status(400).json({ error: 'Unknown integration provider.' });
      return;
    }
    const existing = loadIntegration(db, provider);
    const enabled = Boolean(req.body?.enabled);
    const hasCreds = existing.configSource !== 'not_configured';
    const nextStatus = !enabled
      ? hasCreds
        ? 'disabled'
        : 'not_configured'
      : existing.status === 'connected'
        ? 'connected'
        : hasCreds
          ? 'action_required'
          : 'not_configured';
    const nowIso = new Date().toISOString();

    db.prepare('UPDATE integrations SET enabled = ?, status = ?, updated_at = ? WHERE provider = ?').run(
      enabled ? 1 : 0,
      nextStatus,
      nowIso,
      provider,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: `integration.toggled:${provider}`,
      entityType: 'integration',
      entityId: provider,
      next: { enabled, status: nextStatus },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, enabled, status: nextStatus });
  });

  router.post('/integrations/:provider/test', requirePermission('integrations:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    const provider = req.params.provider as ProviderId;
    const rec = loadIntegration(db, provider);
    const nowIso = new Date().toISOString();

    let result: { ok: boolean; message: string; details?: Record<string, unknown> };
    if (provider === 'woocommerce') {
      result = await new WooCommerceAdapter(rec).testConnection();
    } else if (provider === 'razorpay') {
      result = await new RazorpayAdapter(rec).testConnection();
    } else if (provider === 'shiprocket') {
      result = await new ShiprocketAdapter(rec).testConnection();
    } else if (provider === 'whatsapp') {
      result = await new WhatsAppCloudAdapter(rec).testConnection();
    } else {
      result = await new ShopifyFutureAdapter().testConnection();
    }

    const nextStatus = result.ok
      ? 'connected'
      : rec.configSource === 'not_configured'
        ? 'not_configured'
        : 'connection_failed';

    db.prepare(`
      UPDATE integrations
      SET status = ?, enabled = CASE WHEN ? = 1 THEN 1 ELSE enabled END,
          last_tested_at = ?, last_synced_at = CASE WHEN ? = 1 THEN ? ELSE last_synced_at END,
          last_error = ?, updated_at = ?
      WHERE provider = ?
    `).run(
      nextStatus,
      result.ok ? 1 : 0,
      nowIso,
      result.ok ? 1 : 0,
      nowIso,
      result.ok ? null : result.message,
      nowIso,
      provider,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: `integration.tested:${provider}`,
      entityType: 'integration',
      entityId: provider,
      next: { ok: result.ok, message: result.message },
      outcome: result.ok ? 'success' : 'failure',
      ipAddress: getClientIp(req),
    });

    res.json({ ...result, status: nextStatus });
  });

  router.post('/integrations/:provider/disconnect', requirePermission('integrations:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const provider = req.params.provider as ProviderId;
    const currentPassword = String(req.body?.currentPassword || '');
    if (!verifyAdminCurrentPassword(req.admin!.id, currentPassword)) {
      res.status(401).json({
        error: 'Confirm your current Super Admin password before disconnecting this integration.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE integrations
      SET enabled = 0, status = 'not_configured', secrets_enc = NULL, last_error = NULL, updated_at = ?
      WHERE provider = ?
    `).run(nowIso, provider);

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: `integration.disconnected:${provider}`,
      entityType: 'integration',
      entityId: provider,
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true, status: 'not_configured' });
  });

  // WooCommerce Real Catalog Synchronization Wizard (Preview + Confirmed Execute + Order Sync)
  router.post('/woocommerce/sync/preview', requirePermission('integrations:write'), async (_req, res) => {
    const db = getDb();
    const wooRec = loadIntegration(db, 'woocommerce');
    if (wooRec.status !== 'connected' && wooRec.configSource === 'not_configured') {
      res.status(400).json({
        error: 'WooCommerce is not connected yet. Configure and test WooCommerce first.',
      });
      return;
    }
    const variants = getAllVariants(db);
    const combos = db.prepare('SELECT * FROM combinations ORDER BY display_order ASC').all() as Array<any>;
    const adapter = new WooCommerceAdapter(wooRec);
    const preview = await adapter.previewCatalogSync(variants, combos);
    if (!preview.ok) {
      res.status(502).json(preview);
      return;
    }
    res.json(preview);
  });

  router.post('/woocommerce/sync/execute', requirePermission('integrations:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    if (!req.body?.confirmed) {
      res.status(400).json({
        error: 'Explicit administrator confirmation is required before synchronizing catalog data to WooCommerce.',
      });
      return;
    }
    const wooRec = loadIntegration(db, 'woocommerce');
    const variants = getAllVariants(db);
    const combos = db.prepare('SELECT * FROM combinations ORDER BY display_order ASC').all() as Array<any>;
    const adapter = new WooCommerceAdapter(wooRec);
    const result = await adapter.executeCatalogSync(db, variants, combos);

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: 'woocommerce.catalog_synced',
      entityType: 'integration',
      entityId: 'woocommerce',
      next: {
        ok: result.ok,
        createdProducts: result.createdProducts,
        connectedProducts: result.connectedProducts,
        createdVariations: result.createdVariations,
        updatedVariations: result.updatedVariations,
      },
      outcome: result.ok ? 'success' : 'failure',
      ipAddress: getClientIp(req),
    });

    if (!result.ok) {
      res.status(502).json(result);
      return;
    }
    res.json(result);
  });

  router.post('/woocommerce/orders/sync', requirePermission('orders:write'), async (req: AdminRequest, res) => {
    const db = getDb();
    const wooRec = loadIntegration(db, 'woocommerce');
    if (wooRec.configSource === 'not_configured') {
      res.status(400).json({ error: 'WooCommerce is not connected yet.' });
      return;
    }
    const adapter = new WooCommerceAdapter(wooRec);
    const result = await adapter.syncOrdersFromWoo(db);

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: 'woocommerce.orders_synced',
      entityType: 'integration',
      entityId: 'woocommerce',
      next: { imported: result.imported, updated: result.updated },
      outcome: result.ok ? 'success' : 'failure',
      ipAddress: getClientIp(req),
    });

    if (!result.ok) {
      res.status(502).json(result);
      return;
    }
    res.json(result);
  });

  // =========================================================================
  // 15. AUTOMATION CENTRE (WHEN -> IF -> THEN)
  // =========================================================================
  router.get('/automations', requirePermission('automations:read'), (_req, res) => {
    const db = getDb();
    const rules = db.prepare('SELECT * FROM automation_rules ORDER BY category ASC, name ASC').all();
    const executions = db
      .prepare('SELECT * FROM automation_executions ORDER BY executed_at DESC LIMIT 80')
      .all();
    res.json({ rules, executions });
  });

  router.post('/automations', requirePermission('automations:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { name, triggerEvent, conditions, actions, category, requireManualApproval, quietHours } =
      req.body ?? {};
    if (!String(name || '').trim() || !String(triggerEvent || '').trim()) {
      res.status(400).json({ error: 'Rule name and trigger event are required.' });
      return;
    }
    const id = `auto_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const cat = String(category || 'operations');
    // Marketing automations are ALWAYS created disabled by default
    const enabled = cat === 'marketing' ? 0 : 1;
    db.prepare(`
      INSERT INTO automation_rules (
        id, name, trigger_event, conditions_json, actions_json, category, enabled, require_manual_approval, quiet_hours_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      String(name).trim(),
      String(triggerEvent).trim(),
      JSON.stringify(Array.isArray(conditions) ? conditions : []),
      JSON.stringify(Array.isArray(actions) ? actions : []),
      cat,
      enabled,
      requireManualApproval ? 1 : 0,
      JSON.stringify(quietHours || { enabled: false, start: '21:00', end: '09:00' }),
      nowIso,
      nowIso,
    );
    res.status(201).json({ id, enabled: Boolean(enabled) });
  });

  router.patch('/automations/:id', requirePermission('automations:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const enabled = req.body?.enabled ? 1 : 0;
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE automation_rules SET enabled = ?, updated_at = ? WHERE id = ?').run(
      enabled,
      nowIso,
      req.params.id,
    );
    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'automation.toggled',
      entityType: 'automation_rule',
      entityId: req.params.id,
      next: { enabled: Boolean(enabled) },
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // 16. TEAM & PERMISSIONS (RBAC + INVITATIONS + SESSION REVOCATION)
  // =========================================================================
  router.get('/team', requirePermission('team:read'), (_req, res) => {
    const db = getDb();
    const users = db
      .prepare('SELECT id, email, name, role, permissions_json, mfa_enabled, status, last_login_at, created_at FROM admin_users ORDER BY created_at ASC')
      .all();
    const invitations = db
      .prepare('SELECT id, email, name, role, invited_by, expires_at, accepted_at, created_at FROM admin_invitations ORDER BY created_at DESC LIMIT 50')
      .all();
    res.json({
      users,
      invitations,
      roles: ROLE_LABELS,
      roleDefaults: ROLE_DEFAULT_PERMISSIONS,
      allPermissions: ALL_PERMISSIONS,
    });
  });

  router.post('/team/invite', requirePermission('team:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const { email, name, role, customPermissions } = req.body ?? {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    if (!cleanEmail.includes('@') || !cleanName || !isValidAdminRole(role)) {
      res.status(400).json({ error: 'Valid staff email, name, and role are required.' });
      return;
    }

    const token = generateSecureToken(24);
    const id = `inv_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO admin_invitations (id, email, name, role, permissions_json, token_hash, invited_by, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      cleanEmail,
      cleanName,
      role,
      Array.isArray(customPermissions) && customPermissions.length > 0
        ? JSON.stringify(customPermissions)
        : null,
      sha256Hex(token),
      req.admin!.email,
      expiresAt,
      nowIso,
    );

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'team.invited',
      entityType: 'admin_invitation',
      entityId: id,
      next: { email: cleanEmail, role },
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ id, inviteToken: token, expiresAt });
  });

  router.patch('/team/:id', requirePermission('team:write'), (req: AdminRequest, res) => {
    const db = getDb();
    if (req.params.id === req.admin!.id && req.body?.status === 'disabled') {
      res.status(400).json({ error: 'You cannot disable your own Super Admin account.' });
      return;
    }
    const existing = db
      .prepare('SELECT id, email, role, status, permissions_json FROM admin_users WHERE id = ?')
      .get(req.params.id) as Record<string, any> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }

    const nextRole = isValidAdminRole(req.body?.role) ? req.body.role : existing.role;
    const nextStatus = ['active', 'disabled'].includes(String(req.body?.status))
      ? String(req.body.status)
      : existing.status;
    const nextPerms =
      req.body?.customPermissions !== undefined
        ? Array.isArray(req.body.customPermissions) && req.body.customPermissions.length > 0
          ? JSON.stringify(req.body.customPermissions)
          : null
        : existing.permissions_json;

    const nowIso = new Date().toISOString();
    db.prepare(
      'UPDATE admin_users SET role = ?, status = ?, permissions_json = ?, updated_at = ? WHERE id = ?',
    ).run(nextRole, nextStatus, nextPerms, nowIso, existing.id);

    if (nextStatus === 'disabled') {
      db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(
        nowIso,
        existing.id,
      );
    }

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: 'team.member_updated',
      entityType: 'admin_user',
      entityId: existing.id,
      previous: { role: existing.role, status: existing.status },
      next: { role: nextRole, status: nextStatus },
      ipAddress: getClientIp(req),
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // 17. BUSINESS SETTINGS, SETUP WIZARD & PINNED MODULES
  // =========================================================================
  router.get('/settings', requirePermission('settings:read'), (_req, res) => {
    const db = getDb();
    res.json({
      businessProfile: getBusinessSetting(db, 'business_profile', {}),
      codSettings: getBusinessSetting(db, 'cod_settings', {}),
      warehouseConfig: getBusinessSetting(db, 'warehouse_config', {}),
      setupWizard: getBusinessSetting(db, 'setup_wizard', {
        completedSteps: [],
        dismissed: false,
        liveReadyApproved: false,
      }),
      pinnedModules: getBusinessSetting(db, 'pinned_modules', []),
    });
  });

  router.put('/settings/:key', requirePermission('settings:write'), (req: AdminRequest, res) => {
    const db = getDb();
    const key = req.params.key;
    if (!['business_profile', 'cod_settings', 'warehouse_config', 'setup_wizard', 'pinned_modules'].includes(key)) {
      res.status(400).json({ error: 'Unknown settings group.' });
      return;
    }
    const prev = getBusinessSetting(db, key, {});
    saveBusinessSetting(db, key, req.body);
    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.email,
      actorRole: req.admin!.role,
      action: `settings.updated:${key}`,
      entityType: 'business_settings',
      entityId: key,
      previous: prev,
      next: req.body,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  // Step 10 Guided Setup Wizard: Create Isolated Synthetic Test Order
  router.post('/setup/test-order', requirePermission('orders:write'), (req: AdminRequest, res) => {
    const db = getDb();
    try {
      const created = createAuthoritativeOrder(db, {
        customerName: 'HappiMe Test Validation',
        customerEmail: req.admin!.email,
        customerPhone: '9999999999',
        shippingAddress: {
          fullName: 'HappiMe Test Validation',
          phone: '9999999999',
          line1: 'Test Validation Address (Do Not Dispatch)',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
        },
        items: [{ kind: 'variant', id: 'calm-10', quantity: 1 }],
        paymentMethod: 'cod',
        envMode: 'test',
        actor: { id: req.admin!.id, email: req.admin!.email, role: req.admin!.role },
      });
      res.status(201).json({ order: created });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Test order failed.' });
    }
  });

  // =========================================================================
  // 18. NOTIFICATIONS CENTRE
  // =========================================================================
  router.get('/notifications', (req: AdminRequest, res) => {
    const db = getDb();
    const list = db
      .prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 60')
      .all();
    res.json({ notifications: list });
  });

  router.post('/notifications/:id/read', (req, res) => {
    const db = getDb();
    db.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      req.params.id,
    );
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', (_req, res) => {
    const db = getDb();
    db.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(
      new Date().toISOString(),
    );
    res.json({ ok: true });
  });

  // =========================================================================
  // 19. AUDIT LOGS (TAMPER-RESISTANT, APPEND-ONLY)
  // =========================================================================
  router.get('/audit-logs', requirePermission('audit:read'), (req, res) => {
    const db = getDb();
    const search = String(req.query.search || '').trim();
    const like = `%${search}%`;
    const logs = db
      .prepare(`
        SELECT * FROM audit_logs
        WHERE (? = '' OR actor_email LIKE ? OR action LIKE ? OR entity_id LIKE ?)
        ORDER BY created_at DESC
        LIMIT 200
      `)
      .all(search, like, like, like);
    res.json({ logs });
  });

  // =========================================================================
  // 20. SYSTEM HEALTH, WEBHOOK QUEUE, BACKGROUND JOBS & VERIFIED BACKUPS
  // =========================================================================
  router.get('/system-health', requirePermission('system:read'), (_req, res) => {
    const db = getDb();
    const dbPath = getDbPath();
    const dbSizeBytes = dbPath !== ':memory:' && fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    const integrations = db
      .prepare('SELECT provider, enabled, mode, status, last_tested_at, last_synced_at, webhook_health, last_error FROM integrations')
      .all();
    const webhooks = db
      .prepare('SELECT * FROM webhook_events ORDER BY received_at DESC LIMIT 40')
      .all();
    const jobs = db
      .prepare('SELECT * FROM background_jobs ORDER BY created_at DESC LIMIT 40')
      .all();
    const backups = db
      .prepare('SELECT * FROM backups ORDER BY created_at DESC LIMIT 20')
      .all();

    res.json({
      serverTime: new Date().toISOString(),
      database: {
        engine: 'SQLite (WAL)',
        status: 'connected',
        sizeBytes: dbSizeBytes,
      },
      security: {
        productionEncryptionKeyConfigured: isProductionEncryptionKeyConfigured(),
        httpsRecommended: true,
      },
      integrations,
      webhooks,
      jobs,
      backups,
    });
  });

  router.post('/system/process-jobs', requirePermission('system:read'), (_req, res) => {
    const db = getDb();
    const stats = processPendingBackgroundJobs(db);
    res.json({ ok: true, ...stats });
  });

  router.post('/system/backups', requirePermission('system:backup'), (req: AdminRequest, res) => {
    const db = getDb();
    try {
      const backup = createDatabaseBackup(
        db,
        req.admin!.email,
        String(req.body?.notes || 'Manual Super Admin backup'),
      );
      writeAuditLog(db, {
        actorId: req.admin!.id,
        actorEmail: req.admin!.email,
        actorRole: req.admin!.role,
        action: 'system.backup_created',
        entityType: 'backup',
        entityId: backup.id,
        next: { filename: backup.filename, sizeBytes: backup.sizeBytes },
        ipAddress: getClientIp(req),
      });
      createAdminNotification(db, {
        category: 'system',
        severity: 'info',
        title: 'Database Backup Verified',
        body: `Created ${backup.filename} (${Math.round(backup.sizeBytes / 1024)} KB).`,
        targetModule: 'system-health',
        minRole: 'super_admin',
      });
      res.status(201).json({ backup });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Backup failed.' });
    }
  });

  router.get('/system/backups/:filename/download', requirePermission('system:backup'), (req, res) => {
    const backupDir = process.env.HAPPIME_BACKUP_DIR?.trim()
      ? path.resolve(process.cwd(), process.env.HAPPIME_BACKUP_DIR.trim())
      : path.resolve(process.cwd(), 'data/backups');
    const safeName = path.basename(req.params.filename);
    const fullPath = path.resolve(backupDir, safeName);
    if (!fullPath.startsWith(backupDir + path.sep) || !fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'Backup file not found.' });
      return;
    }
    res.download(fullPath, safeName);
  });

  return router;
}
