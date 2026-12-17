import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  decryptSecretsRecord,
  hmacSha256Base64,
  hmacSha256Hex,
  sha256Hex,
  timingSafeStringEqual,
} from '../security/crypto';
import { validateExternalIntegrationUrl } from '../security/ssrf';

export type ProviderId =
  | 'woocommerce'
  | 'razorpay'
  | 'shiprocket'
  | 'whatsapp'
  | 'shopify';

export type IntegrationStatus =
  | 'not_configured'
  | 'testing'
  | 'connected'
  | 'action_required'
  | 'connection_failed'
  | 'disabled'
  | 'degraded'
  | 'disconnected';

export type ConfigSource = 'admin_panel' | 'environment' | 'not_configured';

export interface IntegrationRecord {
  provider: ProviderId;
  enabled: boolean;
  mode: 'test' | 'live';
  status: IntegrationStatus;
  configSource: ConfigSource;
  config: Record<string, unknown>;
  secrets: Record<string, string>;
  lastTestedAt: string | null;
  lastSyncedAt: string | null;
  webhookHealth: string;
  lastError: string | null;
}

function hasEnvFallbackForProvider(provider: ProviderId): boolean {
  switch (provider) {
    case 'woocommerce':
      return Boolean(
        process.env.WOOCOMMERCE_STORE_URL?.trim() &&
          process.env.WOOCOMMERCE_CONSUMER_KEY?.trim() &&
          process.env.WOOCOMMERCE_CONSUMER_SECRET?.trim(),
      );
    case 'razorpay':
      return Boolean(
        process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim(),
      );
    case 'shiprocket':
      return Boolean(
        process.env.SHIPROCKET_API_EMAIL?.trim() &&
          process.env.SHIPROCKET_API_PASSWORD?.trim(),
      );
    case 'whatsapp':
      return Boolean(
        process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() &&
          process.env.WHATSAPP_ACCESS_TOKEN?.trim(),
      );
    default:
      return false;
  }
}

export function loadIntegration(
  db: DatabaseSync,
  provider: ProviderId,
): IntegrationRecord {
  const row = db
    .prepare('SELECT * FROM integrations WHERE provider = ?')
    .get(provider) as
    | {
        provider: ProviderId;
        enabled: number;
        mode: 'test' | 'live';
        status: IntegrationStatus;
        config_json: string;
        secrets_enc: string | null;
        last_tested_at: string | null;
        last_synced_at: string | null;
        webhook_health: string;
        last_error: string | null;
      }
    | undefined;

  if (!row) {
    const envHas = hasEnvFallbackForProvider(provider);
    return {
      provider,
      enabled: false,
      mode: 'test',
      status: 'not_configured',
      configSource: envHas ? 'environment' : 'not_configured',
      config: {},
      secrets: {},
      lastTestedAt: null,
      lastSyncedAt: null,
      webhookHealth: 'unverified',
      lastError: null,
    };
  }

  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(row.config_json || '{}');
  } catch {
    config = {};
  }

  const secrets = decryptSecretsRecord(row.secrets_enc);
  const hasDbSecrets = Object.values(secrets).some((v) => Boolean(v && v.trim()));
  const configSource: ConfigSource = hasDbSecrets
    ? 'admin_panel'
    : hasEnvFallbackForProvider(provider)
      ? 'environment'
      : 'not_configured';

  return {
    provider: row.provider,
    enabled: Boolean(row.enabled),
    mode: row.mode,
    status: row.status,
    configSource,
    config,
    secrets,
    lastTestedAt: row.last_tested_at,
    lastSyncedAt: row.last_synced_at,
    webhookHealth: row.webhook_health,
    lastError: row.last_error,
  };
}

export interface HappiMeVariantSyncInput {
  variant_id: string;
  flavour_id: string;
  product_name: string;
  pack_size: number;
  pack_name: string;
  packaging_format: string;
  sku: string;
  price_paise: number;
  stock_available: number;
  shipping_weight_g?: number | null;
  dimensions_json?: string;
  woo_product_id?: string | null;
  woo_variation_id?: string | null;
}

export interface HappiMeComboSyncInput {
  id: string;
  name: string;
  tagline: string;
  description: string;
  sku: string;
  calm_bites: number;
  period_bites: number;
  total_bites: number;
  price_paise: number | null;
  pricing_status: string;
  woo_product_id?: string | null;
}

export interface WooCatalogSyncPreview {
  ok: boolean;
  message: string;
  productsToCreate: Array<{ sku: string; name: string; type: 'variable' | 'combination' }>;
  existingProductsToConnect: Array<{ sku: string; name: string; wooId: number }>;
  variationsToCreate: Array<{
    parentSku: string;
    sku: string;
    packLabel: string;
    priceInr: string;
  }>;
  priceDifferences: Array<{
    sku: string;
    happimePriceInr: string;
    wooPriceInr: string;
  }>;
  missingStockInfo: Array<{ sku: string; note: string }>;
  missingShippingDimensions: Array<{ sku: string; note: string }>;
  missingSkuMappings: Array<{ sku: string; variantId: string }>;
}

/**
 * Clean Modular Commerce Provider Adapter Interface.
 * Authoritative primary provider: WooCommerce REST API v3.
 * Optional future provider: Shopify (explicitly marked Not Implemented).
 */
