import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { closeDbForTests, getDb } from './db';
import {
  decryptSecretsRecord,
  encryptSecretsRecord,
  hashPassword,
  hmacSha256Hex,
  maskSecret,
  verifyPassword,
} from './security/crypto';
import { generateTotpCode, generateTotpSecret, verifyTotpCode } from './security/totp';
import { validateExternalIntegrationUrl } from './security/ssrf';
import { hasAdminPermission } from './security/rbac';
import { escapeCsvCell, toSafeCsv } from './utils/csv';
import { validateOrderTransition } from './utils/orderWorkflow';
import {
  createAuthoritativeOrder,
  getAllCombinationsWithStock,
  getAllVariants,
  validateAndCalculateCoupon,
} from './services/commerceEngine';
import {
  loadIntegration,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  WooCommerceAdapter,
} from './integrations/adapters';
import { createAdminAuthRouter } from './routes/adminAuth';
import { createAdminApiRouter } from './routes/adminApi';
import { createStorefrontRouter } from './routes/storefront';

test('scrypt password hashing verifies correct password and rejects invalid password', () => {
  const hash = hashPassword('HappiMeSuperSecret#2026');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyPassword('HappiMeSuperSecret#2026', hash), true);
  assert.equal(verifyPassword('WrongPassword123', hash), false);
});

test('AES-256-GCM secret encryption round-trips and masks secrets safely', () => {
  const encrypted = encryptSecretsRecord({ keySecret: 'rzp_live_secret_987654' });
  assert.ok(encrypted.startsWith('v1:'));
  assert.ok(!encrypted.includes('987654'));
  const decrypted = decryptSecretsRecord(encrypted);
  assert.equal(decrypted.keySecret, 'rzp_live_secret_987654');
  assert.equal(maskSecret('rzp_live_secret_987654'), '••••••••7654');
});

test('RFC 6238 TOTP MFA generates and verifies 6-digit codes', () => {
  const secret = generateTotpSecret();
  const now = 1700000000000;
  const code = generateTotpCode(secret, now);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyTotpCode(secret, code, now), true);
  assert.equal(verifyTotpCode(secret, '000000', now), false);
});

test('SSRF validator allows HTTPS external store URLs and blocks private/loopback/metadata IPs', () => {
  assert.equal(validateExternalIntegrationUrl('https://shop.happime.in').valid, true);
  assert.equal(validateExternalIntegrationUrl('http://127.0.0.1:8080').valid, false);
  assert.equal(validateExternalIntegrationUrl('https://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(validateExternalIntegrationUrl('https://192.168.1.50/wp-json').valid, false);
  assert.equal(validateExternalIntegrationUrl('https://localhost/wp-json').valid, false);
});

test('RBAC permission matrix enforces least privilege across all 6 roles', () => {
  assert.equal(hasAdminPermission('super_admin', null, 'integrations:write'), true);
  assert.equal(hasAdminPermission('view_only', null, 'orders:read'), true);
  assert.equal(hasAdminPermission('view_only', null, 'orders:write'), false);
  assert.equal(hasAdminPermission('packing_fulfilment', null, 'refunds:write'), false);
  assert.equal(hasAdminPermission('finance_manager', null, 'refunds:write'), true);
  assert.equal(hasAdminPermission('customer_support', null, 'whatsapp:write'), true);
  assert.equal(hasAdminPermission('customer_support', null, 'integrations:write'), false);
});

test('CSV export neutralizes spreadsheet formula injection prefixes', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), `'+SUM(A1:A2)`);
  assert.equal(escapeCsvCell('@evil'), `'@evil`);
  const csv = toSafeCsv(['Name', 'Note'], [['Ananya', '=1+1']]);
  assert.ok(csv.includes(`'=1+1`));
});

