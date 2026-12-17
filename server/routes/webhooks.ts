import crypto from 'node:crypto';
import express, { Router } from 'express';
import { getDb } from '../db';
import {
  loadIntegration,
  verifyRazorpayWebhookSignature,
  verifyWhatsAppWebhookSignature,
  verifyWooCommerceWebhookSignature,
} from '../integrations/adapters';
import { timingSafeStringEqual } from '../security/crypto';
import { createAdminNotification } from '../services/audit';
import { triggerBusinessEvent } from '../services/automationEngine';

function recordWebhookEvent(
  provider: string,
  eventId: string,
  eventType: string,
  signatureValid: boolean,
  summary: Record<string, unknown>,
): { inserted: boolean; id: string } {
  const db = getDb();
  const id = `whk_${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  try {
    db.prepare(`
      INSERT INTO webhook_events (
        id, provider, event_id, event_type, signature_valid, payload_summary_json, status, attempts, received_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      id,
      provider,
      eventId,
      eventType,
      signatureValid ? 1 : 0,
      JSON.stringify(summary),
      signatureValid ? 'processed' : 'rejected',
      nowIso,
    );
    return { inserted: true, id };
  } catch {
    // UNIQUE(provider, event_id) deduplication
    return { inserted: false, id };
  }
}

export function createWebhooksRouter(): Router {
  const router = Router();
  const rawJson = express.raw({ type: 'application/json', limit: '1mb' });

  // Razorpay Webhook (HMAC-SHA256)
  router.post('/razorpay', rawJson, (req, res) => {
    const db = getDb();
    const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const sig = String(req.headers['x-razorpay-signature'] || '');
    const eventIdHeader = String(req.headers['x-razorpay-event-id'] || crypto.createHash('sha256').update(rawBuf).digest('hex'));

    const integration = loadIntegration(db, 'razorpay');
    const webhookSecret = integration.secrets.webhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const valid = verifyRazorpayWebhookSignature(rawBuf, sig, webhookSecret);

    let payload: Record<string, any> = {};
    try {
      payload = JSON.parse(rawBuf.toString('utf8'));
    } catch {
      res.status(400).json({ error: 'Malformed JSON payload.' });
      return;
    }

    const eventType = String(payload.event || 'unknown');
    if (!valid) {
      recordWebhookEvent('razorpay', eventIdHeader, eventType, false, { rejected: true });
      res.status(401).json({ error: 'Invalid Razorpay webhook signature.' });
      return;
    }

    const rec = recordWebhookEvent('razorpay', eventIdHeader, eventType, true, {
      event: eventType,
    });
    if (!rec.inserted) {
      res.status(200).json({ ok: true, deduplicated: true });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE integrations SET webhook_health = 'healthy', last_synced_at = ?, updated_at = ? WHERE provider = 'razorpay'`,
    ).run(nowIso, nowIso);

    if (eventType === 'payment.captured') {
      const entity = payload.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        const payRow = db
          .prepare('SELECT id, order_id, order_number FROM payments WHERE provider_order_id = ?')
          .get(String(entity.order_id)) as
          | { id: string; order_id: string; order_number: string }
          | undefined;
        if (payRow) {
          db.prepare(`
            UPDATE payments
            SET provider_payment_id = ?, method = ?, auth_status = 'authorized',
                capture_status = 'captured', reconciliation_status = 'matched', updated_at = ?
            WHERE id = ?
          `).run(String(entity.id), String(entity.method || 'online'), nowIso, payRow.id);

          db.prepare(`
            UPDATE orders
            SET payment_status = 'captured', order_status = 'confirmed',
                fulfilment_status = 'awaiting_packing', updated_at = ?
            WHERE id = ? AND payment_status != 'captured'
          `).run(nowIso, payRow.order_id);

          triggerBusinessEvent(db, 'payment.captured', payRow.order_number, {
            orderId: payRow.order_id,
            orderNumber: payRow.order_number,
            stockReserved: true,
            eligibleForFulfilment: true,
          });
        }
      }
    } else if (eventType === 'payment.failed') {
      const entity = payload.payload?.payment?.entity;
      if (entity?.order_id) {
        const payRow = db
          .prepare('SELECT id, order_id, order_number FROM payments WHERE provider_order_id = ?')
          .get(String(entity.order_id)) as
          | { id: string; order_id: string; order_number: string }
          | undefined;
        if (payRow) {
          db.prepare(
            `UPDATE payments SET auth_status = 'failed', capture_status = 'failed', updated_at = ? WHERE id = ?`,
          ).run(nowIso, payRow.id);
          db.prepare(
            `UPDATE orders SET payment_status = 'failed', updated_at = ? WHERE id = ? AND payment_status = 'pending'`,
          ).run(nowIso, payRow.order_id);
        }
      }
    }

    res.json({ ok: true });
  });

  // WooCommerce Webhook (HMAC-SHA256 Base64)
  router.post('/woocommerce', rawJson, (req, res) => {
    const db = getDb();
    const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const sig = String(req.headers['x-wc-webhook-signature'] || '');
    const deliveryId = String(req.headers['x-wc-webhook-delivery-id'] || crypto.createHash('sha256').update(rawBuf).digest('hex'));
    const topic = String(req.headers['x-wc-webhook-topic'] || 'unknown');

    const integration = loadIntegration(db, 'woocommerce');
    const secret = integration.secrets.webhookSecret || process.env.WOOCOMMERCE_WEBHOOK_SECRET || '';
    const valid = verifyWooCommerceWebhookSignature(rawBuf, sig, secret);

    if (!valid) {
      recordWebhookEvent('woocommerce', deliveryId, topic, false, { topic });
      res.status(401).json({ error: 'Invalid WooCommerce webhook signature.' });
      return;
    }

    const rec = recordWebhookEvent('woocommerce', deliveryId, topic, true, { topic });
    if (!rec.inserted) {
      res.json({ ok: true, deduplicated: true });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE integrations SET webhook_health = 'healthy', last_synced_at = ?, updated_at = ? WHERE provider = 'woocommerce'`,
    ).run(nowIso, nowIso);

    res.json({ ok: true });
  });

  // Shiprocket Tracking Webhook (Token Verification)
  router.post('/shiprocket', rawJson, (req, res) => {
    const db = getDb();
    const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const tokenHeader = String(req.headers['x-api-key'] || '');
    const integration = loadIntegration(db, 'shiprocket');
    const expectedToken = integration.secrets.webhookToken || process.env.SHIPROCKET_WEBHOOK_TOKEN || '';

    const valid = Boolean(expectedToken && timingSafeStringEqual(tokenHeader, expectedToken));
    let payload: Record<string, any> = {};
    try {
      payload = JSON.parse(rawBuf.toString('utf8'));
    } catch {
      res.status(400).json({ error: 'Malformed JSON.' });
      return;
    }

    const eventId = `${payload.awb || 'noawb'}:${payload.current_timestamp || Date.now()}:${payload.current_status || ''}`;
    if (!valid) {
      recordWebhookEvent('shiprocket', eventId, 'tracking.update', false, {});
      res.status(401).json({ error: 'Invalid Shiprocket webhook token.' });
      return;
    }

    const rec = recordWebhookEvent('shiprocket', eventId, String(payload.current_status || 'tracking'), true, {
      awb: payload.awb,
      status: payload.current_status,
    });
    if (!rec.inserted) {
      res.json({ ok: true, deduplicated: true });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE integrations SET webhook_health = 'healthy', last_synced_at = ?, updated_at = ? WHERE provider = 'shiprocket'`,
    ).run(nowIso, nowIso);

    if (payload.awb) {
      const shipment = db
        .prepare('SELECT id, order_id, order_number, tracking_events_json FROM shipments WHERE awb_number = ?')
        .get(String(payload.awb)) as
        | { id: string; order_id: string; order_number: string; tracking_events_json: string }
        | undefined;
      if (shipment) {
        const rawStatus = String(payload.current_status || '').toLowerCase();
        const mappedStatus = rawStatus.includes('deliver')
          ? 'delivered'
          : rawStatus.includes('out for delivery')
            ? 'out_for_delivery'
            : rawStatus.includes('rto')
              ? 'rto_initiated'
              : rawStatus.includes('ndr') || rawStatus.includes('undeliver')
                ? 'ndr'
                : 'in_transit';

        const events = JSON.parse(shipment.tracking_events_json || '[]') as Array<Record<string, unknown>>;
        events.push({
          at: nowIso,
          status: payload.current_status || mappedStatus,
          location: payload.current_location || '',
        });

        db.prepare(
          'UPDATE shipments SET status = ?, tracking_events_json = ?, updated_at = ? WHERE id = ?',
        ).run(mappedStatus, JSON.stringify(events), nowIso, shipment.id);

        db.prepare(
          'UPDATE orders SET shipment_status = ?, fulfilment_status = ?, updated_at = ? WHERE id = ?',
        ).run(
          mappedStatus,
          mappedStatus === 'delivered' ? 'delivered' : 'dispatched',
          nowIso,
          shipment.order_id,
        );

        if (mappedStatus === 'in_transit') {
          triggerBusinessEvent(db, 'shipment.dispatched', shipment.order_number, {
            awbAssigned: true,
            orderNumber: shipment.order_number,
          });
        }
      }
    }

    res.json({ ok: true });
  });

  // Meta WhatsApp Cloud API Verification Challenge (GET)
  router.get('/whatsapp', (req, res) => {
    const db = getDb();
    const mode = String(req.query['hub.mode'] || '');
    const token = String(req.query['hub.verify_token'] || '');
    const challenge = String(req.query['hub.challenge'] || '');
    const integration = loadIntegration(db, 'whatsapp');
    const expected =
      integration.secrets.webhookVerifyToken ||
      process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ||
      '';

    if (mode === 'subscribe' && expected && timingSafeStringEqual(token, expected)) {
      res.status(200).send(challenge);
      return;
    }
    res.status(403).json({ error: 'Webhook verification failed.' });
  });

  // Meta WhatsApp Cloud API Webhook (POST with X-Hub-Signature-256)
  router.post('/whatsapp', rawJson, (req, res) => {
    const db = getDb();
    const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const sig = String(req.headers['x-hub-signature-256'] || '');
    const integration = loadIntegration(db, 'whatsapp');
    const appSecret = integration.secrets.appSecret || process.env.WHATSAPP_APP_SECRET || '';
    const valid = verifyWhatsAppWebhookSignature(rawBuf, sig, appSecret);

    let payload: Record<string, any> = {};
    try {
      payload = JSON.parse(rawBuf.toString('utf8'));
    } catch {
      res.status(400).json({ error: 'Malformed JSON.' });
      return;
    }

    const eventId = crypto.createHash('sha256').update(rawBuf).digest('hex');
    if (!valid) {
      recordWebhookEvent('whatsapp', eventId, 'whatsapp.webhook', false, {});
      res.status(401).json({ error: 'Invalid Meta WhatsApp signature.' });
      return;
    }

    const rec = recordWebhookEvent('whatsapp', eventId, 'whatsapp.webhook', true, {});
    if (!rec.inserted) {
      res.json({ ok: true, deduplicated: true });
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE integrations SET webhook_health = 'healthy', last_synced_at = ?, updated_at = ? WHERE provider = 'whatsapp'`,
    ).run(nowIso, nowIso);

    const entries = Array.isArray(payload.entry) ? payload.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change.value || {};
        // Delivery / read status updates — ONLY from verified Meta webhooks
        if (Array.isArray(value.statuses)) {
          for (const st of value.statuses) {
            if (st.id && st.status) {
              db.prepare(
                'UPDATE whatsapp_messages SET delivery_status = ? WHERE provider_message_id = ?',
              ).run(String(st.status), String(st.id));
            }
          }
        }
        // Incoming customer messages into shared inbox
        if (Array.isArray(value.messages)) {
          const contacts = Array.isArray(value.contacts) ? value.contacts : [];
          for (const msg of value.messages) {
            const fromPhone = String(msg.from || '');
            const textBody = String(msg.text?.body || `[${msg.type || 'media'} message]`);
            const contactName = String(contacts[0]?.profile?.name || fromPhone);
            if (!fromPhone) continue;

            // Opt-out handling
            if (/^(stop|unsubscribe|opt out)$/i.test(textBody.trim())) {
              db.prepare(`
                INSERT OR REPLACE INTO whatsapp_suppression (phone, reason, opted_out_at)
                VALUES (?, 'Customer replied STOP', ?)
              `).run(fromPhone, nowIso);
            }

            let conv = db
              .prepare('SELECT id FROM whatsapp_conversations WHERE phone = ?')
              .get(fromPhone) as { id: string } | undefined;
            if (!conv) {
              const convId = `wac_${crypto.randomUUID()}`;
              db.prepare(`
                INSERT INTO whatsapp_conversations (
                  id, phone, customer_name, status, unread_count, last_message_at, last_customer_message_at, created_at
                ) VALUES (?, ?, ?, 'open', 1, ?, ?, ?)
              `).run(convId, fromPhone, contactName, nowIso, nowIso, nowIso);
              conv = { id: convId };
            } else {
              db.prepare(`
                UPDATE whatsapp_conversations
                SET unread_count = unread_count + 1, status = 'open',
                    last_message_at = ?, last_customer_message_at = ?
                WHERE id = ?
              `).run(nowIso, nowIso, conv.id);
            }

            db.prepare(`
              INSERT INTO whatsapp_messages (
                id, conversation_id, direction, message_type, body, provider_message_id, delivery_status, created_at
              ) VALUES (?, ?, 'inbound', ?, ?, ?, 'received', ?)
            `).run(
              `wam_${crypto.randomUUID()}`,
              conv.id,
              String(msg.type || 'text'),
              textBody,
              String(msg.id || ''),
              nowIso,
            );

            createAdminNotification(db, {
              category: 'whatsapp',
              severity: 'info',
              title: `Incoming WhatsApp from ${contactName}`,
              body: textBody.slice(0, 120),
              targetModule: 'whatsapp',
              targetId: conv.id,
              minRole: 'customer_support',
            });
          }
        }
      }
    }

    res.json({ ok: true });
  });

  return router;
}