export interface CommerceProviderAdapter {
  readonly providerId: 'woocommerce' | 'shopify';
  testConnection(): Promise<{ ok: boolean; message: string; details?: Record<string, unknown> }>;
  syncProducts(
    variants: Array<{ variant_id: string; sku: string; price_paise: number; stock_available: number }>,
  ): Promise<{ ok: boolean; synced: number; message: string }>;
}

function classifyWooNetworkError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  if (lower.includes('cert') || lower.includes('ssl') || lower.includes('tls')) {
    return 'HTTPS configuration requires attention. Verify the WooCommerce store SSL certificate.';
  }
  if (lower.includes('enotfound') || lower.includes('eai_again') || lower.includes('dns')) {
    return 'Store URL is incorrect or the domain could not be resolved.';
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return 'Store server is unavailable or timed out while connecting over HTTPS.';
  }
  return 'Store server is unavailable. Confirm your WordPress + WooCommerce site is online over HTTPS.';
}

function classifyWooHttpError(status: number): string {
  if (status === 401) {
    return 'Invalid API credentials. Check your WooCommerce Consumer Key and Consumer Secret.';
  }
  if (status === 403) {
    return 'API permissions are insufficient. Ensure the WooCommerce REST API key has Read/Write access.';
  }
  if (status === 404) {
    return 'WooCommerce is not installed or REST API permalinks (/wp-json/wc/v3/) are not enabled at this Store URL.';
  }
  if (status >= 500) {
    return 'Store server is unavailable or returned an internal server error.';
  }
  return `WooCommerce REST API returned HTTP ${status}. Verify store URL and REST API settings.`;
}

export class WooCommerceAdapter implements CommerceProviderAdapter {
  readonly providerId = 'woocommerce' as const;
  private storeUrl: string;
  private consumerKey: string;
  private consumerSecret: string;

  constructor(record: IntegrationRecord) {
    // Clear precedence: Admin Panel encrypted credentials take priority over optional env vars.
    if (record.configSource === 'admin_panel') {
      this.storeUrl = String(record.config.storeUrl || '').trim();
      this.consumerKey = String(record.secrets.consumerKey || '').trim();
      this.consumerSecret = String(record.secrets.consumerSecret || '').trim();
    } else if (record.configSource === 'environment') {
      this.storeUrl = String(
        record.config.storeUrl || process.env.WOOCOMMERCE_STORE_URL || '',
      ).trim();
      this.consumerKey = String(process.env.WOOCOMMERCE_CONSUMER_KEY || '').trim();
      this.consumerSecret = String(process.env.WOOCOMMERCE_CONSUMER_SECRET || '').trim();
    } else {
      this.storeUrl = String(record.config.storeUrl || '').trim();
      this.consumerKey = '';
      this.consumerSecret = '';
    }
  }

