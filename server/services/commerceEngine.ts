import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { generateSecureToken, sha256Hex } from '../security/crypto';
import { createAdminNotification, writeAuditLog } from './audit';
import { triggerBusinessEvent } from './automationEngine';
import { getDbPath } from '../db';

export interface VariantRow {
  variant_id: string;
  flavour_id: string;
  product_name: string;
  pack_size: number;
  pack_name: string;
  packaging_format: string;
  sku: string;
  sku_verified: number;
  barcode: string;
  price_paise: number;
  mrp_paise: number | null;
  cost_paise: number | null;
  emotional_tagline: string;
  description: string;
  net_weight_g: number | null;
  shipping_weight_g: number | null;
  dimensions_json: string;
  tax_class: string;
  visibility: string;
  publish_status: string;
  stock_available: number;
  stock_reserved: number;
  stock_sold: number;
  stock_damaged: number;
  stock_returned: number;
  low_stock_threshold: number;
  woo_product_id: string | null;
  woo_variation_id: string | null;
  image_url: string;
  updated_at: string;
}

export interface CombinationComponent {
  variantId: string;
  quantity: number;
}

export interface CombinationRow {
  id: string;
  editorial_number: string;
  name: string;
  tagline: string;
  description: string;
  components_json: string;
  calm_bites: number;
  period_bites: number;
  total_bites: number;
  sku: string;
  price_paise: number | null;
  pricing_status: string;
  availability: string;
  display_order: number;
  image_url: string;
  updated_at: string;
}

export interface OrderItemRequest {
  kind: 'variant' | 'combination';
  id: string;
  quantity: number;
}

export interface OrderAddressInput {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
}

export interface CreateOrderInput {
  customerId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: OrderAddressInput;
  billingAddress?: OrderAddressInput;
  items: OrderItemRequest[];
  couponCode?: string | null;
  paymentMethod: 'razorpay' | 'cod';
  envMode?: 'production' | 'test';
  whatsappConsent?: boolean;
  marketingConsent?: boolean;
  actor?: { id: string; email: string; role: string };
}

export function computeCombinationDerivedStock(
  components: readonly CombinationComponent[],
  variantsById: Map<string, VariantRow>,
): number {
  if (components.length === 0) return 0;
  let minSets = Number.POSITIVE_INFINITY;
  for (const comp of components) {
    const variant = variantsById.get(comp.variantId);
    if (!variant || comp.quantity <= 0) return 0;
    const possible = Math.floor(Math.max(0, variant.stock_available) / comp.quantity);
    minSets = Math.min(minSets, possible);
  }
  return Number.isFinite(minSets) ? minSets : 0;
}

export function getAllVariants(db: DatabaseSync): VariantRow[] {
  return db
    .prepare('SELECT * FROM products_variants ORDER BY flavour_id ASC, pack_size ASC')
    .all() as unknown as VariantRow[];
}

export function getAllCombinationsWithStock(db: DatabaseSync) {
  const variants = getAllVariants(db);
  const variantsById = new Map(variants.map((v) => [v.variant_id, v]));
  const rows = db
    .prepare('SELECT * FROM combinations ORDER BY display_order ASC')
    .all() as unknown as CombinationRow[];

  return rows.map((row) => {
    let components: CombinationComponent[] = [];
    try {
      components = JSON.parse(row.components_json);
    } catch {
      components = [];
    }
    const derivedAvailableStock = computeCombinationDerivedStock(
      components,
      variantsById,
    );
    const isPurchasable =
      row.pricing_status === 'configured' &&
      row.price_paise !== null &&
      row.price_paise > 0 &&
      row.availability === 'published' &&
      derivedAvailableStock > 0;
    return {
      ...row,
      components,
      derivedAvailableStock,
      isPurchasable,
    };
  });
}

export interface CouponValidationResult {
  valid: boolean;
  reason?: string;
  discountPaise: number;
  freeShipping: boolean;
  couponCode?: string;
}

