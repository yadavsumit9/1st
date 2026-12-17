import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { createAdminNotification, writeAuditLog } from './audit';

export interface AutomationRuleRow {
  id: string;
  name: string;
  trigger_event: string;
  conditions_json: string;
  actions_json: string;
  category: string;
  enabled: number;
  require_manual_approval: number;
  quiet_hours_json: string;
}

export function isWithinQuietHours(
  quietHours: { enabled?: boolean; start?: string; end?: string },
  now = new Date(),
): boolean {
  if (!quietHours.enabled || !quietHours.start || !quietHours.end) return false;
  const [sh, sm] = quietHours.start.split(':').map(Number);
  const [eh, em] = quietHours.end.split(':').map(Number);
  if (!Number.isFinite(sh) || !Number.isFinite(eh)) return false;

  // Evaluate in Asia/Kolkata (IST = UTC+5:30)
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const istMinutes = (utcMinutes + 330) % (24 * 60);
  const startMin = sh * 60 + (sm || 0);
  const endMin = eh * 60 + (em || 0);

  if (startMin <= endMin) {
    return istMinutes >= startMin && istMinutes < endMin;
  }
  return istMinutes >= startMin || istMinutes < endMin;
}

export function evaluateRuleConditions(
  conditions: Array<{ field: string; op: string; value: unknown }>,
  context: Record<string, unknown>,
): boolean {
  for (const cond of conditions) {
    const actual = context[cond.field];
    switch (cond.op) {
      case 'eq':
        if (actual !== cond.value) return false;
        break;
      case 'neq':
        if (actual === cond.value) return false;
        break;
      case 'gt':
        if (typeof actual !== 'number' || actual <= Number(cond.value)) return false;
        break;
      case 'lt':
        if (typeof actual !== 'number' || actual >= Number(cond.value)) return false;
        break;
      default:
        break;
    }
  }
  return true;
}

export function enqueueBackgroundJob(
  db: DatabaseSync,
  jobType: string,
  payload: Record<string, unknown>,
  delaySeconds = 0,
): string {
  const id = `job_${crypto.randomUUID()}`;
  const now = new Date();
  const runAfter = new Date(now.getTime() + delaySeconds * 1000).toISOString();
  db.prepare(`
    INSERT INTO background_jobs (
      id, job_type, payload_json, status, attempts, max_attempts, run_after, created_at, updated_at
    ) VALUES (?, ?, ?, 'pending', 0, 5, ?, ?, ?)
  `).run(id, jobType, JSON.stringify(payload), runAfter, now.toISOString(), now.toISOString());
  return id;
}

