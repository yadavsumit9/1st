import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  KeyRound,
  MessageSquare,
  Power,
  RefreshCw,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  adminFetch,
  formatDateTimeIst,
  hasPerm,
  type AdminProfile,
} from '../adminApi';

interface ProviderMeta {
  number: string;
  name: string;
  shortDesc: string;
  accentBg: string;
  accentText: string;
  badgeText: string;
  icon: typeof ShoppingBag;
  configFields: Array<{ key: string; label: string; placeholder: string }>;
  secretFields: Array<{ key: string; label: string; placeholder: string }>;
  webhookPath?: string;
  setupSteps: string[];
}

const PRIMARY_PROVIDERS = ['woocommerce', 'razorpay', 'shiprocket', 'whatsapp'] as const;

const PROVIDER_META: Record<string, ProviderMeta> = {
  woocommerce: {
    number: '01',
    name: 'WooCommerce',
    shortDesc:
      'Primary headless commerce backend for products, pack variations, inventory, orders, coupons, taxes, and refunds.',
    accentBg: 'bg-[#7F54B3]/12 dark:bg-[#7F54B3]/25',
    accentText: 'text-[#674399] dark:text-[#CFAEF8]',
    badgeText: 'WOO',
    icon: ShoppingBag,
    configFields: [
      { key: 'storeUrl', label: 'WooCommerce Store URL (HTTPS)', placeholder: 'https://store.example.com' },
    ],
    secretFields: [
      { key: 'consumerKey', label: 'Consumer Key', placeholder: 'Enter WooCommerce Consumer Key' },
      { key: 'consumerSecret', label: 'Consumer Secret', placeholder: 'Enter WooCommerce Consumer Secret' },
      { key: 'webhookSecret', label: 'Webhook Secret (Optional)', placeholder: 'HMAC webhook secret' },
    ],
    webhookPath: '/api/webhooks/woocommerce',
    setupSteps: [
      'Log in to WordPress Admin.',
      'Open WooCommerce from the left menu.',
      'Open Settings.',
      'Open Advanced.',
      'Open REST API.',
      'Click Add Key to create a new API key.',
      'Use "HappiMe Super Admin Integration" as its description.',
      'Select an appropriate dedicated integration user with minimum required permissions.',
      'Select Read/Write access where required.',
      'Generate the Consumer Key and Consumer Secret.',
      'Enter the Store URL, Consumer Key, and Consumer Secret securely into this Integration Centre and click Test Connection.',
    ],
  },
  razorpay: {
    number: '02',
    name: 'Razorpay',
    shortDesc:
      'Official Indian payment gateway for UPI, Cards, Netbanking, and automated server-verified refunds.',
    accentBg: 'bg-[#0B6477]/12 dark:bg-[#0B6477]/30',
    accentText: 'text-[#0B6477] dark:text-[#65C4CF]',
    badgeText: 'RZP',
    icon: CreditCard,
    configFields: [
      { key: 'keyId', label: 'Razorpay Key ID', placeholder: 'Enter Key ID (Test or Live)' },
    ],
    secretFields: [
      { key: 'keySecret', label: 'Razorpay Key Secret', placeholder: 'Enter Razorpay Key Secret' },
      { key: 'webhookSecret', label: 'Webhook Signing Secret', placeholder: 'Enter Webhook Signing Secret' },
    ],
    webhookPath: '/api/webhooks/razorpay',
    setupSteps: [
      'Log in to your Razorpay Dashboard and switch between Test Mode or Live Mode.',
      'Open Account & Settings → API Keys and generate a Key ID and Key Secret.',
      'Open Webhooks, create a webhook pointing to the endpoint shown on this card, and copy the Webhook Secret.',
      'Select payment.captured, payment.failed, and refund.processed events.',
      'Save credentials here and click Test Connection to verify live API authentication.',
    ],
  },
  shiprocket: {
    number: '03',
    name: 'Shiprocket',
    shortDesc:
      'Indian shipping & courier aggregation for pincode serviceability, AWB assignment, pickup scheduling, labels, and tracking.',
    accentBg: 'bg-[#632E36]/10 dark:bg-[#F7B5AD]/15',
    accentText: 'text-[#632E36] dark:text-[#F7B5AD]',
    badgeText: 'SR',
    icon: Truck,
    configFields: [
      { key: 'apiEmail', label: 'Shiprocket API User Email', placeholder: 'Enter dedicated API user email' },
      { key: 'defaultPickupLocation', label: 'Pickup Location Name', placeholder: 'Primary' },
    ],
    secretFields: [
      { key: 'apiPassword', label: 'Shiprocket API User Password', placeholder: 'Enter API user password' },
      { key: 'webhookToken', label: 'Webhook Authentication Token', placeholder: 'Optional webhook header token' },
    ],
    webhookPath: '/api/webhooks/shiprocket',
    setupSteps: [
      'Log in to Shiprocket Panel → Settings → API → Configure.',
      'Create a dedicated API User email and password (do not use your main owner login).',
      'Confirm your Warehouse Pickup Location name and 6-digit pincode in Business Settings.',
      'Optionally configure the Webhook URL shown on this card with an authentication token.',
      'Save credentials here and click Test Connection to verify token generation.',
    ],
  },
  whatsapp: {
    number: '04',
    name: 'WhatsApp Business Cloud API',
    shortDesc:
      'Official Meta Graph Cloud API for approved order/delivery utility templates, consent-safe messaging, and customer inbox.',
    accentBg: 'bg-emerald-500/12 dark:bg-emerald-500/20',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    badgeText: 'WA',
    icon: MessageSquare,
    configFields: [
      { key: 'apiVersion', label: 'WhatsApp API Version', placeholder: 'v21.0' },
      { key: 'appId', label: 'Meta App ID', placeholder: 'Enter Meta App ID' },
      { key: 'wabaId', label: 'WhatsApp Business Account (WABA) ID', placeholder: 'Enter WABA ID' },
      { key: 'phoneNumberId', label: 'Phone Number ID', placeholder: 'Enter Phone Number ID' },
    ],
    secretFields: [
      { key: 'accessToken', label: 'System User Access Token', placeholder: 'Enter Meta Cloud API Access Token' },
      { key: 'appSecret', label: 'Meta App Secret', placeholder: 'For X-Hub-Signature-256 verification' },
      { key: 'verifyToken', label: 'Webhook Verification Token', placeholder: 'Enter custom webhook verify token' },
    ],
    webhookPath: '/api/webhooks/whatsapp',
    setupSteps: [
      'Open Meta for Developers and create a Business App with the WhatsApp product enabled.',
      'Create a permanent System User in Meta Business Manager with whatsapp_business_messaging and whatsapp_business_management permissions.',
      'Copy your Phone Number ID, WABA ID, Meta App ID, App Secret, and Access Token.',
      'Configure the Webhook URL shown on this card with your chosen Verification Token and subscribe to messages.',
      'Save credentials here, click Test Connection, then sync approved templates from the WhatsApp module.',
    ],
  },
};