export function validateAndCalculateCoupon(
  db: DatabaseSync,
  rawCode: string,
  subtotalPaise: number,
  itemIds: readonly string[],
): CouponValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, reason: 'Enter a coupon code.', discountPaise: 0, freeShipping: false };
  }

  const coupon = db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = ?')
    .get(code) as
    | {
        id: string;
        code: string;
        type: 'percentage' | 'fixed';
        value: number;
        applicable_scope: 'all' | 'products' | 'combinations';
        applicable_ids_json: string;
        min_order_paise: number;
        max_uses: number | null;
        used_count: number;
        free_shipping: number;
        starts_at: string | null;
        expires_at: string | null;
        active: number;
      }
    | undefined;

  if (!coupon || !coupon.active) {
    return { valid: false, reason: 'Coupon code is invalid or inactive.', discountPaise: 0, freeShipping: false };
  }

  const now = Date.now();
  if (coupon.starts_at && Date.parse(coupon.starts_at) > now) {
    return { valid: false, reason: 'This promotion is not active yet.', discountPaise: 0, freeShipping: false };
  }
  if (coupon.expires_at && Date.parse(coupon.expires_at) < now) {
    return { valid: false, reason: 'This coupon has expired.', discountPaise: 0, freeShipping: false };
  }
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return { valid: false, reason: 'This coupon has reached its usage limit.', discountPaise: 0, freeShipping: false };
  }
  if (subtotalPaise < coupon.min_order_paise) {
    return {
      valid: false,
      reason: `Minimum order value of ₹${Math.round(coupon.min_order_paise / 100)} required.`,
      discountPaise: 0,
      freeShipping: false,
    };
  }

  if (coupon.applicable_scope !== 'all') {
    const allowed: string[] = JSON.parse(coupon.applicable_ids_json || '[]');
    if (allowed.length > 0 && !itemIds.some((id) => allowed.includes(id))) {
      return {
        valid: false,
        reason: 'This coupon does not apply to the items in your bag.',
        discountPaise: 0,
        freeShipping: false,
      };
    }
  }

  let discountPaise = 0;
  if (coupon.type === 'percentage') {
    const pct = Math.max(0, Math.min(100, coupon.value));
    discountPaise = Math.round((subtotalPaise * pct) / 100);
  } else {
    discountPaise = Math.min(subtotalPaise, Math.max(0, Math.round(coupon.value)));
  }

  return {
    valid: true,
    discountPaise,
    freeShipping: Boolean(coupon.free_shipping),
    couponCode: coupon.code,
  };
}

export function getBusinessSetting<T>(
  db: DatabaseSync,
  key: string,
  fallback: T,
): T {
  const row = db
    .prepare('SELECT value_json FROM business_settings WHERE setting_key = ?')
    .get(key) as { value_json: string } | undefined;
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return fallback;
  }
}

export function saveBusinessSetting(
  db: DatabaseSync,
  key: string,
  value: unknown,
): void {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO business_settings (setting_key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(value), now);
}