test('Order workflow state machine blocks invalid transitions and premature completion', () => {
  const unpaid = {
    orderStatus: 'received' as const,
    paymentStatus: 'pending' as const,
    fulfilmentStatus: 'unfulfilled' as const,
    shipmentStatus: 'not_created' as const,
    returnStatus: 'none' as const,
  };
  assert.equal(
    validateOrderTransition(unpaid, { fulfilmentStatus: 'packing' }).valid,
    false,
  );
  assert.equal(
    validateOrderTransition(unpaid, { orderStatus: 'completed' }).valid,
    false,
  );
  assert.equal(
    validateOrderTransition(
      { ...unpaid, paymentStatus: 'captured', orderStatus: 'confirmed' },
      { fulfilmentStatus: 'packing' },
    ).valid,
    true,
  );
});

test('Razorpay payment and webhook HMAC-SHA256 signature verification works accurately', () => {
  const secret = 'test_secret_key_happime';
  const sig = hmacSha256Hex(secret, 'order_ABC123|pay_XYZ789');
  assert.equal(
    verifyRazorpayPaymentSignature('order_ABC123', 'pay_XYZ789', sig, secret),
    true,
  );
  assert.equal(
    verifyRazorpayPaymentSignature('order_ABC123', 'pay_XYZ789', 'bad_sig', secret),
    false,
  );
  const body = JSON.stringify({ event: 'payment.captured' });
  const whSig = hmacSha256Hex(secret, body);
  assert.equal(verifyRazorpayWebhookSignature(body, whSig, secret), true);
});

test('Commerce DB seeds exact 6 official HappiMe variants & 4 unconfigured combinations, reserves component stock atomically', () => {
  closeDbForTests();
  const db = getDb(':memory:');

  const variants = getAllVariants(db);
  assert.equal(variants.length, 6);

  const byId = new Map(variants.map((v) => [v.variant_id, v]));
  assert.equal(byId.get('calm-10')?.price_paise, 45000);
  assert.equal(byId.get('calm-10')?.packaging_format, 'pouch');
  assert.equal(byId.get('calm-15')?.price_paise, 64900);
  assert.equal(byId.get('calm-15')?.packaging_format, 'jar');
  assert.equal(byId.get('calm-28')?.price_paise, 119900);
  assert.equal(byId.get('calm-28')?.packaging_format, 'jar');
  assert.equal(byId.get('period-10')?.price_paise, 49900);
  assert.equal(byId.get('period-10')?.packaging_format, 'pouch');
  assert.equal(byId.get('period-15')?.price_paise, 74900);
  assert.equal(byId.get('period-15')?.packaging_format, 'jar');
  assert.equal(byId.get('period-28')?.price_paise, 149900);
  assert.equal(byId.get('period-28')?.packaging_format, 'jar');

  const combos = getAllCombinationsWithStock(db);
  assert.equal(combos.length, 4);
  const allOfMe = combos.find((c) => c.id === 'all-of-me');
  assert.ok(allOfMe);
  assert.equal(allOfMe.total_bites, 48);
  assert.equal(allOfMe.calm_bites, 28);
  assert.equal(allOfMe.period_bites, 20);
  assert.equal(allOfMe.price_paise, null);
  assert.equal(allOfMe.isPurchasable, false);
  // 50 calm-28 and 50 period-10 -> floor(50/2) = 25 possible All of Me. sets (no phantom inventory!)
  assert.equal(allOfMe.derivedAvailableStock, 25);

  // Attempting to purchase unconfigured combo fails honestly
  assert.throws(() => {
    createAuthoritativeOrder(db, {
      customerName: 'Riya Sharma',
      customerEmail: 'riya@example.com',
      customerPhone: '9876543210',
      shippingAddress: {
        fullName: 'Riya Sharma',
        phone: '9876543210',
        line1: '12 Marine Drive',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400020',
      },
      items: [{ kind: 'combination', id: 'all-of-me', quantity: 1 }],
      paymentMethod: 'cod',
    });
  }, /confirmed selling price/i);

  // Owner configures All of Me. price -> purchasing 2 sets deducts 2 calm-28 and 4 period-10!
  db.prepare(
    `UPDATE combinations SET price_paise = 199900, pricing_status = 'configured', availability = 'published' WHERE id = 'all-of-me'`,
  ).run();

  const order = createAuthoritativeOrder(db, {
    customerName: 'Riya Sharma',
    customerEmail: 'riya@example.com',
    customerPhone: '9876543210',
    shippingAddress: {
      fullName: 'Riya Sharma',
      phone: '9876543210',
      line1: '12 Marine Drive',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400020',
    },
    items: [{ kind: 'combination', id: 'all-of-me', quantity: 2 }],
    paymentMethod: 'cod',
  });
  assert.equal(order.totalPaise, 399800);

  const afterCalm28 = db
    .prepare(`SELECT stock_available, stock_reserved FROM products_variants WHERE variant_id = 'calm-28'`)
    .get() as { stock_available: number; stock_reserved: number };
  const afterPeriod10 = db
    .prepare(`SELECT stock_available, stock_reserved FROM products_variants WHERE variant_id = 'period-10'`)
    .get() as { stock_available: number; stock_reserved: number };

  assert.equal(afterCalm28.stock_available, 48);
  assert.equal(afterCalm28.stock_reserved, 2);
  assert.equal(afterPeriod10.stock_available, 46);
  assert.equal(afterPeriod10.stock_reserved, 4);

  // Coupon validation test
  db.prepare(
    `INSERT INTO coupons (id, code, type, value, applicable_scope, min_order_paise, active, created_at) VALUES (?, 'WELCOME10', 'percentage', 10, 'all', 50000, 1, ?)`,
  ).run(`cpn_${crypto.randomUUID()}`, new Date().toISOString());
  const couponOk = validateAndCalculateCoupon(db, 'WELCOME10', 100000, ['calm-28']);
  assert.equal(couponOk.valid, true);
  assert.equal(couponOk.discountPaise, 10000);
  const couponTooLow = validateAndCalculateCoupon(db, 'WELCOME10', 45000, ['calm-10']);
  assert.equal(couponTooLow.valid, false);

  closeDbForTests();
});