const WORDPRESS_INSTALL_CHECKLIST = [
  'Prepare suitable hosting with PHP 8.1+ and MySQL 8+ or MariaDB 10.6+ (WordPress/PHP runs on a separate compatible host and connects to this HappiMe frontend over HTTPS).',
  'Install WordPress on a dedicated commerce domain or subdomain (for example, store.yourdomain.in) with an active SSL/HTTPS certificate.',
  'Install and activate the free official WooCommerce plugin from WordPress Plugins → Add New.',
  'Complete basic WooCommerce store configuration (store address, shipping zones, and permalinks set to Post Name so /wp-json/wc/v3/ works).',
  'Configure Country/Region as India and Currency as Indian Rupee (INR / ₹).',
  'Generate REST API Read/Write credentials under WooCommerce → Settings → Advanced → REST API.',
  'Enter the HTTPS Store URL, Consumer Key, and Consumer Secret into Card 01 (WooCommerce) above and run Test Connection.',
  'Run the HappiMe Product Catalogue Synchronization Wizard to create/connect the 6 official pack variants and 4 combinations without duplicates.',
];

function formatIntegrationStatus(status: string, isTesting: boolean): {
  label: string;
  className: string;
} {
  if (isTesting || status === 'testing') {
    return {
      label: 'Testing Connection',
      className: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800',
    };
  }
  switch (status) {
    case 'connected':
      return {
        label: 'Connected',
        className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
      };
    case 'action_required':
      return {
        label: 'Action Required',
        className: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
      };
    case 'connection_failed':
      return {
        label: 'Connection Failed',
        className: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800',
      };
    case 'disabled':
      return {
        label: 'Disabled',
        className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
      };
    default:
      return {
        label: 'Not Configured',
        className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
      };
  }
}

function formatConfigSource(source: string | undefined): string {
  if (source === 'admin_panel') return 'Admin Panel (Encrypted)';
  if (source === 'environment') return 'Environment Variable';
  return 'Not Configured';
}

