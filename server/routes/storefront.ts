import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { getDb } from '../db';
import {
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../security/crypto';
import {
  createAuthoritativeOrder,
  getAllCombinationsWithStock,
  getAllVariants,
  getBusinessSetting,
  validateAndCalculateCoupon,
} from '../services/commerceEngine';
import {
  loadIntegration,
  RazorpayAdapter,
  ShiprocketAdapter,
  verifyRazorpayPaymentSignature,
} from '../integrations/adapters';
import { writeAuditLog } from '../services/audit';
import { triggerBusinessEvent } from '../services/automationEngine';

interface CustomerRequest extends Request {
  customer?: {
    id: string;
    email: string;
    name: string;
    phone: string;
  };
}

function optionalCustomerAuth(
  req: CustomerRequest,
  _res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = header.slice(7).trim();
  if (!token) {
    next();
    return;
  }
  const db = getDb();
  const row = db
    .prepare(`
      SELECT c.id, c.email, c.name, c.phone, c.account_status, s.expires_at, s.revoked_at
      FROM customer_sessions s
      JOIN customers c ON c.id = s.customer_id
      WHERE s.token_hash = ?
    `)
    .get(sha256Hex(token)) as
    | {
        id: string;
        email: string;
        name: string;
        phone: string;
        account_status: string;
        expires_at: string;
        revoked_at: string | null;
      }
    | undefined;

  if (
    row &&
    !row.revoked_at &&
    row.account_status === 'active' &&
    Date.parse(row.expires_at) > Date.now()
  ) {
    req.customer = {
      id: row.id,
      email: row.email,
      name: row.name,
      phone: row.phone,
    };
  }
  next();
}

function requireCustomerAuth(
  req: CustomerRequest,
  res: Response,
  next: NextFunction,
): void {
  optionalCustomerAuth(req, res, () => {
    if (!req.customer) {
      res.status(401).json({ error: 'Customer sign-in required.' });
      return;
    }
    next();
  });
}

export function createStorefrontRouter(): Router {
  const router = Router();

  // Live storefront catalog, combinations, published CMS, and honest payment capabilities
  router.get('/bootstrap', (_req, res) => {
    const db = getDb();
    const variants = getAllVariants(db)
      .filter((v) => v.publish_status === 'published' && v.visibility === 'visible')
      .map((v) => ({
        variantId: v.variant_id,
        flavourId: v.flavour_id,
        productName: v.product_name,
        packSize: v.pack_size,
        packName: v.pack_name,
        packagingFormat: v.packaging_format,
        sku: v.sku,
        pricePaise: v.price_paise,
        mrpPaise: v.mrp_paise,
        emotionalTagline: v.emotional_tagline,
        description: v.description,
        inStock: v.stock_available > 0,
        stockAvailable: v.stock_available,
        imageUrl: v.image_url,
      }));

    const combinations = getAllCombinationsWithStock(db).map((c) => ({
      id: c.id,
      editorialNumber: c.editorial_number,
      name: c.name,
      tagline: c.tagline,
      description: c.description,
      calmBites: c.calm_bites,
      periodBites: c.period_bites,
      totalBites: c.total_bites,
      sku: c.sku,
      pricePaise: c.price_paise,
      pricingStatus: c.pricing_status,
      isPurchasable: c.isPurchasable,
      derivedAvailableStock: c.derivedAvailableStock,
    }));

    const cmsRows = db
      .prepare('SELECT content_key, published_value FROM cms_content')
      .all() as Array<{ content_key: string; published_value: string }>;
    const cms: Record<string, string> = {};
    for (const r of cmsRows) {
      cms[r.content_key] = r.published_value;
    }

    const wooRec = loadIntegration(db, 'woocommerce');
    const razorpayRec = loadIntegration(db, 'razorpay');
    const shiprocketRec = loadIntegration(db, 'shiprocket');
    const whatsappRec = loadIntegration(db, 'whatsapp');
    const razorpayAdapter = new RazorpayAdapter(razorpayRec);
    const codSettings = getBusinessSetting(db, 'cod_settings', {
      enabled: true,
      minOrderPaise: 45000,
      maxOrderPaise: 500000,
      codFeePaise: 0,
    });
    const profile = getBusinessSetting(db, 'business_profile', {
      businessName: 'HappiMe',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      supportEmail: '',
      supportPhone: '',
      fssaiLicense: '',
      gstin: '',
      liveOperationsEnabled: false,
    });

    const woocommerceConnected = wooRec.enabled && wooRec.status === 'connected';

    res.json({
      variants,
      combinations,
      cms,
      commerce: {
        currency: 'INR',
        catalogSource: woocommerceConnected ? 'woocommerce_live' : 'local_catalogue',
        woocommerceConnected,
        shiprocketConnected: shiprocketRec.enabled && shiprocketRec.status === 'connected',
        whatsappConnected: whatsappRec.enabled && whatsappRec.status === 'connected',
        liveOperationsEnabled: Boolean(profile.liveOperationsEnabled),
        razorpayEnabled:
          razorpayRec.enabled &&
          razorpayRec.status === 'connected' &&
          razorpayAdapter.isConfigured(),
        razorpayMode: razorpayRec.mode,
        razorpayKeyId:
          razorpayRec.enabled && razorpayRec.status === 'connected'
            ? razorpayAdapter.getPublicKeyId()
            : null,
        codEnabled: Boolean(codSettings.enabled),
        codMinOrderPaise: codSettings.minOrderPaise,
        codMaxOrderPaise: codSettings.maxOrderPaise,
        codFeePaise: codSettings.codFeePaise,
      },
      business: {
        businessName: profile.businessName,
        supportEmail: profile.supportEmail,
        supportPhone: profile.supportPhone,
        fssaiLicense: profile.fssaiLicense,
      },
    });
  });

  router.post('/coupons/validate', (req, res) => {
    const db = getDb();
    const { code, subtotalPaise, itemIds } = req.body ?? {};
    const result = validateAndCalculateCoupon(
      db,
      String(code || ''),
      Number(subtotalPaise || 0),
      Array.isArray(itemIds) ? itemIds.map(String) : [],
    );
    res.json(result);
  });

  router.post('/serviceability', async (req, res) => {
    const db = getDb();
    const pincode = String(req.body?.pincode || '').trim();
    const cod = Boolean(req.body?.cod);
    if (!/^\d{6}$/.test(pincode)) {
      res.status(400).json({ error: 'Enter a valid 6-digit Indian pincode.' });
      return;
    }

    const shiprocketRec = loadIntegration(db, 'shiprocket');
    const warehouse = getBusinessSetting(db, 'warehouse_config', { pincode: '' });
    if (
      shiprocketRec.enabled &&
      shiprocketRec.status === 'connected' &&
      /^\d{6}$/.test(warehouse.pincode || '')
    ) {
      try {
        const adapter = new ShiprocketAdapter(shiprocketRec);
        const couriers = await adapter.checkServiceability({
          pickupPincode: warehouse.pincode,
          deliveryPincode: pincode,
          weightKg: Number(req.body?.weightKg || 0.5),
          cod,
        });
        res.json({
          source: 'shiprocket',
          serviceable: couriers.length > 0,
          couriers: couriers.slice(0, 5).map((c) => ({
            courierId: c.courier_company_id,
            name: c.courier_name,
            rateInr: c.rate,
            estimatedDelivery: c.etd,
          })),
        });
        return;
      } catch (err) {
        res.status(502).json({
          error:
            err instanceof Error
              ? err.message
              : 'Shiprocket serviceability check failed.',
        });
        return;
      }
    }

    const codSettings = getBusinessSetting(db, 'cod_settings', {
      enabled: true,
      serviceablePincodesCsv: '',
    });
    const list = (codSettings.serviceablePincodesCsv || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const serviceable = list.length === 0 || list.includes(pincode);
    res.json({
      source: 'local_policy',
      serviceable,
      message: serviceable
        ? 'Pincode accepted. Live courier estimates activate once Shiprocket is connected.'
        : 'This pincode is currently outside configured COD serviceability.',
      couriers: [],
    });
  });

  // Authoritative order placement (Guest or Authenticated Customer)
  router.post('/orders', optionalCustomerAuth, async (req: CustomerRequest, res) => {
    const db = getDb();
    try {
      const paymentMethod = req.body?.paymentMethod === 'razorpay' ? 'razorpay' : 'cod';
      const razorpayRec = loadIntegration(db, 'razorpay');
      const razorpayAdapter = new RazorpayAdapter(razorpayRec);

      if (
        paymentMethod === 'razorpay' &&
        (!razorpayRec.enabled || !razorpayAdapter.isConfigured())
      ) {
        res.status(400).json({
          error:
            'Online payment via Razorpay is not yet configured by the store owner. Please choose Cash on Delivery or check back soon.',
        });
        return;
      }

      const created = createAuthoritativeOrder(db, {
        customerId: req.customer?.id ?? null,
        customerName: String(req.body?.customerName || req.customer?.name || ''),
        customerEmail: String(req.body?.customerEmail || req.customer?.email || ''),
        customerPhone: String(req.body?.customerPhone || req.customer?.phone || ''),
        shippingAddress: req.body?.shippingAddress,
        billingAddress: req.body?.billingAddress,
        items: req.body?.items,
        couponCode: req.body?.couponCode ?? null,
        paymentMethod,
        envMode: razorpayRec.mode === 'test' && paymentMethod === 'razorpay' ? 'test' : 'production',
        whatsappConsent: Boolean(req.body?.whatsappConsent),
        marketingConsent: Boolean(req.body?.marketingConsent),
      });

      let razorpayOrder: { id: string; keyId: string; amount: number; currency: string } | null =
        null;

      if (paymentMethod === 'razorpay') {
        const rp = await razorpayAdapter.createOrder({
          amountPaise: created.totalPaise,
          receipt: created.orderNumber,
          notes: { orderNumber: created.orderNumber },
        });
        db.prepare(
          'UPDATE payments SET provider_order_id = ?, updated_at = ? WHERE id = ?',
        ).run(rp.id, new Date().toISOString(), created.paymentId);
        razorpayOrder = {
          id: rp.id,
          keyId: razorpayAdapter.getPublicKeyId(),
          amount: rp.amount,
          currency: rp.currency,
        };
      }

      res.status(201).json({
        order: created,
        razorpayOrder,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to place order.',
      });
    }
  });

  // Server-side Razorpay signature + API verification (NEVER trusts browser callback alone!)
  router.post('/payments/razorpay/verify', async (req, res) => {
    const db = getDb();
    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body ?? {};
    const razorpayRec = loadIntegration(db, 'razorpay');
    const adapter = new RazorpayAdapter(razorpayRec);
    if (!adapter.isConfigured()) {
      res.status(400).json({ error: 'Razorpay is not configured.' });
      return;
    }

    const sigValid = verifyRazorpayPaymentSignature(
      String(razorpay_order_id || ''),
      String(razorpay_payment_id || ''),
      String(razorpay_signature || ''),
      adapter.getKeySecret(),
    );
    if (!sigValid) {
      res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
      return;
    }

    const order = db
      .prepare('SELECT * FROM orders WHERE order_number = ?')
      .get(String(orderNumber || '')) as
      | { id: string; order_number: string; total_paise: number; timeline_json: string; customer_phone: string }
      | undefined;
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    try {
      const rpPayment = await adapter.fetchPayment(String(razorpay_payment_id));
      if (
        rpPayment.order_id !== razorpay_order_id ||
        rpPayment.amount !== order.total_paise ||
        rpPayment.currency !== 'INR' ||
        (rpPayment.status !== 'captured' && !rpPayment.captured)
      ) {
        res.status(400).json({
          error: 'Payment verification mismatch (amount, order, or capture status).',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const timeline = JSON.parse(order.timeline_json || '[]') as Array<Record<string, unknown>>;
      timeline.push({
        at: nowIso,
        event: 'payment.captured',
        label: `Razorpay payment ${rpPayment.id} verified & captured (${rpPayment.method})`,
        actor: 'razorpay_verified',
      });

      db.prepare(`
        UPDATE payments
        SET provider_payment_id = ?, method = ?, auth_status = 'authorized',
            capture_status = 'captured', reconciliation_status = 'matched', updated_at = ?
        WHERE order_id = ?
      `).run(rpPayment.id, rpPayment.method || 'online', nowIso, order.id);

      db.prepare(`
        UPDATE orders
        SET payment_status = 'captured', order_status = 'confirmed',
            fulfilment_status = 'awaiting_packing', timeline_json = ?, updated_at = ?
        WHERE id = ?
      `).run(JSON.stringify(timeline), nowIso, order.id);

      triggerBusinessEvent(db, 'payment.captured', order.order_number, {
        orderId: order.id,
        orderNumber: order.order_number,
        stockReserved: true,
        eligibleForFulfilment: true,
        customerPhone: order.customer_phone,
      });

      res.json({ verified: true, orderNumber: order.order_number, paymentId: rpPayment.id });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to verify payment with Razorpay.',
      });
    }
  });

  // Protected non-enumerable Order Tracking (requires Order Number + matching Email/Phone or Tracking Token)
  router.post('/orders/track', optionalCustomerAuth, (req: CustomerRequest, res) => {
    const db = getDb();
    const orderNumber = String(req.body?.orderNumber || '').trim().toUpperCase();
    const contact = String(req.body?.contact || '').trim().toLowerCase();
    const trackingToken = String(req.body?.trackingToken || '').trim();

    if (!orderNumber) {
      res.status(400).json({ error: 'Order number is required.' });
      return;
    }

    const order = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?')
      .get(orderNumber) as
      | {
          id: string;
          order_number: string;
          customer_id: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          items_json: string;
          total_paise: number;
          payment_method: string;
          order_status: string;
          payment_status: string;
          fulfilment_status: string;
          shipment_status: string;
          return_status: string;
          timeline_json: string;
          tracking_token_hash: string;
          created_at: string;
        }
      | undefined;

    if (!order) {
      res.status(404).json({ error: 'Order not found or verification details did not match.' });
      return;
    }

    const ownerMatch = Boolean(req.customer && order.customer_id === req.customer.id);
    const tokenMatch = Boolean(
      trackingToken && sha256Hex(trackingToken) === order.tracking_token_hash,
    );
    const emailMatch = Boolean(contact && contact === order.customer_email.toLowerCase());
    const phoneDigits = contact.replace(/[^\d]/g, '');
    const orderPhoneDigits = order.customer_phone.replace(/[^\d]/g, '');
    const phoneMatch = Boolean(
      phoneDigits.length >= 8 && orderPhoneDigits.endsWith(phoneDigits.slice(-10)),
    );

    if (!ownerMatch && !tokenMatch && !emailMatch && !phoneMatch) {
      res.status(404).json({ error: 'Order not found or verification details did not match.' });
      return;
    }

    const shipment = db
      .prepare(
        'SELECT courier_name, awb_number, status, tracking_url, tracking_events_json, updated_at FROM shipments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1',
      )
      .get(order.id) as
      | {
          courier_name: string | null;
          awb_number: string | null;
          status: string;
          tracking_url: string | null;
          tracking_events_json: string;
          updated_at: string;
        }
      | undefined;

    res.json({
      orderNumber: order.order_number,
      createdAt: order.created_at,
      totalPaise: order.total_paise,
      paymentMethod: order.payment_method,
      orderStatus: order.order_status,
      paymentStatus: order.payment_status,
      fulfilmentStatus: order.fulfilment_status,
      shipmentStatus: order.shipment_status,
      returnStatus: order.return_status,
      items: JSON.parse(order.items_json || '[]'),
      timeline: JSON.parse(order.timeline_json || '[]'),
      shipment: shipment
        ? {
            courierName: shipment.courier_name,
            awbNumber: shipment.awb_number,
            status: shipment.status,
            trackingUrl: shipment.tracking_url,
            events: JSON.parse(shipment.tracking_events_json || '[]'),
          }
        : null,
    });
  });

  // Separate Customer Authentication (Strictly Isolated from Admin Auth!)
  router.post('/customer/register', (req, res) => {
    const db = getDb();
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');

    if (name.length < 2 || !email.includes('@') || password.length < 8) {
      res.status(400).json({
        error: 'Name, valid email, and password (minimum 8 characters) are required.',
      });
      return;
    }

    const existing = db
      .prepare('SELECT id, is_guest, password_hash FROM customers WHERE email = ?')
      .get(email) as
      | { id: string; is_guest: number; password_hash: string | null }
      | undefined;

    const nowIso = new Date().toISOString();
    let customerId: string;
    if (existing && !existing.is_guest && existing.password_hash) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    } else if (existing) {
      customerId = existing.id;
      db.prepare(
        'UPDATE customers SET name = ?, phone = ?, password_hash = ?, is_guest = 0, updated_at = ? WHERE id = ?',
      ).run(name, phone, hashPassword(password), nowIso, customerId);
    } else {
      customerId = `cus_${crypto.randomUUID()}`;
      db.prepare(`
        INSERT INTO customers (id, email, phone, name, password_hash, is_guest, account_status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 0, 'active', ?, ?)
      `).run(customerId, email, phone, name, hashPassword(password), nowIso, nowIso);
    }

    const token = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO customer_sessions (id, customer_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(`cses_${crypto.randomUUID()}`, customerId, sha256Hex(token), expiresAt, nowIso);

    res.status(201).json({
      token,
      customer: { id: customerId, name, email, phone },
    });
  });

  router.post('/customer/login', (req, res) => {
    const db = getDb();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const customer = db
      .prepare('SELECT * FROM customers WHERE email = ? AND is_guest = 0')
      .get(email) as
      | {
          id: string;
          email: string;
          name: string;
          phone: string;
          password_hash: string | null;
          account_status: string;
        }
      | undefined;

    if (
      !customer ||
      !customer.password_hash ||
      customer.account_status !== 'active' ||
      !verifyPassword(password, customer.password_hash)
    ) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = generateSecureToken(32);
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO customer_sessions (id, customer_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(`cses_${crypto.randomUUID()}`, customer.id, sha256Hex(token), expiresAt, nowIso);

    res.json({
      token,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
      },
    });
  });

  router.get('/customer/me', requireCustomerAuth, (req: CustomerRequest, res) => {
    const db = getDb();
    const row = db
      .prepare(
        'SELECT id, email, phone, name, addresses_json, whatsapp_consent, marketing_consent, created_at FROM customers WHERE id = ?',
      )
      .get(req.customer!.id) as Record<string, unknown>;
    res.json({
      customer: {
        ...row,
        addresses: JSON.parse(String(row.addresses_json || '[]')),
      },
    });
  });

  router.get('/customer/orders', requireCustomerAuth, (req: CustomerRequest, res) => {
    const db = getDb();
    // Strictly scoped to req.customer.id (never trusts client-provided customerId!)
    const rows = db
      .prepare(`
        SELECT order_number, items_json, total_paise, payment_method,
               order_status, payment_status, fulfilment_status, shipment_status, created_at
        FROM orders
        WHERE customer_id = ?
        ORDER BY created_at DESC
      `)
      .all(req.customer!.id) as Array<Record<string, unknown>>;

    res.json({
      orders: rows.map((r) => ({
        ...r,
        items: JSON.parse(String(r.items_json || '[]')),
      })),
    });
  });

  router.patch('/customer/preferences', requireCustomerAuth, (req: CustomerRequest, res) => {
    const db = getDb();
    const nowIso = new Date().toISOString();
    const whatsappConsent = req.body?.whatsappConsent ? 1 : 0;
    const marketingConsent = req.body?.marketingConsent ? 1 : 0;
    db.prepare(`
      UPDATE customers
      SET whatsapp_consent = ?, marketing_consent = ?, consent_updated_at = ?, updated_at = ?
      WHERE id = ?
    `).run(whatsappConsent, marketingConsent, nowIso, nowIso, req.customer!.id);

    writeAuditLog(db, {
      actorId: req.customer!.id,
      actorEmail: req.customer!.email,
      actorRole: 'customer',
      action: 'customer.consent_updated',
      entityType: 'customer',
      entityId: req.customer!.id,
      next: { whatsappConsent: Boolean(whatsappConsent), marketingConsent: Boolean(marketingConsent) },
    });

    res.json({ ok: true });
  });

  return router;
}
