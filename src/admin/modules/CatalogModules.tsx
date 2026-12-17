import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  Edit3,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Tag,
  X,
} from 'lucide-react';
import {
  adminDownloadCsv,
  adminFetch,
  formatDateTimeIst,
  formatInrPaise,
  hasPerm,
  type AdminProfile,
} from '../adminApi';

// ============================================================================
// 1. PRODUCT MANAGEMENT (OFFICIAL 6 VARIANTS)
// ============================================================================
export function ProductsModule({ admin }: { admin: AdminProfile }) {
  const [variants, setVariants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canWrite = hasPerm(admin, 'products:write');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ variants: any[] }>('/api/admin/products');
      setVariants(res.variants || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      await adminFetch(`/api/admin/products/${editing.variant_id}`, {
        method: 'PATCH',
        body: {
          productName: editing.product_name,
          packName: editing.pack_name,
          sku: editing.sku,
          skuVerified: Boolean(editing.sku_verified),
          barcode: editing.barcode,
          pricePaise: Math.round(Number(editing.priceInr) * 100),
          mrpPaise: editing.mrpInr ? Math.round(Number(editing.mrpInr) * 100) : null,
          costPaise: editing.costInr ? Math.round(Number(editing.costInr) * 100) : null,
          emotionalTagline: editing.emotional_tagline,
          description: editing.description,
          netWeightG: editing.net_weight_g || null,
          shippingWeightG: editing.shipping_weight_g || null,
          taxClass: editing.tax_class,
          visibility: editing.visibility,
          publishStatus: editing.publish_status,
          lowStockThreshold: Number(editing.low_stock_threshold),
        },
      });
      setNotice(`Saved ${editing.product_name} — ${editing.pack_size} Bites.`);
      setEditing(null);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-products-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Product Catalog
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            6 official HappiMe variants. 3D GLB assets and storefront packaging remain protected from overwrite.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-800 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Product & Pack</th>
                <th className="px-4 py-3 font-semibold">Packaging</th>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold text-right">Selling Price</th>
                <th className="px-4 py-3 font-semibold text-right">Unit Cost</th>
                <th className="px-4 py-3 font-semibold text-right">Stock</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    Loading official catalog...
                  </td>
                </tr>
              ) : (
                variants.map((v) => (
                  <tr key={v.variant_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 flex items-center justify-center shrink-0">
                          <img
                            src={v.image_url}
                            alt={v.product_name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {v.product_name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {v.pack_size} Bites · {v.pack_name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {v.packaging_format}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <span className="text-slate-800 dark:text-slate-200">{v.sku}</span>
                      {!v.sku_verified && (
                        <span className="ml-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          Unverified
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatInrPaise(v.price_paise)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-500">
                      {v.cost_paise ? formatInrPaise(v.cost_paise) : 'Not set'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span
                        className={`font-semibold ${
                          v.stock_available <= v.low_stock_threshold
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {v.stock_available}
                      </span>
                      <span className="text-slate-400 text-[11px]"> / {v.stock_reserved} res</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 capitalize">
                        {v.publish_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canWrite ? (
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...v,
                              priceInr: String((v.price_paise / 100).toFixed(0)),
                              mrpInr: v.mrp_paise ? String((v.mrp_paise / 100).toFixed(0)) : '',
                              costInr: v.cost_paise ? String((v.cost_paise / 100).toFixed(0)) : '',
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                      ) : (
                        <span className="text-slate-400">View only</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#101B21] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit {editing.product_name} ({editing.pack_size} Bites)
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">Pack Name</span>
                <input
                  value={editing.pack_name}
                  onChange={(e) => setEditing({ ...editing, pack_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">SKU</span>
                <input
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Selling Price (INR)
                </span>
                <input
                  type="number"
                  min={1}
                  value={editing.priceInr}
                  onChange={(e) => setEditing({ ...editing, priceInr: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Unit Cost (INR — for profit report)
                </span>
                <input
                  type="number"
                  min={0}
                  placeholder="Optional"
                  value={editing.costInr}
                  onChange={(e) => setEditing({ ...editing, costInr: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Shipping Weight (grams)
                </span>
                <input
                  type="number"
                  min={0}
                  value={editing.shipping_weight_g ?? ''}
                  onChange={(e) => setEditing({ ...editing, shipping_weight_g: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Low Stock Threshold
                </span>
                <input
                  type="number"
                  min={0}
                  value={editing.low_stock_threshold}
                  onChange={(e) => setEditing({ ...editing, low_stock_threshold: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(editing.sku_verified)}
                  onChange={(e) => setEditing({ ...editing, sku_verified: e.target.checked })}
                  className="rounded"
                />
                <span className="text-slate-700 dark:text-slate-200 font-medium">
                  Mark SKU as verified with printed packaging & WooCommerce
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveEdit()}
                className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-5 py-2 text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. INVENTORY & BATCH/EXPIRY FEFO MANAGEMENT
// ============================================================================
export function InventoryModule({ admin }: { admin: AdminProfile }) {
  const [data, setData] = useState<{ variants: any[]; batches: any[]; movements: any[] }>({
    variants: [],
    batches: [],
    movements: [],
  });
  const [adjustForm, setAdjustForm] = useState({
    variantId: 'calm-10',
    bucket: 'available',
    delta: '10',
    reason: '',
  });
  const [batchForm, setBatchForm] = useState({
    variantId: 'calm-10',
    batchCode: '',
    quantityAvailable: '',
    manufacturedAt: '',
    expiresAt: '',
    notes: '',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const canWrite = hasPerm(admin, 'inventory:write');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<{ variants: any[]; batches: any[]; movements: any[] }>(
        '/api/admin/inventory',
      );
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load inventory.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/inventory/adjust', {
        method: 'POST',
        body: {
          variantId: adjustForm.variantId,
          bucket: adjustForm.bucket,
          delta: Number(adjustForm.delta),
          reason: adjustForm.reason,
        },
      });
      setMsg('Inventory adjusted and recorded in audit trail.');
      setAdjustForm((f) => ({ ...f, reason: '' }));
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Adjustment failed.');
    }
  };

  const submitBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/inventory/batches', {
        method: 'POST',
        body: {
          ...batchForm,
          quantityAvailable: Number(batchForm.quantityAvailable),
        },
      });
      setMsg('Production batch recorded.');
      setBatchForm({
        variantId: 'calm-10',
        batchCode: '',
        quantityAvailable: '',
        manufacturedAt: '',
        expiresAt: '',
        notes: '',
      });
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Failed to create batch.');
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-inventory-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Inventory & Batch FEFO
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track sellable, reserved, sold, damaged, and returned packs plus food-safety expiry batches.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void adminDownloadCsv('/api/admin/inventory/export.csv', 'happime-inventory.csv')}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {err}
        </div>
      )}

      {/* Stock Ledger Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Variant</th>
              <th className="px-4 py-3 text-right">Available</th>
              <th className="px-4 py-3 text-right">Reserved</th>
              <th className="px-4 py-3 text-right">Sold</th>
              <th className="px-4 py-3 text-right">Damaged</th>
              <th className="px-4 py-3 text-right">Returned</th>
              <th className="px-4 py-3 text-right">Alert At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {data.variants.map((v) => (
              <tr key={v.variant_id}>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                  {v.product_name} · {v.pack_size} Bites{' '}
                  <span className="font-mono text-[11px] text-slate-400 ml-1">{v.sku}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-bold">
                  <span
                    className={
                      v.stock_available <= v.low_stock_threshold
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {v.stock_available}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                  {v.stock_reserved}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                  {v.stock_sold}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-rose-600 dark:text-rose-400">
                  {v.stock_damaged}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-500">
                  {v.stock_returned}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-400">
                  ≤ {v.low_stock_threshold}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canWrite && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Manual Stock Adjustment */}
          <form
            onSubmit={submitAdjustment}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Box className="w-4 h-4 text-[#0B6477]" /> Manual Stock Adjustment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <select
                value={adjustForm.variantId}
                onChange={(e) => setAdjustForm({ ...adjustForm, variantId: e.target.value })}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              >
                {data.variants.map((v) => (
                  <option key={v.variant_id} value={v.variant_id} className="text-slate-900">
                    {v.product_name} ({v.pack_size})
                  </option>
                ))}
              </select>
              <select
                value={adjustForm.bucket}
                onChange={(e) => setAdjustForm({ ...adjustForm, bucket: e.target.value })}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              >
                <option value="available" className="text-slate-900">Available</option>
                <option value="damaged" className="text-slate-900">Damaged</option>
                <option value="returned" className="text-slate-900">Returned</option>
              </select>
              <input
                type="number"
                value={adjustForm.delta}
                onChange={(e) => setAdjustForm({ ...adjustForm, delta: e.target.value })}
                placeholder="+10 or -2"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
              />
            </div>
            <input
              required
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
              placeholder="Audit reason (e.g., Fresh kitchen production run #12)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Record Adjustment
            </button>
          </form>

          {/* Add Production Batch */}
          <form
            onSubmit={submitBatch}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[#0B6477]" /> Add Chocolate Production Batch (FEFO)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <select
                value={batchForm.variantId}
                onChange={(e) => setBatchForm({ ...batchForm, variantId: e.target.value })}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              >
                {data.variants.map((v) => (
                  <option key={v.variant_id} value={v.variant_id} className="text-slate-900">
                    {v.product_name} ({v.pack_size})
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Batch code (e.g. HM-2026-01)"
                value={batchForm.batchCode}
                onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              />
              <input
                required
                type="number"
                min={1}
                placeholder="Quantity"
                value={batchForm.quantityAvailable}
                onChange={(e) => setBatchForm({ ...batchForm, quantityAvailable: e.target.value })}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Manufactured Date</span>
                <input
                  type="date"
                  value={batchForm.manufacturedAt}
                  onChange={(e) => setBatchForm({ ...batchForm, manufacturedAt: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Best Before / Expiry</span>
                <input
                  type="date"
                  value={batchForm.expiresAt}
                  onChange={(e) => setBatchForm({ ...batchForm, expiresAt: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Add Batch & Stock
            </button>
          </form>
        </div>
      )}

      {/* Batch List & Movement History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Active & Recorded Batches ({data.batches.length})
          </h3>
          {data.batches.length === 0 ? (
            <p className="text-xs text-slate-500">
              No batches recorded yet. Enter real manufacturing & expiry dates as batches are packed.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {data.batches.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {b.batch_code} · <span className="font-mono text-slate-500">{b.variant_id}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Exp: {b.expires_at || 'Not set'} · Status: {b.status}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {b.quantity_available} packs
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Recent Stock Movements ({data.movements.length})
          </h3>
          {data.movements.length === 0 ? (
            <p className="text-xs text-slate-500">No inventory movements recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
              {data.movements.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
                >
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                      {m.variant_id} — {m.reason}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatDateTimeIst(m.created_at)} · {m.reference_type}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums">
                    {m.delta_available > 0 ? `+${m.delta_available}` : m.delta_available}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. COMBINATIONS MANAGEMENT (OFFICIAL 4 COMBINATIONS, COMPONENT-LINKED)
// ============================================================================
export function CombosModule({ admin }: { admin: AdminProfile }) {
  const [combos, setCombos] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'combos:write');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<{ combinations: any[] }>('/api/admin/combos');
      setCombos(res.combinations || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load combinations.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveCombo = async () => {
    if (!editing) return;
    setErr('');
    try {
      await adminFetch(`/api/admin/combos/${editing.id}`, {
        method: 'PATCH',
        body: {
          name: editing.name,
          tagline: editing.tagline,
          description: editing.description,
          pricePaise: editing.priceInr ? Math.round(Number(editing.priceInr) * 100) : null,
          availability: editing.availability,
        },
      });
      setMsg(`Updated combination "${editing.name}".`);
      setEditing(null);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save combination.');
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-combos-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Curated Combinations
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          4 official HappiMe combinations. Availability is calculated live from underlying pack stock — never phantom inventory.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {combos.map((c) => (
          <div
            key={c.id}
            data-testid={`combo-card-${c.id}`}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#0B6477] dark:text-[#65C4CF]">
                    {c.editorial_number} · {c.sku}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{c.name}</h3>
                  <p className="text-xs text-slate-500">{c.tagline}</p>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                    c.pricing_status === 'configured' && c.availability === 'published'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {c.pricing_status === 'configured' ? c.availability : 'Price Pending (Draft)'}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total Bites</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {c.total_bites} Bites ({c.calm_bites} Calm + {c.period_bites} Period)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Component Pack Breakdown</span>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {(c.components || [])
                      .map((comp: any) => `${comp.quantity}× ${comp.variantId}`)
                      .join(' + ')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Derived Sellable Stock</span>
                  <span className="font-bold tabular-nums text-[#0B6477] dark:text-[#65C4CF]">
                    {c.derivedAvailableStock} sets available
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Selling Price</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {c.price_paise ? formatInrPaise(c.price_paise) : 'Not configured yet'}
                  </span>
                </div>
              </div>
            </div>

            {canWrite && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">
                  {c.isPurchasable
                    ? 'Active & purchasable on storefront'
                    : 'Hidden from checkout until price & publish are set'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...c,
                      priceInr: c.price_paise ? String((c.price_paise / 100).toFixed(0)) : '',
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" /> Configure Price
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#101B21] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Configure "{editing.name}"
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold">Selling Price (INR — leave blank for unconfigured)</span>
                <input
                  type="number"
                  min={1}
                  placeholder="Enter confirmed combo INR price"
                  value={editing.priceInr}
                  onChange={(e) => setEditing({ ...editing, priceInr: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Storefront Availability</span>
                <select
                  value={editing.availability}
                  onChange={(e) => setEditing({ ...editing, availability: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                >
                  <option value="draft" className="text-slate-900">Draft (Hidden from Checkout)</option>
                  <option value="published" className="text-slate-900">Published (Purchasable if price set)</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveCombo()}
                className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
              >
                Save Combination
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. COUPONS & OFFERS
// ============================================================================
export function CouponsModule({ admin }: { admin: AdminProfile }) {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [form, setForm] = useState({
    code: '',
    type: 'percentage',
    value: '10',
    minOrderInr: '450',
    maxUses: '',
    freeShipping: false,
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'coupons:write');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<{ coupons: any[] }>('/api/admin/coupons');
      setCoupons(res.coupons || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load coupons.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const numericValue =
        form.type === 'fixed' ? Math.round(Number(form.value) * 100) : Math.round(Number(form.value));
      await adminFetch('/api/admin/coupons', {
        method: 'POST',
        body: {
          code: form.code,
          type: form.type,
          value: numericValue,
          minOrderPaise: form.minOrderInr ? Math.round(Number(form.minOrderInr) * 100) : 0,
          maxUses: form.maxUses ? Number(form.maxUses) : null,
          freeShipping: form.freeShipping,
        },
      });
      setMsg(`Coupon ${form.code.toUpperCase()} created.`);
      setForm({ code: '', type: 'percentage', value: '10', minOrderInr: '450', maxUses: '', freeShipping: false });
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not create coupon.');
    }
  };

  const toggleActive = async (id: string, active: boolean) => {
    await adminFetch(`/api/admin/coupons/${id}`, {
      method: 'PATCH',
      body: { active: !active },
    });
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-coupons-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Coupons & Promotional Offers
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Server-validated checkout discount codes. All calculations are enforced authoritatively on the backend.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {err}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={createCoupon}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#0B6477]" /> Create Coupon
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <input
              required
              placeholder="CODE (e.g. WELCOME10)"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-mono uppercase"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
            >
              <option value="percentage" className="text-slate-900">Percentage (%)</option>
              <option value="fixed" className="text-slate-900">Fixed INR Off</option>
            </select>
            <input
              required
              type="number"
              min={1}
              placeholder={form.type === 'percentage' ? 'Discount %' : 'Amount INR'}
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
            />
            <input
              type="number"
              min={0}
              placeholder="Min Order (INR)"
              value={form.minOrderInr}
              onChange={(e) => setForm({ ...form, minOrderInr: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
            />
            <button
              type="submit"
              className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-2 font-semibold cursor-pointer"
            >
              Create Code
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3 text-right">Usage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No coupons configured yet. Create your first code above when ready for promotions.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#0B6477]" /> {c.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.type === 'percentage' ? `${c.value}% off` : `${formatInrPaise(c.value)} off`}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {c.min_order_paise > 0 ? formatInrPaise(c.min_order_paise) : 'None'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {c.used_count} / {c.max_uses ?? '∞'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                        c.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => void toggleActive(c.id, Boolean(c.active))}
                        className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {c.active ? 'Pause' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
