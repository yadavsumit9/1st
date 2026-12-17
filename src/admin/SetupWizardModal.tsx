import { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Sparkles, X } from 'lucide-react';
import { adminFetch, type AdminModuleId } from './adminApi';

interface SetupWizardModalProps {
  open: boolean;
  completedSteps: number[];
  liveReadyApproved: boolean;
  onClose: () => void;
  onNavigate: (module: AdminModuleId) => void;
  onSaved: (state: { completedSteps: number[]; dismissed: boolean; liveReadyApproved: boolean }) => void;
}

const WIZARD_STEPS: Array<{
  num: number;
  title: string;
  description: string;
  targetModule?: AdminModuleId;
  actionLabel?: string;
  optional?: boolean;
}> = [
  {
    num: 1,
    title: 'Initial Super Admin Secured',
    description: 'Primary administrator created and bootstrap endpoint locked. Enable TOTP MFA in Business Settings for maximum protection.',
    targetModule: 'settings',
    actionLabel: 'Security & MFA',
  },
  {
    num: 2,
    title: 'Connect WordPress & WooCommerce',
    description: 'Link your self-hosted WooCommerce store as the authoritative free-first commerce engine via REST API v3.',
    targetModule: 'integrations',
    actionLabel: 'Open Integration Centre',
  },
  {
    num: 3,
    title: 'Verify 6 Official HappiMe Product Variants',
    description: 'Confirm SKUs, weights, and the 6 official INR prices (Calm ₹450/₹649/₹1,199 · Period ₹499/₹749/₹1,499; 15 & 28 use jars).',
    targetModule: 'products',
    actionLabel: 'Review Products',
  },
  {
    num: 4,
    title: 'Configure 4 Combination Records',
    description: 'Set official selling prices for A Moment for Me., In the Middle of It All., A Month of Me., and All of Me. (48 bites).',
    targetModule: 'combos',
    actionLabel: 'Configure Combos',
    optional: true,
  },
  {
    num: 5,
    title: 'Enter Stock, Packaging Weights & Business Info',
    description: 'Set real warehouse counts, actual parcel weights, pickup address, and verified GSTIN/FSSAI disclosures.',
    targetModule: 'inventory',
    actionLabel: 'Manage Inventory',
  },
  {
    num: 6,
    title: 'Connect & Test Razorpay',
    description: 'Configure Razorpay Test or Live credentials and verify webhook signature secrets before enabling online checkout.',
    targetModule: 'integrations',
    actionLabel: 'Configure Razorpay',
    optional: true,
  },
  {
    num: 7,
    title: 'Connect & Test Shiprocket',
    description: 'Authenticate your Shiprocket API user, verify warehouse pickup pincode, and enable live courier rate checks.',
    targetModule: 'integrations',
    actionLabel: 'Configure Shiprocket',
    optional: true,
  },
  {
    num: 8,
    title: 'Connect & Test WhatsApp Cloud API',
    description: 'Connect official Meta WhatsApp Business Cloud API credentials and sync approved templates.',
    targetModule: 'integrations',
    actionLabel: 'Configure WhatsApp',
    optional: true,
  },
  {
    num: 9,
    title: 'Configure Notifications & Automation Rules',
    description: 'Review WHEN → IF → THEN operational workflows and confirm marketing automations remain opt-in only.',
    targetModule: 'automations',
    actionLabel: 'Open Automations',
  },
  {
    num: 10,
    title: 'Perform Complete Test-Order Validation',
    description: 'Create an isolated synthetic test order (excluded from live revenue) to validate stock reservation, timeline, and workflow.',
  },
  {
    num: 11,
    title: 'Review Security & Deployment Readiness',
    description: 'Verify HAPPIME_ENCRYPTION_KEY, HTTPS proxy, webhook verification, and create your first verified database backup.',
    targetModule: 'system-health',
    actionLabel: 'Check System Health',
  },
  {
    num: 12,
    title: 'Authorize Transition to Live Operation',
    description: 'Explicitly authorize live production mode once pricing, stock, policies, and required gateways are verified.',
  },
];

