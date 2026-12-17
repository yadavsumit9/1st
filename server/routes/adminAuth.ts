import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import {
  getDb,
  getInitialAdminEnvStatus,
  provisionInitialSuperAdminIfConfigured,
} from '../db';
import {
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  getEncryptionKeyStatus,
  hashPassword,
  sha256Hex,
  timingSafeStringEqual,
  verifyPassword,
} from '../security/crypto';
import {
  hasAdminPermission,
  isValidAdminRole,
  resolveEffectivePermissions,
  type AdminPermission,
  type AdminRole,
} from '../security/rbac';
import {
  buildTotpOtpAuthUri,
  generateTotpSecret,
  verifyTotpCode,
} from '../security/totp';
import { writeAuditLog } from '../services/audit';

export interface AuthenticatedAdmin {
  id: string;
  loginId: string | null;
  email: string;
  name: string;
  role: AdminRole;
  permissions: AdminPermission[];
  mfaEnabled: boolean;
  mustChangePassword: boolean;
  sessionId: string;
}

export interface AdminRequest extends Request {
  admin?: AuthenticatedAdmin;
}

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const STANDARD_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const TRUSTED_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ADMIN_COOKIE_NAME = 'happime_admin_sid';

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const forwarded = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || forwarded.split(',')[0].trim() === 'https';
}

function setAdminSessionCookie(
  req: Request,
  res: Response,
  token: string,
  trusted = false,
): void {
  const maxAge = Math.floor(
    (trusted ? TRUSTED_SESSION_TTL_MS : STANDARD_SESSION_TTL_MS) / 1000,
  );
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/api/admin',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAdminSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    'Path=/api/admin',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function verifyAdminCurrentPassword(userId: string, password: string): boolean {
  if (!userId || !password) return false;
  const db = getDb();
  const row = db
    .prepare('SELECT password_hash FROM admin_users WHERE id = ? AND status = ?')
    .get(userId, 'active') as { password_hash: string } | undefined;
  if (!row) return false;
  return verifyPassword(password, row.password_hash);
}

function checkRateLimit(rateKey: string): { allowed: boolean; retryAfterSec?: number } {
  const db = getDb();
  const row = db
    .prepare('SELECT attempts, locked_until FROM login_rate_limits WHERE rate_key = ?')
    .get(rateKey) as { attempts: number; locked_until: string | null } | undefined;

  if (!row || !row.locked_until) return { allowed: true };
  const lockMs = Date.parse(row.locked_until);
  if (Number.isFinite(lockMs) && lockMs > Date.now()) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((lockMs - Date.now()) / 1000),
    };
  }
  return { allowed: true };
}

function recordFailedLogin(rateKey: string): void {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const row = db
    .prepare('SELECT attempts FROM login_rate_limits WHERE rate_key = ?')
    .get(rateKey) as { attempts: number } | undefined;
  const attempts = (row?.attempts ?? 0) + 1;
  const lockedUntil =
    attempts >= MAX_LOGIN_ATTEMPTS
      ? new Date(Date.now() + LOCKOUT_MS).toISOString()
      : null;

  db.prepare(`
    INSERT INTO login_rate_limits (rate_key, attempts, locked_until, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(rate_key) DO UPDATE SET
      attempts = excluded.attempts,
      locked_until = excluded.locked_until,
      updated_at = excluded.updated_at
  `).run(rateKey, attempts, lockedUntil, nowIso);
}

function clearRateLimit(rateKey: string): void {
  const db = getDb();
  db.prepare('DELETE FROM login_rate_limits WHERE rate_key = ?').run(rateKey);
}

function createAdminSession(
  userId: string,
  req: Request,
  trusted = false,
): { token: string; sessionId: string; expiresAt: string } {
  const db = getDb();
  const token = generateSecureToken(32);
  const tokenHash = sha256Hex(token);
  const sessionId = `ses_${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  const ttlMs = trusted ? TRUSTED_SESSION_TTL_MS : STANDARD_SESSION_TTL_MS;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  const ua = String(req.headers['user-agent'] || 'Unknown browser').slice(0, 220);
  const deviceLabel = /mobile|android|iphone/i.test(ua)
    ? 'Mobile Browser'
    : /mac|windows|linux/i.test(ua)
      ? 'Desktop Browser'
      : 'Web Client';

  db.prepare(`
    INSERT INTO admin_sessions (
      id, user_id, token_hash, device_label, ip_address, user_agent, trusted, expires_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    sessionId,
    userId,
    tokenHash,
    deviceLabel,
    getClientIp(req),
    ua,
    trusted ? 1 : 0,
    expiresAt,
    nowIso,
  );

  return { token, sessionId, expiresAt };
}

