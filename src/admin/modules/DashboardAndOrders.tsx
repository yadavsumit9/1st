import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Download,
  FileText,
  Package,
  Plug,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import {
  adminDownloadCsv,
  adminFetch,
  formatDateTimeIst,
  formatInrPaise,
  hasPerm,
  type AdminModuleId,
  type AdminProfile,
} from '../adminApi';

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7d' },
  { id: '30d', label: 'Last 30d' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
] as const;

export function DashboardModule({
  onNavigate,
  onOpenWizard,
}: {
  onNavigate: (mod: AdminModuleId) => void;
  onOpenWizard: () => void;
}) {
  const [range, setRange] = useState<string>('30d');
  const [includeTest, setIncludeTest] = useState(false);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch(
        `/api/admin/dashboard?range=${encodeURIComponent(range)}&includeTest=${includeTest ? '1' : '0'}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [range, includeTest]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-[#E2ECEF] dark:border-[#1E353E] bg-white dark:bg-[#102026] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-5 text-sm text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  const m = data.metrics;
  const attn = data.needsAttention;
  const trend: Array<{ date: string; salesPaise: number; orders: number }> =
    data.charts?.salesTrend ?? [];
  const maxSales = Math.max(1, ...trend.map((d) => d.salesPaise));
  const totalMix = (data.charts?.paymentMix?.cod ?? 0) + (data.charts?.paymentMix?.prepaid ?? 0);
  const prepaidPct =
    totalMix > 0 ? Math.round(((data.charts?.paymentMix?.prepaid ?? 0) / totalMix) * 100) : 0;

  const integrationsList: Array<any> = data.integrations ?? [];
  const wooIntegration = integrationsList.find((ig) => ig.provider === 'woocommerce');
  const wooConnected = wooIntegration?.status === 'connected';
  const setupProgress: Array<{
    id: string;
    label: string;
    completed: boolean;
    optional?: boolean;
    targetModule: AdminModuleId;
  }> = data.setupProgress ?? [];
  const completedProgressCount = setupProgress.filter((s) => s.completed).length;

  return (
    <div className="space-y-6" data-testid="admin-dashboard-view">
      {/* Top Action & Filter Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#073D49] dark:text-white">
            Business Overview
          </h1>
          <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE] mt-0.5 tabular-nums">
            Authoritative commerce metrics · Synchronised {formatDateTimeIst(data.lastSynchronizedAt)}
            {data.testOrdersCount > 0 && !includeTest
              ? ` · ${data.testOrdersCount} test order(s) excluded from live sales`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-1 overflow-x-auto max-w-full">
            {DATE_RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  range === r.id
                    ? 'bg-[#0B6477] text-white'
                    : 'text-[#4B636B] dark:text-[#9DB6BE] hover:text-[#073D49] dark:hover:text-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] cursor-pointer">
            <input
              type="checkbox"
              checked={includeTest}
              onChange={(e) => setIncludeTest(e.target.checked)}
              className="rounded text-[#0B6477]"
            />
            <span>Include Test Mode</span>
          </label>

          <button
            type="button"
            onClick={load}
            aria-label="Refresh dashboard"
            className="w-9 h-9 rounded-full border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] inline-flex items-center justify-center text-[#073D49] dark:text-white hover:bg-[#EFF6F7] dark:hover:bg-[#172C34] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Onboarding Card when WooCommerce is Not Connected */}
      {!wooConnected && (
        <div
          data-testid="dashboard-onboarding-card"
          className="rounded-3xl border border-[#0B6477]/25 bg-white dark:bg-[#102026] overflow-hidden shadow-sm"
        >
          <div className="h-1.5 w-full grid grid-cols-3" aria-hidden="true">
            <div className="col-span-2 bg-[#0B6477]" />
            <div className="col-span-1 bg-[#F7B5AD]" />
          </div>
          <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B6477] dark:text-[#65C4CF]">
                Storefront &amp; Commerce Setup
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#073D49] dark:text-white">
                Welcome to HappiMe.
              </h2>
              <p className="text-sm font-semibold text-[#0B6477] dark:text-[#86D2DC]">
                Let&apos;s get your business connected.
              </p>
              <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE] leading-relaxed">
                Connect your WooCommerce store in the Integration Centre to synchronize the official HappiMe catalogue, inventory levels, and customer orders. Razorpay, Shiprocket, and WhatsApp Business Cloud API remain optional until you are ready.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-testid="dashboard-connect-woo-cta"
                onClick={() => onNavigate('integrations')}
                className="px-5 py-2.5 rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Plug className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Connect WooCommerce</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenWizard}
                data-testid="open-setup-wizard-btn"
                className="px-4 py-2.5 rounded-full border border-[#CBD8DC] dark:border-[#24404A] text-[#073D49] dark:text-white text-xs font-semibold hover:bg-[#F2F8F9] dark:hover:bg-[#172C34] cursor-pointer transition-colors"
              >
                Open Guided Setup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live 11-Step Setup Progress Checklist */}
      {setupProgress.length > 0 && completedProgressCount < setupProgress.length && (
        <div
          data-testid="dashboard-setup-progress"
          className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#073D49] dark:text-white">
                Setup Progress
              </h2>
              <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE]">
                {completedProgressCount} of {setupProgress.length} milestones verified from live system state
              </p>
            </div>
            <div className="w-full sm:w-48 h-2 rounded-full bg-[#E6EEF0] dark:bg-[#1A2F37] overflow-hidden">
              <div
                className="h-full bg-[#0B6477] transition-all duration-300"
                style={{
                  width: `${Math.round((completedProgressCount / setupProgress.length) * 100)}%`,
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {setupProgress.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                onClick={() => onNavigate(step.targetModule)}
                className={`text-left px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  step.completed
                    ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20 text-[#073D49] dark:text-white'
                    : 'border-[#E6EEF0] dark:border-[#1E353E] hover:border-[#0B6477] dark:hover:border-[#65C4CF] text-[#334155] dark:text-[#CBD5E1]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {step.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate font-medium">
                    {idx + 1}. {step.label}
                  </span>
                </span>
                {step.optional && !step.completed && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] shrink-0">
                    Optional
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Today / Needs Attention Queue */}
      <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-bold text-[#073D49] dark:text-white">
            Today · Needs Attention
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="text-xs font-semibold text-[#0B6477] dark:text-[#65C4CF] hover:underline cursor-pointer"
          >
            Open Order Queue
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'New Orders', val: attn.newOrdersToReview, mod: 'orders' as AdminModuleId },
            { label: 'To Pack', val: attn.ordersToPack, mod: 'orders' as AdminModuleId },
            { label: 'Ready Dispatch', val: attn.shipmentsAwaitingPickup, mod: 'shipping' as AdminModuleId },
            { label: 'Unread WhatsApp', val: attn.messagesAwaitingReply, mod: 'whatsapp' as AdminModuleId },
            { label: 'Pending Payments', val: attn.paymentsPendingReconciliation, mod: 'payments' as AdminModuleId },
            { label: 'Low Stock SKUs', val: attn.lowStockVariants?.length ?? 0, mod: 'inventory' as AdminModuleId },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.mod)}
              className="text-left p-3.5 rounded-xl border border-[#E6EEF0] dark:border-[#1E353E] hover:border-[#0B6477] dark:hover:border-[#65C4CF] transition-colors cursor-pointer"
            >
              <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE]">{item.label}</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#073D49] dark:text-white">
                {item.val}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Primary Financial & Operational KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Today's Sales",
            value: formatInrPaise(m.todaysSalesPaise),
            sub: `${m.todaysOrders} order(s) today`,
          },
          {
            label: 'Gross Sales',
            value: formatInrPaise(m.grossSalesPaise),
            sub: `Net after refunds: ${formatInrPaise(m.netSalesPaise)}`,
          },
          {
            label: 'Collected Payments',
            value: formatInrPaise(m.collectedPaymentsPaise),
            sub: `Pending COD: ${formatInrPaise(m.pendingCodPaise)}`,
          },
          {
            label: 'Average Order Value',
            value: formatInrPaise(m.averageOrderValuePaise),
            sub: `${m.totalCustomers} customer(s) · ${m.returningCustomers} returning`,
          },
          {
            label: 'Confirmed & Active',
            value: String(m.confirmedOrders),
            sub: `${m.activeShipments} active shipment(s)`,
          },
          {
            label: 'Delivered Orders',
            value: String(m.deliveredOrders),
            sub: `${m.cancelledOrders} cancelled`,
          },
          {
            label: 'Returns & RTO',
            value: String(m.returnsCount),
            sub: `${m.refundsCount} refund(s) · ${formatInrPaise(m.refundsTotalPaise)}`,
          },
          {
            label: 'Low Stock Alerts',
            value: String(m.lowStockCount),
            sub: `${m.pendingInquiriesCount} open support thread(s)`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-5"
          >
            <p className="text-xs font-medium text-[#4B636B] dark:text-[#9DB6BE]">{kpi.label}</p>
            <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#073D49] dark:text-white">
              {kpi.value}
            </p>
            <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#86A4AE] tabular-nums">
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Row: Sales Trend SVG + Payment Mix & Product Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-5">
          <h3 className="font-display text-base font-bold text-[#073D49] dark:text-white">
            Sales Trend (Real Commerce Records)
          </h3>
          {trend.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[#073D49] dark:text-white">
                No production orders recorded in this period yet
              </p>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">
                HappiMe never displays fabricated revenue charts. Place a customer order on the storefront or run a Step-10 test order to verify your live pipeline.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <svg viewBox="0 0 600 180" className="w-full h-44" role="img" aria-label="Sales trend chart">
                {trend.map((pt, idx) => {
                  const barW = Math.max(16, Math.min(48, 520 / trend.length - 8));
                  const gap = 560 / Math.max(1, trend.length);
                  const x = 24 + idx * gap;
                  const h = Math.max(6, Math.round((pt.salesPaise / maxSales) * 125));
                  const y = 148 - h;
                  return (
                    <g key={pt.date}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx={6}
                        fill="#0B6477"
                      />
                      <text
                        x={x + barW / 2}
                        y={168}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748B"
                      >
                        {pt.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-[#073D49] dark:text-white">
              Prepaid vs COD Split
            </h3>
            {totalMix === 0 ? (
              <p className="mt-4 text-xs text-[#64748B]">
                Order payment mix appears once real orders are placed.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="h-3 rounded-full bg-[#F7B5AD] overflow-hidden flex">
                  <div
                    className="h-full bg-[#0B6477]"
                    style={{ width: `${prepaidPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-semibold text-[#0B6477] dark:text-[#65C4CF]">
                    Prepaid: {data.charts.paymentMix.prepaid} ({prepaidPct}%)
                  </span>
                  <span className="font-semibold text-[#632E36] dark:text-[#F7B5AD]">
                    COD: {data.charts.paymentMix.cod} ({100 - prepaidPct}%)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#E6EEF0] dark:border-[#1E353E]">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-[#073D49] dark:text-white">
                Connection Health
              </p>
              <button
                type="button"
                onClick={() => onNavigate('integrations')}
                className="text-xs font-semibold text-[#0B6477] dark:text-[#65C4CF] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="space-y-1.5">
              {(data.integrations ?? []).map((ig: any) => (
                <div
                  key={ig.provider}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="capitalize text-[#334155] dark:text-[#CBD5E1]">
                    {ig.provider}
                  </span>
                  <span
                    className={`font-semibold ${
                      ig.status === 'connected'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : ig.status === 'action_required'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {String(ig.status).replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrdersModule({ admin }: { admin: AdminProfile }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [envFilter, setEnvFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [noteText, setNoteText] = useState('');
  const [actionError, setActionError] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
    variantId: 'calm-28',
    quantity: 1,
    paymentMethod: 'cod',
  });

  const canWrite = hasPerm(admin, 'orders:write');
  const canCancel = hasPerm(admin, 'orders:cancel');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        env: envFilter,
        search,
      });
      const res = await adminFetch<{ orders: any[] }>(`/api/admin/orders?${qs.toString()}`);
      setOrders(res.orders);
      if (selectedOrder) {
        const refreshed = res.orders.find((o) => o.id === selectedOrder.id);
        if (refreshed) setSelectedOrder(refreshed);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, envFilter, search, selectedOrder?.id]);

  useEffect(() => {
    loadOrders();
  }, [statusFilter, envFilter, search]);

  async function updateState(orderId: string, patch: Record<string, string>) {
    setActionError('');
    try {
      await adminFetch(`/api/admin/orders/${orderId}/state`, {
        method: 'PATCH',
        body: patch,
      });
      await loadOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrder || !noteText.trim()) return;
    await adminFetch(`/api/admin/orders/${selectedOrder.id}/notes`, {
      method: 'POST',
      body: { note: noteText },
    });
    setNoteText('');
    await loadOrders();
  }

  async function submitManualOrder(e: React.FormEvent) {
    e.preventDefault();
    setActionError('');
    try {
      await adminFetch('/api/admin/orders/manual', {
        method: 'POST',
        body: {
          customerName: manualForm.customerName,
          customerEmail: manualForm.customerEmail,
          customerPhone: manualForm.customerPhone,
          shippingAddress: {
            fullName: manualForm.customerName,
            phone: manualForm.customerPhone,
            line1: manualForm.line1,
            city: manualForm.city,
            state: manualForm.state,
            pincode: manualForm.pincode,
          },
          items: [
            { kind: 'variant', id: manualForm.variantId, quantity: manualForm.quantity },
          ],
          paymentMethod: manualForm.paymentMethod,
        },
      });
      setManualOpen(false);
      await loadOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Manual order failed.');
    }
  }

  return (
    <div className="space-y-5" data-testid="admin-orders-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#073D49] dark:text-white">
            Order Management
          </h1>
          <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE] mt-0.5">
            Five independent state machines: Order · Payment · Fulfilment · Shipment · Return
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => adminDownloadCsv('/api/admin/orders/export.csv', 'happime-orders.csv')}
            className="px-4 py-2 rounded-full border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#102026] text-xs font-bold text-[#073D49] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              data-testid="create-manual-order-btn"
              className="px-4 py-2 rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Manual Order</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, phone, or email..."
            className="w-full h-10 pl-10 pr-4 rounded-full border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] text-xs"
          />
        </div>
        <select
          aria-label="Filter order status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3.5 rounded-full border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] text-xs font-semibold"
        >
          <option value="all">All Order Statuses</option>
          <option value="received">Received</option>
          <option value="confirmed">Confirmed</option>
          <option value="on_hold">On Hold</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          aria-label="Filter environment"
          value={envFilter}
          onChange={(e) => setEnvFilter(e.target.value)}
          className="h-10 px-3.5 rounded-full border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] text-xs font-semibold"
        >
          <option value="all">All Environments</option>
          <option value="production">Live Production</option>
          <option value="test">Test Mode Only</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[#64748B]">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Package className="w-8 h-8 mx-auto text-[#94A3B8]" />
            <p className="text-sm font-bold text-[#073D49] dark:text-white">No orders found</p>
            <p className="text-xs text-[#64748B]">
              Orders placed from the HappiMe storefront or Manual Order tool appear here immediately.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6EEF0] dark:border-[#1E353E] text-[#64748B] dark:text-[#8BA8B2]">
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Packs / Bites</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Workflow States</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF4F5] dark:divide-[#1A2E36]">
                {orders.map((o) => {
                  const totalBites = (o.items || []).reduce(
                    (s: number, i: any) => s + (i.totalBites || 0),
                    0,
                  );
                  return (
                    <tr
                      key={o.id}
                      className="hover:bg-[#F7FAFA] dark:hover:bg-[#13262D] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-[#073D49] dark:text-white whitespace-nowrap">
                        <div>{o.order_number}</div>
                        <div className="text-[11px] font-sans font-normal text-[#64748B]">
                          {formatDateTimeIst(o.created_at)}
                          {o.env_mode === 'test' ? ' · TEST' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#073D49] dark:text-white">
                          {o.customer_name}
                        </div>
                        <div className="text-[#64748B]">{o.customer_phone}</div>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {(o.items || []).length} line(s) · {totalBites} bites
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#073D49] dark:text-white">
                        {formatInrPaise(o.total_paise)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="uppercase font-semibold">{o.payment_method}</div>
                        <div className="text-[#64748B]">{o.payment_status.replace(/_/g, ' ')}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold capitalize text-[#0B6477] dark:text-[#65C4CF]">
                          {o.order_status.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[#64748B]">
                          Fulfilment: {o.fulfilment_status.replace(/_/g, ' ')} · Ship:{' '}
                          {o.shipment_status.replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setActionError('');
                            setSelectedOrder(o);
                          }}
                          className="px-3.5 py-1.5 rounded-full border border-[#CBD8DC] dark:border-[#24404A] font-semibold hover:bg-[#0B6477] hover:text-white hover:border-[#0B6477] transition-colors cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Slide-Over */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#051B21]/55 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.order_number}`}
        >
          <div className="w-full max-w-2xl bg-white dark:bg-[#102026] h-full overflow-y-auto border-l border-[#DCE6E9] dark:border-[#1E353E] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6EEF0] dark:border-[#1E353E] pb-4">
              <div>
                <p className="text-xs font-mono text-[#0B6477] dark:text-[#65C4CF]">
                  {selectedOrder.order_number} · {selectedOrder.env_mode.toUpperCase()}
                </p>
                <h2 className="font-display text-xl font-extrabold text-[#073D49] dark:text-white">
                  {selectedOrder.customer_name}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {selectedOrder.customer_email} · {selectedOrder.customer_phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="w-10 h-10 rounded-full border border-[#DCE6E9] dark:border-[#24404A] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionError && (
              <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {/* 5 Independent State Machines */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {[
                { k: 'Order', v: selectedOrder.order_status },
                { k: 'Payment', v: selectedOrder.payment_status },
                { k: 'Fulfilment', v: selectedOrder.fulfilment_status },
                { k: 'Shipment', v: selectedOrder.shipment_status },
                { k: 'Return', v: selectedOrder.return_status },
              ].map((st) => (
                <div
                  key={st.k}
                  className="p-2.5 rounded-xl border border-[#E2ECEF] dark:border-[#1E353E]"
                >
                  <p className="text-[11px] text-[#64748B]">{st.k}</p>
                  <p className="mt-0.5 font-bold capitalize text-[#073D49] dark:text-white">
                    {String(st.v).replace(/_/g, ' ')}
                  </p>
                </div>
              ))}
            </div>

            {/* Contextual Quick Actions */}
            {canWrite && selectedOrder.order_status !== 'cancelled' && (
              <div className="flex flex-wrap gap-2">
                {selectedOrder.order_status === 'received' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateState(selectedOrder.id, {
                        orderStatus: 'confirmed',
                        paymentStatus:
                          selectedOrder.payment_method === 'cod'
                            ? 'cod_approved'
                            : selectedOrder.payment_status,
                        fulfilmentStatus: 'awaiting_packing',
                        reason: 'Order confirmed by operations',
                      })
                    }
                    className="px-4 py-2 rounded-full bg-[#0B6477] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Order</span>
                  </button>
                )}
                {(selectedOrder.fulfilment_status === 'awaiting_packing' ||
                  selectedOrder.fulfilment_status === 'unfulfilled') && (
                  <button
                    type="button"
                    onClick={() =>
                      updateState(selectedOrder.id, {
                        orderStatus: 'processing',
                        fulfilmentStatus: 'packing',
                        reason: 'Packing started',
                      })
                    }
                    className="px-4 py-2 rounded-full border border-[#0B6477] text-[#0B6477] dark:text-[#65C4CF] text-xs font-bold cursor-pointer"
                  >
                    Mark Packing
                  </button>
                )}
                {selectedOrder.fulfilment_status === 'packing' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateState(selectedOrder.id, {
                        fulfilmentStatus: 'ready_for_dispatch',
                        reason: 'Packed and ready for courier pickup',
                      })
                    }
                    className="px-4 py-2 rounded-full bg-[#073D49] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Ready for Dispatch</span>
                  </button>
                )}
                {selectedOrder.payment_method === 'cod' &&
                  selectedOrder.payment_status !== 'cod_collected' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateState(selectedOrder.id, {
                          paymentStatus: 'cod_collected',
                          reason: 'COD remittance verified',
                        })
                      }
                      className="px-4 py-2 rounded-full border border-emerald-600 text-emerald-700 dark:text-emerald-400 text-xs font-bold cursor-pointer"
                    >
                      Mark COD Collected
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-full border border-[#CBD8DC] dark:border-[#24404A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                {canCancel && (
                  <button
                    type="button"
                    onClick={() =>
                      updateState(selectedOrder.id, {
                        orderStatus: 'cancelled',
                        fulfilmentStatus: 'cancelled',
                        reason: 'Cancelled by administrator',
                      })
                    }
                    className="px-3.5 py-2 rounded-full border border-red-300 text-red-700 dark:text-red-400 text-xs font-semibold cursor-pointer"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            )}

            {/* Line Items & Totals */}
            <div className="rounded-2xl border border-[#E2ECEF] dark:border-[#1E353E] p-4 space-y-2 text-xs">
              <p className="font-bold text-[#073D49] dark:text-white flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>Purchased Items</span>
              </p>
              {(selectedOrder.items || []).map((it: any, idx: number) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-2 border-t border-[#EEF4F5] dark:border-[#1E353E]"
                >
                  <div>
                    <p className="font-semibold text-[#073D49] dark:text-white">
                      {it.name} · {it.packName}
                    </p>
                    <p className="text-[#64748B]">
                      SKU: {it.sku} · Qty {it.quantity} ({it.totalBites} bites)
                    </p>
                  </div>
                  <p className="font-bold tabular-nums">{formatInrPaise(it.lineTotalPaise)}</p>
                </div>
              ))}
              <div className="pt-2 border-t border-[#DCE6E9] dark:border-[#1E353E] space-y-1 tabular-nums">
                <div className="flex justify-between text-[#64748B]">
                  <span>Subtotal</span>
                  <span>{formatInrPaise(selectedOrder.subtotal_paise)}</span>
                </div>
                {selectedOrder.discount_paise > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({selectedOrder.coupon_code})</span>
                    <span>-{formatInrPaise(selectedOrder.discount_paise)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-[#073D49] dark:text-white">
                  <span>Order Total (INR)</span>
                  <span>{formatInrPaise(selectedOrder.total_paise)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="rounded-2xl border border-[#E2ECEF] dark:border-[#1E353E] p-4 text-xs space-y-1">
              <p className="font-bold text-[#073D49] dark:text-white">Shipping Address</p>
              <p>{selectedOrder.shippingAddress?.line1}</p>
              <p>
                {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} —{' '}
                {selectedOrder.shippingAddress?.pincode}
              </p>
            </div>

            {/* Internal Notes */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#073D49] dark:text-white">Internal Notes</p>
              {(selectedOrder.notes || []).map((n: any) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-[#F7FAFA] dark:bg-[#0D1A1F] text-xs"
                >
                  <p>{n.text}</p>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    {n.author} · {formatDateTimeIst(n.at)}
                  </p>
                </div>
              ))}
              {canWrite && (
                <form onSubmit={addNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add internal operational note..."
                    className="flex-1 h-10 rounded-full border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0B171C] px-4 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-full bg-[#073D49] text-white text-xs font-bold cursor-pointer"
                  >
                    Save Note
                  </button>
                </form>
              )}
            </div>

            {/* Activity Timeline */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#073D49] dark:text-white">Order Timeline</p>
              <div className="space-y-2 border-l border-[#DCE6E9] dark:border-[#1E353E] pl-4">
                {(selectedOrder.timeline || []).map((ev: any, idx: number) => (
                  <div key={idx} className="text-xs">
                    <p className="font-semibold text-[#073D49] dark:text-white">{ev.label}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {ev.actor} · {formatDateTimeIst(ev.at)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Order Creation Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 bg-[#051B21]/60 flex items-center justify-center p-4">
          <form
            onSubmit={submitManualOrder}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#102026] border border-[#DCE6E9] dark:border-[#1E353E] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#073D49] dark:text-white">
                Create Manual Order
              </h2>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="w-9 h-9 rounded-full border border-[#DCE6E9] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {actionError && <p className="text-xs text-red-600">{actionError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                placeholder="Customer Name"
                value={manualForm.customerName}
                onChange={(e) => setManualForm({ ...manualForm, customerName: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <input
                required
                type="email"
                placeholder="Customer Email"
                value={manualForm.customerEmail}
                onChange={(e) => setManualForm({ ...manualForm, customerEmail: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <input
                required
                placeholder="Phone (10 digits)"
                value={manualForm.customerPhone}
                onChange={(e) => setManualForm({ ...manualForm, customerPhone: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <input
                required
                placeholder="6-Digit Pincode"
                value={manualForm.pincode}
                onChange={(e) => setManualForm({ ...manualForm, pincode: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <input
                required
                placeholder="Street Address"
                value={manualForm.line1}
                onChange={(e) => setManualForm({ ...manualForm, line1: e.target.value })}
                className="sm:col-span-2 h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <input
                required
                placeholder="City"
                value={manualForm.city}
                onChange={(e) => setManualForm({ ...manualForm, city: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <input
                required
                placeholder="State"
                value={manualForm.state}
                onChange={(e) => setManualForm({ ...manualForm, state: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
              <select
                value={manualForm.variantId}
                onChange={(e) => setManualForm({ ...manualForm, variantId: e.target.value })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0B171C] px-3"
              >
                <option value="calm-10">Calm Bites · 10 Bites (₹450)</option>
                <option value="calm-15">Calm Bites · 15 Bites (₹649)</option>
                <option value="calm-28">Calm Bites · 28 Bites (₹1,199)</option>
                <option value="period-10">Period Bites · 10 Bites (₹499)</option>
                <option value="period-15">Period Bites · 15 Bites (₹749)</option>
                <option value="period-28">Period Bites · 28 Bites (₹1,499)</option>
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={manualForm.quantity}
                onChange={(e) => setManualForm({ ...manualForm, quantity: Number(e.target.value) })}
                className="h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-transparent px-3"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="px-4 py-2 rounded-full border border-[#CBD8DC] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#0B6477] text-white text-xs font-bold cursor-pointer"
              >
                Create Order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
