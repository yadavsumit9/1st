import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  adminFetch,
  setAdminSessionToken,
  type AdminProfile,
} from './adminApi';

interface AdminAuthGateProps {
  onAuthenticated: (admin: AdminProfile, firstSetup: boolean) => void;
}

export function AdminAuthGate({ onAuthenticated }: AdminAuthGateProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(true);
  const [bootstrapTokenRequired, setBootstrapTokenRequired] = useState(false);
  const [recoveryTokenConfigured, setRecoveryTokenConfigured] = useState(false);
  const [envDiagnosticWarning, setEnvDiagnosticWarning] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'bootstrap' | 'invite' | 'reset'>('login');
  const [resetMethod, setResetMethod] = useState<'server-token' | 'request'>('server-token');

  // Form states (zero hardcoded or demo credentials)
  const [loginId, setLoginId] = useState('');
  const [name, setName] = useState('HappiMe Super Admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [bootstrapToken, setBootstrapToken] = useState('');
  const [serverRecoveryToken, setServerRecoveryToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [trustDevice, setTrustDevice] = useState(true);
  const [inviteToken, setInviteToken] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setStatusLoading(true);
    setStatusError(false);
    adminFetch<{
      bootstrapped: boolean;
      bootstrapTokenRequired: boolean;
      recoveryTokenConfigured?: boolean;
      initialPasswordIssue?: string | null;
      encryptionKeyIssue?: string | null;
      nodeEnv?: string;
      defaultLoginId?: string;
      authenticated?: boolean;
      admin?: AdminProfile | null;
    }>('/api/admin/auth/status')
      .then((res) => {
        if (!active) return;
        if (res.authenticated && res.admin) {
          onAuthenticated(res.admin, false);
          return;
        }
        setBootstrapped(res.bootstrapped);
        setBootstrapTokenRequired(res.bootstrapTokenRequired);
        setRecoveryTokenConfigured(Boolean(res.recoveryTokenConfigured));
        const warnings: string[] = [];
        if (!res.bootstrapped && res.initialPasswordIssue) {
          warnings.push(res.initialPasswordIssue);
        }
        if (res.nodeEnv === 'production' && res.encryptionKeyIssue) {
          warnings.push(res.encryptionKeyIssue);
        }
        setEnvDiagnosticWarning(warnings.length > 0 ? warnings.join(' ') : null);
        if (!res.bootstrapped) {
          setMode('bootstrap');
          setLoginId(res.defaultLoginId || 'happime.admin');
        } else {
          setMode('login');
          setResetMethod(res.recoveryTokenConfigured ? 'server-token' : 'request');
        }
      })
      .catch((err) => {
        if (active) {
          setStatusError(true);
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to reach the HappiMe authentication service.',
          );
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onAuthenticated, reloadNonce]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      if (mode === 'bootstrap') {
        const res = await adminFetch<{ token: string; admin: AdminProfile }>(
          '/api/admin/auth/bootstrap',
          {
            method: 'POST',
            body: {
              loginId: loginId.trim() || 'happime.admin',
              name: name.trim() || 'HappiMe Super Admin',
              email: email.trim(),
              password,
              bootstrapToken,
            },
          },
        );
        setAdminSessionToken(res.token);
        onAuthenticated(res.admin, true);
        return;
      }

      if (mode === 'login') {
        const res = await adminFetch<{
          mfaRequired?: boolean;
          token?: string;
          admin?: AdminProfile;
        }>('/api/admin/auth/login', {
          method: 'POST',
          body: {
            loginId: loginId.trim(),
            password,
            mfaCode: mfaRequired ? mfaCode : undefined,
            trustDevice,
          },
        });
        if (res.mfaRequired) {
          setMfaRequired(true);
          setNotice('Enter the 6-digit verification code from your authenticator app.');
          return;
        }
        if (res.token && res.admin) {
          setAdminSessionToken(res.token);
          onAuthenticated(res.admin, false);
        }
        return;
      }

      if (mode === 'invite') {
        await adminFetch('/api/admin/auth/accept-invite', {
          method: 'POST',
          body: { inviteToken, name, password },
        });
        setNotice('Staff account activated. Sign in with your email and password.');
        setMode('login');
        setPassword('');
        return;
      }

      if (mode === 'reset') {
        if (resetMethod === 'server-token') {
          const res = await adminFetch<{ ok: boolean; message: string; loginId?: string }>(
            '/api/admin/auth/recovery-reset',
            {
              method: 'POST',
              body: {
                loginId: loginId.trim() || 'happime.admin',
                serverToken: serverRecoveryToken.trim(),
                newPassword: password,
              },
            },
          );
          setNotice(res.message);
          setLoginId(res.loginId || 'happime.admin');
          setMode('login');
          setBootstrapped(true);
          setServerRecoveryToken('');
          setPassword('');
          return;
        }

        if (!resetToken) {
          const res = await adminFetch<{ message: string }>(
            '/api/admin/auth/password-reset/request',
            { method: 'POST', body: { loginId: loginId.trim() } },
          );
          setNotice(res.message);
        } else {
          await adminFetch('/api/admin/auth/password-reset/confirm', {
            method: 'POST',
            body: { token: resetToken, newPassword: password },
          });
          setNotice('Password updated and previous sessions revoked. Sign in now.');
          setMode('login');
          setResetToken('');
          setPassword('');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      data-testid="admin-login-page"
      className="min-h-screen overflow-x-hidden bg-[#F6F8F9] dark:bg-[#081216] text-[#073D49] dark:text-[#E8F1F3] flex flex-col items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-[440px] bg-white dark:bg-[#0F1E24] border border-[#DFEAED] dark:border-[#1D343D] rounded-[28px] overflow-hidden shadow-[0_24px_60px_-28px_rgba(7,61,73,0.18)]">
        {/* Restrained HappiMe Dual-Tone Brand Accent Bar */}
        <div className="h-1.5 w-full grid grid-cols-3" aria-hidden="true">
          <div className="col-span-2 bg-[#0B6477]" />
          <div className="col-span-1 bg-[#F7B5AD]" />
        </div>

        <div className="p-7 sm:p-9">
          {/* Official Brand Header */}
          <div className="mb-7 text-center">
            <div className="mx-auto mb-3.5 w-11 h-11 rounded-2xl bg-[#0B6477] text-white flex items-center justify-center font-display font-extrabold text-lg shadow-sm">
              H
            </div>
            <p className="font-display text-2xl font-extrabold tracking-tight text-[#073D49] dark:text-white">
              HappiMe
            </p>
            <p className="mt-0.5 text-xs font-bold tracking-[0.14em] uppercase text-[#0B6477] dark:text-[#65C4CF]">
              Super Admin
            </p>
            <p className="mt-1.5 text-sm text-[#4B636B] dark:text-[#9DB6BE]">
              Your business. One little space.
            </p>
          </div>

          {mode !== 'login' && !statusLoading && (
            <div className="mb-5 rounded-2xl bg-[#F2F8F9] dark:bg-[#13262E] border border-[#D8E9EC] dark:border-[#213B44] px-4 py-3">
              <p className="text-xs font-bold text-[#073D49] dark:text-white">
                {mode === 'bootstrap'
                  ? 'One-Time Initial Super Admin Provisioning'
                  : mode === 'invite'
                    ? 'Activate Team Member Account'
                    : 'Administrator Password Recovery'}
              </p>
              <p className="mt-0.5 text-xs text-[#4B636B] dark:text-[#9DB6BE] leading-relaxed">
                {mode === 'bootstrap'
                  ? 'Create the initial Super Admin account to lock setup permanently and enter your workspace.'
                  : mode === 'invite'
                    ? 'Redeem your role-scoped invitation token issued by the Super Admin.'
                    : 'Request a recovery token or confirm an issued reset token to set a new password.'}
              </p>
            </div>
          )}

          {statusLoading ? (
            <div className="py-12 text-center text-sm text-[#4B636B] dark:text-[#9DB6BE]">
              Verifying secure session…
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {envDiagnosticWarning && (
                <div
                  role="status"
                  className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-200"
                >
                  {envDiagnosticWarning}
                </div>
              )}
              {error && (
                <div
                  role="alert"
                  data-testid="admin-auth-error"
                  className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300 space-y-2"
                >
                  <p>{error}</p>
                  {statusError && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setReloadNonce((n) => n + 1);
                      }}
                      className="inline-flex items-center rounded-full bg-rose-700 text-white px-3 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      Retry Connection
                    </button>
                  )}
                </div>
              )}
              {notice && (
                <div
                  role="status"
                  className="rounded-2xl border border-[#0B6477]/25 bg-[#EBF5F7] dark:bg-[#0B6477]/20 px-4 py-3 text-xs font-medium text-[#073D49] dark:text-[#CBEAF0]"
                >
                  {notice}
                </div>
              )}

              {(mode === 'bootstrap' || mode === 'invite') && (
                <div>
                  <label
                    htmlFor="admin-display-name"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="admin-display-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Account display name"
                    className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm text-[#073D49] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                  />
                </div>
              )}

              {mode === 'invite' && (
                <div>
                  <label
                    htmlFor="admin-invite-token"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    Invitation Token
                  </label>
                  <input
                    id="admin-invite-token"
                    type="text"
                    required
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                    placeholder="Paste invitation token"
                    className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                  />
                </div>
              )}

              {mode !== 'invite' && (
                <div>
                  <label
                    htmlFor="admin-login-id"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    Admin Login ID
                  </label>
                  <input
                    id="admin-login-id"
                    data-testid="admin-login-id-input"
                    type="text"
                    required
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="Enter login ID or staff email"
                    className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm text-[#073D49] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                  />
                </div>
              )}

              {mode === 'bootstrap' && (
                <div>
                  <label
                    htmlFor="admin-recovery-email"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    Recovery Email
                  </label>
                  <input
                    id="admin-recovery-email"
                    data-testid="admin-bootstrap-email-input"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter administrator email"
                    className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm text-[#073D49] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                  />
                </div>
              )}

              {mode === 'reset' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F2F8F9] dark:bg-[#13262E] p-1 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setResetMethod('server-token');
                        setError('');
                        if (!loginId.trim()) setLoginId('happime.admin');
                      }}
                      className={`rounded-xl py-2 px-2 transition cursor-pointer ${
                        resetMethod === 'server-token'
                          ? 'bg-[#0B6477] text-white shadow-xs'
                          : 'text-[#4B636B] dark:text-[#9DB6BE]'
                      }`}
                    >
                      Server Recovery Secret
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMethod('request');
                        setError('');
                      }}
                      className={`rounded-xl py-2 px-2 transition cursor-pointer ${
                        resetMethod === 'request'
                          ? 'bg-[#0B6477] text-white shadow-xs'
                          : 'text-[#4B636B] dark:text-[#9DB6BE]'
                      }`}
                    >
                      Issued Reset Token
                    </button>
                  </div>

                  {resetMethod === 'server-token' ? (
                    <div>
                      <label
                        htmlFor="admin-server-recovery-token"
                        className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                      >
                        Server Recovery / Bootstrap Secret
                      </label>
                      <input
                        id="admin-server-recovery-token"
                        data-testid="admin-server-recovery-token"
                        type="password"
                        required
                        value={serverRecoveryToken}
                        onChange={(e) => setServerRecoveryToken(e.target.value)}
                        placeholder={
                          recoveryTokenConfigured
                            ? 'Enter HAPPIME_ADMIN_RECOVERY_TOKEN or BOOTSTRAP_TOKEN'
                            : 'Configure HAPPIME_ADMIN_RECOVERY_TOKEN in Secrets first'
                        }
                        className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                      />
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="admin-reset-token"
                        className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                      >
                        Recovery Token (leave blank to request)
                      </label>
                      <input
                        id="admin-reset-token"
                        type="text"
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        placeholder="Optional issued recovery token"
                        className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                      />
                    </div>
                  )}
                </div>
              )}

              {(mode !== 'reset' ||
                resetMethod === 'server-token' ||
                Boolean(resetToken)) && (
                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    {mode === 'bootstrap' || mode === 'invite' || mode === 'reset'
                      ? 'Password (minimum 10 characters)'
                      : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      data-testid="admin-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'login' ? 1 : 10}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] pl-4 pr-12 text-sm text-[#073D49] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                    />
                    <button
                      type="button"
                      data-testid="admin-toggle-password"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full inline-flex items-center justify-center text-[#5A747D] hover:text-[#073D49] dark:text-[#9DB6BE] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#0B6477] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'bootstrap' && bootstrapTokenRequired && (
                <div>
                  <label
                    htmlFor="admin-bootstrap-token"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    Installation Provisioning Token
                  </label>
                  <input
                    id="admin-bootstrap-token"
                    type="password"
                    required
                    value={bootstrapToken}
                    onChange={(e) => setBootstrapToken(e.target.value)}
                    placeholder="Enter server provisioning token"
                    className="w-full h-12 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0B6477]/25 focus:border-[#0B6477] transition"
                  />
                </div>
              )}

              {mode === 'login' && mfaRequired && (
                <div>
                  <label
                    htmlFor="admin-mfa-code"
                    className="block text-xs font-semibold text-[#073D49] dark:text-[#CDE0E6] mb-1.5"
                  >
                    6-Digit Authenticator Code
                  </label>
                  <input
                    id="admin-mfa-code"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="6-digit code"
                    className="w-full h-12 rounded-2xl border border-[#0B6477] bg-white dark:bg-[#0A161B] px-4 text-center text-lg font-mono tracking-[0.25em] tabular-nums"
                  />
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs text-[#4B636B] dark:text-[#9DB6BE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trustDevice}
                      onChange={(e) => setTrustDevice(e.target.checked)}
                      className="rounded border-[#CBD8DC] text-[#0B6477] focus:ring-[#0B6477]"
                    />
                    <span>Trusted device</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setNotice('');
                      setMode('reset');
                    }}
                    className="text-xs font-semibold text-[#0B6477] dark:text-[#65C4CF] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                data-testid="admin-auth-submit"
                className="w-full min-h-[50px] rounded-full bg-[#0B6477] hover:bg-[#073D49] active:scale-[0.99] text-white text-sm font-bold px-6 inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-60"
              >
                {mode === 'bootstrap' ? (
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                ) : mode === 'invite' ? (
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                ) : mode === 'reset' ? (
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? 'Verifying…'
                    : mode === 'bootstrap'
                      ? 'Create Super Admin & Lock Setup'
                      : mode === 'invite'
                        ? 'Activate Staff Account'
                        : mode === 'reset'
                          ? resetMethod === 'server-token' || resetToken
                            ? 'Reset Super Admin Password'
                            : 'Request Recovery'
                          : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          )}

          {bootstrapped && !statusLoading && (
            <div className="mt-6 pt-5 border-t border-[#E6EEF0] dark:border-[#1E353E] flex flex-wrap items-center justify-between gap-3 text-xs">
              {mode !== 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setMode('login');
                  }}
                  className="font-semibold text-[#0B6477] dark:text-[#65C4CF] hover:underline cursor-pointer"
                >
                  Back to Sign In
                </button>
              ) : (
                <span className="text-[#64748B] dark:text-[#86A4AE]">
                  Role-enforced access
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setMode(mode === 'invite' ? 'login' : 'invite');
                }}
                className="font-semibold text-[#4B636B] dark:text-[#9DB6BE] hover:text-[#073D49] dark:hover:text-white cursor-pointer"
              >
                {mode === 'invite' ? 'Sign In Instead' : 'Have a Staff Invite?'}
              </button>
            </div>
          )}

          <div className="mt-5 text-center">
            <a
              href="/"
              className="text-xs text-[#64748B] dark:text-[#8BA8B2] hover:text-[#0B6477] dark:hover:text-[#65C4CF] transition-colors"
            >
              Return to HappiMe Storefront
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MandatoryPasswordChangeGate({
  admin,
  onCompleted,
  onLogout,
}: {
  admin: AdminProfile;
  onCompleted: (updated: AdminProfile) => void;
  onLogout: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState(admin.email || '');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword.length < 10) {
      setError('New password must be at least 10 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminFetch<{ token: string; admin: AdminProfile }>(
        '/api/admin/auth/change-password',
        {
          method: 'POST',
          body: {
            currentPassword,
            newPassword,
            recoveryEmail: recoveryEmail.trim() || undefined,
          },
        },
      );
      setAdminSessionToken(res.token);
      onCompleted(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      data-testid="admin-force-password-change"
      className="min-h-screen bg-[#F6F8F9] dark:bg-[#081216] text-[#073D49] dark:text-[#E8F1F3] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-[460px] bg-white dark:bg-[#0F1E24] border border-[#DFEAED] dark:border-[#1D343D] rounded-[28px] overflow-hidden shadow-[0_24px_60px_-28px_rgba(7,61,73,0.18)]">
        <div className="h-1.5 w-full grid grid-cols-3" aria-hidden="true">
          <div className="col-span-2 bg-[#0B6477]" />
          <div className="col-span-1 bg-[#F7B5AD]" />
        </div>
        <div className="p-7 sm:p-9 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B6477] dark:text-[#65C4CF]">
              Security Checkpoint · {admin.loginId || admin.email}
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-[#073D49] dark:text-white">
              Set Your Permanent Password
            </h1>
            <p className="mt-1.5 text-xs text-[#4B636B] dark:text-[#9DB6BE] leading-relaxed">
              Your account was provisioned with a temporary password. Replace it with a strong permanent password before accessing the HappiMe Super Admin Command Centre.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="change-current-password"
                className="block text-xs font-semibold mb-1.5"
              >
                Temporary / Current Password
              </label>
              <input
                id="change-current-password"
                data-testid="force-current-password"
                type={showPasswords ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-11 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm focus:outline-none focus:border-[#0B6477]"
              />
            </div>

            <div>
              <label
                htmlFor="change-new-password"
                className="block text-xs font-semibold mb-1.5"
              >
                New Permanent Password (min 10 characters)
              </label>
              <input
                id="change-new-password"
                data-testid="force-new-password"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm focus:outline-none focus:border-[#0B6477]"
              />
            </div>

            <div>
              <label
                htmlFor="change-confirm-password"
                className="block text-xs font-semibold mb-1.5"
              >
                Confirm New Password
              </label>
              <input
                id="change-confirm-password"
                data-testid="force-confirm-password"
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm focus:outline-none focus:border-[#0B6477]"
              />
            </div>

            <div>
              <label
                htmlFor="change-recovery-email"
                className="block text-xs font-semibold mb-1.5"
              >
                Administrator Recovery Email
              </label>
              <input
                id="change-recovery-email"
                type="email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                className="w-full h-11 rounded-2xl border border-[#CBD8DC] dark:border-[#24404A] bg-white dark:bg-[#0A161B] px-4 text-sm focus:outline-none focus:border-[#0B6477]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#4B636B] dark:text-[#9DB6BE] cursor-pointer">
              <input
                type="checkbox"
                checked={showPasswords}
                onChange={(e) => setShowPasswords(e.target.checked)}
                className="rounded border-[#CBD8DC] text-[#0B6477]"
              />
              <span>Show passwords</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              data-testid="force-password-submit"
              className="w-full min-h-[48px] rounded-full bg-[#0B6477] hover:bg-[#073D49] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Updating Password…' : 'Save New Password & Enter Admin'}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-[#E6EEF0] dark:border-[#1E353E] flex justify-end">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-rose-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