function authenticateAdminRequest(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
  allowPendingPasswordChange: boolean,
): void {
  const header = req.headers.authorization || '';
  let token = '';
  let authSource: 'bearer' | 'cookie' = 'bearer';

  if (header.startsWith('Bearer ')) {
    token = header.slice(7).trim();
    authSource = 'bearer';
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[ADMIN_COOKIE_NAME]) {
      token = cookies[ADMIN_COOKIE_NAME];
      authSource = 'cookie';
    }
  }

  if (!token) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }

  // CSRF check for cookie-authenticated state-changing operations
  if (
    authSource === 'cookie' &&
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())
  ) {
    const xrw = String(req.headers['x-requested-with'] || '');
    if (xrw !== 'HappiMeAdmin') {
      res.status(403).json({ error: 'CSRF validation failed for administrative mutation.' });
      return;
    }
  }

  const db = getDb();
  const tokenHash = sha256Hex(token);
  const row = db
    .prepare(`
      SELECT s.id as session_id, s.expires_at, s.revoked_at,
             u.id, u.login_id, u.email, u.name, u.role, u.permissions_json,
             u.mfa_enabled, u.must_change_password, u.status
      FROM admin_sessions s
      JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as
    | {
        session_id: string;
        expires_at: string;
        revoked_at: string | null;
        id: string;
        login_id: string | null;
        email: string;
        name: string;
        role: AdminRole;
        permissions_json: string | null;
        mfa_enabled: number;
        must_change_password: number;
        status: string;
      }
    | undefined;

  if (!row || row.revoked_at || row.status !== 'active') {
    res.status(401).json({ error: 'Session is invalid or has been revoked.' });
    return;
  }
  if (Date.parse(row.expires_at) <= Date.now()) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  let customPerms: string[] | null = null;
  if (row.permissions_json) {
    try {
      customPerms = JSON.parse(row.permissions_json);
    } catch {
      customPerms = null;
    }
  }

  const mustChangePassword = Boolean(row.must_change_password);
  req.admin = {
    id: row.id,
    loginId: row.login_id,
    email: row.email,
    name: row.name,
    role: row.role,
    permissions: resolveEffectivePermissions(row.role, customPerms),
    mfaEnabled: Boolean(row.mfa_enabled),
    mustChangePassword,
    sessionId: row.session_id,
  };

  if (mustChangePassword && !allowPendingPasswordChange) {
    res.status(403).json({
      error: 'Password change required before accessing administrative operations.',
      mustChangePassword: true,
    });
    return;
  }

  next();
}

export function requireAdminAuth(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): void {
  authenticateAdminRequest(req, res, next, false);
}

export function requireAdminAuthAllowPasswordChange(
  req: AdminRequest,
  res: Response,
  next: NextFunction,
): void {
  authenticateAdminRequest(req, res, next, true);
}

export function requirePermission(permission: AdminPermission) {
  return (req: AdminRequest, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!hasAdminPermission(req.admin.role, req.admin.permissions, permission)) {
      const db = getDb();
      writeAuditLog(db, {
        actorId: req.admin.id,
        actorEmail: req.admin.loginId || req.admin.email,
        actorRole: req.admin.role,
        action: `permission.denied:${permission}`,
        entityType: 'rbac',
        entityId: req.path,
        outcome: 'denied',
        ipAddress: getClientIp(req),
      });
      res.status(403).json({
        error: `Access denied. Required permission: ${permission}.`,
      });
      return;
    }
    next();
  };
}

export function createAdminAuthRouter(): Router {
  const router = Router();

  router.get('/status', (req, res) => {
    const db = getDb();
    provisionInitialSuperAdminIfConfigured(db);
    const row = db
      .prepare('SELECT COUNT(*) as cnt FROM admin_users')
      .get() as { cnt: number };
    const bootstrapTokenRequired = Boolean(
      process.env.HAPPIME_ADMIN_BOOTSTRAP_TOKEN?.trim(),
    );
    const recoveryTokenConfigured = Boolean(
      (
        process.env.HAPPIME_ADMIN_RECOVERY_TOKEN ||
        process.env.HAPPIME_ADMIN_BOOTSTRAP_TOKEN
      )?.trim(),
    );
    const initEnvStatus = getInitialAdminEnvStatus();
    const encStatus = getEncryptionKeyStatus();

    // Non-throwing session check so /admin/login restores active sessions cleanly with zero 401 noise
    let currentAdmin: Record<string, unknown> | null = null;
    const header = req.headers.authorization || '';
    const cookies = parseCookies(req.headers.cookie);
    const token = header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : cookies[ADMIN_COOKIE_NAME] || '';
    if (token) {
      const tokenHash = sha256Hex(token);
      const sess = db
        .prepare(`
          SELECT s.id as session_id, s.expires_at, s.revoked_at,
                 u.id, u.login_id, u.email, u.name, u.role, u.permissions_json,
                 u.mfa_enabled, u.must_change_password, u.status
          FROM admin_sessions s
          JOIN admin_users u ON u.id = s.user_id
          WHERE s.token_hash = ?
        `)
        .get(tokenHash) as
        | {
            session_id: string;
            expires_at: string;
            revoked_at: string | null;
            id: string;
            login_id: string | null;
            email: string;
            name: string;
            role: AdminRole;
            permissions_json: string | null;
            mfa_enabled: number;
            must_change_password: number;
            status: string;
          }
        | undefined;
      if (
        sess &&
        !sess.revoked_at &&
        sess.status === 'active' &&
        new Date(sess.expires_at).getTime() > Date.now()
      ) {
        let customPerms: string[] | null = null;
        if (sess.permissions_json) {
          try {
            customPerms = JSON.parse(sess.permissions_json);
          } catch {
            customPerms = null;
          }
        }
        currentAdmin = {
          id: sess.id,
          loginId: sess.login_id || sess.email,
          email: sess.email,
          name: sess.name,
          role: sess.role,
          permissions: resolveEffectivePermissions(sess.role, customPerms),
          mfaEnabled: Boolean(sess.mfa_enabled),
          mustChangePassword: Boolean(sess.must_change_password),
        };
      }
    }

    res.json({
      bootstrapped: row.cnt > 0,
      bootstrapTokenRequired,
      recoveryTokenConfigured,
      initialPasswordConfigured: initEnvStatus.configured,
      initialPasswordValid: initEnvStatus.valid,
      initialPasswordIssue: initEnvStatus.reason,
      encryptionKeyConfigured: encStatus.valid,
      encryptionKeyIssue: encStatus.reason,
      nodeEnv: process.env.NODE_ENV || 'development',
      mfaSupported: true,
      defaultLoginId: 'happime.admin',
      authenticated: Boolean(currentAdmin),
      admin: currentAdmin,
    });
  });

  // One-time atomic first-run Super Admin setup (permanently locked once any admin exists)
  router.post('/bootstrap', (req, res) => {
    const db = getDb();
    const { name, loginId, email, password, bootstrapToken } = req.body ?? {};

    const requiredToken = process.env.HAPPIME_ADMIN_BOOTSTRAP_TOKEN?.trim();
    if (
      requiredToken &&
      !timingSafeStringEqual(String(bootstrapToken || '').trim(), requiredToken)
    ) {
      res.status(403).json({ error: 'Invalid installation bootstrap token.' });
      return;
    }

    const cleanLoginId = String(loginId || 'happime.admin').trim().toLowerCase();
    const cleanName = String(name || 'HappiMe Super Admin').trim();
    const cleanEmail = String(email || 'admin@happime.in').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!/^[a-z0-9._-]{3,40}$/.test(cleanLoginId)) {
      res.status(400).json({
        error: 'Login ID must be 3–40 characters using letters, numbers, dots, hyphens, or underscores.',
      });
      return;
    }
    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter the Super Admin display name.' });
      return;
    }
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      res.status(400).json({ error: 'Please enter a valid recovery email address.' });
      return;
    }
    if (cleanPass.length < 10) {
      res.status(400).json({
        error: 'Password must be at least 10 characters long for Super Admin security.',
      });
      return;
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const existing = db
        .prepare('SELECT COUNT(*) as cnt FROM admin_users')
        .get() as { cnt: number };
      if (existing.cnt > 0) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error: 'Super Admin setup is already completed and locked.',
        });
        return;
      }

      const id = `adm_${crypto.randomUUID()}`;
      const nowIso = new Date().toISOString();
      const passHash = hashPassword(cleanPass);

      db.prepare(`
        INSERT INTO admin_users (
          id, login_id, email, name, password_hash, role, mfa_enabled, must_change_password, status, last_login_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'super_admin', 0, 0, 'active', ?, ?, ?)
      `).run(id, cleanLoginId, cleanEmail, cleanName, passHash, nowIso, nowIso, nowIso);

      db.exec('COMMIT');

      const session = createAdminSession(id, req, true);
      setAdminSessionCookie(req, res, session.token, true);

      writeAuditLog(db, {
        actorId: id,
        actorEmail: cleanLoginId,
        actorRole: 'super_admin',
        action: 'admin.bootstrap_created',
        entityType: 'admin_user',
        entityId: id,
        ipAddress: getClientIp(req),
      });

      res.status(201).json({
        token: session.token,
        expiresAt: session.expiresAt,
        admin: {
          id,
          loginId: cleanLoginId,
          email: cleanEmail,
          name: cleanName,
          role: 'super_admin',
          permissions: resolveEffectivePermissions('super_admin'),
          mfaEnabled: false,
          mustChangePassword: false,
        },
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to complete setup.',
      });
    }
  });

  router.post('/login', (req, res) => {
    const db = getDb();
    // Ensure env-based initial provisioning runs if admin table is still empty
    provisionInitialSuperAdminIfConfigured(db);

    const { loginId, email, password, mfaCode, trustDevice } = req.body ?? {};
    const identifier = String(loginId || email || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    const ip = getClientIp(req);
    const rateKey = `admin:${identifier}:${ip}`;

    if (!identifier || !cleanPass) {
      res.status(400).json({ error: 'Admin Login ID and password are required.' });
      return;
    }

    const limit = checkRateLimit(rateKey);
    if (!limit.allowed) {
      res.status(429).json({
        error: `Too many failed login attempts. Try again in ${Math.ceil((limit.retryAfterSec ?? 60) / 60)} minute(s).`,
      });
      return;
    }

    const user = db
      .prepare('SELECT * FROM admin_users WHERE LOWER(TRIM(login_id)) = ? OR LOWER(TRIM(email)) = ?')
      .get(identifier, identifier) as
      | {
          id: string;
          login_id: string | null;
          email: string;
          name: string;
          password_hash: string;
          role: AdminRole;
          permissions_json: string | null;
          mfa_enabled: number;
          mfa_secret_enc: string | null;
          must_change_password: number;
          status: string;
        }
      | undefined;

    if (user && user.status !== 'active') {
      writeAuditLog(db, {
        actorId: user.id,
        actorEmail: identifier,
        actorRole: user.role,
        action: 'admin.login_blocked_inactive',
        entityType: 'auth',
        entityId: user.id,
        outcome: 'denied',
        ipAddress: ip,
      });
      res.status(403).json({ error: 'This administrator account is suspended or inactive.' });
      return;
    }

    const passwordMatches = Boolean(user && verifyPassword(cleanPass, user.password_hash));

    if (!user || !passwordMatches) {
      recordFailedLogin(rateKey);
      writeAuditLog(db, {
        actorId: user?.id ?? 'anonymous',
        actorEmail: identifier || 'unknown',
        actorRole: user?.role ?? 'unknown',
        action: 'admin.login_failed',
        entityType: 'auth',
        entityId: identifier || 'unknown',
        outcome: 'failure',
        ipAddress: ip,
      });
      res.status(401).json({ error: 'Invalid login ID or password.' });
      return;
    }

    if (user.mfa_enabled) {
      if (!mfaCode) {
        res.status(200).json({ mfaRequired: true });
        return;
      }
      const secret = user.mfa_secret_enc ? decryptSecret(user.mfa_secret_enc) : null;
      if (!secret || !verifyTotpCode(secret, String(mfaCode))) {
        recordFailedLogin(rateKey);
        res.status(401).json({ error: 'Invalid 6-digit MFA verification code.' });
        return;
      }
    }

    clearRateLimit(rateKey);
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?').run(
      nowIso,
      nowIso,
      user.id,
    );

    const trusted = Boolean(trustDevice);
    const session = createAdminSession(user.id, req, trusted);
    setAdminSessionCookie(req, res, session.token, trusted);

    let customPerms: string[] | null = null;
    if (user.permissions_json) {
      try {
        customPerms = JSON.parse(user.permissions_json);
      } catch {
        customPerms = null;
      }
    }

    writeAuditLog(db, {
      actorId: user.id,
      actorEmail: user.login_id || user.email,
      actorRole: user.role,
      action: 'admin.login_success',
      entityType: 'auth',
      entityId: session.sessionId,
      ipAddress: ip,
    });

    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      admin: {
        id: user.id,
        loginId: user.login_id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: resolveEffectivePermissions(user.role, customPerms),
        mfaEnabled: Boolean(user.mfa_enabled),
        mustChangePassword: Boolean(user.must_change_password),
      },
    });
  });

  // Mandatory First-Login & Voluntary Password Change (revokes old sessions and rotates token)
  router.post('/change-password', requireAdminAuthAllowPasswordChange, (req: AdminRequest, res) => {
    const db = getDb();
    const { currentPassword, newPassword, recoveryEmail } = req.body ?? {};
    const curPass = String(currentPassword || '');
    const nextPass = String(newPassword || '');

    if (!verifyAdminCurrentPassword(req.admin!.id, curPass)) {
      res.status(401).json({ error: 'Current password verification failed.' });
      return;
    }
    if (nextPass.length < 10) {
      res.status(400).json({ error: 'New password must be at least 10 characters long.' });
      return;
    }
    if (nextPass === curPass) {
      res.status(400).json({ error: 'New password must be different from your temporary or current password.' });
      return;
    }

    const nowIso = new Date().toISOString();
    let updatedEmail = req.admin!.email;
    if (typeof recoveryEmail === 'string' && recoveryEmail.trim()) {
      const cleanEmail = recoveryEmail.trim().toLowerCase();
      if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        res.status(400).json({ error: 'Recovery email must be a valid email address.' });
        return;
      }
      updatedEmail = cleanEmail;
    }

    db.prepare(`
      UPDATE admin_users
      SET password_hash = ?, email = ?, must_change_password = 0, updated_at = ?
      WHERE id = ?
    `).run(hashPassword(nextPass), updatedEmail, nowIso, req.admin!.id);

    // Revoke all previous sessions and issue a fresh session token
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(
      nowIso,
      req.admin!.id,
    );
    const freshSession = createAdminSession(req.admin!.id, req, true);
    setAdminSessionCookie(req, res, freshSession.token, true);

    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || updatedEmail,
      actorRole: req.admin!.role,
      action: 'admin.password_changed',
      entityType: 'admin_user',
      entityId: req.admin!.id,
      next: { mustChangePasswordCleared: true },
      ipAddress: getClientIp(req),
    });

    res.json({
      ok: true,
      token: freshSession.token,
      expiresAt: freshSession.expiresAt,
      admin: {
        ...req.admin!,
        email: updatedEmail,
        mustChangePassword: false,
        sessionId: freshSession.sessionId,
      },
    });
  });

  /**
   * Authorized Super Admin Server-Secret Recovery Endpoint.
   * Requires matching HAPPIME_ADMIN_RECOVERY_TOKEN or HAPPIME_ADMIN_BOOTSTRAP_TOKEN
   * configured in server-side environment secrets. Resets `happime.admin` safely,
   * clears any failed-attempt lockouts, and revokes all prior sessions.
   */
  router.post('/recovery-reset', (req, res) => {
    const db = getDb();
    const configuredSecret = (
      process.env.HAPPIME_ADMIN_RECOVERY_TOKEN ||
      process.env.HAPPIME_ADMIN_BOOTSTRAP_TOKEN
    )?.trim();

    if (!configuredSecret) {
      res.status(503).json({
        error:
          'Server recovery token is not configured. Set HAPPIME_ADMIN_RECOVERY_TOKEN (or HAPPIME_ADMIN_BOOTSTRAP_TOKEN) in server environment secrets.',
      });
      return;
    }

    const cleanLoginId = String(req.body?.loginId || 'happime.admin').trim().toLowerCase();
    const providedToken = String(req.body?.serverToken || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const ip = getClientIp(req);

    if (!providedToken || !timingSafeStringEqual(providedToken, configuredSecret)) {
      writeAuditLog(db, {
        actorId: 'recovery',
        actorEmail: cleanLoginId || 'happime.admin',
        actorRole: 'super_admin',
        action: 'admin.recovery_reset_denied',
        entityType: 'auth',
        entityId: cleanLoginId || 'happime.admin',
        outcome: 'denied',
        ipAddress: ip,
      });
      res.status(403).json({ error: 'Invalid server recovery token.' });
      return;
    }

    if (newPassword.length < 10) {
      res.status(400).json({
        error: 'New Super Admin password must be at least 10 characters long.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const newHash = hashPassword(newPassword);

    db.exec('BEGIN IMMEDIATE');
    try {
      let user = db
        .prepare(
          'SELECT id, login_id, email, role FROM admin_users WHERE LOWER(TRIM(login_id)) = ? OR LOWER(TRIM(email)) = ?',
        )
        .get(cleanLoginId, cleanLoginId) as
        | { id: string; login_id: string | null; email: string; role: string }
        | undefined;

      if (!user && cleanLoginId === 'happime.admin') {
        const superByRole = db
          .prepare(`SELECT id, login_id, email, role FROM admin_users WHERE role = 'super_admin' ORDER BY created_at ASC LIMIT 1`)
          .get() as
          | { id: string; login_id: string | null; email: string; role: string }
          | undefined;

        if (superByRole) {
          user = superByRole;
        } else {
          const newId = `adm_${crypto.randomUUID()}`;
          const email = (
            process.env.HAPPIME_INITIAL_ADMIN_EMAIL?.trim() || 'admin@happime.in'
          ).toLowerCase();
          db.prepare(`
            INSERT INTO admin_users (
              id, login_id, email, name, password_hash, role, mfa_enabled, must_change_password, status, created_at, updated_at
            ) VALUES (?, 'happime.admin', ?, 'HappiMe Super Admin', ?, 'super_admin', 0, 0, 'active', ?, ?)
          `).run(newId, email, newHash, nowIso, nowIso);
          user = { id: newId, login_id: 'happime.admin', email, role: 'super_admin' };
        }
      }

      if (!user) {
        db.exec('ROLLBACK');
        res.status(404).json({
          error: `No administrator account matches "${cleanLoginId}". Use happime.admin.`,
        });
        return;
      }

      if (user.role === 'super_admin' && cleanLoginId === 'happime.admin') {
        db.prepare(`
          UPDATE admin_users
          SET login_id = 'happime.admin', password_hash = ?, status = 'active', must_change_password = 0, updated_at = ?
          WHERE id = ?
        `).run(newHash, nowIso, user.id);
      } else {
        db.prepare(`
          UPDATE admin_users
          SET password_hash = ?, status = 'active', must_change_password = 0, updated_at = ?
          WHERE id = ?
        `).run(newHash, nowIso, user.id);
      }

      // Revoke all previous sessions and clear all lockouts for this account
      db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(
        nowIso,
        user.id,
      );
      db.prepare('DELETE FROM login_rate_limits WHERE rate_key LIKE ? OR rate_key LIKE ?').run(
        `admin:${cleanLoginId}:%`,
        `admin:${user.email.toLowerCase()}:%`,
      );

      db.exec('COMMIT');

      writeAuditLog(db, {
        actorId: user.id,
        actorEmail: user.login_id || user.email,
        actorRole: user.role,
        action: 'admin.authorized_recovery_reset',
        entityType: 'admin_user',
        entityId: user.id,
        next: { sessionsRevoked: true, lockoutsCleared: true },
        ipAddress: ip,
      });

      res.json({
        ok: true,
        loginId: user.login_id || cleanLoginId,
        message:
          'Super Admin credentials verified and reset. Previous sessions were revoked; sign in with your new password.',
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to recover administrator account.',
      });
    }
  });

  router.post('/accept-invite', (req, res) => {
    const db = getDb();
    const { inviteToken, password, name } = req.body ?? {};
    const cleanToken = String(inviteToken || '').trim();
    const cleanPass = String(password || '');
    if (!cleanToken || cleanPass.length < 10) {
      res.status(400).json({
        error: 'Valid invitation token and password (minimum 10 characters) are required.',
      });
      return;
    }

    const tokenHash = sha256Hex(cleanToken);
    const invite = db
      .prepare('SELECT * FROM admin_invitations WHERE token_hash = ?')
      .get(tokenHash) as
      | {
          id: string;
          email: string;
          name: string;
          role: string;
          permissions_json: string | null;
          expires_at: string;
          accepted_at: string | null;
        }
      | undefined;

    if (!invite || invite.accepted_at || Date.parse(invite.expires_at) <= Date.now()) {
      res.status(400).json({ error: 'Invitation token is invalid or expired.' });
      return;
    }
    if (!isValidAdminRole(invite.role)) {
      res.status(400).json({ error: 'Invalid role on invitation.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const id = `adm_${crypto.randomUUID()}`;
    db.prepare(`
      INSERT INTO admin_users (
        id, email, name, password_hash, role, permissions_json, mfa_enabled, must_change_password, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 'active', ?, ?)
    `).run(
      id,
      invite.email,
      String(name || invite.name).trim(),
      hashPassword(cleanPass),
      invite.role,
      invite.permissions_json,
      nowIso,
      nowIso,
    );
    db.prepare('UPDATE admin_invitations SET accepted_at = ? WHERE id = ?').run(
      nowIso,
      invite.id,
    );

    writeAuditLog(db, {
      actorId: id,
      actorEmail: invite.email,
      actorRole: invite.role,
      action: 'team.invite_accepted',
      entityType: 'admin_user',
      entityId: id,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({ ok: true, email: invite.email, role: invite.role });
  });

  router.post('/password-reset/request', (req, res) => {
    const db = getDb();
    const identifier = String(req.body?.loginId || req.body?.email || '').trim().toLowerCase();
    const user = db
      .prepare(
        'SELECT id, login_id, email, role FROM admin_users WHERE (LOWER(login_id) = ? OR LOWER(email) = ?) AND status = ?',
      )
      .get(identifier, identifier, 'active') as
      | { id: string; login_id: string | null; email: string; role: string }
      | undefined;

    if (user) {
      const token = generateSecureToken(24);
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      db.prepare(`
        INSERT INTO password_reset_tokens (id, actor_type, actor_id, token_hash, expires_at, created_at)
        VALUES (?, 'admin', ?, ?, ?, ?)
      `).run(`rst_${crypto.randomUUID()}`, user.id, sha256Hex(token), expiresAt, nowIso);

      writeAuditLog(db, {
        actorId: user.id,
        actorEmail: user.login_id || user.email,
        actorRole: user.role,
        action: 'admin.password_reset_requested',
        entityType: 'auth',
        entityId: user.id,
        ipAddress: getClientIp(req),
      });
    }

    // Never enumerate whether an admin account exists
    res.json({
      ok: true,
      message:
        'If an active administrator account matches those details, a recovery request has been logged on the server.',
    });
  });

  router.post('/password-reset/confirm', (req, res) => {
    const db = getDb();
    const token = String(req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    if (!token || newPassword.length < 10) {
      res.status(400).json({ error: 'Valid reset token and 10+ character password required.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT * FROM password_reset_tokens WHERE token_hash = ? AND actor_type = 'admin'`,
      )
      .get(sha256Hex(token)) as
      | { id: string; actor_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!row || row.used_at || Date.parse(row.expires_at) <= Date.now()) {
      res.status(400).json({ error: 'Reset token is invalid or expired.' });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      'UPDATE admin_users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?',
    ).run(hashPassword(newPassword), nowIso, row.actor_id);
    db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?').run(
      nowIso,
      row.id,
    );
    // Revoke all active sessions on password reset
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(
      nowIso,
      row.actor_id,
    );

    res.json({ ok: true, message: 'Password updated and existing sessions revoked.' });
  });

  router.get('/me', requireAdminAuthAllowPasswordChange, (req: AdminRequest, res) => {
    res.json({ admin: req.admin });
  });

  router.post('/logout', requireAdminAuthAllowPasswordChange, (req: AdminRequest, res) => {
    const db = getDb();
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE admin_sessions SET revoked_at = ? WHERE id = ?').run(
      nowIso,
      req.admin!.sessionId,
    );
    clearAdminSessionCookie(req, res);
    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: 'admin.logout',
      entityType: 'auth',
      entityId: req.admin!.sessionId,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true });
  });

  router.get('/sessions', requireAdminAuth, (req: AdminRequest, res) => {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT id, device_label, ip_address, trusted, expires_at, revoked_at, created_at
        FROM admin_sessions
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 20
      `)
      .all(req.admin!.id);
    res.json({
      currentSessionId: req.admin!.sessionId,
      sessions: rows,
    });
  });

  router.post('/sessions/:id/revoke', requireAdminAuth, (req: AdminRequest, res) => {
    const db = getDb();
    const nowIso = new Date().toISOString();
    db.prepare(
      'UPDATE admin_sessions SET revoked_at = ? WHERE id = ? AND user_id = ?',
    ).run(nowIso, req.params.id, req.admin!.id);
    res.json({ ok: true });
  });

  router.post('/sessions/revoke-all', requireAdminAuth, (req: AdminRequest, res) => {
    const db = getDb();
    const nowIso = new Date().toISOString();
    db.prepare(
      'UPDATE admin_sessions SET revoked_at = ? WHERE user_id = ? AND id != ? AND revoked_at IS NULL',
    ).run(nowIso, req.admin!.id, req.admin!.sessionId);
    res.json({ ok: true });
  });

  router.post('/mfa/setup', requireAdminAuth, (req: AdminRequest, res) => {
    const db = getDb();
    const secret = generateTotpSecret();
    const otpauthUri = buildTotpOtpAuthUri(secret, req.admin!.loginId || req.admin!.email);
    db.prepare('UPDATE admin_users SET mfa_secret_enc = ?, updated_at = ? WHERE id = ?').run(
      encryptSecret(secret),
      new Date().toISOString(),
      req.admin!.id,
    );
    res.json({ secret, otpauthUri });
  });

  const confirmMfaHandler = (req: AdminRequest, res: Response) => {
    const db = getDb();
    const code = String(req.body?.code || '');
    const row = db
      .prepare('SELECT mfa_secret_enc FROM admin_users WHERE id = ?')
      .get(req.admin!.id) as { mfa_secret_enc: string | null } | undefined;
    const secret = row?.mfa_secret_enc ? decryptSecret(row.mfa_secret_enc) : null;
    if (!secret || !verifyTotpCode(secret, code)) {
      res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
      return;
    }
    db.prepare('UPDATE admin_users SET mfa_enabled = 1, updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      req.admin!.id,
    );
    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: 'admin.mfa_enabled',
      entityType: 'admin_user',
      entityId: req.admin!.id,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, mfaEnabled: true });
  };

  router.post('/mfa/confirm', requireAdminAuth, confirmMfaHandler);
  router.post('/mfa/enable', requireAdminAuth, confirmMfaHandler);

  router.post('/mfa/disable', requireAdminAuth, (req: AdminRequest, res) => {
    const db = getDb();
    const password = String(req.body?.password || '');
    if (!verifyAdminCurrentPassword(req.admin!.id, password)) {
      res.status(401).json({ error: 'Current password confirmation failed.' });
      return;
    }
    db.prepare(
      'UPDATE admin_users SET mfa_enabled = 0, mfa_secret_enc = NULL, updated_at = ? WHERE id = ?',
    ).run(new Date().toISOString(), req.admin!.id);
    writeAuditLog(db, {
      actorId: req.admin!.id,
      actorEmail: req.admin!.loginId || req.admin!.email,
      actorRole: req.admin!.role,
      action: 'admin.mfa_disabled',
      entityType: 'admin_user',
      entityId: req.admin!.id,
      ipAddress: getClientIp(req),
    });
    res.json({ ok: true, mfaEnabled: false });
  });

  return router;
}