export function triggerBusinessEvent(
  db: DatabaseSync,
  triggerEvent: string,
  referenceId: string,
  context: Record<string, unknown>,
): Array<{ ruleId: string; status: string; executionId: string }> {
  const rules = db
    .prepare(
      'SELECT * FROM automation_rules WHERE trigger_event = ? AND enabled = 1',
    )
    .all(triggerEvent) as unknown as AutomationRuleRow[];

  const results: Array<{ ruleId: string; status: string; executionId: string }> = [];
  const nowIso = new Date().toISOString();

  for (const rule of rules) {
    // Duplicate prevention: do not re-execute same rule for same referenceId if already succeeded
    const existing = db
      .prepare(
        `SELECT id FROM automation_executions WHERE rule_id = ? AND reference_id = ? AND status IN ('completed', 'pending_approval') LIMIT 1`,
      )
      .get(rule.id, referenceId) as { id: string } | undefined;
    if (existing) continue;

    let conditions: Array<{ field: string; op: string; value: unknown }> = [];
    let actions: string[] = [];
    let quietHours: { enabled?: boolean; start?: string; end?: string } = {};
    try {
      conditions = JSON.parse(rule.conditions_json);
      actions = JSON.parse(rule.actions_json);
      quietHours = JSON.parse(rule.quiet_hours_json);
    } catch {
      conditions = [];
      actions = [];
    }

    if (!evaluateRuleConditions(conditions, context)) {
      continue;
    }

    const executionId = `exec_${crypto.randomUUID()}`;
    let status = 'completed';
    let details: Record<string, unknown> = { actions, contextSummary: referenceId };

    if (rule.require_manual_approval) {
      status = 'pending_approval';
      createAdminNotification(db, {
        category: 'automation',
        severity: 'info',
        title: `Automation awaiting approval: ${rule.name}`,
        body: `Triggered by ${triggerEvent} (${referenceId}). Review in Automation Centre before execution.`,
        targetModule: 'automations',
        targetId: executionId,
        minRole: 'operations_manager',
      });
    } else if (isWithinQuietHours(quietHours)) {
      status = 'deferred_quiet_hours';
      enqueueBackgroundJob(
        db,
        'automation_retry',
        { executionId, ruleId: rule.id, triggerEvent, referenceId, context },
        3600,
      );
    } else {
      // Execute safe internal actions immediately; external notifications respect provider connection & consent
      const performed: string[] = [];
      for (const action of actions) {
        if (action === 'notify_operations_staff' || action === 'notify_super_admin') {
          createAdminNotification(db, {
            category: rule.category,
            severity: triggerEvent === 'inventory.low_stock' ? 'warning' : 'info',
            title: rule.name,
            body: `Event ${triggerEvent} processed for ${referenceId}.`,
            targetModule:
              triggerEvent === 'inventory.low_stock' ? 'inventory' : 'orders',
            targetId: referenceId,
            minRole:
              action === 'notify_super_admin' ? 'super_admin' : 'operations_manager',
          });
          performed.push(action);
        } else if (action === 'send_approved_whatsapp_if_permitted') {
          enqueueBackgroundJob(db, 'whatsapp_order_notification', {
            triggerEvent,
            referenceId,
            ...context,
          });
          performed.push('queued_whatsapp_notification_check');
        } else {
          performed.push(action);
        }
      }
      details = { performed, referenceId };
    }

    db.prepare(`
      INSERT INTO automation_executions (
        id, rule_id, rule_name, trigger_event, reference_id, status, attempts, details_json, executed_at
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      executionId,
      rule.id,
      rule.name,
      triggerEvent,
      referenceId,
      status,
      JSON.stringify(details),
      nowIso,
    );

    results.push({ ruleId: rule.id, status, executionId });
  }

  return results;
}

export function processPendingBackgroundJobs(db: DatabaseSync): {
  processed: number;
  failed: number;
} {
  const nowIso = new Date().toISOString();
  const jobs = db
    .prepare(
      `SELECT * FROM background_jobs WHERE status = 'pending' AND run_after <= ? ORDER BY created_at ASC LIMIT 20`,
    )
    .all(nowIso) as Array<{
    id: string;
    job_type: string;
    payload_json: string;
    attempts: number;
    max_attempts: number;
  }>;

  let processed = 0;
  let failed = 0;

  for (const job of jobs) {
    const nextAttempts = job.attempts + 1;
    try {
      const payload = JSON.parse(job.payload_json) as Record<string, unknown>;
      if (job.job_type === 'whatsapp_order_notification') {
        const wa = db
          .prepare(`SELECT status, enabled FROM integrations WHERE provider = 'whatsapp'`)
          .get() as { status: string; enabled: number } | undefined;
        if (!wa || wa.status !== 'connected' || !wa.enabled) {
          db.prepare(
            `UPDATE background_jobs SET status = 'skipped', attempts = ?, last_error = ?, updated_at = ? WHERE id = ?`,
          ).run(
            nextAttempts,
            'WhatsApp Cloud API is not connected; notification skipped safely.',
            nowIso,
            job.id,
          );
          processed += 1;
          continue;
        }
        // Check suppression list before queuing actual delivery
        const phone = typeof payload.customerPhone === 'string' ? payload.customerPhone : '';
        if (phone) {
          const suppressed = db
            .prepare('SELECT phone FROM whatsapp_suppression WHERE phone = ?')
            .get(phone);
          if (suppressed) {
            db.prepare(
              `UPDATE background_jobs SET status = 'skipped', attempts = ?, last_error = ?, updated_at = ? WHERE id = ?`,
            ).run(
              nextAttempts,
              'Recipient opted out / suppressed.',
              nowIso,
              job.id,
            );
            processed += 1;
            continue;
          }
        }
      }

      db.prepare(
        `UPDATE background_jobs SET status = 'completed', attempts = ?, updated_at = ? WHERE id = ?`,
      ).run(nextAttempts, nowIso, job.id);
      processed += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Job execution error';
      const terminal = nextAttempts >= job.max_attempts;
      const backoffSec = Math.min(3600, Math.pow(2, nextAttempts) * 30);
      const nextRun = new Date(Date.now() + backoffSec * 1000).toISOString();
      db.prepare(
        `UPDATE background_jobs SET status = ?, attempts = ?, run_after = ?, last_error = ?, updated_at = ? WHERE id = ?`,
      ).run(terminal ? 'failed' : 'pending', nextAttempts, nextRun, msg, nowIso, job.id);
      failed += 1;
      if (terminal) {
        writeAuditLog(db, {
          actorId: 'system',
          actorEmail: 'automation-worker',
          actorRole: 'system',
          action: 'background_job.failed',
          entityType: 'background_job',
          entityId: job.id,
          next: { jobType: job.job_type, error: msg },
          outcome: 'failure',
        });
      }
    }
  }

  return { processed, failed };
}