// ============================================================================
// 1. INTEGRATION CENTRE (4 PRIMARY NUMBERED CARDS + WOOCOMMERCE WIZARDS)
// ============================================================================
export function IntegrationCentreModule({ admin }: { admin: AdminProfile }) {
  const [list, setList] = useState<any[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState<string | null>(null);
  const [wpChecklistOpen, setWpChecklistOpen] = useState(false);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [disconnectPassword, setDisconnectPassword] = useState('');

  const [formConfig, setFormConfig] = useState<Record<string, string>>({});
  const [formSecrets, setFormSecrets] = useState<Record<string, string>>({});
  const [formMode, setFormMode] = useState<'test' | 'live'>('live');
  const [formEnabled, setFormEnabled] = useState(true);
  const [reauthPassword, setReauthPassword] = useState('');
  const [testing, setTesting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // WooCommerce Catalog Sync Wizard State
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncPreview, setSyncPreview] = useState<any | null>(null);
  const [syncConfirmed, setSyncConfirmed] = useState(false);
  const [syncExecuting, setSyncExecuting] = useState(false);

  const canWrite = hasPerm(admin, 'integrations:write');

  const load = useCallback(async () => {
    const res = await adminFetch<{ integrations: any[] }>('/api/admin/integrations');
    setList(res.integrations || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (rec: any) => {
    setEditing(rec.provider);
    setDisconnecting(null);
    const cfg: Record<string, string> = {};
    for (const [k, v] of Object.entries(rec.config || {})) {
      if (typeof v === 'string' || typeof v === 'number') cfg[k] = String(v);
    }
    setFormConfig(cfg);
    setFormSecrets({});
    setFormMode(rec.mode === 'test' ? 'test' : 'live');
    setFormEnabled(rec.status === 'not_configured' ? true : Boolean(rec.enabled));
    setReauthPassword('');
    setErr('');
    setMsg('');
  };

  const saveProvider = async (provider: string) => {
    setErr('');
    setMsg('');
    const hasNewSecrets = Object.values(formSecrets).some((v) => Boolean(v && v.trim()));
    if (hasNewSecrets && !reauthPassword.trim()) {
      setErr('Enter your current Super Admin password to save or rotate encrypted credentials.');
      return;
    }
    setSaving(true);
    try {
      await adminFetch(`/api/admin/integrations/${provider}`, {
        method: 'PUT',
        body: {
          enabled: formEnabled,
          mode: formMode,
          config: formConfig,
          secrets: formSecrets,
          currentPassword: reauthPassword,
        },
      });
      setMsg(
        `Saved encrypted configuration for ${PROVIDER_META[provider]?.name ?? provider}. Click "Test Connection" to verify live API authentication.`,
      );
      setEditing(null);
      setReauthPassword('');
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save integration.');
    } finally {
      setSaving(false);
    }
  };

  const testProvider = async (provider: string) => {
    setTesting(provider);
    setErr('');
    setMsg('');
    try {
      const res = await adminFetch<{ ok: boolean; message: string }>(
        `/api/admin/integrations/${provider}/test`,
        { method: 'POST' },
      );
      if (res.ok) setMsg(`${PROVIDER_META[provider]?.name ?? provider}: ${res.message}`);
      else setErr(`${PROVIDER_META[provider]?.name ?? provider}: ${res.message}`);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Connection test failed.');
    } finally {
      setTesting(null);
    }
  };

  const toggleProvider = async (rec: any) => {
    setErr('');
    setMsg('');
    try {
      await adminFetch(`/api/admin/integrations/${rec.provider}/toggle`, {
        method: 'POST',
        body: { enabled: !rec.enabled },
      });
      setMsg(
        `${PROVIDER_META[rec.provider]?.name ?? rec.provider} ${!rec.enabled ? 'enabled' : 'disabled'}.`,
      );
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to toggle integration.');
    }
  };

  const confirmDisconnect = async (provider: string) => {
    setErr('');
    setMsg('');
    if (!disconnectPassword.trim()) {
      setErr('Confirm your current Super Admin password before disconnecting.');
      return;
    }
    try {
      await adminFetch(`/api/admin/integrations/${provider}/disconnect`, {
        method: 'POST',
        body: { currentPassword: disconnectPassword },
      });
      setMsg(
        `Disconnected ${PROVIDER_META[provider]?.name ?? provider} and cleared encrypted credentials.`,
      );
      setDisconnecting(null);
      setDisconnectPassword('');
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to disconnect integration.');
    }
  };

  const openWooCatalogPreview = async () => {
    setSyncModalOpen(true);
    setSyncLoading(true);
    setSyncPreview(null);
    setSyncConfirmed(false);
    setErr('');
    try {
      const preview = await adminFetch('/api/admin/woocommerce/sync/preview', { method: 'POST' });
      setSyncPreview(preview);
    } catch (e) {
      setSyncPreview({
        ok: false,
        message: e instanceof Error ? e.message : 'Unable to inspect WooCommerce catalog.',
      });
    } finally {
      setSyncLoading(false);
    }
  };

  const executeWooCatalogSync = async () => {
    if (!syncConfirmed) return;
    setSyncExecuting(true);
    setErr('');
    try {
      const res = await adminFetch<{ ok: boolean; message: string }>(
        '/api/admin/woocommerce/sync/execute',
        { method: 'POST', body: { confirmed: true } },
      );
      setMsg(res.message);
      setSyncModalOpen(false);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Catalog synchronization failed.');
    } finally {
      setSyncExecuting(false);
    }
  };

  const syncWooOrders = async () => {
    setErr('');
    setMsg('');
    try {
      const res = await adminFetch<{ ok: boolean; message: string }>(
        '/api/admin/woocommerce/orders/sync',
        { method: 'POST' },
      );
      setMsg(res.message);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Order synchronization failed.');
    }
  };

  const primaryCards = PRIMARY_PROVIDERS.map(
    (pid) =>
      list.find((r) => r.provider === pid) ?? {
        provider: pid,
        enabled: false,
        mode: pid === 'razorpay' ? 'test' : 'live',
        status: 'not_configured',
        configSource: 'not_configured',
        config: {},
        maskedSecrets: {},
        hasSecrets: false,
        lastTestedAt: null,
        lastSyncedAt: null,
        lastError: null,
      },
  );

  return (
    <div className="space-y-6" data-testid="admin-integrations-module">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B6477] dark:text-[#65C4CF]">
            Central Connection Hub
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#073D49] dark:text-white tracking-tight">
            Integration Centre
          </h1>
          <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE] mt-0.5 max-w-2xl">
            Configure WooCommerce, Razorpay, Shiprocket, and WhatsApp Business Cloud API individually whenever you are ready. All secrets are encrypted server-side (AES-256-GCM) and never returned in plaintext.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWpChecklistOpen((o) => !o)}
          data-testid="toggle-wp-install-checklist"
          className="self-start sm:self-auto inline-flex items-center gap-2 rounded-full border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#102026] px-4 py-2 text-xs font-bold text-[#073D49] dark:text-white hover:border-[#0B6477] transition-colors cursor-pointer"
        >
          <Server className="w-3.5 h-3.5 text-[#0B6477] dark:text-[#65C4CF]" />
          <span>{wpChecklistOpen ? 'Hide WordPress Setup Guide' : 'Need a WooCommerce Store?'}</span>
        </button>
      </div>

      {/* Optional WordPress / WooCommerce Installation Checklist */}
      {wpChecklistOpen && (
        <div
          data-testid="wp-install-checklist"
          className="rounded-3xl border border-[#0B6477]/25 bg-[#F1F8F9] dark:bg-[#0E242B] p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#0B6477] dark:text-[#65C4CF]">
                WooCommerce Store Installation Checklist
              </p>
              <h2 className="font-display text-base font-extrabold text-[#073D49] dark:text-white mt-0.5">
                Setting up your free WordPress + WooCommerce backend
              </h2>
              <p className="text-xs text-[#3F5D66] dark:text-[#A4C3CC] mt-1">
                This application runs on Node.js and serves the custom HappiMe storefront + Super Admin. WordPress and WooCommerce run on standard PHP + MySQL/MariaDB hosting and connect here cleanly over HTTPS REST API v3 — with zero mandatory paid extensions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setWpChecklistOpen(false)}
              aria-label="Close installation checklist"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#4B636B] hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-[#073D49] dark:text-[#DDECEF]">
            {WORDPRESS_INSTALL_CHECKLIST.map((step, i) => (
              <li
                key={i}
                className="flex gap-2.5 rounded-2xl bg-white/90 dark:bg-[#102026] border border-[#DCEAEF] dark:border-[#1E353E] p-3"
              >
                <span className="w-5 h-5 rounded-full bg-[#0B6477] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {msg && (
        <div
          role="status"
          data-testid="integration-success-msg"
          className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}
      {err && (
        <div
          role="alert"
          data-testid="integration-error-msg"
          className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{err}</span>
        </div>
      )}

      {/* 4 Primary Numbered Integration Cards */}
      <div className="space-y-4">
        {primaryCards.map((rec) => {
          const meta = PROVIDER_META[rec.provider];
          const Icon = meta.icon;
          const isEditing = editing === rec.provider;
          const isGuideOpen = guideOpen === rec.provider;
          const isDisconnecting = disconnecting === rec.provider;
          const isTesting = testing === rec.provider;
          const statusInfo = formatIntegrationStatus(rec.status, isTesting);

          return (
            <section
              key={rec.provider}
              data-testid={`integration-card-${rec.provider}`}
              className="rounded-3xl border border-[#DCE6E9] dark:border-[#1E353E] bg-white dark:bg-[#102026] p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_-18px_rgba(7,61,73,0.12)]"
            >
              {/* Card Header Row */}
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl ${meta.accentBg} ${meta.accentText} flex flex-col items-center justify-center shrink-0`}
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[8.5px] font-extrabold tracking-wider mt-0.5">
                      {meta.badgeText}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#0B6477] dark:text-[#65C4CF]">
                        {meta.number} —
                      </span>
                      <h2 className="font-display text-base font-extrabold text-[#073D49] dark:text-white">
                        {meta.name}
                      </h2>
                      <span
                        data-testid={`integration-status-${rec.provider}`}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                      {rec.provider === 'razorpay' && (
                        <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-mono uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {rec.mode} mode
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE] leading-relaxed max-w-2xl">
                      {meta.shortDesc}
                    </p>

                    {/* Active Config Source & Timestamps */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B] dark:text-[#8BA8B2] pt-0.5">
                      <span>
                        Source:{' '}
                        <strong className="text-[#073D49] dark:text-[#DDECEF]">
                          {formatConfigSource(rec.configSource)}
                        </strong>
                      </span>
                      <span>
                        Last Verified:{' '}
                        <strong className="text-[#073D49] dark:text-[#DDECEF]">
                          {formatDateTimeIst(rec.lastTestedAt)}
                        </strong>
                      </span>
                      <span>
                        Last Sync:{' '}
                        <strong className="text-[#073D49] dark:text-[#DDECEF]">
                          {formatDateTimeIst(rec.lastSyncedAt)}
                        </strong>
                      </span>
                    </div>

                    {meta.webhookPath && (
                      <p className="text-[11px] font-mono text-[#64748B] dark:text-[#7E9BA5] break-all">
                        Webhook URL: {window.location.origin}
                        {meta.webhookPath}
                      </p>
                    )}

                    {rec.lastError && (
                      <div className="mt-1 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{rec.lastError}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setGuideOpen(isGuideOpen ? null : rec.provider)}
                    data-testid={`integration-guide-btn-${rec.provider}`}
                    className="rounded-full border border-[#DCE6E9] dark:border-[#24404A] px-3.5 py-2 text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] hover:bg-[#F2F8F9] dark:hover:bg-[#172C34] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isGuideOpen ? 'Hide Guide' : 'Setup Guide'}</span>
                  </button>

                  {canWrite && (
                    <>
                      <button
                        type="button"
                        data-testid={`integration-configure-btn-${rec.provider}`}
                        onClick={() => (isEditing ? setEditing(null) : startEdit(rec))}
                        className="rounded-full border border-[#0B6477]/35 px-3.5 py-2 text-xs font-bold text-[#0B6477] dark:text-[#65C4CF] hover:bg-[#0B6477]/10 cursor-pointer"
                      >
                        {isEditing
                          ? 'Close Form'
                          : rec.hasSecrets
                            ? 'Replace Credentials'
                            : 'Configure'}
                      </button>

                      <button
                        type="button"
                        data-testid={`integration-test-btn-${rec.provider}`}
                        disabled={isTesting}
                        onClick={() => void testProvider(rec.provider)}
                        className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-2 text-xs font-bold disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                        <span>{isTesting ? 'Testing…' : 'Test Connection'}</span>
                      </button>

                      {rec.hasSecrets && (
                        <>
                          <button
                            type="button"
                            onClick={() => void toggleProvider(rec)}
                            title={rec.enabled ? 'Disable integration' : 'Enable integration'}
                            className="rounded-full border border-[#DCE6E9] dark:border-[#24404A] px-3 py-2 text-xs font-semibold text-[#4B636B] dark:text-[#9DB6BE] hover:text-[#073D49] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{rec.enabled ? 'Disable' : 'Enable'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDisconnecting(isDisconnecting ? null : rec.provider);
                              setDisconnectPassword('');
                              setEditing(null);
                            }}
                            className="rounded-full border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 px-3 py-2 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            Disconnect
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* WooCommerce Connected Commerce Operations Bar */}
              {rec.provider === 'woocommerce' && canWrite && (
                <div className="pt-3 border-t border-[#EDF4F6] dark:border-[#1B3038] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#4B636B] dark:text-[#9DB6BE]">
                    {rec.status === 'connected'
                      ? 'WooCommerce is verified. Synchronize the 6 official HappiMe pack variants, 4 combinations, and live orders.'
                      : 'Connect and verify WooCommerce above to unlock idempotent Product Catalogue and Order synchronization.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="woo-sync-catalog-btn"
                      disabled={rec.status !== 'connected'}
                      onClick={() => void openWooCatalogPreview()}
                      className="rounded-full border border-[#0B6477] text-[#0B6477] dark:text-[#65C4CF] px-3.5 py-1.5 text-xs font-bold hover:bg-[#0B6477] hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Sync Product Catalogue
                    </button>
                    <button
                      type="button"
                      data-testid="woo-sync-orders-btn"
                      disabled={rec.status !== 'connected'}
                      onClick={() => void syncWooOrders()}
                      className="rounded-full border border-[#CBD8DC] dark:border-[#24404A] text-[#073D49] dark:text-[#CDE0E6] px-3.5 py-1.5 text-xs font-bold hover:border-[#0B6477] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Sync Orders
                    </button>
                  </div>
                </div>
              )}

              {/* Step-by-Step Setup Instructions Panel */}
              {isGuideOpen && (
                <div
                  data-testid={`integration-guide-panel-${rec.provider}`}
                  className="rounded-2xl bg-[#F6FAFA] dark:bg-[#0B171C] border border-[#DCEAEF] dark:border-[#1E353E] p-4 space-y-2.5"
                >
                  <p className="text-xs font-bold text-[#073D49] dark:text-white">
                    Step-by-Step Guide — Connecting {meta.name}
                  </p>
                  <ol className="space-y-1.5 text-xs text-[#3C5861] dark:text-[#A4C3CC]">
                    {meta.setupSteps.map((st, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="font-mono font-bold text-[#0B6477] dark:text-[#65C4CF] shrink-0">
                          Step {idx + 1}:
                        </span>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Disconnect Reauthentication Confirmation */}
              {isDisconnecting && (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 space-y-3 text-xs">
                  <p className="font-bold text-rose-800 dark:text-rose-200">
                    Confirm Disconnect — {meta.name}
                  </p>
                  <p className="text-rose-700 dark:text-rose-300">
                    Disconnecting clears stored encrypted secrets and disables {meta.name} operations until reconfigured. Enter your current Super Admin password to confirm.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 max-w-md">
                    <input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Current Super Admin password"
                      value={disconnectPassword}
                      onChange={(e) => setDisconnectPassword(e.target.value)}
                      className="flex-1 h-10 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#0A161B] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void confirmDisconnect(rec.provider)}
                      className="h-10 rounded-full bg-rose-600 hover:bg-rose-700 text-white px-4 font-bold cursor-pointer"
                    >
                      Confirm Disconnect
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisconnecting(null)}
                      className="h-10 rounded-full border border-slate-300 dark:border-slate-700 px-3.5 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Guided Configure / Replace Credentials Form */}
              {isEditing && (
                <div
                  data-testid={`integration-form-${rec.provider}`}
                  className="pt-4 border-t border-[#E6EEF0] dark:border-[#1E353E] space-y-4 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 font-semibold text-[#073D49] dark:text-[#DDECEF]">
                      <input
                        type="checkbox"
                        checked={formEnabled}
                        onChange={(e) => setFormEnabled(e.target.checked)}
                        className="rounded text-[#0B6477]"
                      />
                      <span>Enable {meta.name}</span>
                    </label>
                    {rec.provider === 'razorpay' && (
                      <div className="inline-flex items-center gap-2">
                        <span className="font-semibold text-[#073D49] dark:text-[#DDECEF]">
                          Gateway Mode:
                        </span>
                        <select
                          value={formMode}
                          onChange={(e) => setFormMode(e.target.value as 'test' | 'live')}
                          className="rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-3 py-1.5 font-semibold"
                        >
                          <option value="test">Test Mode</option>
                          <option value="live">Live Production</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {meta.configFields.map((f) => (
                      <label key={f.key} className="space-y-1.5">
                        <span className="block font-semibold text-[#073D49] dark:text-[#CDE0E6]">
                          {f.label}
                        </span>
                        <input
                          data-testid={`integration-input-${rec.provider}-${f.key}`}
                          placeholder={f.placeholder}
                          value={formConfig[f.key] ?? ''}
                          onChange={(e) =>
                            setFormConfig({ ...formConfig, [f.key]: e.target.value })
                          }
                          className="w-full h-11 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-3.5 text-xs focus:outline-none focus:border-[#0B6477]"
                        />
                      </label>
                    ))}
                    {meta.secretFields.map((f) => (
                      <label key={f.key} className="space-y-1.5">
                        <span className="block font-semibold text-[#073D49] dark:text-[#CDE0E6]">
                          {f.label}{' '}
                          {rec.maskedSecrets?.[f.key] && (
                            <span className="font-mono text-[10.5px] text-emerald-700 dark:text-emerald-400">
                              (Stored: {rec.maskedSecrets[f.key]})
                            </span>
                          )}
                        </span>
                        <input
                          data-testid={`integration-secret-${rec.provider}-${f.key}`}
                          type="password"
                          autoComplete="off"
                          placeholder={
                            rec.maskedSecrets?.[f.key]
                              ? 'Leave blank to preserve encrypted secret'
                              : f.placeholder
                          }
                          value={formSecrets[f.key] ?? ''}
                          onChange={(e) =>
                            setFormSecrets({ ...formSecrets, [f.key]: e.target.value })
                          }
                          className="w-full h-11 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-3.5 text-xs font-mono focus:outline-none focus:border-[#0B6477]"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Password Reauthentication Box */}
                  <div className="rounded-2xl bg-[#F6FAFA] dark:bg-[#0B171C] border border-[#DCEAEF] dark:border-[#1E353E] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <KeyRound className="w-4 h-4 text-[#0B6477] dark:text-[#65C4CF] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-[#073D49] dark:text-white">
                          Super Admin Reauthentication
                        </p>
                        <p className="text-[11px] text-[#4B636B] dark:text-[#9DB6BE]">
                          Confirm your current password whenever adding or rotating encrypted API credentials.
                        </p>
                      </div>
                    </div>
                    <input
                      data-testid={`integration-reauth-${rec.provider}`}
                      type="password"
                      autoComplete="current-password"
                      placeholder="Current Super Admin password"
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                      className="sm:w-64 h-10 rounded-xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#102026] px-3 text-xs focus:outline-none focus:border-[#0B6477]"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="rounded-full border border-[#CBD8DC] dark:border-[#24404A] px-4 py-2 font-semibold text-[#4B636B] dark:text-[#9DB6BE] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      data-testid={`integration-save-btn-${rec.provider}`}
                      onClick={() => void saveProvider(rec.provider)}
                      className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-5 py-2 font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {saving ? 'Encrypting & Saving…' : 'Save Configuration'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* WooCommerce Product Catalogue Synchronization Modal */}
      {syncModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#051B21]/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="WooCommerce Product Catalogue Synchronization"
        >
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#102026] border border-[#DCE6E9] dark:border-[#1E353E] p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-[#E6EEF0] dark:border-[#1E353E] pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B6477] dark:text-[#65C4CF]">
                  WooCommerce Catalog Sync Wizard
                </p>
                <h2 className="font-display text-lg font-extrabold text-[#073D49] dark:text-white">
                  Preview Official HappiMe Product Mapping
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                aria-label="Close sync modal"
                className="w-9 h-9 rounded-full border border-[#DCE6E9] dark:border-[#24404A] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {syncLoading ? (
              <div className="py-10 text-center text-[#4B636B] dark:text-[#9DB6BE]">
                Inspecting existing WooCommerce products and variations by SKU…
              </div>
            ) : !syncPreview?.ok ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-4 text-rose-700 dark:text-rose-300">
                {syncPreview?.message || 'Unable to connect to WooCommerce for catalog preview.'}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] p-3">
                    <p className="text-[11px] text-[#64748B]">Products to Create</p>
                    <p className="font-display text-xl font-extrabold text-[#073D49] dark:text-white">
                      {syncPreview.productsToCreate?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] p-3">
                    <p className="text-[11px] text-[#64748B]">Existing to Connect</p>
                    <p className="font-display text-xl font-extrabold text-[#0B6477] dark:text-[#65C4CF]">
                      {syncPreview.existingProductsToConnect?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] p-3">
                    <p className="text-[11px] text-[#64748B]">Variations to Create</p>
                    <p className="font-display text-xl font-extrabold text-[#073D49] dark:text-white">
                      {syncPreview.variationsToCreate?.length ?? 0}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#DCE6E9] dark:border-[#1E353E] p-3">
                    <p className="text-[11px] text-[#64748B]">Price Differences</p>
                    <p className="font-display text-xl font-extrabold text-amber-600">
                      {syncPreview.priceDifferences?.length ?? 0}
                    </p>
                  </div>
                </div>

                {syncPreview.variationsToCreate?.length > 0 && (
                  <div className="rounded-2xl border border-[#E6EEF0] dark:border-[#1E353E] p-3.5 space-y-1.5">
                    <p className="font-bold text-[#073D49] dark:text-white">
                      Pack Variations to Create (Zero Duplicates by SKU)
                    </p>
                    {syncPreview.variationsToCreate.map((v: any) => (
                      <div key={v.sku} className="flex justify-between gap-2 text-[#4B636B] dark:text-[#9DB6BE]">
                        <span>
                          <span className="font-mono font-semibold text-[#073D49] dark:text-white">
                            {v.sku}
                          </span>{' '}
                          — {v.packLabel}
                        </span>
                        <span className="font-bold text-[#073D49] dark:text-white">{v.priceInr}</span>
                      </div>
                    ))}
                  </div>
                )}

                {syncPreview.missingShippingDimensions?.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 text-amber-800 dark:text-amber-200">
                    <p className="font-bold">
                      Missing Shipping Weights / Dimensions ({syncPreview.missingShippingDimensions.length} SKUs)
                    </p>
                    <p className="mt-0.5 text-[11px]">
                      HappiMe will never invent unconfirmed weights or stock quantities. Enter real physical weights in Products when ready.
                    </p>
                  </div>
                )}

                <label className="flex items-start gap-2.5 rounded-2xl bg-[#F6FAFA] dark:bg-[#0B171C] p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncConfirmed}
                    onChange={(e) => setSyncConfirmed(e.target.checked)}
                    className="mt-0.5 rounded text-[#0B6477]"
                  />
                  <span className="text-[#073D49] dark:text-[#DDECEF]">
                    I confirm synchronizing the 2 HappiMe variable products (6 official pack variations) and 4 combinations to WooCommerce using stable SKU matching without creating duplicates.
                  </span>
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSyncModalOpen(false)}
                    className="rounded-full border border-[#CBD8DC] dark:border-[#24404A] px-4 py-2 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!syncConfirmed || syncExecuting}
                    onClick={() => void executeWooCatalogSync()}
                    className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-5 py-2 font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {syncExecuting ? 'Synchronizing…' : 'Confirm & Synchronize to WooCommerce'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. TEAM & PERMISSIONS (RBAC + INVITES)
// ============================================================================
export function TeamAndPermissionsModule({ admin }: { admin: AdminProfile }) {
  const [data, setData] = useState<{ users: any[]; invitations: any[]; roles: Record<string, string> }>({
    users: [],
    invitations: [],
    roles: {},
  });
  const [invite, setInvite] = useState({ name: '', email: '', role: 'operations_manager' });
  const [issuedToken, setIssuedToken] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'team:write');

  const load = useCallback(async () => {
    const res = await adminFetch<any>('/api/admin/team');
    setData(res);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setIssuedToken('');
    try {
      const res = await adminFetch<{ inviteToken: string }>('/api/admin/team/invite', {
        method: 'POST',
        body: invite,
      });
      setIssuedToken(res.inviteToken);
      setInvite({ name: '', email: '', role: 'operations_manager' });
      void load();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Unable to create invitation.');
    }
  };

  const toggleUser = async (u: any) => {
    await adminFetch(`/api/admin/team/${u.id}`, {
      method: 'PATCH',
      body: { status: u.status === 'active' ? 'disabled' : 'active' },
    });
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-team-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Team & Role Permissions (RBAC)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          6 server-enforced roles. Disabling a staff account revokes all active sessions immediately.
        </p>
      </div>

      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{err}</div>}
      {issuedToken && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-xs space-y-1">
          <p className="font-bold text-emerald-800 dark:text-emerald-200">
            Staff Invitation Created (Expires in 72 hours)
          </p>
          <p className="text-emerald-700 dark:text-emerald-300">
            Share this one-time invitation token securely with your team member (they can redeem it on the /admin sign-in screen):
          </p>
          <p className="font-mono bg-white/80 dark:bg-slate-900 px-3 py-1.5 rounded-lg break-all">
            {issuedToken}
          </p>
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={sendInvite}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input
            required
            placeholder="Staff Full Name"
            value={invite.name}
            onChange={(e) => setInvite({ ...invite, name: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          />
          <input
            required
            type="email"
            placeholder="staff@happime.in"
            value={invite.email}
            onChange={(e) => setInvite({ ...invite, email: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          />
          <select
            value={invite.role}
            onChange={(e) => setInvite({ ...invite, role: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          >
            {Object.entries(data.roles).map(([k, label]) => (
              <option key={k} value={k} className="text-slate-900">
                {label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0B6477] text-white px-4 py-2 font-semibold cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Invite Staff
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">MFA</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {data.users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#0B6477]" /> {u.name}
                  </p>
                  <p className="text-[11px] text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3">{data.roles[u.role] || u.role}</td>
                <td className="px-4 py-3">
                  {u.mfa_enabled ? (
                    <span className="text-emerald-600 font-semibold">Enabled</span>
                  ) : (
                    <span className="text-slate-400">Optional</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500">{formatDateTimeIst(u.last_login_at)}</td>
                <td className="px-4 py-3 capitalize">{u.status}</td>
                <td className="px-4 py-3 text-right">
                  {canWrite && u.id !== admin.id && (
                    <button
                      type="button"
                      onClick={() => void toggleUser(u)}
                      className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      {u.status === 'active' ? 'Disable' : 'Enable'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 3. BUSINESS SETTINGS + TOTP MFA ENROLMENT
// ============================================================================
export function BusinessSettingsModule({ admin }: { admin: AdminProfile }) {
  const [profile, setProfile] = useState<any>({});
  const [cod, setCod] = useState<any>({});
  const [warehouse, setWarehouse] = useState<any>({});
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'settings:write');

  const load = useCallback(async () => {
    const res = await adminFetch<any>('/api/admin/settings');
    setProfile(res.businessProfile || {});
    setCod(res.codSettings || {});
    setWarehouse(res.warehouseConfig || {});
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveGroup = async (key: string, payload: unknown, label: string) => {
    setErr('');
    setMsg('');
    try {
      await adminFetch(`/api/admin/settings/${key}`, { method: 'PUT', body: payload });
      setMsg(`${label} saved.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed.');
    }
  };

  const startMfa = async () => {
    const res = await adminFetch<{ secret: string; otpauthUri: string }>('/api/admin/auth/mfa/setup', {
      method: 'POST',
    });
    setMfaSetup(res);
  };

  const confirmMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await adminFetch('/api/admin/auth/mfa/enable', {
        method: 'POST',
        body: { code: mfaCode },
      });
      setMsg('Authenticator MFA is now active on your account.');
      setMfaSetup(null);
      setMfaCode('');
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Invalid TOTP code.');
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-settings-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Business Settings & Security
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Indian business defaults (INR, Asia/Kolkata), verified GSTIN/FSSAI entries, warehouse pickup pincode, COD rules, and TOTP MFA.
        </p>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Business Profile */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#0B6477]" /> HappiMe Legal & Contact Profile
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold">Brand Name</span>
              <input
                value={profile.businessName || ''}
                onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Support Email</span>
              <input
                value={profile.supportEmail || ''}
                onChange={(e) => setProfile({ ...profile, supportEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">GSTIN (Enter real number when ready)</span>
              <input
                placeholder="Blank until verified"
                value={profile.gstin || ''}
                onChange={(e) => setProfile({ ...profile, gstin: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">FSSAI License (Food Safety)</span>
              <input
                placeholder="Blank until verified"
                value={profile.fssaiLicense || ''}
                onChange={(e) => setProfile({ ...profile, fssaiLicense: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-mono"
              />
            </label>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={() => void saveGroup('business_profile', profile, 'Business profile')}
              className="rounded-full bg-[#0B6477] text-white px-4 py-2 font-semibold cursor-pointer"
            >
              Save Profile
            </button>
          )}
        </div>

        {/* Warehouse & COD Rules */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Warehouse Pickup & COD Controls
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold">Pickup Pincode (6-digit)</span>
              <input
                placeholder="e.g. 400001"
                value={warehouse.pincode || ''}
                onChange={(e) => setWarehouse({ ...warehouse, pincode: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Pickup City</span>
              <input
                value={warehouse.city || ''}
                onChange={(e) => setWarehouse({ ...warehouse, city: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
              />
            </label>
            <label className="inline-flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(cod.enabled)}
                onChange={(e) => setCod({ ...cod, enabled: e.target.checked })}
              />
              Enable Cash on Delivery (COD) on storefront checkout
            </label>
          </div>
          {canWrite && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void saveGroup('warehouse_config', warehouse, 'Warehouse settings')}
                className="rounded-full bg-[#0B6477] text-white px-4 py-2 font-semibold cursor-pointer"
              >
                Save Warehouse
              </button>
              <button
                type="button"
                onClick={() => void saveGroup('cod_settings', cod, 'COD settings')}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 font-semibold cursor-pointer"
              >
                Save COD Rules
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Super Admin TOTP MFA Enrollment */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0B6477]" /> Two-Factor Authentication (TOTP MFA)
            </h3>
            <p className="text-slate-500">
              Protect your admin account with Google Authenticator / Authy / 1Password (RFC 6238).
            </p>
          </div>
          {!mfaSetup && (
            <button
              type="button"
              onClick={() => void startMfa()}
              className="rounded-full border border-slate-200 dark:border-slate-700 px-4 py-2 font-semibold cursor-pointer"
            >
              {admin.mfaEnabled ? 'Rotate Authenticator Secret' : 'Set Up Authenticator MFA'}
            </button>
          )}
        </div>

        {mfaSetup && (
          <form onSubmit={confirmMfa} className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-4 space-y-3">
            <p className="font-semibold">
              Add this manual Base32 secret to your authenticator app:
            </p>
            <p className="font-mono text-sm font-bold tracking-widest bg-white dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
              {mfaSetup.secret}
            </p>
            <div className="flex gap-2 max-w-xs">
              <input
                required
                placeholder="6-digit code"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono tracking-widest"
              />
              <button
                type="submit"
                className="rounded-full bg-[#0B6477] text-white px-4 py-2 font-semibold cursor-pointer"
              >
                Verify & Enable
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 4. AUDIT LOGS (TAMPER-RESISTANT, APPEND-ONLY)
// ============================================================================
export function AuditLogsModule() {
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    const res = await adminFetch<{ logs: any[] }>(
      `/api/admin/audit-logs?search=${encodeURIComponent(search)}`,
    );
    setLogs(res.logs || []);
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5" data-testid="admin-audit-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Security & Activity Audit Logs
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Append-only log of logins, order transitions, price changes, refunds, and integration actions. Secrets are automatically redacted.
          </p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter actor, action, or entity..."
          className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101B21] px-4 py-2 text-xs"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Timestamp (IST)</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                  {formatDateTimeIst(l.created_at)}
                </td>
                <td className="px-4 py-2.5">
                  <span className="font-semibold text-slate-900 dark:text-white">{l.actor_email}</span>{' '}
                  <span className="text-[10.5px] text-slate-400">({l.actor_role})</span>
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-[#0B6477] dark:text-[#65C4CF]">
                  {l.action}
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  {l.entity_type}: {l.entity_id}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      l.outcome === 'success'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {l.outcome}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 5. SYSTEM HEALTH, WEBHOOKS, BACKGROUND JOBS & VERIFIED BACKUPS
// ============================================================================
export function SystemHealthModule({ admin }: { admin: AdminProfile }) {
  const [health, setHealth] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canBackup = hasPerm(admin, 'system:backup');

  const load = useCallback(async () => {
    const res = await adminFetch<any>('/api/admin/system-health');
    setHealth(res);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runBackup = async () => {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      const res = await adminFetch<{ backup: any }>('/api/admin/system/backups', {
        method: 'POST',
        body: { notes: 'Super Admin verified SQLite WAL backup' },
      });
      setMsg(
        `Verified backup created: ${res.backup.filename} (${Math.round(res.backup.sizeBytes / 1024)} KB, SHA-256 checksum stored).`,
      );
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Backup failed.');
    } finally {
      setBusy(false);
    }
  };

  const processJobs = async () => {
    const res = await adminFetch<{ processed: number; failed: number }>('/api/admin/system/process-jobs', {
      method: 'POST',
    });
    setMsg(`Processed ${res.processed} queued jobs (${res.failed} failed).`);
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-system-health-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            System Health, Jobs & Verified Backups
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            SQLite WAL database status, verified SHA-256 backups, webhook queue, and durable background workers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void processJobs()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Run Job Queue
          </button>
          {canBackup && (
            <button
              type="button"
              disabled={busy}
              data-testid="create-backup-btn"
              onClick={() => void runBackup()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-2 text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" /> {busy ? 'Creating...' : 'Create Verified Backup'}
            </button>
          )}
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
        </div>
      )}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{err}</div>}

      {health && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-1">
              <p className="text-slate-500 font-semibold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#0B6477]" /> Database Engine
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {health.database.engine}
              </p>
              <p className="text-slate-500 tabular-nums">
                Size: {Math.round((health.database.sizeBytes || 0) / 1024)} KB · Connected
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-1">
              <p className="text-slate-500 font-semibold flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#0B6477]" /> Encryption Key Status
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {health.security.productionEncryptionKeyConfigured
                  ? 'Production Key Active'
                  : 'Local Ephemeral Key'}
              </p>
              <p className="text-slate-500">
                {health.security.productionEncryptionKeyConfigured
                  ? 'HAPPIME_ENCRYPTION_KEY configured via env.'
                  : 'Set HAPPIME_ENCRYPTION_KEY in production secrets.'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-1">
              <p className="text-slate-500 font-semibold flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#0B6477]" /> Queues
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {health.webhooks.length} Webhooks · {health.jobs.length} Jobs
              </p>
              <p className="text-slate-500">Server time: {formatDateTimeIst(health.serverTime)}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Verified SQLite Backups ({health.backups.length})
            </h3>
            {health.backups.length === 0 ? (
              <p className="text-xs text-slate-500">
                No backups created yet. Click &ldquo;Create Verified Backup&rdquo; above to generate your first SHA-256 verified snapshot.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {health.backups.map((b: any) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-mono font-bold text-slate-900 dark:text-white">
                        {b.filename}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateTimeIst(b.created_at)} · {Math.round(b.size_bytes / 1024)} KB · SHA-256:{' '}
                        <span className="font-mono">{String(b.checksum_sha256).slice(0, 14)}…</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                      <Download className="w-3.5 h-3.5" /> Verified
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