export function createAuthoritativeOrder(
  db: DatabaseSync,
  input: CreateOrderInput,
) {
  if (!input.items || input.items.length === 0) {
    throw new Error('At least one product item is required to place an order.');
  }
  const cleanName = input.customerName.trim();
  const cleanEmail = input.customerEmail.trim().toLowerCase();
  const cleanPhone = input.customerPhone.trim();
  if (!cleanName || !cleanEmail.includes('@') || cleanPhone.length < 8) {
    throw new Error('Valid customer name, email, and phone number are required.');
  }
  if (!input.shippingAddress?.line1?.trim() || !/^\d{6}$/.test(input.shippingAddress.pincode.trim())) {
    throw new Error('Valid shipping address and 6-digit Indian pincode are required.');
  }

  const envMode = input.envMode === 'test' ? 'test' : 'production';
  const codSettings = getBusinessSetting(db, 'cod_settings', {
    enabled: true,
    minOrderPaise: 45000,
    maxOrderPaise: 500000,
    codFeePaise: 0,
    requireManualApproval: true,
    serviceablePincodesCsv: '',
    fulfilmentHoldUntilApproved: true,
  });

  if (input.paymentMethod === 'cod' && !codSettings.enabled) {
    throw new Error('Cash on Delivery is currently disabled.');
  }

  const profile = getBusinessSetting(db, 'business_profile', {
    orderPrefix: 'HM',
  });

  const nowIso = new Date().toISOString();
  const trackingToken = generateSecureToken(24);
  const trackingTokenHash = sha256Hex(trackingToken);

  // Atomic transaction to prevent overselling & concurrent double-deduction
  db.exec('BEGIN IMMEDIATE');
  try {
    const variants = getAllVariants(db);
    const variantsById = new Map(variants.map((v) => [v.variant_id, v]));
    const combos = getAllCombinationsWithStock(db);
    const combosById = new Map(combos.map((c) => [c.id, c]));

    const stockDeductions = new Map<string, number>();
    const resolvedItems: Array<{
      kind: 'variant' | 'combination';
      id: string;
      sku: string;
      name: string;
      packName: string;
      packSize: number;
      quantity: number;
      totalBites: number;
      unitPricePaise: number;
      lineTotalPaise: number;
      components?: CombinationComponent[];
    }> = [];

    let subtotalPaise = 0;

    for (const reqItem of input.items) {
      const qty = Math.floor(reqItem.quantity);
      if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
        throw new Error('Invalid item quantity requested.');
      }

      if (reqItem.kind === 'variant') {
        const variant = variantsById.get(reqItem.id);
        if (!variant || variant.publish_status !== 'published') {
          throw new Error(`Product variant ${reqItem.id} is not available.`);
        }
        const needed = (stockDeductions.get(variant.variant_id) ?? 0) + qty;
        if (variant.stock_available < needed) {
          throw new Error(
            `Insufficient stock for ${variant.product_name} (${variant.pack_size} Bites). Only ${variant.stock_available} available.`,
          );
        }
        stockDeductions.set(variant.variant_id, needed);
        const lineTotalPaise = variant.price_paise * qty;
        subtotalPaise += lineTotalPaise;
        resolvedItems.push({
          kind: 'variant',
          id: variant.variant_id,
          sku: variant.sku,
          name: variant.product_name,
          packName: variant.pack_name,
          packSize: variant.pack_size,
          quantity: qty,
          totalBites: variant.pack_size * qty,
          unitPricePaise: variant.price_paise,
          lineTotalPaise,
        });
      } else {
        const combo = combosById.get(reqItem.id);
        if (!combo || !combo.isPurchasable || combo.price_paise === null) {
          throw new Error(
            `Combination "${combo?.name ?? reqItem.id}" does not have a confirmed selling price yet.`,
          );
        }
        // Component-level stock check (NO phantom inventory!)
        for (const comp of combo.components) {
          const variant = variantsById.get(comp.variantId);
          if (!variant) {
            throw new Error(`Missing component variant ${comp.variantId} for ${combo.name}.`);
          }
          const needed = (stockDeductions.get(comp.variantId) ?? 0) + comp.quantity * qty;
          if (variant.stock_available < needed) {
            throw new Error(
              `Insufficient component stock (${variant.product_name} ${variant.pack_size} Bites) to fulfil ${combo.name}.`,
            );
          }
          stockDeductions.set(comp.variantId, needed);
        }
        const lineTotalPaise = combo.price_paise * qty;
        subtotalPaise += lineTotalPaise;
        resolvedItems.push({
          kind: 'combination',
          id: combo.id,
          sku: combo.sku,
          name: combo.name,
          packName: `Combination · ${combo.total_bites} Bites`,
          packSize: combo.total_bites,
          quantity: qty,
          totalBites: combo.total_bites * qty,
          unitPricePaise: combo.price_paise,
          lineTotalPaise,
          components: combo.components,
        });
      }
    }

    // Coupon validation
    let discountPaise = 0;
    let appliedCouponCode: string | null = null;
    if (input.couponCode && input.couponCode.trim()) {
      const couponRes = validateAndCalculateCoupon(
        db,
        input.couponCode,
        subtotalPaise,
        resolvedItems.map((i) => i.id),
      );
      if (!couponRes.valid) {
        throw new Error(couponRes.reason ?? 'Invalid coupon.');
      }
      discountPaise = couponRes.discountPaise;
      appliedCouponCode = couponRes.couponCode ?? null;
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = ?').run(
        appliedCouponCode,
      );
    }

    const codFeePaise =
      input.paymentMethod === 'cod' ? Math.max(0, codSettings.codFeePaise || 0) : 0;

    if (input.paymentMethod === 'cod') {
      if (subtotalPaise < codSettings.minOrderPaise) {
        throw new Error(
          `COD requires a minimum order of ₹${Math.round(codSettings.minOrderPaise / 100)}.`,
        );
      }
      if (codSettings.maxOrderPaise > 0 && subtotalPaise > codSettings.maxOrderPaise) {
        throw new Error(
          `COD is limited to orders up to ₹${Math.round(codSettings.maxOrderPaise / 100)}.`,
        );
      }
      const pincodeAllow = (codSettings.serviceablePincodesCsv || '')
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (
        pincodeAllow.length > 0 &&
        !pincodeAllow.includes(input.shippingAddress.pincode.trim())
      ) {
        throw new Error('Cash on Delivery is not serviceable for this pincode.');
      }
    }

    const totalPaise = Math.max(0, subtotalPaise - discountPaise + codFeePaise);

    // Upsert customer record without overwriting existing registered password
    let customerId = input.customerId ?? null;
    if (!customerId) {
      const existingCustomer = db
        .prepare('SELECT id FROM customers WHERE email = ?')
        .get(cleanEmail) as { id: string } | undefined;
      if (existingCustomer) {
        customerId = existingCustomer.id;
        db.prepare(
          'UPDATE customers SET name = ?, phone = ?, updated_at = ? WHERE id = ?',
        ).run(cleanName, cleanPhone, nowIso, customerId);
      } else {
        customerId = `cus_${crypto.randomUUID()}`;
        db.prepare(`
          INSERT INTO customers (
            id, email, phone, name, is_guest, addresses_json,
            whatsapp_consent, marketing_consent, consent_updated_at, account_status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 'active', ?, ?)
        `).run(
          customerId,
          cleanEmail,
          cleanPhone,
          cleanName,
          JSON.stringify([input.shippingAddress]),
          input.whatsappConsent ? 1 : 0,
          input.marketingConsent ? 1 : 0,
          nowIso,
          nowIso,
          nowIso,
        );
      }
    }

    const orderId = `ord_${crypto.randomUUID()}`;
    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as {
      cnt: number;
    };
    const seq = String(1001 + (countRow?.cnt ?? 0));
    const prefix = (profile.orderPrefix || 'HM').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const orderNumber = `${envMode === 'test' ? 'TEST-' : ''}${prefix}-${seq}`;

    const initialPaymentStatus =
      input.paymentMethod === 'cod'
        ? codSettings.requireManualApproval
          ? 'cod_pending_approval'
          : 'cod_approved'
        : 'pending';
    const initialOrderStatus =
      input.paymentMethod === 'cod' && !codSettings.requireManualApproval
        ? 'confirmed'
        : 'received';
    const initialFulfilmentStatus =
      initialOrderStatus === 'confirmed' ? 'awaiting_packing' : 'unfulfilled';

    const timeline = [
      {
        at: nowIso,
        event: 'order.received',
        label:
          envMode === 'test'
            ? 'Test order created (excluded from live revenue reports)'
            : 'Order received and inventory reserved',
        actor: input.actor?.email ?? cleanEmail,
      },
    ];

    db.prepare(`
      INSERT INTO orders (
        id, order_number, env_mode, customer_id, customer_name, customer_email, customer_phone,
        billing_address_json, shipping_address_json, items_json,
        subtotal_paise, discount_paise, coupon_code, shipping_paise, cod_fee_paise, tax_paise, total_paise,
        currency, payment_method, order_status, payment_status, fulfilment_status, shipment_status, return_status,
        notes_json, timeline_json, tracking_token_hash, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, 'INR', ?, ?, ?, ?, 'not_created', 'none', '[]', ?, ?, ?, ?)
    `).run(
      orderId,
      orderNumber,
      envMode,
      customerId,
      cleanName,
      cleanEmail,
      cleanPhone,
      JSON.stringify(input.billingAddress ?? input.shippingAddress),
      JSON.stringify(input.shippingAddress),
      JSON.stringify(resolvedItems),
      subtotalPaise,
      discountPaise,
      appliedCouponCode,
      codFeePaise,
      totalPaise,
      input.paymentMethod,
      initialOrderStatus,
      initialPaymentStatus,
      initialFulfilmentStatus,
      JSON.stringify(timeline),
      trackingTokenHash,
      nowIso,
      nowIso,
    );

    // Reserve variant/component stock atomically
    const lowStockAlerts: Array<{ variantId: string; name: string; remaining: number }> = [];
    for (const [variantId, qty] of stockDeductions.entries()) {
      db.prepare(`
        UPDATE products_variants
        SET stock_available = stock_available - ?, stock_reserved = stock_reserved + ?, updated_at = ?
        WHERE variant_id = ?
      `).run(qty, qty, nowIso, variantId);

      db.prepare(`
        INSERT INTO inventory_movements (
          id, variant_id, delta_available, delta_reserved, reason, reference_type, reference_id, actor_id, created_at
        ) VALUES (?, ?, ?, ?, 'Order stock reservation', 'order', ?, ?, ?)
      `).run(
        `mov_${crypto.randomUUID()}`,
        variantId,
        -qty,
        qty,
        orderNumber,
        input.actor?.id ?? customerId,
        nowIso,
      );

      const updated = db
        .prepare(
          'SELECT product_name, pack_size, stock_available, low_stock_threshold FROM products_variants WHERE variant_id = ?',
        )
        .get(variantId) as {
        product_name: string;
        pack_size: number;
        stock_available: number;
        low_stock_threshold: number;
      };
      if (updated.stock_available <= updated.low_stock_threshold) {
        lowStockAlerts.push({
          variantId,
          name: `${updated.product_name} (${updated.pack_size} Bites)`,
          remaining: updated.stock_available,
        });
      }
    }

    // Create linked payment record (strictly unpaid/pending until verified!)
    const paymentId = `pay_${crypto.randomUUID()}`;
    db.prepare(`
      INSERT INTO payments (
        id, order_id, order_number, provider, amount_paise, currency, method,
        auth_status, capture_status, reconciliation_status, env_mode, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'INR', ?, ?, ?, 'pending', ?, ?, ?)
    `).run(
      paymentId,
      orderId,
      orderNumber,
      input.paymentMethod === 'cod' ? 'cod' : 'razorpay',
      totalPaise,
      input.paymentMethod === 'cod' ? 'cod' : 'online_pending',
      input.paymentMethod === 'cod' ? 'cod_pending' : 'pending',
      input.paymentMethod === 'cod' ? 'cod_uncollected' : 'unpaid',
      envMode,
      nowIso,
      nowIso,
    );

    db.exec('COMMIT');

    // Post-commit notifications, audit logs, and automations
    writeAuditLog(db, {
      actorId: input.actor?.id ?? customerId,
      actorEmail: input.actor?.email ?? cleanEmail,
      actorRole: input.actor?.role ?? 'customer',
      action: 'order.created',
      entityType: 'order',
      entityId: orderNumber,
      next: {
        orderNumber,
        envMode,
        totalPaise,
        paymentMethod: input.paymentMethod,
        itemCount: resolvedItems.length,
      },
    });

    createAdminNotification(db, {
      category: 'orders',
      severity: 'info',
      title: `New ${envMode === 'test' ? 'Test ' : ''}Order ${orderNumber}`,
      body: `${cleanName} placed a ${input.paymentMethod.toUpperCase()} order for ₹${(totalPaise / 100).toLocaleString('en-IN')}.`,
      targetModule: 'orders',
      targetId: orderId,
      minRole: 'operations_manager',
    });

    for (const alert of lowStockAlerts) {
      triggerBusinessEvent(db, 'inventory.low_stock', alert.variantId, {
        belowThreshold: true,
        variantId: alert.variantId,
        name: alert.name,
        remaining: alert.remaining,
      });
    }

    triggerBusinessEvent(db, 'order.received', orderNumber, {
      orderId,
      orderNumber,
      customerPhone: cleanPhone,
      totalPaise,
      paymentMethod: input.paymentMethod,
    });

    return {
      orderId,
      orderNumber,
      paymentId,
      totalPaise,
      subtotalPaise,
      discountPaise,
      codFeePaise,
      paymentMethod: input.paymentMethod,
      orderStatus: initialOrderStatus,
      paymentStatus: initialPaymentStatus,
      trackingToken,
      envMode,
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Already rolled back
    }
    throw err;
  }
}

