import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  FileText,
  History,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Workflow,
} from 'lucide-react';
import {
  adminFetch,
  formatDateTimeIst,
  formatInrPaise,
  hasPerm,
  type AdminProfile,
} from '../adminApi';

// ============================================================================
// 1. WHATSAPP CLOUD API — TEMPLATES, INBOX & SUPPRESSION
// ============================================================================
export function WhatsAppModule({ admin }: { admin: AdminProfile }) {
  const [state, setState] = useState<{
    connected: boolean;
    templates: any[];
    conversations: any[];
    suppression: any[];
  }>({ connected: false, templates: [], conversations: [], suppression: [] });
  const [selectedConv, setSelectedConv] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const canWrite = hasPerm(admin, 'whatsapp:write');

  const load = useCallback(async () => {
    try {
      const res = await adminFetch<any>('/api/admin/whatsapp');
      setState(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load WhatsApp module.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openConversation = async (conv: any) => {
    setSelectedConv(conv);
    const res = await adminFetch<{ messages: any[] }>(
      `/api/admin/whatsapp/conversations/${conv.id}/messages`,
    );
    setMessages(res.messages || []);
  };

  const syncTemplates = async () => {
    setErr('');
    setMsg('');
    try {
      const res = await adminFetch<{ syncedCount: number }>('/api/admin/whatsapp/templates/sync', {
        method: 'POST',
      });
      setMsg(`Synced ${res.syncedCount} Meta templates.`);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Template sync failed.');
    }
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConv || !replyText.trim()) return;
    setErr('');
    try {
      await adminFetch(`/api/admin/whatsapp/conversations/${selectedConv.id}/reply`, {
        method: 'POST',
        body: { body: replyText.trim() },
      });
      setReplyText('');
      void openConversation(selectedConv);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Unable to send WhatsApp message.');
    }
  };

  return (
    <div className="space-y-5" data-testid="admin-whatsapp-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            WhatsApp Business Cloud API
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Official Meta Cloud API templates, inbox, and opt-out suppression. All 5 HappiMe templates start in Draft until Meta approves them.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              state.connected
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            {state.connected ? 'Meta Cloud Connected' : 'Not Connected'}
          </span>
          {canWrite && (
            <button
              type="button"
              onClick={() => void syncTemplates()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync Meta Templates
            </button>
          )}
        </div>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}
      {err && <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">{err}</div>}

      {/* Templates Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 font-bold text-xs text-slate-900 dark:text-white">
          HappiMe Utility Templates ({state.templates.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Template Name</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5">Trigger Event</th>
              <th className="px-4 py-2.5">Body Preview</th>
              <th className="px-4 py-2.5">Meta Approval</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.templates.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white">
                  {t.name}
                </td>
                <td className="px-4 py-3">{t.category}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                  {t.automation_event || 'Manual'}
                </td>
                <td className="px-4 py-3 max-w-md text-slate-600 dark:text-slate-300">
                  {t.body_text}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 capitalize">
                    {t.approval_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Inbox + Suppression */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Customer Inbox ({state.conversations.length})
          </h3>
          {state.conversations.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No inbound WhatsApp conversations yet. Incoming messages appear here automatically once Meta webhooks are verified.
            </p>
          ) : (
            state.conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => void openConversation(c)}
                className={`w-full text-left rounded-xl p-3 border text-xs cursor-pointer ${
                  selectedConv?.id === c.id
                    ? 'border-[#0B6477] bg-[#0B6477]/5'
                    : 'border-slate-100 dark:border-slate-800'
                }`}
              >
                <p className="font-bold text-slate-900 dark:text-white">{c.customer_name || c.phone}</p>
                <p className="text-[11px] text-slate-500">{c.phone}</p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 flex flex-col justify-between min-h-[240px]">
          {!selectedConv ? (
            <div className="my-auto text-center text-xs text-slate-500 space-y-2">
              <MessageSquare className="w-6 h-6 mx-auto text-slate-300" />
              <p>Select a conversation to view thread and reply within Meta&apos;s 24-hour customer care window.</p>
              <p className="text-[11px] text-slate-400">
                Suppressed / Opted-out numbers: {state.suppression.length}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2 max-h-60 overflow-y-auto mb-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3 py-2 text-xs max-w-[80%] ${
                      m.direction === 'outbound'
                        ? 'ml-auto bg-[#0B6477] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    }`}
                  >
                    <p>{m.body}</p>
                    <p className="text-[10px] opacity-70 mt-0.5">{formatDateTimeIst(m.created_at)}</p>
                  </div>
                ))}
              </div>
              {canWrite && (
                <form onSubmit={sendReply} className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply to customer..."
                    className="flex-1 rounded-full border border-slate-200 dark:border-slate-700 bg-transparent px-4 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6477] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. AUTOMATION CENTRE (WHEN -> IF -> THEN)
// ============================================================================
export function AutomationCentreModule({ admin }: { admin: AdminProfile }) {
  const [rules, setRules] = useState<any[]>([]);
  const [executions, setExecutions] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: '',
    triggerEvent: 'order.created',
    category: 'operations',
    requireManualApproval: false,
  });
  const [msg, setMsg] = useState('');
  const canWrite = hasPerm(admin, 'automations:write');

  const load = useCallback(async () => {
    const res = await adminFetch<{ rules: any[]; executions: any[] }>('/api/admin/automations');
    setRules(res.rules || []);
    setExecutions(res.executions || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleRule = async (id: string, enabled: boolean) => {
    await adminFetch(`/api/admin/automations/${id}`, {
      method: 'PATCH',
      body: { enabled: !enabled },
    });
    void load();
  };

  const createRule = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/automations', {
      method: 'POST',
      body: {
        ...form,
        conditions: [],
        actions: [{ type: 'notify_admin', title: form.name }],
      },
    });
    setMsg(`Rule "${form.name}" created.`);
    setForm({ name: '', triggerEvent: 'order.created', category: 'operations', requireManualApproval: false });
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-automations-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Automation Centre
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          WHEN → IF → THEN workflows with duplicate prevention and IST quiet hours. Marketing automations always default to OFF.
        </p>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}

      {canWrite && (
        <form
          onSubmit={createRule}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
        >
          <input
            required
            placeholder="Workflow Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          />
          <select
            value={form.triggerEvent}
            onChange={(e) => setForm({ ...form, triggerEvent: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          >
            <option value="order.created" className="text-slate-900">WHEN: order.created</option>
            <option value="payment.captured" className="text-slate-900">WHEN: payment.captured</option>
            <option value="inventory.low" className="text-slate-900">WHEN: inventory.low</option>
            <option value="shipment.delivered" className="text-slate-900">WHEN: shipment.delivered</option>
          </select>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2"
          >
            <option value="operations" className="text-slate-900">Operations</option>
            <option value="whatsapp" className="text-slate-900">WhatsApp Utility</option>
            <option value="marketing" className="text-slate-900">Marketing (Starts OFF)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0B6477] text-white px-4 py-2 font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Rule
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map((r) => (
          <div
            key={r.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 flex items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Workflow className="w-3.5 h-3.5 text-[#0B6477]" /> {r.name}
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                WHEN {r.trigger_event} · {r.category}
              </p>
            </div>
            {canWrite && (
              <button
                type="button"
                onClick={() => void toggleRule(r.id, Boolean(r.enabled))}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  r.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {r.enabled ? 'Enabled' : 'Disabled'}
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Execution History ({executions.length})
        </h3>
        {executions.length === 0 ? (
          <p className="text-xs text-slate-500">No workflow executions recorded yet.</p>
        ) : (
          <div className="space-y-1.5 text-xs max-h-56 overflow-y-auto">
            {executions.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2"
              >
                <div>
                  <span className="font-mono font-semibold">{ex.trigger_event}</span> ·{' '}
                  <span className="text-slate-500">{ex.entity_id}</span>
                </div>
                <span className="capitalize text-[11px] font-semibold">{ex.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3. WEBSITE CONTENT MANAGEMENT (DRAFT / PUBLISH / ROLLBACK)
// ============================================================================
export function WebsiteContentModule({ admin }: { admin: AdminProfile }) {
  const [records, setRecords] = useState<any[]>([]);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const canWrite = hasPerm(admin, 'content:write');

  const load = useCallback(async () => {
    const res = await adminFetch<{ records: any[]; revisions: any[] }>('/api/admin/content');
    setRecords(res.records || []);
    setRevisions(res.revisions || []);
    const map: Record<string, string> = {};
    for (const r of res.records || []) {
      map[r.content_key] = r.draft_value;
    }
    setDrafts(map);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveKey = async (key: string, publish: boolean) => {
    await adminFetch(`/api/admin/content/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      body: { value: drafts[key] ?? '', publish },
    });
    setMsg(publish ? `Published "${key}" live.` : `Saved draft for "${key}".`);
    void load();
  };

  const rollback = async (revId: string) => {
    await adminFetch(`/api/admin/content/rollback/${revId}`, { method: 'POST' });
    setMsg('Rolled back content to selected revision.');
    void load();
  };

  return (
    <div className="space-y-5" data-testid="admin-content-module">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Website Content & Announcements
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Plain-text safe editing with draft/publish workflow and instant revision rollback. Storefront design, 3D animations, and layout remain protected.
        </p>
      </div>

      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-200">{msg}</div>}

      <div className="space-y-3">
        {records.map((r) => (
          <div
            key={r.content_key}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0B6477]" /> {r.label}
                </p>
                <p className="text-[11px] font-mono text-slate-400">
                  {r.section} · {r.content_key}
                </p>
              </div>
              <span className="text-[11px] text-slate-500">
                Published: <strong className="text-slate-700 dark:text-slate-200">{r.published_value || '(Empty)'}</strong>
              </span>
            </div>
            <input
              disabled={!canWrite}
              value={drafts[r.content_key] ?? ''}
              onChange={(e) => setDrafts({ ...drafts, [r.content_key]: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-xs"
            />
            {canWrite && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void saveKey(r.content_key, false)}
                  className="rounded-full border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => void saveKey(r.content_key, true)}
                  className="rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white px-4 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Publish Live
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {revisions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> Revision History
          </h3>
          {revisions.slice(0, 10).map((rev) => (
            <div
              key={rev.id}
              className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 py-2 last:border-0"
            >
              <div>
                <span className="font-mono font-semibold">{rev.content_key}</span> · {rev.action} ·{' '}
                <span className="text-slate-500">{formatDateTimeIst(rev.created_at)}</span>
              </div>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => void rollback(rev.id)}
                  className="rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  Restore
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. ANALYTICS & FINANCIAL REPORTING
// ============================================================================
export function AnalyticsModule() {
  const [data, setData] = useState<any | null>(null);
  const [includeTest, setIncludeTest] = useState(false);

  const load = useCallback(async () => {
    const res = await adminFetch<any>(`/api/admin/analytics?includeTest=${includeTest ? '1' : '0'}`);
    setData(res);
  }, [includeTest]);

  useEffect(() => {
    void load();
  }, [load]);

  const cards = data
    ? [
        { label: 'Gross Revenue', value: formatInrPaise(data.grossRevenuePaise) },
        { label: 'Discounts Granted', value: formatInrPaise(data.discountsPaise) },
        { label: 'Refunds Issued', value: formatInrPaise(data.refundsPaise) },
        { label: 'Net Revenue', value: formatInrPaise(data.netRevenuePaise) },
        { label: 'Prepaid Total', value: formatInrPaise(data.prepaidTotalPaise) },
        { label: 'COD Collected', value: formatInrPaise(data.codCollectedPaise) },
        { label: 'COD Pending Remittance', value: formatInrPaise(data.codPendingRemittancePaise) },
        {
          label: 'Estimated Profit',
          value:
            data.estimatedProfitPaise !== null
              ? formatInrPaise(data.estimatedProfitPaise)
              : 'Enter product unit costs in Products',
        },
      ]
    : [];

  return (
    <div className="space-y-5" data-testid="admin-analytics-module">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Analytics & Financial Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exact ledger figures in INR. Estimated profit displays only when unit costs are configured on all ordered variants.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={includeTest}
            onChange={(e) => setIncludeTest(e.target.checked)}
          />
          Include Test Orders
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101B21] p-4 space-y-1.5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#0B6477]" /> {c.label}
            </p>
            <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {c.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