  private getAuthHeaders(): Record<string, string> {
    const basic = Buffer.from(
      `${this.consumerKey}:${this.consumerSecret}`,
      'utf8',
    ).toString('base64');
    return {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  private getValidatedBaseUrl(): { ok: true; url: string } | { ok: false; message: string } {
    if (!this.storeUrl || !this.consumerKey || !this.consumerSecret) {
      return {
        ok: false,
        message: 'Store URL, Consumer Key, and Consumer Secret are required.',
      };
    }
    const check = validateExternalIntegrationUrl(this.storeUrl);
    if (!check.valid || !check.normalizedUrl) {
      return {
        ok: false,
        message: check.reason ?? 'HTTPS configuration requires attention: invalid Store URL.',
      };
    }
    return { ok: true, url: check.normalizedUrl };
  }

  async testConnection() {
    const base = this.getValidatedBaseUrl();
    if (!base.ok) return { ok: false, message: base.message };

    try {
      const res = await fetch(`${base.url}/wp-json/wc/v3/system_status`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return {
          ok: false,
          message: classifyWooHttpError(res.status),
        };
      }
      const data = (await res.json()) as {
        environment?: { version?: string; wp_version?: string };
        settings?: { currency?: string };
      };

      // Non-mutating capability check on products endpoint
      const prodCheck = await fetch(`${base.url}/wp-json/wc/v3/products?per_page=1`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
        signal: AbortSignal.timeout(8000),
      });
      if (!prodCheck.ok) {
        return {
          ok: false,
          message: classifyWooHttpError(prodCheck.status),
        };
      }

      return {
        ok: true,
        message: `Connected to WooCommerce REST API v3 (${data.settings?.currency ?? 'INR'}).`,
        details: {
          version: data.environment?.version ?? 'unknown',
          wpVersion: data.environment?.wp_version ?? 'unknown',
          currency: data.settings?.currency ?? 'INR',
        },
      };
    } catch (err) {
      return {
        ok: false,
        message: classifyWooNetworkError(err),
      };
    }
  }

  private async fetchProductsBySku(
    baseUrl: string,
    sku: string,
  ): Promise<Array<{ id: number; name: string; sku: string; regular_price?: string; type?: string }>> {
    const res = await fetch(
      `${baseUrl}/wp-json/wc/v3/products?sku=${encodeURIComponent(sku)}&per_page=10`,
      { headers: this.getAuthHeaders(), signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) {
      throw new Error(classifyWooHttpError(res.status));
    }
    return (await res.json()) as Array<{
      id: number;
      name: string;
      sku: string;
      regular_price?: string;
      type?: string;
    }>;
  }

  private async fetchVariations(
    baseUrl: string,
    productId: number,
  ): Promise<
    Array<{
      id: number;
      sku: string;
      regular_price?: string;
      stock_quantity?: number | null;
      weight?: string;
    }>
  > {
    const res = await fetch(
      `${baseUrl}/wp-json/wc/v3/products/${productId}/variations?per_page=50`,
      { headers: this.getAuthHeaders(), signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return [];
    return (await res.json()) as Array<{
      id: number;
      sku: string;
      regular_price?: string;
      stock_quantity?: number | null;
      weight?: string;
    }>;
  }

  async previewCatalogSync(
    variants: HappiMeVariantSyncInput[],
    combinations: HappiMeComboSyncInput[],
  ): Promise<WooCatalogSyncPreview> {
    const base = this.getValidatedBaseUrl();
    if (!base.ok) {
      return {
        ok: false,
        message: base.message,
        productsToCreate: [],
        existingProductsToConnect: [],
        variationsToCreate: [],
        priceDifferences: [],
        missingStockInfo: [],
        missingShippingDimensions: [],
        missingSkuMappings: [],
      };
    }

    const parentDefs = [
      { sku: 'HM-CALM-PARENT', name: 'Happy Calm Bites', flavourId: 'bergamot' },
      { sku: 'HM-PERIOD-PARENT', name: 'Happy Period Bites', flavourId: 'fig' },
    ];

    const productsToCreate: WooCatalogSyncPreview['productsToCreate'] = [];
    const existingProductsToConnect: WooCatalogSyncPreview['existingProductsToConnect'] = [];
    const variationsToCreate: WooCatalogSyncPreview['variationsToCreate'] = [];
    const priceDifferences: WooCatalogSyncPreview['priceDifferences'] = [];
    const missingStockInfo: WooCatalogSyncPreview['missingStockInfo'] = [];
    const missingShippingDimensions: WooCatalogSyncPreview['missingShippingDimensions'] = [];
    const missingSkuMappings: WooCatalogSyncPreview['missingSkuMappings'] = [];

    try {
      for (const parent of parentDefs) {
        const matched = await this.fetchProductsBySku(base.url, parent.sku);
        const parentVariants = variants.filter((v) => v.flavour_id === parent.flavourId);
        let existingVariations: Array<{
          id: number;
          sku: string;
          regular_price?: string;
          stock_quantity?: number | null;
        }> = [];

        if (matched.length > 0) {
          existingProductsToConnect.push({
            sku: parent.sku,
            name: parent.name,
            wooId: matched[0].id,
          });
          existingVariations = await this.fetchVariations(base.url, matched[0].id);
        } else {
          productsToCreate.push({ sku: parent.sku, name: parent.name, type: 'variable' });
        }

        for (const v of parentVariants) {
          const officialPrice = (v.price_paise / 100).toFixed(2);
          const matchedVar = existingVariations.find(
            (ev) => ev.sku.toUpperCase() === v.sku.toUpperCase(),
          );
          if (!matchedVar) {
            variationsToCreate.push({
              parentSku: parent.sku,
              sku: v.sku,
              packLabel: `${v.pack_size} Bites — ${v.pack_name} (${v.packaging_format === 'jar' ? 'Plastic Jar' : 'Pouch'})`,
              priceInr: `₹${(v.price_paise / 100).toFixed(0)}`,
            });
          } else if (
            matchedVar.regular_price &&
            Number(matchedVar.regular_price).toFixed(2) !== officialPrice
          ) {
            priceDifferences.push({
              sku: v.sku,
              happimePriceInr: `₹${(v.price_paise / 100).toFixed(0)}`,
              wooPriceInr: `₹${matchedVar.regular_price}`,
            });
          }

          if (!v.woo_variation_id) {
            missingSkuMappings.push({ sku: v.sku, variantId: v.variant_id });
          }
          if (!v.shipping_weight_g) {
            missingShippingDimensions.push({
              sku: v.sku,
              note: 'Shipping weight & dimensions not yet entered by owner.',
            });
          }
          if (v.stock_available <= 0) {
            missingStockInfo.push({
              sku: v.sku,
              note: 'Available stock is 0 — update real physical stock before live launch.',
            });
          }
        }
      }

      for (const combo of combinations) {
        const matched = await this.fetchProductsBySku(base.url, combo.sku);
        if (matched.length > 0) {
          existingProductsToConnect.push({
            sku: combo.sku,
            name: combo.name,
            wooId: matched[0].id,
          });
        } else {
          productsToCreate.push({ sku: combo.sku, name: combo.name, type: 'combination' });
        }
      }

      return {
        ok: true,
        message: 'Catalog preview ready. Review changes before confirming synchronization.',
        productsToCreate,
        existingProductsToConnect,
        variationsToCreate,
        priceDifferences,
        missingStockInfo,
        missingShippingDimensions,
        missingSkuMappings,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : classifyWooNetworkError(err),
        productsToCreate,
        existingProductsToConnect,
        variationsToCreate,
        priceDifferences,
        missingStockInfo,
        missingShippingDimensions,
        missingSkuMappings,
      };
    }
  }

  async executeCatalogSync(
    db: DatabaseSync,
    variants: HappiMeVariantSyncInput[],
    combinations: HappiMeComboSyncInput[],
  ): Promise<{
    ok: boolean;
    createdProducts: number;
    connectedProducts: number;
    createdVariations: number;
    updatedVariations: number;
    message: string;
  }> {
    const base = this.getValidatedBaseUrl();
    if (!base.ok) {
      return {
        ok: false,
        createdProducts: 0,
        connectedProducts: 0,
        createdVariations: 0,
        updatedVariations: 0,
        message: base.message,
      };
    }

    const parentDefs = [
      {
        sku: 'HM-CALM-PARENT',
        name: 'Happy Calm Bites',
        flavourId: 'bergamot',
        description:
          'Dark chocolate bites crafted for calm everyday rituals. Available in 10 Bites Trial Pack (Pouch), 15 Bites Little Ritual Pack (Plastic Jar), and 28 Bites Everyday Pack (Plastic Jar).',
      },
      {
        sku: 'HM-PERIOD-PARENT',
        name: 'Happy Period Bites',
        flavourId: 'fig',
        description:
          'Dark chocolate bites crafted with kindness for period days. Available in 10 Bites Trial Pack (Pouch), 15 Bites Little Ritual Pack (Plastic Jar), and 28 Bites Everyday Pack (Plastic Jar).',
      },
    ];

    let createdProducts = 0;
    let connectedProducts = 0;
    let createdVariations = 0;
    let updatedVariations = 0;
    const nowIso = new Date().toISOString();

    try {
      for (const parent of parentDefs) {
        const parentVariants = variants.filter((v) => v.flavour_id === parent.flavourId);
        const matched = await this.fetchProductsBySku(base.url, parent.sku);
        let parentWooId: number;

        if (matched.length > 0) {
          parentWooId = matched[0].id;
          connectedProducts += 1;
        } else {
          const createRes = await fetch(`${base.url}/wp-json/wc/v3/products`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify({
              name: parent.name,
              type: 'variable',
              sku: parent.sku,
              status: 'publish',
              description: parent.description,
              attributes: [
                {
                  name: 'Pack Size',
                  visible: true,
                  variation: true,
                  options: parentVariants.map((v) => `${v.pack_size} Bites — ${v.pack_name}`),
                },
              ],
            }),
            signal: AbortSignal.timeout(10000),
          });
          if (!createRes.ok) {
            throw new Error(classifyWooHttpError(createRes.status));
          }
          const created = (await createRes.json()) as { id: number };
          parentWooId = created.id;
          createdProducts += 1;
        }

        const existingVars = await this.fetchVariations(base.url, parentWooId);
        for (const v of parentVariants) {
          const packOption = `${v.pack_size} Bites — ${v.pack_name}`;
          const regularPrice = (v.price_paise / 100).toFixed(2);
          const matchedVar = existingVars.find(
            (ev) => ev.sku.toUpperCase() === v.sku.toUpperCase(),
          );

          const variationPayload: Record<string, unknown> = {
            sku: v.sku,
            regular_price: regularPrice,
            attributes: [{ name: 'Pack Size', option: packOption }],
            meta_data: [
              { key: '_happime_variant_id', value: v.variant_id },
              { key: '_happime_packaging_format', value: v.packaging_format },
              { key: '_happime_pack_size', value: String(v.pack_size) },
            ],
          };
          if (v.shipping_weight_g && v.shipping_weight_g > 0) {
            variationPayload.weight = String(v.shipping_weight_g);
          }

          let wooVariationId: number;
          if (matchedVar) {
            const updRes = await fetch(
              `${base.url}/wp-json/wc/v3/products/${parentWooId}/variations/${matchedVar.id}`,
              {
                method: 'PUT',
                headers: this.getAuthHeaders(),
                body: JSON.stringify(variationPayload),
                signal: AbortSignal.timeout(10000),
              },
            );
            if (!updRes.ok) {
              throw new Error(classifyWooHttpError(updRes.status));
            }
            wooVariationId = matchedVar.id;
            updatedVariations += 1;
          } else {
            const addRes = await fetch(
              `${base.url}/wp-json/wc/v3/products/${parentWooId}/variations`,
              {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify(variationPayload),
                signal: AbortSignal.timeout(10000),
              },
            );
            if (!addRes.ok) {
              throw new Error(classifyWooHttpError(addRes.status));
            }
            const createdVar = (await addRes.json()) as { id: number };
            wooVariationId = createdVar.id;
            createdVariations += 1;
          }

          db.prepare(`
            UPDATE products_variants
            SET woo_product_id = ?, woo_variation_id = ?, sku_verified = 1, updated_at = ?
            WHERE variant_id = ?
          `).run(String(parentWooId), String(wooVariationId), nowIso, v.variant_id);
        }
      }

      // Sync the 4 official HappiMe combinations (draft if owner hasn't configured selling price yet)
      for (const combo of combinations) {
        const matched = await this.fetchProductsBySku(base.url, combo.sku);
        const comboPayload: Record<string, unknown> = {
          name: combo.name,
          type: 'simple',
          sku: combo.sku,
          status: combo.price_paise && combo.price_paise > 0 ? 'publish' : 'draft',
          short_description: combo.tagline,
          description: combo.description,
          meta_data: [
            { key: '_happime_combination_id', value: combo.id },
            { key: '_happime_calm_bites', value: String(combo.calm_bites) },
            { key: '_happime_period_bites', value: String(combo.period_bites) },
            { key: '_happime_total_bites', value: String(combo.total_bites) },
          ],
        };
        if (combo.price_paise && combo.price_paise > 0) {
          comboPayload.regular_price = (combo.price_paise / 100).toFixed(2);
        }

        let comboWooId: number;
        if (matched.length > 0) {
          const updRes = await fetch(`${base.url}/wp-json/wc/v3/products/${matched[0].id}`, {
            method: 'PUT',
            headers: this.getAuthHeaders(),
            body: JSON.stringify(comboPayload),
            signal: AbortSignal.timeout(10000),
          });
          if (!updRes.ok) {
            throw new Error(classifyWooHttpError(updRes.status));
          }
          comboWooId = matched[0].id;
          connectedProducts += 1;
        } else {
          const createRes = await fetch(`${base.url}/wp-json/wc/v3/products`, {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: JSON.stringify(comboPayload),
            signal: AbortSignal.timeout(10000),
          });
          if (!createRes.ok) {
            throw new Error(classifyWooHttpError(createRes.status));
          }
          const created = (await createRes.json()) as { id: number };
          comboWooId = created.id;
          createdProducts += 1;
        }

        db.prepare('UPDATE combinations SET woo_product_id = ?, updated_at = ? WHERE id = ?').run(
          String(comboWooId),
          nowIso,
          combo.id,
        );
      }

      db.prepare('UPDATE integrations SET last_synced_at = ?, updated_at = ? WHERE provider = ?').run(
        nowIso,
        nowIso,
        'woocommerce',
      );

      return {
        ok: true,
        createdProducts,
        connectedProducts,
        createdVariations,
        updatedVariations,
        message: `Catalog synchronized safely without duplicates (${createdProducts} created, ${connectedProducts} connected, ${createdVariations} new variations, ${updatedVariations} updated variations).`,
      };
    } catch (err) {
      return {
        ok: false,
        createdProducts,
        connectedProducts,
        createdVariations,
        updatedVariations,
        message: err instanceof Error ? err.message : classifyWooNetworkError(err),
      };
    }
  }

  async syncOrdersFromWoo(db: DatabaseSync): Promise<{
    ok: boolean;
    imported: number;
    updated: number;
    message: string;
  }> {
    const base = this.getValidatedBaseUrl();
    if (!base.ok) return { ok: false, imported: 0, updated: 0, message: base.message };

    try {
      const res = await fetch(`${base.url}/wp-json/wc/v3/orders?per_page=50&orderby=date&order=desc`, {
        headers: this.getAuthHeaders(),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        return { ok: false, imported: 0, updated: 0, message: classifyWooHttpError(res.status) };
      }
      const wooOrders = (await res.json()) as Array<{
        id: number;
        number?: string;
        status: string;
        total: string;
        currency?: string;
        payment_method?: string;
        date_created_gmt?: string;
        billing?: {
          first_name?: string;
          last_name?: string;
          email?: string;
          phone?: string;
          address_1?: string;
          city?: string;
          state?: string;
          postcode?: string;
        };
        shipping?: {
          first_name?: string;
          last_name?: string;
          address_1?: string;
          city?: string;
          state?: string;
          postcode?: string;
        };
        line_items?: Array<{
          sku?: string;
          name: string;
          quantity: number;
          total: string;
        }>;
      }>;

      let imported = 0;
      let updated = 0;
      const nowIso = new Date().toISOString();

      const mapWooStatus = (s: string): { orderStatus: string; paymentStatus: string; fulfilmentStatus: string } => {
        switch (s) {
          case 'processing':
            return { orderStatus: 'confirmed', paymentStatus: 'captured', fulfilmentStatus: 'awaiting_packing' };
          case 'completed':
            return { orderStatus: 'completed', paymentStatus: 'captured', fulfilmentStatus: 'delivered' };
          case 'cancelled':
          case 'failed':
            return { orderStatus: 'cancelled', paymentStatus: 'failed', fulfilmentStatus: 'cancelled' };
          case 'refunded':
            return { orderStatus: 'completed', paymentStatus: 'refunded', fulfilmentStatus: 'delivered' };
          case 'on-hold':
            return { orderStatus: 'on_hold', paymentStatus: 'pending', fulfilmentStatus: 'unfulfilled' };
          default:
            return { orderStatus: 'received', paymentStatus: 'pending', fulfilmentStatus: 'unfulfilled' };
        }
      };

      for (const wo of wooOrders) {
        const wooId = String(wo.id);
        const mapped = mapWooStatus(wo.status);
        const existing = db
          .prepare('SELECT id, order_status FROM orders WHERE woo_order_id = ?')
          .get(wooId) as { id: string; order_status: string } | undefined;

        if (existing) {
          db.prepare(
            'UPDATE orders SET order_status = ?, payment_status = ?, fulfilment_status = ?, updated_at = ? WHERE id = ?',
          ).run(mapped.orderStatus, mapped.paymentStatus, mapped.fulfilmentStatus, nowIso, existing.id);
          updated += 1;
          continue;
        }

        const totalPaise = Math.max(0, Math.round(Number(wo.total || 0) * 100));
        const orderNumber = `WC-${wo.number || wooId}`;
        const customerName =
          `${wo.billing?.first_name || ''} ${wo.billing?.last_name || ''}`.trim() || 'WooCommerce Customer';
        const customerEmail = (wo.billing?.email || '').trim().toLowerCase() || `woo-${wooId}@customer.local`;
        const customerPhone = (wo.billing?.phone || '').trim();
        const items = (wo.line_items || []).map((li) => ({
          kind: 'variant',
          id: li.sku || 'woo-item',
          sku: li.sku || '',
          name: li.name,
          packName: 'WooCommerce',
          quantity: li.quantity,
          totalBites: 0,
          lineTotalPaise: Math.round(Number(li.total || 0) * 100),
        }));
        const shippingAddr = {
          fullName: `${wo.shipping?.first_name || wo.billing?.first_name || ''} ${wo.shipping?.last_name || wo.billing?.last_name || ''}`.trim(),
          phone: customerPhone,
          line1: wo.shipping?.address_1 || wo.billing?.address_1 || '',
          city: wo.shipping?.city || wo.billing?.city || '',
          state: wo.shipping?.state || wo.billing?.state || '',
          pincode: wo.shipping?.postcode || wo.billing?.postcode || '',
        };
        const trackingToken = crypto.randomBytes(16).toString('hex');
        const createdAt = wo.date_created_gmt ? `${wo.date_created_gmt}Z` : nowIso;

        db.prepare(`
          INSERT OR IGNORE INTO orders (
            id, order_number, env_mode, customer_name, customer_email, customer_phone,
            billing_address_json, shipping_address_json, items_json,
            subtotal_paise, discount_paise, shipping_paise, cod_fee_paise, tax_paise, total_paise,
            currency, payment_method, order_status, payment_status, fulfilment_status,
            shipment_status, return_status, woo_order_id, timeline_json, tracking_token_hash,
            created_at, updated_at
          ) VALUES (?, ?, 'production', ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?, ?, ?, ?, ?, 'not_created', 'none', ?, ?, ?, ?, ?)
        `).run(
          `ord_${crypto.randomUUID()}`,
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          JSON.stringify(shippingAddr),
          JSON.stringify(shippingAddr),
          JSON.stringify(items),
          totalPaise,
          totalPaise,
          wo.currency || 'INR',
          wo.payment_method === 'cod' ? 'cod' : 'razorpay',
          mapped.orderStatus,
          mapped.paymentStatus,
          mapped.fulfilmentStatus,
          wooId,
          JSON.stringify([
            {
              at: createdAt,
              event: 'woocommerce.order_synced',
              label: `Synchronized from WooCommerce order #${wo.number || wooId} (${wo.status})`,
              actor: 'woocommerce_sync',
            },
          ]),
          sha256Hex(trackingToken),
          createdAt,
          nowIso,
        );
        imported += 1;
      }

      db.prepare('UPDATE integrations SET last_synced_at = ?, updated_at = ? WHERE provider = ?').run(
        nowIso,
        nowIso,
        'woocommerce',
      );

      return {
        ok: true,
        imported,
        updated,
        message: `Synchronized WooCommerce orders (${imported} imported, ${updated} updated).`,
      };
    } catch (err) {
      return {
        ok: false,
        imported: 0,
        updated: 0,
        message: classifyWooNetworkError(err),
      };
    }
  }

  async pushOrderStatusToWoo(wooOrderId: string, orderStatus: string): Promise<{ ok: boolean; message: string }> {
    const base = this.getValidatedBaseUrl();
    if (!base.ok || !wooOrderId) return { ok: false, message: 'WooCommerce not connected or order unlinked.' };

    const wooStatusMap: Record<string, string> = {
      received: 'pending',
      confirmed: 'processing',
      processing: 'processing',
      on_hold: 'on-hold',
      completed: 'completed',
      cancelled: 'cancelled',
    };
    const nextWooStatus = wooStatusMap[orderStatus];
    if (!nextWooStatus) return { ok: false, message: 'No mapped WooCommerce status.' };

    try {
      const res = await fetch(`${base.url}/wp-json/wc/v3/orders/${encodeURIComponent(wooOrderId)}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ status: nextWooStatus }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return { ok: false, message: classifyWooHttpError(res.status) };
      return { ok: true, message: `Updated WooCommerce order #${wooOrderId} to ${nextWooStatus}.` };
    } catch (err) {
      return { ok: false, message: classifyWooNetworkError(err) };
    }
  }

  async syncProducts(
    variants: Array<{ variant_id: string; sku: string; price_paise: number; stock_available: number }>,
  ) {
    const base = this.getValidatedBaseUrl();
    if (!base.ok) {
      return { ok: false, synced: 0, message: base.message };
    }
    let synced = 0;
    for (const v of variants) {
      const matched = await this.fetchProductsBySku(base.url, v.sku);
      if (matched.length > 0) {
        await fetch(`${base.url}/wp-json/wc/v3/products/${matched[0].id}`, {
          method: 'PUT',
          headers: this.getAuthHeaders(),
          body: JSON.stringify({
            regular_price: (v.price_paise / 100).toFixed(2),
            manage_stock: true,
            stock_quantity: v.stock_available,
          }),
          signal: AbortSignal.timeout(8000),
        });
        synced += 1;
      }
    }
    return { ok: true, synced, message: `Synchronised ${synced} WooCommerce SKUs.` };
  }
}

export class ShopifyFutureAdapter implements CommerceProviderAdapter {
  readonly providerId = 'shopify' as const;

  async testConnection() {
    return {
      ok: false,
      message:
        'Shopify connectivity is an optional future adapter and is not implemented or active. WooCommerce is the authoritative free-first commerce engine.',
    };
  }

  async syncProducts() {
    return {
      ok: false,
      synced: 0,
      message: 'Shopify adapter is not implemented.',
    };
  }
}

export function verifyRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
  keySecret: string,
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !signature || !keySecret) return false;
  const expected = hmacSha256Hex(
    keySecret,
    `${razorpayOrderId}|${razorpayPaymentId}`,
  );
  return timingSafeStringEqual(expected, signature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: Buffer | string,
  signature: string,
  webhookSecret: string,
): boolean {
  if (!signature || !webhookSecret) return false;
  const expected = hmacSha256Hex(webhookSecret, rawBody);
  return timingSafeStringEqual(expected, signature);
}

export function verifyWooCommerceWebhookSignature(
  rawBody: Buffer | string,
  signatureHeader: string,
  webhookSecret: string,
): boolean {
  if (!signatureHeader || !webhookSecret) return false;
  const expected = hmacSha256Base64(webhookSecret, rawBody);
  return timingSafeStringEqual(expected, signatureHeader);
}

export function verifyWhatsAppWebhookSignature(
  rawBody: Buffer | string,
  signatureHeader: string,
  appSecret: string,
): boolean {
  if (!signatureHeader || !appSecret) return false;
  const clean = signatureHeader.replace(/^sha256=/i, '');
  const expected = hmacSha256Hex(appSecret, rawBody);
  return timingSafeStringEqual(expected, clean);
}

export class RazorpayAdapter {
  private keyId: string;
  private keySecret: string;

  constructor(record: IntegrationRecord) {
    if (record.configSource === 'admin_panel') {
      this.keyId = String(record.config.keyId || '').trim();
      this.keySecret = String(record.secrets.keySecret || '').trim();
    } else if (record.configSource === 'environment') {
      this.keyId = String(record.config.keyId || process.env.RAZORPAY_KEY_ID || '').trim();
      this.keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
    } else {
      this.keyId = String(record.config.keyId || '').trim();
      this.keySecret = '';
    }
  }

  private getAuthHeaders(): Record<string, string> {
    const basic = Buffer.from(`${this.keyId}:${this.keySecret}`, 'utf8').toString(
      'base64',
    );
    return {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/json',
    };
  }

  isConfigured(): boolean {
    return Boolean(this.keyId && this.keySecret);
  }

  getPublicKeyId(): string {
    return this.keyId;
  }

  getKeySecret(): string {
    return this.keySecret;
  }

  async testConnection() {
    if (!this.keyId || !this.keySecret) {
      return { ok: false, message: 'Razorpay Key ID and Key Secret are required.' };
    }
    try {
      const res = await fetch('https://api.razorpay.com/v1/orders?count=1', {
        headers: this.getAuthHeaders(),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return {
          ok: false,
          message:
            res.status === 401
              ? 'Invalid Razorpay API credentials. Verify your Key ID and Key Secret.'
              : `Razorpay API returned HTTP ${res.status}. Verify Key ID and Key Secret.`,
        };
      }
      return {
        ok: true,
        message: `Connected to Razorpay (${this.keyId.startsWith('rzp_test_') ? 'Test Mode' : 'Live Mode'}).`,
      };
    } catch {
      return {
        ok: false,
        message: 'Unable to reach Razorpay API. Check network connectivity and try again.',
      };
    }
  }

  async createOrder(params: { amountPaise: number; receipt: string; notes?: Record<string, string> }) {
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: 'INR',
        receipt: params.receipt,
        notes: params.notes ?? {},
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      throw new Error(`Razorpay order creation failed (HTTP ${res.status}).`);
    }
    return (await res.json()) as { id: string; amount: number; currency: string; status: string };
  }

  async fetchPayment(paymentId: string) {
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
      { headers: this.getAuthHeaders(), signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) {
      throw new Error(`Unable to fetch Razorpay payment (HTTP ${res.status}).`);
    }
    return (await res.json()) as {
      id: string;
      order_id: string;
      amount: number;
      currency: string;
      status: string;
      method: string;
      captured: boolean;
    };
  }

  async createRefund(paymentId: string, amountPaise: number, reason: string) {
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`,
      {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          amount: amountPaise,
          notes: { reason },
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!res.ok) {
      throw new Error(`Razorpay refund failed (HTTP ${res.status}).`);
    }
    return (await res.json()) as { id: string; amount: number; status: string };
  }
}

export class ShiprocketAdapter {
  private email: string;
  private password: string;
  private static tokenCache: { email: string; token: string; expiresAt: number } | null = null;

  constructor(record: IntegrationRecord) {
    if (record.configSource === 'admin_panel') {
      this.email = String(record.config.apiEmail || '').trim();
      this.password = String(record.secrets.apiPassword || '').trim();
    } else if (record.configSource === 'environment') {
      this.email = String(record.config.apiEmail || process.env.SHIPROCKET_API_EMAIL || '').trim();
      this.password = String(process.env.SHIPROCKET_API_PASSWORD || '').trim();
    } else {
      this.email = String(record.config.apiEmail || '').trim();
      this.password = '';
    }
  }

  private async getToken(): Promise<string> {
    if (!this.email || !this.password) {
      throw new Error('Shiprocket API user email and password are required.');
    }
    const cached = ShiprocketAdapter.tokenCache;
    if (cached && cached.email === this.email && cached.expiresAt > Date.now() + 60_000) {
      return cached.token;
    }
    const res = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: this.email, password: this.password }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      throw new Error(
        res.status === 401 || res.status === 403
          ? 'Invalid Shiprocket API user credentials.'
          : `Shiprocket authentication failed (HTTP ${res.status}).`,
      );
    }
    const data = (await res.json()) as { token?: string };
    if (!data.token) {
      throw new Error('Shiprocket did not return an authentication token.');
    }
    ShiprocketAdapter.tokenCache = {
      email: this.email,
      token: data.token,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };
    return data.token;
  }

  async testConnection() {
    if (!this.email || !this.password) {
      return { ok: false, message: 'Shiprocket API email and password are required.' };
    }
    try {
      await this.getToken();
      return { ok: true, message: 'Authenticated with official Shiprocket API.' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Shiprocket connection failed.',
      };
    }
  }

  async checkServiceability(params: {
    pickupPincode: string;
    deliveryPincode: string;
    weightKg: number;
    cod: boolean;
  }) {
    const token = await this.getToken();
    const qs = new URLSearchParams({
      pickup_postcode: params.pickupPincode,
      delivery_postcode: params.deliveryPincode,
      weight: String(Math.max(0.1, params.weightKg)),
      cod: params.cod ? '1' : '0',
    });
    const res = await fetch(
      `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?${qs.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!res.ok) {
      throw new Error(`Shiprocket serviceability check failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as {
      data?: {
        available_courier_companies?: Array<{
          courier_company_id: number;
          courier_name: string;
          rate: number;
          etd: string;
          cod: number;
        }>;
      };
    };
    return data.data?.available_courier_companies ?? [];
  }

  async createAdhocOrder(payload: Record<string, unknown>) {
    const token = await this.getToken();
    const res = await fetch(
      'https://apiv2.shiprocket.in/v1/external/orders/create/adhoc',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
      },
    );
    if (!res.ok) {
      throw new Error(`Shiprocket order creation failed (HTTP ${res.status}).`);
    }
    return (await res.json()) as {
      order_id?: number;
      shipment_id?: number;
      awb_code?: string;
      courier_name?: string;
    };
  }
}

export class WhatsAppCloudAdapter {
  private apiVersion: string;
  private wabaId: string;
  private phoneNumberId: string;
  private accessToken: string;

  constructor(record: IntegrationRecord) {
    this.apiVersion = String(
      record.config.apiVersion || process.env.WHATSAPP_API_VERSION || 'v21.0',
    ).trim();
    if (record.configSource === 'admin_panel') {
      this.wabaId = String(record.config.wabaId || '').trim();
      this.phoneNumberId = String(record.config.phoneNumberId || '').trim();
      this.accessToken = String(record.secrets.accessToken || '').trim();
    } else if (record.configSource === 'environment') {
      this.wabaId = String(record.config.wabaId || process.env.WHATSAPP_WABA_ID || '').trim();
      this.phoneNumberId = String(
        record.config.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID || '',
      ).trim();
      this.accessToken = String(process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
    } else {
      this.wabaId = String(record.config.wabaId || '').trim();
      this.phoneNumberId = String(record.config.phoneNumberId || '').trim();
      this.accessToken = '';
    }
  }

  async testConnection() {
    if (!this.phoneNumberId || !this.accessToken) {
      return {
        ok: false,
        message: 'Phone Number ID and Meta Cloud API Access Token are required.',
      };
    }
    try {
      const res = await fetch(
        `https://graph.facebook.com/${encodeURIComponent(this.apiVersion)}/${encodeURIComponent(this.phoneNumberId)}?fields=verified_name,display_phone_number,quality_rating`,
        {
          headers: { Authorization: `Bearer ${this.accessToken}` },
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!res.ok) {
        return {
          ok: false,
          message:
            res.status === 401 || res.status === 403
              ? 'Invalid Meta WhatsApp Access Token or insufficient permissions.'
              : `Meta WhatsApp Cloud API returned HTTP ${res.status}. Verify Phone Number ID and API version.`,
        };
      }
      const data = (await res.json()) as {
        verified_name?: string;
        display_phone_number?: string;
      };
      return {
        ok: true,
        message: `Connected to Meta WhatsApp Business (${data.display_phone_number ?? this.phoneNumberId}).`,
      };
    } catch {
      return {
        ok: false,
        message: 'Unable to reach Meta Graph API. Check network connectivity and try again.',
      };
    }
  }

  async syncTemplates() {
    if (!this.wabaId || !this.accessToken) {
      throw new Error('WhatsApp Business Account ID and Access Token are required to sync templates.');
    }
    const res = await fetch(
      `https://graph.facebook.com/${encodeURIComponent(this.apiVersion)}/${encodeURIComponent(this.wabaId)}/message_templates?limit=50`,
      {
        headers: { Authorization: `Bearer ${this.accessToken}` },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!res.ok) {
      throw new Error(`Meta template sync failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as {
      data?: Array<{
        id: string;
        name: string;
        status: string;
        category: string;
        language: string;
      }>;
    };
    return data.data ?? [];
  }

  async sendMessage(params: {
    to: string;
    type: 'text' | 'template';
    textBody?: string;
    templateName?: string;
    languageCode?: string;
    templateParams?: string[];
  }) {
    if (!this.phoneNumberId || !this.accessToken) {
      throw new Error('WhatsApp Cloud API is not configured.');
    }
    const payload =
      params.type === 'template'
        ? {
            messaging_product: 'whatsapp',
            to: params.to.replace(/[^\d]/g, ''),
            type: 'template',
            template: {
              name: params.templateName,
              language: { code: params.languageCode || 'en' },
              components:
                params.templateParams && params.templateParams.length > 0
                  ? [
                      {
                        type: 'body',
                        parameters: params.templateParams.map((text) => ({
                          type: 'text',
                          text,
                        })),
                      },
                    ]
                  : [],
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: params.to.replace(/[^\d]/g, ''),
            type: 'text',
            text: { body: params.textBody || '' },
          };

    const res = await fetch(
      `https://graph.facebook.com/${encodeURIComponent(this.apiVersion)}/${encodeURIComponent(this.phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!res.ok) {
      throw new Error(`WhatsApp send failed (HTTP ${res.status}).`);
    }
    return (await res.json()) as { messages?: Array<{ id: string }> };
  }
}
