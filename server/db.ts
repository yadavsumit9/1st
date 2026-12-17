import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './security/crypto';

let dbInstance: DatabaseSync | null = null;
let activeDbPath = '';

export function getDbPath(): string {
  if (activeDbPath) return activeDbPath;
  const configured = process.env.HAPPIME_DB_PATH?.trim();
  return configured
    ? path.resolve(process.cwd(), configured)
    : path.resolve(process.cwd(), 'data/happime-commerce.sqlite');
}

export function getDb(customPath?: string): DatabaseSync {
  if (dbInstance && (!customPath || customPath === activeDbPath)) {
    return dbInstance;
  }

  const targetPath = customPath ?? getDbPath();
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA synchronous = NORMAL;');
  }

  runMigrations(db);
  seedOfficialHappiMeDefaults(db);
  provisionInitialSuperAdminIfConfigured(db);

  dbInstance = db;
  activeDbPath = targetPath;
  return db;
}

export function closeDbForTests(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // Ignore close errors
    }
  }
  dbInstance = null;
  activeDbPath = '';
}

function runMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const applied = new Set<number>(
    (
      db.prepare('SELECT version FROM schema_migrations').all() as Array<{
        version: number;
      }>
    ).map((r) => r.version),
  );

  if (!applied.has(1)) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        permissions_json TEXT,
        mfa_enabled INTEGER NOT NULL DEFAULT 0,
        mfa_secret_enc TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        last_login_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        device_label TEXT NOT NULL,
        ip_address TEXT NOT NULL,
        user_agent TEXT NOT NULL,
        trusted INTEGER NOT NULL DEFAULT 0,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(user_id);

      CREATE TABLE IF NOT EXISTS admin_invitations (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        permissions_json TEXT,
        token_hash TEXT NOT NULL UNIQUE,
        invited_by TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        accepted_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id TEXT PRIMARY KEY,
        actor_type TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS login_rate_limits (
        rate_key TEXT PRIMARY KEY,
        attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        phone TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        password_hash TEXT,
        is_guest INTEGER NOT NULL DEFAULT 1,
        addresses_json TEXT NOT NULL DEFAULT '[]',
        whatsapp_consent INTEGER NOT NULL DEFAULT 0,
        marketing_consent INTEGER NOT NULL DEFAULT 0,
        consent_updated_at TEXT,
        account_status TEXT NOT NULL DEFAULT 'active',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

      CREATE TABLE IF NOT EXISTS customer_sessions (
        id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS products_variants (
        variant_id TEXT PRIMARY KEY,
        flavour_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        pack_size INTEGER NOT NULL,
        pack_name TEXT NOT NULL,
        packaging_format TEXT NOT NULL,
        sku TEXT NOT NULL UNIQUE,
        sku_verified INTEGER NOT NULL DEFAULT 0,
        barcode TEXT NOT NULL DEFAULT '',
        price_paise INTEGER NOT NULL,
        mrp_paise INTEGER,
        cost_paise INTEGER,
        emotional_tagline TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        net_weight_g INTEGER,
        shipping_weight_g INTEGER,
        dimensions_json TEXT NOT NULL DEFAULT '{"lengthCm":null,"widthCm":null,"heightCm":null}',
        tax_class TEXT NOT NULL DEFAULT 'standard',
        visibility TEXT NOT NULL DEFAULT 'visible',
        publish_status TEXT NOT NULL DEFAULT 'published',
        stock_available INTEGER NOT NULL DEFAULT 0,
        stock_reserved INTEGER NOT NULL DEFAULT 0,
        stock_sold INTEGER NOT NULL DEFAULT 0,
        stock_damaged INTEGER NOT NULL DEFAULT 0,
        stock_returned INTEGER NOT NULL DEFAULT 0,
        low_stock_threshold INTEGER NOT NULL DEFAULT 15,
        woo_product_id TEXT,
        woo_variation_id TEXT,
        image_url TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS inventory_batches (
        id TEXT PRIMARY KEY,
        variant_id TEXT NOT NULL,
        batch_code TEXT NOT NULL,
        quantity_available INTEGER NOT NULL DEFAULT 0,
        manufactured_at TEXT,
        expires_at TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (variant_id) REFERENCES products_variants(variant_id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_batches_variant ON inventory_batches(variant_id);

      CREATE TABLE IF NOT EXISTS inventory_movements (
        id TEXT PRIMARY KEY,
        variant_id TEXT NOT NULL,
        delta_available INTEGER NOT NULL DEFAULT 0,
        delta_reserved INTEGER NOT NULL DEFAULT 0,
        delta_sold INTEGER NOT NULL DEFAULT 0,
        delta_damaged INTEGER NOT NULL DEFAULT 0,
        delta_returned INTEGER NOT NULL DEFAULT 0,
        reason TEXT NOT NULL,
        reference_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (variant_id) REFERENCES products_variants(variant_id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS combinations (
        id TEXT PRIMARY KEY,
        editorial_number TEXT NOT NULL,
        name TEXT NOT NULL,
        tagline TEXT NOT NULL,
        description TEXT NOT NULL,
        components_json TEXT NOT NULL,
        calm_bites INTEGER NOT NULL,
        period_bites INTEGER NOT NULL,
        total_bites INTEGER NOT NULL,
        sku TEXT NOT NULL UNIQUE,
        price_paise INTEGER,
        pricing_status TEXT NOT NULL DEFAULT 'unconfigured',
        availability TEXT NOT NULL DEFAULT 'draft',
        display_order INTEGER NOT NULL DEFAULT 0,
        image_url TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS coupons (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL,
        value INTEGER NOT NULL,
        applicable_scope TEXT NOT NULL DEFAULT 'all',
        applicable_ids_json TEXT NOT NULL DEFAULT '[]',
        min_order_paise INTEGER NOT NULL DEFAULT 0,
        max_uses INTEGER,
        used_count INTEGER NOT NULL DEFAULT 0,
        free_shipping INTEGER NOT NULL DEFAULT 0,
        starts_at TEXT,
        expires_at TEXT,
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        order_number TEXT NOT NULL UNIQUE,
        env_mode TEXT NOT NULL DEFAULT 'production',
        customer_id TEXT,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        billing_address_json TEXT NOT NULL,
        shipping_address_json TEXT NOT NULL,
        items_json TEXT NOT NULL,
        subtotal_paise INTEGER NOT NULL,
        discount_paise INTEGER NOT NULL DEFAULT 0,
        coupon_code TEXT,
        shipping_paise INTEGER NOT NULL DEFAULT 0,
        cod_fee_paise INTEGER NOT NULL DEFAULT 0,
        tax_paise INTEGER NOT NULL DEFAULT 0,
        total_paise INTEGER NOT NULL,
        currency TEXT NOT NULL DEFAULT 'INR',
        payment_method TEXT NOT NULL,
        order_status TEXT NOT NULL,
        payment_status TEXT NOT NULL,
        fulfilment_status TEXT NOT NULL,
        shipment_status TEXT NOT NULL,
        return_status TEXT NOT NULL DEFAULT 'none',
        woo_order_id TEXT,
        notes_json TEXT NOT NULL DEFAULT '[]',
        timeline_json TEXT NOT NULL DEFAULT '[]',
        tracking_token_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
      CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        order_number TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_order_id TEXT,
        provider_payment_id TEXT,
        amount_paise INTEGER NOT NULL,
        refunded_paise INTEGER NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'INR',
        method TEXT NOT NULL DEFAULT 'unknown',
        auth_status TEXT NOT NULL DEFAULT 'pending',
        capture_status TEXT NOT NULL DEFAULT 'unpaid',
        reconciliation_status TEXT NOT NULL DEFAULT 'pending',
        settlement_ref TEXT,
        env_mode TEXT NOT NULL DEFAULT 'production',
        raw_meta_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

      CREATE TABLE IF NOT EXISTS refunds (
        id TEXT PRIMARY KEY,
        payment_id TEXT NOT NULL,
        order_id TEXT NOT NULL,
        order_number TEXT NOT NULL,
        provider_refund_id TEXT,
        amount_paise INTEGER NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL,
        initiated_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS shipments (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        order_number TEXT NOT NULL,
        woo_order_id TEXT,
        shiprocket_order_id TEXT,
        shiprocket_shipment_id TEXT,
        awb_number TEXT,
        courier_name TEXT,
        courier_id TEXT,
        weight_g INTEGER,
        dimensions_json TEXT NOT NULL DEFAULT '{}',
        shipping_cost_paise INTEGER,
        cod_amount_paise INTEGER NOT NULL DEFAULT 0,
        pickup_location TEXT NOT NULL DEFAULT 'Primary',
        status TEXT NOT NULL,
        label_url TEXT,
        manifest_url TEXT,
        tracking_url TEXT,
        tracking_events_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
      CREATE INDEX IF NOT EXISTS idx_shipments_awb ON shipments(awb_number);

      CREATE TABLE IF NOT EXISTS returns_rto (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        order_number TEXT NOT NULL,
        shipment_id TEXT,
        type TEXT NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL,
        inspection_status TEXT NOT NULL DEFAULT 'pending',
        disposition TEXT NOT NULL DEFAULT 'pending',
        refund_eligible INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS integrations (
        provider TEXT PRIMARY KEY,
        enabled INTEGER NOT NULL DEFAULT 0,
        mode TEXT NOT NULL DEFAULT 'test',
        status TEXT NOT NULL DEFAULT 'not_configured',
        config_json TEXT NOT NULL DEFAULT '{}',
        secrets_enc TEXT,
        last_tested_at TEXT,
        last_synced_at TEXT,
        webhook_health TEXT NOT NULL DEFAULT 'unverified',
        last_error TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS whatsapp_templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'en',
        body_text TEXT NOT NULL,
        variables_json TEXT NOT NULL DEFAULT '[]',
        approval_status TEXT NOT NULL DEFAULT 'draft',
        meta_template_id TEXT,
        automation_event TEXT,
        enabled INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS whatsapp_conversations (
        id TEXT PRIMARY KEY,
        customer_id TEXT,
        phone TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL,
        linked_order_number TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        assigned_to TEXT,
        unread_count INTEGER NOT NULL DEFAULT 0,
        last_message_at TEXT NOT NULL,
        last_customer_message_at TEXT,
        internal_notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS whatsapp_messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        direction TEXT NOT NULL,
        message_type TEXT NOT NULL,
        template_name TEXT,
        body TEXT NOT NULL,
        media_url TEXT,
        provider_message_id TEXT,
        delivery_status TEXT NOT NULL DEFAULT 'pending',
        actor_id TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (conversation_id) REFERENCES whatsapp_conversations(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS whatsapp_suppression (
        phone TEXT PRIMARY KEY,
        reason TEXT NOT NULL,
        opted_out_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS automation_rules (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        trigger_event TEXT NOT NULL,
        conditions_json TEXT NOT NULL DEFAULT '[]',
        actions_json TEXT NOT NULL DEFAULT '[]',
        category TEXT NOT NULL DEFAULT 'operations',
        enabled INTEGER NOT NULL DEFAULT 0,
        require_manual_approval INTEGER NOT NULL DEFAULT 0,
        quiet_hours_json TEXT NOT NULL DEFAULT '{"enabled":false,"start":"21:00","end":"09:00"}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS automation_executions (
        id TEXT PRIMARY KEY,
        rule_id TEXT NOT NULL,
        rule_name TEXT NOT NULL,
        trigger_event TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        status TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 1,
        error_message TEXT,
        details_json TEXT NOT NULL DEFAULT '{}',
        executed_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS webhook_events (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        event_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        signature_valid INTEGER NOT NULL DEFAULT 0,
        payload_summary_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'received',
        attempts INTEGER NOT NULL DEFAULT 0,
        error_message TEXT,
        received_at TEXT NOT NULL,
        processed_at TEXT,
        UNIQUE(provider, event_id)
      );

      CREATE TABLE IF NOT EXISTS background_jobs (
        id TEXT PRIMARY KEY,
        job_type TEXT NOT NULL,
        payload_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'pending',
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 5,
        run_after TEXT NOT NULL,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cms_content (
        content_key TEXT PRIMARY KEY,
        section TEXT NOT NULL,
        label TEXT NOT NULL,
        draft_value TEXT NOT NULL,
        published_value TEXT NOT NULL,
        approval_required INTEGER NOT NULL DEFAULT 0,
        approval_status TEXT NOT NULL DEFAULT 'approved',
        updated_by TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cms_revisions (
        id TEXT PRIMARY KEY,
        content_key TEXT NOT NULL,
        value TEXT NOT NULL,
        action TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS business_settings (
        setting_key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        severity TEXT NOT NULL DEFAULT 'info',
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        target_module TEXT NOT NULL,
        target_id TEXT,
        min_role TEXT NOT NULL DEFAULT 'view_only',
        read_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        actor_email TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        previous_json TEXT,
        next_json TEXT,
        outcome TEXT NOT NULL DEFAULT 'success',
        ip_address TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

      CREATE TABLE IF NOT EXISTS backups (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        checksum_sha256 TEXT NOT NULL,
        status TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    db.prepare(
      'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
    ).run(1, 'initial_happime_commerce_schema', new Date().toISOString());
  }

  if (!applied.has(2)) {
    const adminCols = (
      db.prepare('PRAGMA table_info(admin_users)').all() as Array<{ name: string }>
    ).map((c) => c.name);
    if (!adminCols.includes('login_id')) {
      db.exec('ALTER TABLE admin_users ADD COLUMN login_id TEXT;');
    }
    if (!adminCols.includes('must_change_password')) {
      db.exec(
        'ALTER TABLE admin_users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;',
      );
    }
    db.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_login_id ON admin_users(login_id) WHERE login_id IS NOT NULL;',
    );

    const comboCols = (
      db.prepare('PRAGMA table_info(combinations)').all() as Array<{ name: string }>
    ).map((c) => c.name);
    if (!comboCols.includes('woo_product_id')) {
      db.exec('ALTER TABLE combinations ADD COLUMN woo_product_id TEXT;');
    }

    // Backfill login_id for any pre-existing super_admin rows that lack one
    const firstSuper = db
      .prepare(
        `SELECT id FROM admin_users WHERE role = 'super_admin' AND login_id IS NULL ORDER BY created_at ASC LIMIT 1`,
      )
      .get() as { id: string } | undefined;
    if (firstSuper) {
      db.prepare('UPDATE admin_users SET login_id = ? WHERE id = ?').run(
        'happime.admin',
        firstSuper.id,
      );
    }

    db.prepare(
      'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
    ).run(2, 'admin_login_id_and_woo_combo_mapping', new Date().toISOString());
  }
}

export function getInitialAdminEnvStatus(): {
  configured: boolean;
  valid: boolean;
  reason: string | null;
} {
  const raw = process.env.HAPPIME_INITIAL_ADMIN_PASSWORD?.trim();
  if (!raw) {
    return {
      configured: false,
      valid: false,
      reason: null,
    };
  }
  if (raw.length < 10) {
    return {
      configured: true,
      valid: false,
      reason:
        'HAPPIME_INITIAL_ADMIN_PASSWORD is set but shorter than 10 characters; initial auto-provisioning was skipped.',
    };
  }
  return {
    configured: true,
    valid: true,
    reason: null,
  };
}

/**
 * One-time secure server-side Super Admin provisioning.
 * Only creates `happime.admin` when:
 *   1. Zero administrators exist in `admin_users`
 *   2. `HAPPIME_INITIAL_ADMIN_PASSWORD` is supplied in server environment (min 10 chars)
 * Never hardcodes a password, never resets/overwrites existing accounts on restart,
 * and always enforces mandatory password change on first login.
 */
export function provisionInitialSuperAdminIfConfigured(db: DatabaseSync): boolean {
  // Repair any legacy super_admin missing login_id without disturbing credentials
  const missingLoginSuper = db
    .prepare(
      `SELECT id FROM admin_users WHERE role = 'super_admin' AND (login_id IS NULL OR TRIM(login_id) = '') ORDER BY created_at ASC LIMIT 1`,
    )
    .get() as { id: string } | undefined;
  if (missingLoginSuper) {
    db.prepare('UPDATE admin_users SET login_id = ? WHERE id = ?').run(
      'happime.admin',
      missingLoginSuper.id,
    );
  }

  const envStatus = getInitialAdminEnvStatus();
  if (!envStatus.configured) {
    return false;
  }
  if (!envStatus.valid) {
    console.warn(`[HappiMe Auth] ${envStatus.reason}`);
    return false;
  }

  const existing = db
    .prepare('SELECT COUNT(*) as cnt FROM admin_users')
    .get() as { cnt: number };
  if (existing.cnt > 0) {
    return false;
  }

  const initialPassword = process.env.HAPPIME_INITIAL_ADMIN_PASSWORD!.trim();
  const nowIso = new Date().toISOString();
  const id = `adm_${crypto.randomUUID()}`;
  const email = (process.env.HAPPIME_INITIAL_ADMIN_EMAIL?.trim() || 'admin@happime.in').toLowerCase();
  db.prepare(`
    INSERT INTO admin_users (
      id, login_id, email, name, password_hash, role, mfa_enabled, must_change_password, status, created_at, updated_at
    ) VALUES (?, 'happime.admin', ?, 'HappiMe Super Admin', ?, 'super_admin', 0, 1, 'active', ?, ?)
  `).run(id, email, hashPassword(initialPassword), nowIso, nowIso);

  db.prepare(`
    INSERT INTO audit_logs (
      id, actor_id, actor_email, actor_role, action, entity_type, entity_id, next_json, outcome, ip_address, created_at
    ) VALUES (?, ?, ?, 'super_admin', 'admin.initial_provisioned', 'admin_user', ?, ?, 'success', 'server_boot', ?)
  `).run(
    `aud_${crypto.randomUUID()}`,
    id,
    'happime.admin',
    id,
    JSON.stringify({ loginId: 'happime.admin', mustChangePassword: true }),
    nowIso,
  );
  return true;
}

function seedOfficialHappiMeDefaults(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // 1. Official 6 HappiMe Product Variants (Authoritative Confirmed Pricing & Packaging)
  const insertVariant = db.prepare(`
    INSERT OR IGNORE INTO products_variants (
      variant_id, flavour_id, product_name, pack_size, pack_name, packaging_format,
      sku, sku_verified, price_paise, emotional_tagline, description,
      stock_available, low_stock_threshold, image_url, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 50, 15, ?, ?)
  `);

  const officialVariants = [
    [
      'calm-10',
      'bergamot',
      'Happy Calm Bites',
      10,
      'Trial Pack',
      'pouch',
      'HM-CALM-10',
      45000,
      'A little pause is a beautiful place to begin.',
      'Resealable Pouch · 10 Individual Bites · Dark Chocolate',
      '/assets/products/calm-pouch-official.png',
    ],
    [
      'calm-15',
      'bergamot',
      'Happy Calm Bites',
      15,
      'Little Ritual Pack',
      'jar',
      'HM-CALM-15',
      64900,
      'Between everything you do, keep a moment for you.',
      'Plastic Jar · 15 Individual Bites · Dark Chocolate',
      '/assets/products/HappiMe_Calm_Bites_Bottle.png',
    ],
    [
      'calm-28',
      'bergamot',
      'Happy Calm Bites',
      28,
      'Everyday Pack',
      'jar',
      'HM-CALM-28',
      119900,
      'Make yourself part of your everyday story.',
      'Plastic Jar · 28 Individual Bites · Dark Chocolate',
      '/assets/products/HappiMe_Calm_Bites_Bottle.png',
    ],
    [
      'period-10',
      'fig',
      'Happy Period Bites',
      10,
      'Trial Pack',
      'pouch',
      'HM-PERIOD-10',
      49900,
      'A little extra love for the days that ask for it.',
      'Resealable Pouch · 10 Individual Bites · Dark Chocolate',
      '/assets/products/period-pouch.png',
    ],
    [
      'period-15',
      'fig',
      'Happy Period Bites',
      15,
      'Little Ritual Pack',
      'jar',
      'HM-PERIOD-15',
      74900,
      'However today feels, be a little kinder to yourself.',
      'Plastic Jar · 15 Individual Bites · Dark Chocolate',
      '/assets/products/HappiMe_Period_Bites_Bottle.png',
    ],
    [
      'period-28',
      'fig',
      'Happy Period Bites',
      28,
      'Everyday Pack',
      'jar',
      'HM-PERIOD-28',
      149900,
      'Different days. Different feelings. Always worthy of love.',
      'Plastic Jar · 28 Individual Bites · Dark Chocolate',
      '/assets/products/HappiMe_Period_Bites_Bottle.png',
    ],
  ] as const;

  for (const v of officialVariants) {
    insertVariant.run(...v, now);
  }

  // 2. Official 4 HappiMe Combinations (Unconfigured Prices Until Owner Enters Official Selling Prices)
  const insertCombo = db.prepare(`
    INSERT OR IGNORE INTO combinations (
      id, editorial_number, name, tagline, description, components_json,
      calm_bites, period_bites, total_bites, sku, price_paise, pricing_status,
      availability, display_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'unconfigured', 'draft', ?, ?)
  `);

  const officialCombos = [
    [
      'moment-for-me',
      '01',
      'A Moment for Me.',
      'In a day full of things to do, let one little thing be just for you.',
      "A little space in your everyday story. A moment that's entirely yours.",
      JSON.stringify([
        { variantId: 'calm-10', quantity: 1 },
        { variantId: 'period-10', quantity: 1 },
      ]),
      10,
      10,
      20,
      'HM-LM-MOMENT-20',
      1,
    ],
    [
      'middle-of-it-all',
      '02',
      'In the Middle of It All.',
      "For all the moments you spend showing up for others, here's a little something just for you.",
      'Between everything life brings, remember that your little moments matter too.',
      JSON.stringify([
        { variantId: 'calm-15', quantity: 1 },
        { variantId: 'period-15', quantity: 1 },
      ]),
      15,
      15,
      30,
      'HM-LM-MIDDLE-30',
      2,
    ],
    [
      'month-of-me',
      '03',
      'A Month of Me.',
      'Because you deserve to be part of your own priorities, not just when everything else is done.',
      'A collection for the ordinary days, the extraordinary days and all the little moments that make a month yours.',
      JSON.stringify([
        { variantId: 'calm-28', quantity: 1 },
        { variantId: 'period-28', quantity: 1 },
      ]),
      28,
      28,
      56,
      'HM-LM-MONTH-56',
      3,
    ],
    [
      'all-of-me',
      '04',
      'All of Me.',
      "For the days you feel like yourself, the days you don't, and every beautiful version of you in between.",
      'One Calm Bites plastic jar (28 bites) and two Period Bites pouches (10 bites each) — 48 individual bites total.',
      JSON.stringify([
        { variantId: 'calm-28', quantity: 1 },
        { variantId: 'period-10', quantity: 2 },
      ]),
      28,
      20,
      48,
      'HM-LM-ALLOFME-48',
      4,
    ],
  ] as const;

  for (const c of officialCombos) {
    insertCombo.run(...c, now);
  }

  // 3. Official 5 Integration Slots (Honestly Not Configured Until Verified)
  const insertIntegration = db.prepare(`
    INSERT OR IGNORE INTO integrations (
      provider, enabled, mode, status, config_json, webhook_health, updated_at
    ) VALUES (?, 0, ?, 'not_configured', ?, 'unverified', ?)
  `);

  const integrationSeeds = [
    [
      'woocommerce',
      'live',
      JSON.stringify({
        storeUrl: '',
        hposEnabled: true,
        storeApiEnabled: true,
        syncDirection: 'woocommerce_authoritative',
      }),
    ],
    [
      'razorpay',
      'test',
      JSON.stringify({
        keyId: '',
        autoCapture: true,
        methods: ['upi', 'card', 'netbanking'],
      }),
    ],
    [
      'shiprocket',
      'live',
      JSON.stringify({
        apiEmail: '',
        defaultPickupLocation: 'Primary',
        autoSelectCheapestCourier: false,
        codEnabled: true,
      }),
    ],
    [
      'whatsapp',
      'live',
      JSON.stringify({
        apiVersion: 'v21.0',
        appId: '',
        wabaId: '',
        phoneNumberId: '',
      }),
    ],
    [
      'shopify',
      'live',
      JSON.stringify({
        storeDomain: '',
        optionalFutureAdapter: true,
        implementationStatus: 'not_implemented',
      }),
    ],
  ] as const;

  for (const item of integrationSeeds) {
    insertIntegration.run(...item, now);
  }

  // 4. Five Proposed HappiMe WhatsApp Message Template Drafts (Draft & Disabled Until Approved)
  const insertTemplate = db.prepare(`
    INSERT OR IGNORE INTO whatsapp_templates (
      id, name, category, language, body_text, variables_json,
      approval_status, automation_event, enabled, updated_at
    ) VALUES (?, ?, 'UTILITY', 'en', ?, ?, 'draft', ?, 0, ?)
  `);

  const templateSeeds = [
    [
      'tpl-order-confirmed',
      'happime_order_confirmation',
      "Hi {{1}}, thank you for choosing HappiMe. Your order {{2}} has been received. We're getting your little moments of happiness ready.",
      JSON.stringify(['Customer Name', 'Order Number']),
      'order.received',
    ],
    [
      'tpl-payment-confirmed',
      'happime_payment_confirmation',
      'Your payment of {{1}} for HappiMe order {{2}} has been confirmed. Thank you for shopping with us.',
      JSON.stringify(['Amount', 'Order Number']),
      'payment.captured',
    ],
    [
      'tpl-order-dispatched',
      'happime_order_dispatched',
      'A little happiness is on its way. Your HappiMe order {{1}} has been shipped. Track your order: {{2}}',
      JSON.stringify(['Order Number', 'Tracking Link']),
      'shipment.dispatched',
    ],
    [
      'tpl-order-delivered',
      'happime_delivery_confirmation',
      'Your HappiMe order {{1}} has been delivered. We hope you enjoy your little moments.',
      JSON.stringify(['Order Number']),
      'shipment.delivered',
    ],
    [
      'tpl-delivery-exception',
      'happime_delivery_exception',
      'We need a little help completing the delivery of your HappiMe order {{1}}. Please contact us for assistance.',
      JSON.stringify(['Order Number']),
      'shipment.exception',
    ],
  ] as const;

  for (const t of templateSeeds) {
    insertTemplate.run(...t, now);
  }

  // 5. Automation Rule Templates (Operations rules configurable; marketing strictly disabled by default)
  const insertRule = db.prepare(`
    INSERT OR IGNORE INTO automation_rules (
      id, name, trigger_event, conditions_json, actions_json, category,
      enabled, require_manual_approval, quiet_hours_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const automationSeeds = [
    [
      'auto-payment-pack',
      'Confirm Order & Create Packing Task on Verified Payment',
      'payment.captured',
      JSON.stringify([
        { field: 'stockReserved', op: 'eq', value: true },
        { field: 'eligibleForFulfilment', op: 'eq', value: true },
      ]),
      JSON.stringify([
        'mark_payment_confirmed',
        'update_order_status_confirmed',
        'create_packing_task',
        'notify_operations_staff',
        'send_approved_whatsapp_if_permitted',
      ]),
      'operations',
      1,
      0,
      JSON.stringify({ enabled: false, start: '21:00', end: '09:00' }),
    ],
    [
      'auto-shipment-dispatch',
      'Update Timeline & Notify Customer on Shiprocket Dispatch',
      'shipment.dispatched',
      JSON.stringify([{ field: 'awbAssigned', op: 'eq', value: true }]),
      JSON.stringify([
        'update_shipment_status_in_transit',
        'store_tracking_details',
        'update_customer_timeline',
        'send_approved_whatsapp_if_permitted',
      ]),
      'operations',
      1,
      0,
      JSON.stringify({ enabled: false, start: '21:00', end: '09:00' }),
    ],
    [
      'auto-low-stock',
      'Alert Super Admin on Low Variant Inventory',
      'inventory.low_stock',
      JSON.stringify([{ field: 'belowThreshold', op: 'eq', value: true }]),
      JSON.stringify(['notify_super_admin', 'flag_low_stock_dashboard']),
      'inventory',
      1,
      0,
      JSON.stringify({ enabled: false, start: '21:00', end: '09:00' }),
    ],
    [
      'auto-marketing-reengage',
      'Optional Repeat-Purchase Reminder (Opt-In Required)',
      'customer.repeat_window',
      JSON.stringify([
        { field: 'marketingConsent', op: 'eq', value: true },
        { field: 'templateApproved', op: 'eq', value: true },
      ]),
      JSON.stringify(['queue_approved_marketing_template']),
      'marketing',
      0,
      1,
      JSON.stringify({ enabled: true, start: '20:00', end: '10:00' }),
    ],
  ] as const;

  for (const r of automationSeeds) {
    insertRule.run(...r, now, now);
  }

  // 6. Lightweight CMS Content Fields (Editable Storefront Copy, Approved Defaults)
  const insertCms = db.prepare(`
    INSERT OR IGNORE INTO cms_content (
      content_key, section, label, draft_value, published_value,
      approval_required, approval_status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'approved', ?)
  `);

  const cmsSeeds = [
    [
      'hero.calm.tagline',
      'Hero',
      'Calm Bites Hero Tagline',
      'For a world that never stops, a little moment that belongs to you.',
      'For a world that never stops, a little moment that belongs to you.',
      0,
    ],
    [
      'hero.period.tagline',
      'Hero',
      'Period Bites Hero Tagline',
      'For the days that feel different, a little kindness goes a long way.',
      'For the days that feel different, a little kindness goes a long way.',
      0,
    ],
    [
      'marquee.announcement',
      'Marquee',
      'Homepage Sliding Marquee Text',
      'DARK CHOCOLATE · THOUGHTFULLY CRAFTED · LITTLE MOMENTS FOR YOU · HappiMe',
      'DARK CHOCOLATE · THOUGHTFULLY CRAFTED · LITTLE MOMENTS FOR YOU · HappiMe',
      0,
    ],
    [
      'announcement.banner',
      'Promotions',
      'Optional Storefront Announcement Banner (Leave Empty to Hide)',
      '',
      '',
      0,
    ],
    [
      'seo.title',
      'SEO',
      'Website Meta Title',
      'HappiMe — Dark Chocolate Little Moments | Calm Bites & Period Bites',
      'HappiMe — Dark Chocolate Little Moments | Calm Bites & Period Bites',
      0,
    ],
    [
      'seo.description',
      'SEO',
      'Website Meta Description',
      'Thoughtfully crafted dark chocolate bites celebrating everyday calm and period-day kindness. Explore Happy Calm Bites and Happy Period Bites by HappiMe.',
      'Thoughtfully crafted dark chocolate bites celebrating everyday calm and period-day kindness. Explore Happy Calm Bites and Happy Period Bites by HappiMe.',
      0,
    ],
    [
      'policy.shipping',
      'Policies',
      'Shipping Policy Disclosure',
      'Orders are dispatched from our verified warehouse once confirmed. Delivery timelines depend on destination pincode serviceability.',
      'Orders are dispatched from our verified warehouse once confirmed. Delivery timelines depend on destination pincode serviceability.',
      0,
    ],
    [
      'policy.returns',
      'Policies',
      'Food Product Return & Cancellation Policy',
      'Please enter your official food-safety return, damage-replacement, and cancellation terms here before going live.',
      'Please enter your official food-safety return, damage-replacement, and cancellation terms here before going live.',
      1,
    ],
  ] as const;

  for (const item of cmsSeeds) {
    insertCms.run(...item, now);
  }

  // 7. Business Settings Defaults (INR / Asia/Kolkata; NEVER fabricate GSTIN/FSSAI!)
  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO business_settings (setting_key, value_json, updated_at)
    VALUES (?, ?, ?)
  `);

  const settingSeeds = [
    [
      'business_profile',
      JSON.stringify({
        businessName: 'HappiMe',
        legalEntityName: '',
        supportEmail: '',
        supportPhone: '',
        whatsappSupportNumber: '',
        businessAddress: '',
        city: '',
        state: '',
        pincode: '',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        orderPrefix: 'HM',
        gstin: '',
        fssaiLicense: '',
        invoiceFooterNote: '',
        liveOperationsEnabled: false,
      }),
    ],
    [
      'cod_settings',
      JSON.stringify({
        enabled: true,
        minOrderPaise: 45000,
        maxOrderPaise: 500000,
        codFeePaise: 0,
        requireManualApproval: true,
        serviceablePincodesCsv: '',
        fulfilmentHoldUntilApproved: true,
      }),
    ],
    [
      'warehouse_config',
      JSON.stringify({
        pickupLocationName: 'Primary',
        contactName: '',
        phone: '',
        addressLine1: '',
        city: '',
        state: '',
        pincode: '',
      }),
    ],
    [
      'setup_wizard',
      JSON.stringify({
        completedSteps: [],
        dismissed: false,
        liveReadyApproved: false,
      }),
    ],
    [
      'pinned_modules',
      JSON.stringify(['dashboard', 'orders', 'products', 'inventory', 'integrations']),
    ],
  ] as const;

  for (const [k, v] of settingSeeds) {
    insertSetting.run(k, v, now);
  }
}