test('Zero external integration env vars startup: all 4 integrations report not_configured cleanly', () => {
  closeDbForTests();
  const prevEnv = {
    WOOCOMMERCE_STORE_URL: process.env.WOOCOMMERCE_STORE_URL,
    WOOCOMMERCE_CONSUMER_KEY: process.env.WOOCOMMERCE_CONSUMER_KEY,
    WOOCOMMERCE_CONSUMER_SECRET: process.env.WOOCOMMERCE_CONSUMER_SECRET,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    SHIPROCKET_API_EMAIL: process.env.SHIPROCKET_API_EMAIL,
    SHIPROCKET_API_PASSWORD: process.env.SHIPROCKET_API_PASSWORD,
    WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN,
  };
  for (const key of Object.keys(prevEnv)) {
    delete process.env[key];
  }
  try {
    const db = getDb(':memory:');
    for (const provider of ['woocommerce', 'razorpay', 'shiprocket', 'whatsapp'] as const) {
      const cfg = loadIntegration(db, provider);
      assert.equal(cfg.status, 'not_configured');
      assert.equal(cfg.configSource, 'not_configured');
      assert.equal(cfg.enabled, false);
    }
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v !== undefined) process.env[k] = v;
    }
    closeDbForTests();
  }
});

test('happime.admin provisioning, forced first-login password change, cookie/CSRF auth, and encrypted integration persistence across restarts', async () => {
  closeDbForTests();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'happime-test-'));
  const dbFile = path.join(tmpDir, 'test.sqlite');
  const prevInitPw = process.env.HAPPIME_INITIAL_ADMIN_PASSWORD;
  const tempPassword = 'TempInitPassword#2026';
  const permanentPassword = 'PermanentOwnerSecret#2026';
  process.env.HAPPIME_INITIAL_ADMIN_PASSWORD = tempPassword;

  const app = express();
  app.use(express.json());
  app.use('/api/storefront', createStorefrontRouter());
  app.use('/api/admin/auth', createAdminAuthRouter());
  app.use('/api/admin', createAdminApiRouter());

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  try {
    // 1. Initialize DB -> provisions happime.admin once with must_change_password = 1
    getDb(dbFile);

    // Storefront bootstrap works cleanly with zero integrations connected
    const sfRes = await fetch(`${baseUrl}/api/storefront/bootstrap`);
    assert.equal(sfRes.status, 200);
    const sfData = (await sfRes.json()) as any;
    assert.equal(sfData.commerce.woocommerceConnected, false);
    assert.equal(sfData.commerce.catalogSource, 'local_catalogue');
    assert.equal(sfData.commerce.razorpayEnabled, false);

    // 2. Unauthenticated admin API access is strictly blocked (401)
    const unauthDash = await fetch(`${baseUrl}/api/admin/dashboard`);
    assert.equal(unauthDash.status, 401);
    const unauthInt = await fetch(`${baseUrl}/api/admin/integrations`);
    assert.equal(unauthInt.status, 401);

    // 3. Wrong credentials fail (401)
    const badLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: 'happime.admin', password: 'WrongPassword#123' }),
    });
    assert.equal(badLogin.status, 401);

    // 4. Correct login with happime.admin + temporary password succeeds and sets HttpOnly cookie + mustChangePassword
    const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: 'happime.admin', password: tempPassword }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('happime_admin_sid='));
    assert.ok(setCookie.toLowerCase().includes('httponly'));
    const loginData = (await loginRes.json()) as any;
    assert.equal(loginData.admin.loginId, 'happime.admin');
    assert.equal(loginData.admin.mustChangePassword, true);
    const tempToken = loginData.token as string;

    // 5. While mustChangePassword is true, dashboard is blocked with 403 mustChangePassword: true
    const blockedDash = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${tempToken}` },
    });
    assert.equal(blockedDash.status, 403);
    const blockedBody = (await blockedDash.json()) as any;
    assert.equal(blockedBody.mustChangePassword, true);

    // 6. Change password -> rotates session & unlocks admin dashboard
    const changeRes = await fetch(`${baseUrl}/api/admin/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tempToken}`,
      },
      body: JSON.stringify({
        currentPassword: tempPassword,
        newPassword: permanentPassword,
        recoveryEmail: 'owner@happime.in',
      }),
    });
    assert.equal(changeRes.status, 200);
    const changeData = (await changeRes.json()) as any;
    assert.equal(changeData.admin.mustChangePassword, false);
    const permToken = changeData.token as string;
    assert.notEqual(permToken, tempToken);

    // Old token is revoked
    const staleTokenRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${tempToken}` },
    });
    assert.equal(staleTokenRes.status, 401);

    // New token accesses dashboard and sees 11-step setupProgress
    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${permToken}` },
    });
    assert.equal(dashRes.status, 200);
    const dashData = (await dashRes.json()) as any;
    assert.equal(dashData.setupProgress.length, 11);
    assert.equal(dashData.setupProgress[0].completed, true); // Administrator account secured
    assert.equal(dashData.setupProgress[2].completed, false); // WooCommerce connected

    // 7. Updating integration secrets without Super Admin password is rejected
    const noReauthRes = await fetch(`${baseUrl}/api/admin/integrations/woocommerce`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${permToken}`,
      },
      body: JSON.stringify({
        config: { storeUrl: 'https://store.happime.in' },
        secrets: { consumerKey: 'ck_live_1234567890', consumerSecret: 'cs_live_abcdefghij' },
      }),
    });
    assert.equal(noReauthRes.status, 401);

    // 8. Updating integration secrets WITH Super Admin password succeeds, encrypts at rest, and masks response
    const saveRes = await fetch(`${baseUrl}/api/admin/integrations/woocommerce`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${permToken}`,
      },
      body: JSON.stringify({
        currentPassword: permanentPassword,
        enabled: true,
        config: { storeUrl: 'https://store.happime.in' },
        secrets: { consumerKey: 'ck_live_1234567890', consumerSecret: 'cs_live_abcdefghij' },
      }),
    });
    assert.equal(saveRes.status, 200);

    const listRes = await fetch(`${baseUrl}/api/admin/integrations`, {
      headers: { Authorization: `Bearer ${permToken}` },
    });
    const listData = (await listRes.json()) as any;
    const wooItem = listData.integrations.find((i: any) => i.provider === 'woocommerce');
    assert.equal(wooItem.configSource, 'admin_panel');
    assert.ok(wooItem.maskedSecrets.consumerKey.startsWith('••••••••'));
    assert.ok(!JSON.stringify(listData).includes('ck_live_1234567890'));

    // 9. Close & reopen DB (simulating server restart): encrypted credentials persist AND happime.admin is NOT overwritten by HAPPIME_INITIAL_ADMIN_PASSWORD
    closeDbForTests();
    const reopenedDb = getDb(dbFile);
    const adminRow = reopenedDb
      .prepare(`SELECT must_change_password, email FROM admin_users WHERE login_id = 'happime.admin'`)
      .get() as { must_change_password: number; email: string };
    assert.equal(adminRow.must_change_password, 0);
    assert.equal(adminRow.email, 'owner@happime.in');

    const reloadedWoo = loadIntegration(reopenedDb, 'woocommerce');
    assert.equal(reloadedWoo.configSource, 'admin_panel');
    assert.equal(reloadedWoo.secrets.consumerKey, 'ck_live_1234567890');
    assert.equal(reloadedWoo.secrets.consumerSecret, 'cs_live_abcdefghij');
  } finally {
    server.close();
    if (prevInitPw === undefined) delete process.env.HAPPIME_INITIAL_ADMIN_PASSWORD;
    else process.env.HAPPIME_INITIAL_ADMIN_PASSWORD = prevInitPw;
    closeDbForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('WooCommerce adapter: testConnection diagnostics, idempotent catalog sync (6 variants + 4 combos), and idempotent order import', async () => {
  closeDbForTests();
  const db = getDb(':memory:');
  const encrypted = encryptSecretsRecord({
    consumerKey: 'ck_test_valid_key',
    consumerSecret: 'cs_test_valid_secret',
  });
  db.prepare(
    `UPDATE integrations SET enabled = 1, status = 'action_required', config_json = ?, secrets_enc = ? WHERE provider = 'woocommerce'`,
  ).run(JSON.stringify({ storeUrl: 'https://shop.happime.in' }), encrypted);

  const originalFetch = globalThis.fetch;
  let nextWooId = 1000;
  const createdProducts = new Map<string, any>();
  const createdVariationsByParent = new Map<number, Map<string, any>>();

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    const body = init?.body ? JSON.parse(String(init.body)) : null;

    // 401 simulation for invalid auth test
    if (url.includes('invalid-auth.happime.in')) {
      return new Response(JSON.stringify({ code: 'woocommerce_rest_cannot_view' }), { status: 401 });
    }
    if (url.includes('notfound.happime.in')) {
      return new Response('Not Found', { status: 404 });
    }

    // System status
    if (url.includes('/wp-json/wc/v3/system_status')) {
      return new Response(
        JSON.stringify({
          environment: { version: '9.4.0', wp_version: '6.7.1' },
          settings: { currency: 'INR' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // Orders endpoint
    if (url.includes('/wp-json/wc/v3/orders')) {
      return new Response(
        JSON.stringify([
          {
            id: 5001,
            number: '5001',
            status: 'processing',
            total: '1199.00',
            discount_total: '0.00',
            shipping_total: '0.00',
            payment_method: 'cod',
            date_created: '2026-12-14T10:00:00',
            billing: {
              first_name: 'Meera',
              last_name: 'Nair',
              email: 'meera@example.com',
              phone: '9876501234',
              address_1: '42 Indiranagar',
              city: 'Bengaluru',
              state: 'Karnataka',
              postcode: '560038',
            },
            shipping: {
              first_name: 'Meera',
              last_name: 'Nair',
              address_1: '42 Indiranagar',
              city: 'Bengaluru',
              state: 'Karnataka',
              postcode: '560038',
            },
            line_items: [
              {
                sku: 'HM-CALM-28',
                name: 'Happy Calm Bites - 28 Bites',
                quantity: 1,
                total: '1199.00',
              },
            ],
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // Variations endpoints
    const varMatch = url.match(/\/products\/(\d+)\/variations(?:\/(\d+))?/);
    if (varMatch) {
      const parentId = Number(varMatch[1]);
      if (!createdVariationsByParent.has(parentId)) {
        createdVariationsByParent.set(parentId, new Map());
      }
      const parentMap = createdVariationsByParent.get(parentId)!;
      if (method === 'GET') {
        return new Response(JSON.stringify(Array.from(parentMap.values())), { status: 200 });
      }
      if (method === 'POST') {
        const id = ++nextWooId;
        const record = { id, ...body };
        parentMap.set(body.sku, record);
        return new Response(JSON.stringify(record), { status: 201 });
      }
      if (method === 'PUT') {
        const id = Number(varMatch[2]);
        const record = { id, ...body };
        if (body.sku) parentMap.set(body.sku, record);
        return new Response(JSON.stringify(record), { status: 200 });
      }
    }

    // Products endpoints
    const prodMatch = url.match(/\/products(?:\/(\d+))?/);
    if (prodMatch) {
      if (method === 'GET') {
        const sku = new URL(url).searchParams.get('sku');
        if (sku) {
          const found = createdProducts.has(sku) ? [createdProducts.get(sku)] : [];
          return new Response(JSON.stringify(found), { status: 200 });
        }
        return new Response(JSON.stringify(Array.from(createdProducts.values())), { status: 200 });
      }
      if (method === 'POST') {
        const id = ++nextWooId;
        const record = { id, ...body };
        createdProducts.set(body.sku, record);
        return new Response(JSON.stringify(record), { status: 201 });
      }
      if (method === 'PUT') {
        const id = Number(prodMatch[1]);
        const record = { id, ...body };
        if (body.sku) createdProducts.set(body.sku, record);
        return new Response(JSON.stringify(record), { status: 200 });
      }
    }

    return new Response('{}', { status: 200 });
  }) as typeof fetch;

  try {
    const adapter = new WooCommerceAdapter(loadIntegration(db, 'woocommerce'));
    const variants = getAllVariants(db);
    const combos = getAllCombinationsWithStock(db);

    // 1. Valid connection succeeds
    const okConn = await adapter.testConnection();
    assert.equal(okConn.ok, true);

    // 2. Preview catalog sync lists 2 parent products + 4 combinations to create, and 6 variations to create
    const preview = await adapter.previewCatalogSync(variants, combos);
    assert.equal(preview.ok, true);
    assert.equal(preview.productsToCreate.length, 6); // 2 variable parents + 4 combinations
    assert.equal(preview.variationsToCreate.length, 6); // 6 official pack variants

    // 3. First executeCatalogSync creates 6 products (2 parents + 4 combos) and 6 variations
    const firstSync = await adapter.executeCatalogSync(db, variants, combos);
    assert.equal(firstSync.ok, true);
    assert.equal(firstSync.createdProducts, 6);
    assert.equal(firstSync.createdVariations, 6);

    // 4. Second executeCatalogSync is idempotent (connects existing SKUs, creates 0 duplicates)
    const secondSync = await adapter.executeCatalogSync(
      db,
      getAllVariants(db),
      getAllCombinationsWithStock(db),
    );
    assert.equal(secondSync.ok, true);
    assert.equal(secondSync.createdProducts, 0);
    assert.equal(secondSync.connectedProducts, 6);
    assert.equal(secondSync.createdVariations, 0);
    assert.equal(secondSync.updatedVariations, 6);

    // 5. Idempotent WooCommerce order sync imports 1 order first time, 0 duplicates second time
    const orderSync1 = await adapter.syncOrdersFromWoo(db);
    assert.equal(orderSync1.ok, true);
    assert.equal(orderSync1.imported, 1);
    const orderSync2 = await adapter.syncOrdersFromWoo(db);
    assert.equal(orderSync2.ok, true);
    assert.equal(orderSync2.imported, 0);
    assert.equal(orderSync2.updated, 1);
    const totalOrderRows = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
    assert.equal(totalOrderRows, 1);

    // 6. Invalid auth returns helpful 401 diagnostic
    db.prepare(`UPDATE integrations SET config_json = ? WHERE provider = 'woocommerce'`).run(
      JSON.stringify({ storeUrl: 'https://invalid-auth.happime.in' }),
    );
    const authFail = await new WooCommerceAdapter(loadIntegration(db, 'woocommerce')).testConnection();
    assert.equal(authFail.ok, false);
    assert.match(authFail.message, /401|rejected|key|invalid/i);

    // 7. 404 returns helpful permalink/WooCommerce diagnostic
    db.prepare(`UPDATE integrations SET config_json = ? WHERE provider = 'woocommerce'`).run(
      JSON.stringify({ storeUrl: 'https://notfound.happime.in' }),
    );
    const notFoundFail = await new WooCommerceAdapter(loadIntegration(db, 'woocommerce')).testConnection();
    assert.equal(notFoundFail.ok, false);
    assert.match(notFoundFail.message, /404|permalinks|WooCommerce/i);
  } finally {
    globalThis.fetch = originalFetch;
    closeDbForTests();
  }
});

test('Super Admin rate limiting, trusted device session TTL, logout revocation, and server-token recovery reset', async () => {
  closeDbForTests();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'happime-recovery-'));
  const dbFile = path.join(tmpDir, 'recovery.sqlite');
  const prevInitPw = process.env.HAPPIME_INITIAL_ADMIN_PASSWORD;
  const prevRecoveryToken = process.env.HAPPIME_ADMIN_RECOVERY_TOKEN;

  const initialTempPw = 'InitialTempPass#2026';
  const recoverySecret = 'ServerRecoveryToken#2026_HighEntropy!';
  const recoveredPw = 'RecoveredOwnerSecret#2026';
  process.env.HAPPIME_INITIAL_ADMIN_PASSWORD = initialTempPw;
  delete process.env.HAPPIME_ADMIN_RECOVERY_TOKEN;

  const app = express();
  app.use(express.json());
  app.use('/api/admin/auth', createAdminAuthRouter());
  app.use('/api/admin', createAdminApiRouter());

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  try {
    getDb(dbFile);

    // 1. /status exposes safe diagnostics and zero secrets
    const statusRes = await fetch(`${baseUrl}/api/admin/auth/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = (await statusRes.json()) as any;
    assert.equal(statusBody.bootstrapped, true);
    assert.equal(statusBody.defaultLoginId, 'happime.admin');
    assert.equal(statusBody.initialPasswordConfigured, true);
    assert.equal(statusBody.initialPasswordValid, true);
    assert.ok(!JSON.stringify(statusBody).includes(initialTempPw));

    // 2. Trusted vs standard session TTL differentiation
    const untrustedLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: 'happime.admin', password: initialTempPw, trustDevice: false }),
    });
    assert.equal(untrustedLogin.status, 200);
    const untrustedData = (await untrustedLogin.json()) as any;

    const trustedLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: 'happime.admin', password: initialTempPw, trustDevice: true }),
    });
    assert.equal(trustedLogin.status, 200);
    const trustedData = (await trustedLogin.json()) as any;

    const untrustedDurationMs = Date.parse(untrustedData.expiresAt) - Date.now();
    const trustedDurationMs = Date.parse(trustedData.expiresAt) - Date.now();
    assert.ok(untrustedDurationMs <= 13 * 60 * 60 * 1000);
    assert.ok(trustedDurationMs >= 6 * 24 * 60 * 60 * 1000);

    // 3. Logout revokes active session cleanly
    const logoutRes = await fetch(`${baseUrl}/api/admin/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${trustedData.token}` },
    });
    assert.equal(logoutRes.status, 200);
    const afterLogoutMe = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { Authorization: `Bearer ${trustedData.token}` },
    });
    assert.equal(afterLogoutMe.status, 401);

    // 4. Recovery endpoint returns 503 when server token is unset
    const noConfigRecovery = await fetch(`${baseUrl}/api/admin/auth/recovery-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        loginId: 'happime.admin',
        serverToken: recoverySecret,
        newPassword: recoveredPw,
      }),
    });
    assert.equal(noConfigRecovery.status, 503);

    // 5. Trigger rate-limit lockout after 5 bad attempts
    for (let i = 0; i < 5; i += 1) {
      const r = await fetch(`${baseUrl}/api/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId: 'happime.admin', password: 'WrongPassword#999' }),
      });
      assert.equal(r.status, 401);
    }
    const lockedRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: 'happime.admin', password: initialTempPw }),
    });
    assert.equal(lockedRes.status, 429);

    // 6. Configure recovery token -> reject invalid token (403)
    process.env.HAPPIME_ADMIN_RECOVERY_TOKEN = recoverySecret;
    const badRecovery = await fetch(`${baseUrl}/api/admin/auth/recovery-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        loginId: 'happime.admin',
        serverToken: 'wrong-server-secret',
        newPassword: recoveredPw,
      }),
    });
    assert.equal(badRecovery.status, 403);

    // 7. Valid server recovery token resets password, clears lockout, and revokes old session
    const goodRecovery = await fetch(`${baseUrl}/api/admin/auth/recovery-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        loginId: 'happime.admin',
        serverToken: recoverySecret,
        newPassword: recoveredPw,
      }),
    });
    assert.equal(goodRecovery.status, 200);

    // Previous session was revoked by recovery
    const staleUntrusted = await fetch(`${baseUrl}/api/admin/auth/me`, {
      headers: { Authorization: `Bearer ${untrustedData.token}` },
    });
    assert.equal(staleUntrusted.status, 401);

    // Recovered password logs in immediately and reaches dashboard without mustChangePassword block
    const recoveredLogin = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loginId: 'happime.admin', password: recoveredPw }),
    });
    assert.equal(recoveredLogin.status, 200);
    const recoveredData = (await recoveredLogin.json()) as any;
    assert.equal(recoveredData.admin.loginId, 'happime.admin');
    assert.equal(recoveredData.admin.mustChangePassword, false);

    const dashRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${recoveredData.token}` },
    });
    assert.equal(dashRes.status, 200);
  } finally {
    server.close();
    if (prevInitPw === undefined) delete process.env.HAPPIME_INITIAL_ADMIN_PASSWORD;
    else process.env.HAPPIME_INITIAL_ADMIN_PASSWORD = prevInitPw;
    if (prevRecoveryToken === undefined) delete process.env.HAPPIME_ADMIN_RECOVERY_TOKEN;
    else process.env.HAPPIME_ADMIN_RECOVERY_TOKEN = prevRecoveryToken;
    closeDbForTests();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


