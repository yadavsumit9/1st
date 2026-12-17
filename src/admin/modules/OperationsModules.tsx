import { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  Download,
  RotateCcw,
  Search,
  Truck,
  Undo2,
  Users,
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
// 1. SHIPPING & SHIPROCKET FULFILMENT
// ============================================================================
export function ShippingModule({ admin }: { admin: AdminProfile }) {
  const [shipments, setShipments] = useState<any[]>([]);
  const [eligibleOrders, setEligibleOrders] = useState<any[]>([]);
  const [form, setForm] = useState({
    orderId: '',
    weightG: '350',
    courierName: '',
    awbNumber: '',
    useShiprocketApi: false,
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'shipping:write');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<{ shipments: any[]; eligibleOrders: any[] }>(
        '/api/admin/shipments',
      );
      setShipments(res.shipments || []);
      setEligibleOrders(res.eligibleOrders || []);
      if (res.eligibleOrders?.length > 0) {
        const firstOrderId = res.eligibleOrders[0].id;
        setForm((f) => (f.orderId ? f : { ...f, orderId: firstOrderId }));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load shipments.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/shipments', {
        method: 'POST',
        body: {
          orderId: form.orderId,
          weightG: Number(form.weightG),
          courierName: form.courierName || undefined,
          awbNumber: form.awbNumber || undefined,
          useShiprocketApi: form.useShiprocketApi,
        },
      });
      setMsg('Shipment created and linked to order.');
      setForm({ orderId: '', weightG: '350', courierName: '', awbNumber: '', useShiprocketApi: false });
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Failed to create shipment.');
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-shipping-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Shipping & Shiprocket Fulfilment
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dispatch confirmed orders via Shiprocket API or enter manual courier AWBs. Duplicate shipments are blocked automatically.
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

      {canWrite && (
        <form
          onSubmit={createShipment}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#0B6477]" /> Create Shipment ({eligibleOrders.length} eligible confirmed orders)
          </h3>
          {eligibleOrders.length === 0 ? (
            <p className="text-xs text-slate-500">
              No confirmed orders are currently waiting for shipment creation. Confirm an order in Orders first.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <select
                  required
                  value={form.orderId}
                  onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                >
                  <option value="" className="text-slate-900">Select Order...</option>
                  {eligibleOrders.map((o) => (
                    <option key={o.id} value={o.id} className="text-slate-900">
                      {o.order_number} · {o.customer_name} ({formatInrPaise(o.total_paise)})
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  min={50}
                  placeholder="Weight (g)"
                  value={form.weightG}
                  onChange={(e) => setForm({ ...form, weightG: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
                <input
                  placeholder="Courier (if manual)"
                  value={form.courierName}
                  onChange={(e) => setForm({ ...form, courierName: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                />
                <input
                  placeholder="AWB Number (optional)"
                  value={form.awbNumber}
                  onChange={(e) => setForm({ ...form, awbNumber: e.target.value })}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-mono"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.useShiprocketApi}
                    onChange={(e) => setForm({ ...form, useShiprocketApi: e.target.checked })}
                  />
                  Push directly to Shiprocket API (requires Shiprocket Connected in Integration Centre)
                </label>
                <button
                  type="submit"
                  className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Create Shipment
                </button>
              </div>
            </>
          )}
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Courier & AWB</th>
              <th className="px-4 py-3 text-right">Weight</th>
              <th className="px-4 py-3 text-right">COD Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {shipments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No shipments created yet.
                </td>
              </tr>
            ) : (
              shipments.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                    {s.order_number}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{s.courier_name || 'Unassigned'}</p>
                    <p className="font-mono text-[11px] text-slate-500">{s.awb_number || 'Pending AWB'}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{s.weight_g} g</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {s.cod_amount_paise > 0 ? formatInrPaise(s.cod_amount_paise) : 'Prepaid'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 capitalize">
                      {String(s.status).replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTimeIst(s.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 2. RETURNS, NDR & RTO MANAGEMENT
// ============================================================================
export function ReturnsRtoModule({ admin }: { admin: AdminProfile }) {
  const [returns, setReturns] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [form, setForm] = useState({ orderId: '', type: 'return', reason: '', notes: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'returns:write');

  const load = useCallback(async () => {
    try {
      const [retRes, ordRes] = await Promise.all([
        adminFetch<{ returns: any[] }>('/api/admin/returns'),
        adminFetch<{ orders: any[] }>('/api/admin/orders'),
      ]);
      setReturns(retRes.returns || []);
      setOrders(ordRes.orders || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load returns.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/returns', {
        method: 'POST',
        body: form,
      });
      setMsg('Return / RTO case opened.');
      setForm({ orderId: '', type: 'return', reason: '', notes: '' });
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Unable to create case.');
    }
  };

  const updateDisposition = async (id: string, disposition: string) => {
    await adminFetch(`/api/admin/returns/${id}`, {
      method: 'PATCH',
      body: {
        status: 'resolved',
        inspectionStatus: 'inspected',
        disposition,
        refundEligible: disposition !== 'rejected',
      },
    });
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-returns-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Returns, NDR & RTO
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Inspect edible-product returns with food-safety disposition controls (restock sealed only vs write-off/discard).
        </p>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">{err}</div>}

      {canWrite && (
        <form
          onSubmit={createCase}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Undo2 className="w-4 h-4 text-[#0B6477]" /> Log Return / NDR / RTO Case
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <select
              required
              value={form.orderId}
              onChange={(e) => setForm({ ...form, orderId: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
            >
              <option value="" className="text-slate-900">Select Order...</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id} className="text-slate-900">
                  {o.order_number} · {o.customer_name}
                </option>
              ))}
            </select>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
            >
              <option value="return" className="text-slate-900">Customer Return</option>
              <option value="ndr" className="text-slate-900">NDR (Non-Delivery)</option>
              <option value="rto" className="text-slate-900">RTO (Return to Origin)</option>
            </select>
            <input
              required
              placeholder="Reason (e.g. Damaged transit box)"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
            />
            <button
              type="submit"
              className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-2 font-semibold cursor-pointer"
            >
              Open Case
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Disposition</th>
              <th className="px-4 py-3 text-right">Inspection Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {returns.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No return, NDR, or RTO cases logged.
                </td>
              </tr>
            ) : (
              returns.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono font-bold">{r.order_number}</td>
                  <td className="px-4 py-3 uppercase font-semibold">{r.type}</td>
                  <td className="px-4 py-3">{r.reason}</td>
                  <td className="px-4 py-3 capitalize">{r.status}</td>
                  <td className="px-4 py-3 capitalize">{r.disposition}</td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    {canWrite && r.status === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void updateDisposition(r.id, 'restock_sealed')}
                          className="rounded-full border border-emerald-300 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          Restock Sealed
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateDisposition(r.id, 'discard_damaged')}
                          className="rounded-full border border-rose-300 text-rose-700 dark:text-rose-300 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        >
                          Discard (Food Safety)
                        </button>
                      </>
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

// ============================================================================
// 3. CUSTOMERS CRM
// ============================================================================
export function CustomersModule({ admin }: { admin: AdminProfile }) {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'customers:write');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<{ customers: any[] }>(
        `/api/admin/customers?search=${encodeURIComponent(search)}`,
      );
      setCustomers(res.customers || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load customers.');
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleStatus = async (c: any) => {
    await adminFetch(`/api/admin/customers/${c.id}`, {
      method: 'PATCH',
      body: { accountStatus: c.account_status === 'active' ? 'disabled' : 'active' },
    });
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-customers-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Customers CRM
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real guest and registered customer profiles with explicit WhatsApp & marketing consent flags. Passwords are never stored in plain text or exposed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void adminDownloadCsv('/api/admin/customers/export.csv', 'happime-customers.csv')}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{err}</div>}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or phone..."
          className="w-full rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101B21] pl-9 pr-4 py-2 text-xs"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3 text-right">Lifetime Spend</th>
              <th className="px-4 py-3">Consent</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  <Users className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                  No customers yet. Profiles appear automatically when customers order or sign up.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {c.email} · {c.phone || 'No phone'}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full px-2 py-0.5 text-[10.5px] bg-slate-100 dark:bg-slate-800">
                      {c.is_guest ? 'Guest' : 'Account'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold">{c.order_count}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold">
                    {formatInrPaise(c.total_spent_paise)}
                  </td>
                  <td className="px-4 py-3 text-[11px]">
                    WA: {c.whatsapp_consent ? 'Yes' : 'No'} · Promo: {c.marketing_consent ? 'Yes' : 'No'}
                  </td>
                  <td className="px-4 py-3 capitalize">{c.account_status}</td>
                  <td className="px-4 py-3 text-right">
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => void toggleStatus(c)}
                        className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        {c.account_status === 'active' ? 'Disable' : 'Enable'}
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

// ============================================================================
// 4. PAYMENTS & REFUNDS MANAGEMENT
// ============================================================================
export function PaymentsAndRefundsModule({
  admin,
  defaultTab = 'payments',
}: {
  admin: AdminProfile;
  defaultTab?: 'payments' | 'refunds';
}) {
  const [tab, setTab] = useState<'payments' | 'refunds'>(defaultTab);
  const [payments, setPayments] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [refundTarget, setRefundTarget] = useState<any | null>(null);
  const [refundAmountInr, setRefundAmountInr] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const canRefund = hasPerm(admin, 'refunds:write');

  const load = useCallback(async () => {
    try {
      const [pRes, rRes] = await Promise.all([
        adminFetch<{ payments: any[] }>('/api/admin/payments'),
        adminFetch<{ refunds: any[] }>('/api/admin/refunds'),
      ]);
      setPayments(pRes.payments || []);
      setRefunds(rRes.refunds || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load payment ledger.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setErr('');
    setMsg('');
    try {
      await adminFetch('/api/admin/refunds', {
        method: 'POST',
        body: {
          paymentId: refundTarget.id,
          amountPaise: Math.round(Number(refundAmountInr) * 100),
          reason: refundReason,
        },
      });
      setMsg(`Refund initiated for ${refundTarget.order_number}.`);
      setRefundTarget(null);
      setRefundAmountInr('');
      setRefundReason('');
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Refund failed.');
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-payments-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {tab === 'payments' ? 'Payments & Reconciliation' : 'Refunds Ledger'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Razorpay server-verified captures, COD collection ledger, and duplicate-safe partial/full refunds.
          </p>
        </div>
        <div className="inline-flex rounded-full border border-slate-200 dark:border-slate-700 p-1 bg-white dark:bg-[#101B21]">
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              tab === 'payments' ? 'bg-[#0B6477] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Payments ({payments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              tab === 'refunds' ? 'bg-[#0B6477] text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Refunds ({refunds.length})
          </button>
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">{err}</div>}

      {tab === 'payments' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Provider / Ref</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Refunded</th>
                <th className="px-4 py-3">Capture</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    <CreditCard className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                    No payment transactions yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
                  const refundable = p.amount_paise - p.refunded_paise;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono font-bold">{p.order_number}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{p.customer_name}</p>
                        <p className="text-[11px] text-slate-500">{p.customer_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="uppercase font-semibold">{p.provider}</span>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.provider_payment_id || p.provider_order_id || 'COD'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold">
                        {formatInrPaise(p.amount_paise)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-rose-600">
                        {p.refunded_paise > 0 ? formatInrPaise(p.refunded_paise) : '—'}
                      </td>
                      <td className="px-4 py-3 capitalize">{p.capture_status}</td>
                      <td className="px-4 py-3 text-right">
                        {canRefund && p.capture_status === 'captured' && refundable > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundTarget(p);
                              setRefundAmountInr(String((refundable / 100).toFixed(2)));
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-300 text-rose-700 dark:text-rose-300 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3 text-right">Refund Amount</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Initiated By</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {refunds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No refunds have been issued.
                  </td>
                </tr>
              ) : (
                refunds.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono font-bold">{r.order_number}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-rose-600">
                      {formatInrPaise(r.amount_paise)}
                    </td>
                    <td className="px-4 py-3">{r.reason}</td>
                    <td className="px-4 py-3 capitalize">{r.status}</td>
                    <td className="px-4 py-3 text-slate-500">{r.initiated_by}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTimeIst(r.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={submitRefund}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#101B21] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Issue Refund — {refundTarget.order_number}
            </h3>
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold">Refund Amount (INR)</span>
                <input
                  required
                  type="number"
                  step="0.01"
                  min={1}
                  value={refundAmountInr}
                  onChange={(e) => setRefundAmountInr(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Audit Reason</span>
                <input
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Customer cancelled before dispatch"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-semibold cursor-pointer"
              >
                Confirm Refund
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
