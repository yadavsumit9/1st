import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { formatPricePaise } from '../utils/pricing';

interface CustomerAccountAndTrackingModalProps {
  open: boolean;
  initialTab?: 'track' | 'account';
  initialOrderNumber?: string;
  initialTrackingToken?: string;
  onClose: () => void;
}

interface CustomerSession {
  token: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
}

export function CustomerAccountAndTrackingModal({
  open,
  initialTab = 'track',
  initialOrderNumber = '',
  initialTrackingToken = '',
  onClose,
}: CustomerAccountAndTrackingModalProps) {
  const [tab, setTab] = useState<'track' | 'account'>(initialTab);

  // Order tracking state
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [contact, setContact] = useState('');
  const [trackingToken, setTrackingToken] = useState(initialTrackingToken);
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<any | null>(null);

  // Isolated Customer Auth (in-memory token only)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [session, setSession] = useState<CustomerSession | null>(null);
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [prefs, setPrefs] = useState({ whatsappConsent: false, marketingConsent: false });
  const [prefsSaved, setPrefsSaved] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialOrderNumber) setOrderNumber(initialOrderNumber);
    if (initialTrackingToken) setTrackingToken(initialTrackingToken);
  }, [open, initialTab, initialOrderNumber, initialTrackingToken]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const fetchCustomerDashboard = async (token: string) => {
    const [meRes, ordersRes] = await Promise.all([
      fetch('/api/storefront/customer/me', {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
      fetch('/api/storefront/customer/orders', {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
    ]);
    if (meRes.customer) {
      setPrefs({
        whatsappConsent: Boolean(meRes.customer.whatsapp_consent),
        marketingConsent: Boolean(meRes.customer.marketing_consent),
      });
    }
    setMyOrders(ordersRes.orders || []);
  };

  if (!open) return null;

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackLoading(true);
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await fetch('/api/storefront/orders/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          contact: contact.trim() || undefined,
          trackingToken: trackingToken.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to locate order.');
      setTrackedOrder(data);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setTrackLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const endpoint =
        authMode === 'register'
          ? '/api/storefront/customer/register'
          : '/api/storefront/customer/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      setSession({ token: data.token, customer: data.customer });
      setAuthForm({ name: '', email: '', phone: '', password: '' });
      await fetchCustomerDashboard(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const savePreferences = async () => {
    if (!session) return;
    setPrefsSaved('');
    const res = await fetch('/api/storefront/customer/preferences', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(prefs),
    });
    if (res.ok) setPrefsSaved('Communication preferences updated.');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Track HappiMe Order and Customer Account"
      data-testid="customer-tracking-modal"
    >
      <div
        className="fixed inset-0 bg-[#052D36]/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white text-[#073D49] shadow-2xl border border-[#D8E9EC]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#0B6477]">
              HappiMe Care
            </p>
            <h2 className="font-display text-lg font-extrabold text-[#073D49]">
              Order Tracking & Account
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Order Tracking"
            className="w-10 h-10 rounded-full border border-[#E2E8F0] inline-flex items-center justify-center hover:bg-[#E5F3F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Switch Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 rounded-full bg-[#F1F7F8] p-1">
            <button
              type="button"
              data-testid="tab-track-order"
              onClick={() => setTab('track')}
              className={`rounded-full py-2 text-xs font-extrabold tracking-wide transition-colors cursor-pointer ${
                tab === 'track' ? 'bg-[#0B6477] text-white shadow-xs' : 'text-[#073D49]'
              }`}
            >
              Track Order
            </button>
            <button
              type="button"
              data-testid="tab-customer-account"
              onClick={() => setTab('account')}
              className={`rounded-full py-2 text-xs font-extrabold tracking-wide transition-colors cursor-pointer ${
                tab === 'account' ? 'bg-[#0B6477] text-white shadow-xs' : 'text-[#073D49]'
              }`}
            >
              My Account
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {tab === 'track' ? (
            <>
              <form onSubmit={handleTrackSubmit} className="space-y-3">
                <p className="text-xs text-[#475569] leading-relaxed">
                  Enter your HappiMe Order Number along with the email address or phone number used at checkout (or your order tracking token).
                </p>
                <div className="space-y-2.5 text-xs">
                  <input
                    required
                    data-testid="track-order-number-input"
                    placeholder="Order Number (e.g. HM-2026-...)"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-3 font-mono focus:outline-none focus:border-[#0B6477]"
                  />
                  <input
                    data-testid="track-order-contact-input"
                    placeholder="Checkout Email or Mobile Number"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-3 focus:outline-none focus:border-[#0B6477]"
                  />
                  {trackingToken && (
                    <input
                      data-testid="track-order-token-input"
                      placeholder="Tracking Token"
                      value={trackingToken}
                      onChange={(e) => setTrackingToken(e.target.value)}
                      className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-2.5 font-mono text-[11px] bg-[#F8FAFC]"
                    />
                  )}
                </div>

                {trackError && (
                  <p
                    data-testid="track-order-error"
                    className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700"
                  >
                    {trackError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={trackLoading}
                  data-testid="track-order-submit"
                  className="w-full min-h-[46px] rounded-full bg-[#073D49] hover:bg-[#0B6477] text-white text-xs font-extrabold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer transition-colors"
                >
                  <Search className="w-4 h-4" />
                  {trackLoading ? 'Checking Status...' : 'Track Order'}
                </button>
              </form>

              {trackedOrder && (
                <div
                  data-testid="tracked-order-result"
                  className="rounded-2xl border border-[#C4E2E7] bg-[#F7FAFA] p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono font-extrabold text-sm text-[#073D49]">
                        {trackedOrder.orderNumber}
                      </p>
                      <p className="text-[11px] text-[#475569]">
                        Total: <strong className="tabular-nums">{formatPricePaise(trackedOrder.totalPaise)}</strong> ·{' '}
                        {trackedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#0B6477] text-white px-3 py-1 text-[10.5px] font-bold capitalize">
                      {String(trackedOrder.orderStatus).replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl bg-white border border-[#E2E8F0] p-2.5">
                      <span className="text-[#64748B] block">Payment</span>
                      <strong className="capitalize">
                        {String(trackedOrder.paymentStatus).replace(/_/g, ' ')}
                      </strong>
                    </div>
                    <div className="rounded-xl bg-white border border-[#E2E8F0] p-2.5">
                      <span className="text-[#64748B] block">Fulfilment</span>
                      <strong className="capitalize">
                        {String(trackedOrder.fulfilmentStatus).replace(/_/g, ' ')}
                      </strong>
                    </div>
                  </div>

                  {trackedOrder.shipment && (
                    <div className="rounded-xl bg-white border border-[#E2E8F0] p-3 flex items-center gap-2.5">
                      <Truck className="w-4 h-4 text-[#0B6477] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold">
                          {trackedOrder.shipment.courierName || 'Courier Assigned'} ·{' '}
                          <span className="font-mono">{trackedOrder.shipment.awbNumber || 'AWB Pending'}</span>
                        </p>
                        <p className="text-[11px] text-[#64748B] capitalize">
                          Shipment Status: {String(trackedOrder.shipment.status).replace(/_/g, ' ')}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
                      Items
                    </p>
                    {(trackedOrder.items || []).map((it: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-[12px]">
                        <span>
                          {it.quantity}× {it.name} ({it.packName})
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatPricePaise(it.lineTotalPaise)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : session ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between rounded-2xl bg-[#F7FAFA] border border-[#D8E9EC] p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0B6477] text-white flex items-center justify-center font-bold">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{session.customer.name}</p>
                    <p className="text-[#475569]">{session.customer.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    setMyOrders([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] px-3 py-1.5 text-[11px] font-bold hover:bg-white cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569] flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#0B6477]" /> My Orders ({myOrders.length})
                </h3>
                {myOrders.length === 0 ? (
                  <p className="rounded-2xl border border-[#E2E8F0] p-4 text-center text-[#64748B]">
                    You haven&apos;t placed any orders under this account yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {myOrders.map((o) => (
                      <div
                        key={o.order_number}
                        className="rounded-2xl border border-[#E2E8F0] p-3.5 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-mono font-bold">{o.order_number}</p>
                          <p className="text-[11px] text-[#64748B] capitalize">
                            {String(o.order_status).replace(/_/g, ' ')} ·{' '}
                            {String(o.fulfilment_status).replace(/_/g, ' ')}
                          </p>
                        </div>
                        <span className="font-bold tabular-nums">{formatPricePaise(o.total_paise)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] p-4 space-y-2.5">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0B6477]" /> Communication Preferences
                </p>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={prefs.whatsappConsent}
                    onChange={(e) => setPrefs({ ...prefs, whatsappConsent: e.target.checked })}
                  />
                  Receive order & delivery updates on WhatsApp
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={prefs.marketingConsent}
                    onChange={(e) => setPrefs({ ...prefs, marketingConsent: e.target.checked })}
                  />
                  Receive occasional HappiMe offers & launches
                </label>
                <button
                  type="button"
                  onClick={() => void savePreferences()}
                  className="rounded-full bg-[#0B6477] text-white px-4 py-1.5 text-[11px] font-bold cursor-pointer"
                >
                  Save Preferences
                </button>
                {prefsSaved && (
                  <p className="text-emerald-700 flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {prefsSaved}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-sm">
                  {authMode === 'login' ? 'Customer Sign In' : 'Create HappiMe Account'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setAuthError('');
                  }}
                  className="text-[#0B6477] font-bold hover:underline cursor-pointer"
                >
                  {authMode === 'login' ? 'Create Account' : 'Have an account? Sign In'}
                </button>
              </div>

              {authMode === 'register' && (
                <>
                  <input
                    required
                    placeholder="Full Name"
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-3"
                  />
                  <input
                    placeholder="Mobile Phone (10 digits)"
                    value={authForm.phone}
                    onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                    className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-3"
                  />
                </>
              )}
              <input
                required
                type="email"
                placeholder="Email Address"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-3"
              />
              <input
                required
                type="password"
                minLength={8}
                placeholder="Password (min 8 characters)"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                className="w-full rounded-2xl border border-[#CBD5E1] px-4 py-3"
              />

              {authError && (
                <p className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-rose-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[46px] rounded-full bg-[#073D49] hover:bg-[#0B6477] text-white font-extrabold uppercase tracking-[0.1em] disabled:opacity-60 cursor-pointer"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
