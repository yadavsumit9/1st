import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AdminRole } from '../security/rbac';

const REDACTED_KEYS = new Set([
  'password',
  'password_hash',
  'passwordHash',
  'secret',
  'apiSecret',
  'keySecret',
  'consumerSecret',
  'accessToken',
  'appSecret',
  'webhookSecret',
  'token',
  'mfaSecret',
]);

function sanitizeAuditValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((v) => sanitizeAuditValue(v));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k) || /secret|password|token/i.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeAuditValue(v);
      }
    }
    return out;
  }
  return value;
}

export interface AuditEntryInput {
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previous?: unknown;
  next?: unknown;
  outcome?: 'success' | 'failure' | 'denied';
  ipAddress?: string;
}

export function writeAuditLog(db: DatabaseSync, entry: AuditEntryInput): void {
  const id = `aud_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO audit_logs (
      id, actor_id, actor_email, actor_role, action, entity_type, entity_id,
      previous_json, next_json, outcome, ip_address, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    entry.actorId,
    entry.actorEmail,
    entry.actorRole,
    entry.action,
    entry.entityType,
    entry.entityId,
    entry.previous !== undefined
      ? JSON.stringify(sanitizeAuditValue(entry.previous))
      : null,
    entry.next !== undefined
      ? JSON.stringify(sanitizeAuditValue(entry.next))
      : null,
    entry.outcome ?? 'success',
    entry.ipAddress ?? '',
    now,
  );
}

export interface NotificationInput {
  category: string;
  severity?: 'info' | 'warning' | 'critical';
  title: string;
  body: string;
  targetModule: string;
  targetId?: string;
  minRole?: AdminRole;
}

export function createAdminNotification(
  db: DatabaseSync,
  input: NotificationInput,
): string {
  const id = `ntf_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO notifications (
      id, category, severity, title, body, target_module, target_id, min_role, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.category,
    input.severity ?? 'info',
    input.title,
    input.body,
    input.targetModule,
    input.targetId ?? null,
    input.minRole ?? 'view_only',
    now,
  );
  return id;
}