export function createDatabaseBackup(
  db: DatabaseSync,
  actorEmail: string,
  notes = 'Manual Super Admin backup',
) {
  const sourcePath = getDbPath();
  if (sourcePath === ':memory:') {
    throw new Error('Cannot create file backup of an in-memory test database.');
  }
  const backupDir = process.env.HAPPIME_BACKUP_DIR?.trim()
    ? path.resolve(process.cwd(), process.env.HAPPIME_BACKUP_DIR.trim())
    : path.resolve(process.cwd(), 'data/backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `happime-backup-${stamp}.sqlite`;
  const targetPath = path.resolve(backupDir, filename);

  // Path confinement check
  if (!targetPath.startsWith(backupDir + path.sep)) {
    throw new Error('Invalid backup destination path.');
  }

  // Flush WAL checkpoint before snapshot copy
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  fs.copyFileSync(sourcePath, targetPath);

  const fileBuf = fs.readFileSync(targetPath);
  const checksum = crypto.createHash('sha256').update(fileBuf).digest('hex');
  const id = `bak_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO backups (id, filename, size_bytes, checksum_sha256, status, notes, created_by, created_at)
    VALUES (?, ?, ?, ?, 'verified', ?, ?, ?)
  `).run(id, filename, fileBuf.byteLength, checksum, notes, actorEmail, now);

  return {
    id,
    filename,
    sizeBytes: fileBuf.byteLength,
    checksumSha256: checksum,
    status: 'verified',
    createdAt: now,
  };
}