export function SetupWizardModal({
  open,
  completedSteps,
  liveReadyApproved,
  onClose,
  onNavigate,
  onSaved,
}: SetupWizardModalProps) {
  const [steps, setSteps] = useState<number[]>(
    Array.from(new Set([1, ...completedSteps])),
  );
  const [liveApproved, setLiveApproved] = useState(liveReadyApproved);
  const [testOrderMsg, setTestOrderMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function persist(nextSteps: number[], nextLive: boolean, dismissed = false) {
    const payload = {
      completedSteps: nextSteps,
      dismissed,
      liveReadyApproved: nextLive,
    };
    await adminFetch('/api/admin/settings/setup_wizard', {
      method: 'PUT',
      body: payload,
    });
    onSaved(payload);
  }

  async function toggleStep(num: number) {
    const next = steps.includes(num)
      ? steps.filter((n) => n !== num)
      : [...steps, num].sort((a, b) => a - b);
    setSteps(next);
    await persist(next, liveApproved);
  }

  async function runTestOrder() {
    setBusy(true);
    setTestOrderMsg('');
    try {
      const res = await adminFetch<{ order: { orderNumber: string } }>(
        '/api/admin/setup/test-order',
        { method: 'POST', body: {} },
      );
      setTestOrderMsg(
        `Synthetic test order ${res.order.orderNumber} created and isolated from live revenue reports.`,
      );
      const next = Array.from(new Set([...steps, 10]));
      setSteps(next);
      await persist(next, liveApproved);
    } catch (err) {
      setTestOrderMsg(err instanceof Error ? err.message : 'Test order failed.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleLiveReady() {
    const nextLive = !liveApproved;
    const nextSteps = nextLive
      ? Array.from(new Set([...steps, 12]))
      : steps.filter((n) => n !== 12);
    setLiveApproved(nextLive);
    setSteps(nextSteps);
    await persist(nextSteps, nextLive);
  }

  const progressPct = Math.round((steps.length / WIZARD_STEPS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#051B21]/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Guided Initial Setup Wizard"
      data-testid="setup-wizard-modal"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#102026] border border-[#DCE6E9] dark:border-[#1E353E] rounded-3xl flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E6EEF0] dark:border-[#1E353E] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0B6477] dark:text-[#65C4CF]">
              Guided Launch Checklist · 12 Steps
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#073D49] dark:text-white">
              HappiMe Commerce Setup Wizard
            </h2>
            <p className="mt-1 text-xs text-[#4B636B] dark:text-[#9DB6BE]">
              Incomplete optional integrations can be configured later. Live payments and messaging stay off until verified.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Setup Wizard"
            className="w-10 h-10 rounded-full border border-[#DCE6E9] dark:border-[#24404A] inline-flex items-center justify-center text-[#073D49] dark:text-white hover:bg-[#F1F6F7] dark:hover:bg-[#172C34] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 bg-[#F7FAFA] dark:bg-[#0D1A1F] border-b border-[#E6EEF0] dark:border-[#1E353E] flex items-center justify-between gap-4">
          <div className="flex-1 h-2 rounded-full bg-[#DDE8EB] dark:bg-[#1E353E] overflow-hidden">
            <div
              className="h-full bg-[#0B6477] dark:bg-[#65C4CF] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs font-bold tabular-nums text-[#073D49] dark:text-white shrink-0">
            {steps.length} / {WIZARD_STEPS.length} complete ({progressPct}%)
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {testOrderMsg && (
            <div className="rounded-xl border border-[#0B6477]/25 bg-[#E8F4F6] dark:bg-[#0B6477]/20 px-4 py-3 text-xs font-medium text-[#073D49] dark:text-[#CBEAF0]">
              {testOrderMsg}
            </div>
          )}

          {WIZARD_STEPS.map((step) => {
            const done = steps.includes(step.num);
            return (
              <div
                key={step.num}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-[#E2ECEF] dark:border-[#1E353E] bg-white dark:bg-[#0C191E]"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStep(step.num)}
                    aria-label={`Mark step ${step.num} complete`}
                    className="mt-0.5 text-[#0B6477] dark:text-[#65C4CF] cursor-pointer shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5 opacity-45" />
                    )}
                  </button>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-[#073D49] dark:text-white">
                      <span className="font-mono text-xs text-[#0B6477] dark:text-[#65C4CF]">
                        {String(step.num).padStart(2, '0')}
                      </span>
                      <span>{step.title}</span>
                      {step.optional && (
                        <span className="text-[11px] font-medium text-[#64748B]">
                          · Optional
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#4B636B] dark:text-[#9DB6BE] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                  {step.num === 10 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={runTestOrder}
                      className="px-4 py-2 rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      {busy ? 'Running...' : 'Run Test Order'}
                    </button>
                  )}
                  {step.num === 12 && (
                    <button
                      type="button"
                      onClick={toggleLiveReady}
                      className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap ${
                        liveApproved
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#073D49] hover:bg-[#0B6477] text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        {liveApproved ? 'Live Authorized' : 'Authorize Live'}
                      </span>
                    </button>
                  )}
                  {step.targetModule && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(step.targetModule!);
                        onClose();
                      }}
                      className="px-3.5 py-2 rounded-full border border-[#CBD8DC] dark:border-[#24404A] text-xs font-semibold text-[#073D49] dark:text-[#E2F0F3] hover:bg-[#EEF5F7] dark:hover:bg-[#172C34] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>{step.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-[#E6EEF0] dark:border-[#1E353E] flex items-center justify-between">
          <button
            type="button"
            onClick={async () => {
              await persist(steps, liveApproved, true);
              onClose();
            }}
            className="text-xs font-semibold text-[#64748B] hover:text-[#073D49] dark:hover:text-white cursor-pointer"
          >
            Hide Wizard Banner (Reopen Anytime in Settings)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-[#073D49] text-white text-xs font-bold cursor-pointer"
          >
            Continue to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
