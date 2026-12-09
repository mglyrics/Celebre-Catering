import crypto from 'crypto';
import { Request, Response, Router } from 'express';
import {
  containsForbiddenRealCustomerData,
  getIsolatedTestBookingById,
  insertIsolatedTestBooking,
  isAllowedSyntheticTestUser,
} from './isolatedTestStore';
import { handleMessengerHandoverEvent, processMessengerEvent } from './messengerBookingFlow';

/**
 * Integrated Facebook Messenger Webhook
 *
 * - Validates Meta Webhook Challenge (`GET /api/messenger/webhook`).
 * - Verifies `X-Hub-Signature-256` against raw request bytes using `META_APP_SECRET` (`POST /api/messenger/webhook`).
 * - Routes real Messenger conversation events to `processMessengerEvent` (connected directly to `db.createBooking`).
 * - Keeps explicit `TEST_BOOKING:` / `test_order` sandbox commands isolated from production data.
 */

export const messengerWebhookRouter = Router();

function getVerifyToken(): string {
  return (process.env.META_MESSENGER_VERIFY_TOKEN || '').trim();
}

function getAppSecret(): string {
  return (process.env.META_APP_SECRET || '').trim();
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyMessengerWebhookSignature(
  rawBody: Buffer | string | undefined,
  signatureHeader: string | undefined
): { valid: boolean; reason?: string } {
  const appSecret = getAppSecret();
  if (!appSecret) {
    return { valid: false, reason: 'META_APP_SECRET_NOT_CONFIGURED' };
  }

  if (!rawBody || rawBody.length === 0) {
    return { valid: false, reason: 'EMPTY_RAW_BODY' };
  }

  if (!signatureHeader || typeof signatureHeader !== 'string') {
    return { valid: false, reason: 'MISSING_SIGNATURE_HEADER' };
  }

  const trimmed = signatureHeader.trim();
  if (!trimmed.startsWith('sha256=')) {
    return { valid: false, reason: 'INVALID_SIGNATURE_FORMAT' };
  }

  const receivedHex = trimmed.slice('sha256='.length).trim();
  if (!/^[a-fA-F0-9]{64}$/.test(receivedHex)) {
    return { valid: false, reason: 'INVALID_SIGNATURE_HEX' };
  }

  const expectedHex = crypto
    .createHmac('sha256', appSecret)
    .update(rawBody)
    .digest('hex');

  const receivedBuf = Buffer.from(receivedHex.toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), 'utf8');

  if (receivedBuf.length !== expectedBuf.length) {
    return { valid: false, reason: 'SIGNATURE_LENGTH_MISMATCH' };
  }

  const matched = crypto.timingSafeEqual(receivedBuf, expectedBuf);
  return matched ? { valid: true } : { valid: false, reason: 'SIGNATURE_MISMATCH' };
}

function extractSandboxTestOrderItems(event: any): { mealCode: string; quantity: number }[] | null {
  if (Array.isArray(event?.test_order?.items) && event.test_order.items.length > 0) {
    return event.test_order.items.map((it: any) => ({
      mealCode: String(it?.mealCode || it?.meal_code || ''),
      quantity: Number(it?.quantity || 0),
    }));
  }

  if (typeof event?.message?.text === 'string' && /^TEST_BOOKING\s*:/i.test(event.message.text.trim())) {
    const text = event.message.text;
    const matchCodeFirst = text.match(/(Sale-\d{2})\s*(?:x|\*|×|:)\s*(\d+)/i);
    if (matchCodeFirst) {
      return [{ mealCode: matchCodeFirst[1], quantity: Number(matchCodeFirst[2]) }];
    }
    const matchQtyFirst = text.match(/(\d+)\s*(?:x|\*|×|وجبة|وجبات|بوكس)?\s*(Sale-\d{2})/i);
    if (matchQtyFirst) {
      return [{ mealCode: matchQtyFirst[2], quantity: Number(matchQtyFirst[1]) }];
    }
  }

  return null;
}

/**
 * GET /api/messenger/webhook
 * Meta Webhook Verification Challenge Handshake
 */
messengerWebhookRouter.get('/', (req: Request, res: Response) => {
  const expectedToken = getVerifyToken();
  if (!expectedToken) {
    console.warn('[Messenger Webhook] Verification rejected: META_MESSENGER_VERIFY_TOKEN is not configured.');
    res.status(503).json({
      ok: false,
      error: 'Webhook verify token is not configured on server',
    });
    return;
  }

  const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : '';
  const token = typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : '';
  const challenge = typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : '';

  if (!mode || !token) {
    res.status(400).json({
      ok: false,
      error: 'Missing hub.mode or hub.verify_token query parameters',
    });
    return;
  }

  if (mode === 'subscribe' && timingSafeStringEqual(token, expectedToken)) {
    console.log('[Messenger Webhook] Verification handshake succeeded.');
    res.status(200).type('text/plain').send(challenge);
    return;
  }

  console.warn('[Messenger Webhook] Verification handshake failed: invalid mode or verify token.');
  res.status(403).json({
    ok: false,
    error: 'Verification token mismatch',
  });
});

/**
 * POST /api/messenger/webhook
 * Receives signed Meta Messenger webhook events with mandatory X-Hub-Signature-256 verification.
 * Awaits Messenger booking flow execution before responding 200 EVENT_RECEIVED (Vercel Serverless safe).
 */
messengerWebhookRouter.post('/', async (req: Request, res: Response) => {
  const rawBody: Buffer | string | undefined = (req as any).rawBody;
  const sigHeaderRaw = req.headers['x-hub-signature-256'];
  const signatureHeader = Array.isArray(sigHeaderRaw) ? sigHeaderRaw[0] : sigHeaderRaw;

  const sigResult = verifyMessengerWebhookSignature(rawBody, signatureHeader);
  if (!sigResult.valid) {
    const statusCode =
      sigResult.reason === 'MISSING_SIGNATURE_HEADER' ||
      sigResult.reason === 'INVALID_SIGNATURE_FORMAT' ||
      sigResult.reason === 'INVALID_SIGNATURE_HEX'
        ? 401
        : 403;

    console.warn(`[Messenger Webhook] Rejected POST event: ${sigResult.reason}`);
    res.status(statusCode).json({
      ok: false,
      error: 'Invalid or missing X-Hub-Signature-256 signature',
      reason: sigResult.reason,
    });
    return;
  }

  const rawBodyText = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  const body = req.body;
  if (!body || body.object !== 'page') {
    res.status(200).type('text/plain').send('EVENT_RECEIVED');
    return;
  }

  let messageCount = 0;
  let postbackCount = 0;
  let standbyCount = 0;
  let handoverCount = 0;
  let otherCount = 0;

  if (Array.isArray(body.entry)) {
    for (const entry of body.entry) {
      const messagingList = Array.isArray(entry?.messaging) ? entry.messaging : [];
      for (const event of messagingList) {
        const senderId = typeof event?.sender?.id === 'string' ? event.sender.id.trim() : '';
        if (isAllowedSyntheticTestUser(senderId) && containsForbiddenRealCustomerData(rawBodyText)) {
          console.warn('[Messenger Webhook] Blocked test booking containing non-synthetic or real customer data.');
          res.status(400).json({
            ok: false,
            status: 'REJECTED',
            code: 'REAL_CUSTOMER_DATA_FORBIDDEN',
            error: 'Isolated test execution strictly rejects real customer data and requires synthetic test data only.',
          });
          return;
        }

        const sandboxOrderItems = extractSandboxTestOrderItems(event);

        // Explicit single-shot Isolated Test Sandbox command (`test_user_*` + `TEST_BOOKING:` or `test_order`)
        if (sandboxOrderItems && (isAllowedSyntheticTestUser(senderId) || event?.test_order)) {
          if (!isAllowedSyntheticTestUser(senderId) || containsForbiddenRealCustomerData(rawBodyText)) {
            console.warn('[Messenger Webhook] Blocked test booking containing non-synthetic or real customer data.');
            res.status(400).json({
              ok: false,
              status: 'REJECTED',
              code: 'REAL_CUSTOMER_DATA_FORBIDDEN',
              error: 'Isolated test execution strictly rejects real customer data and requires a synthetic test_user_* sender.',
            });
            return;
          }

          try {
            const inserted = insertIsolatedTestBooking({
              testUserId: senderId,
              items: sandboxOrderItems,
              rawGuardPayload: rawBodyText,
            });
            const verifiedRecord = getIsolatedTestBookingById(inserted.booking_id);
            if (!verifiedRecord) {
              res.status(500).json({
                ok: false,
                status: 'FAILED',
                error: 'Isolated test INSERT verification failed',
              });
              return;
            }

            console.log(
              `[Messenger Webhook] Isolated test booking inserted: booking_id=${verifiedRecord.booking_id}, total_egp=${verifiedRecord.total_amount_egp}`
            );

            res.status(200).json({
              ok: true,
              status: 'SUCCESS',
              event: 'EVENT_RECEIVED',
              environment: verifiedRecord.environment,
              table: verifiedRecord.table,
              production_untouched: true,
              booking_id: verifiedRecord.booking_id,
              test_user_id: verifiedRecord.test_user_id,
              items: verifiedRecord.items,
              total_meals: verifiedRecord.total_meals,
              total_amount_egp: verifiedRecord.total_amount_egp,
              currency: verifiedRecord.currency,
              inserted_at: verifiedRecord.inserted_at,
            });
            return;
          } catch (err: any) {
            const message = String(err?.message || 'INVALID_TEST_BOOKING');
            const isRealDataBlocked = message.startsWith('REAL_CUSTOMER_DATA_FORBIDDEN');
            res.status(400).json({
              ok: false,
              status: 'REJECTED',
              code: isRealDataBlocked ? 'REAL_CUSTOMER_DATA_FORBIDDEN' : 'INVALID_TEST_ORDER',
              error: message,
            });
            return;
          }
        }

        // Handle Meta Handover Protocol / Conversation Routing notifications
        if (event?.pass_thread_control && senderId) {
          handoverCount++;
          await handleMessengerHandoverEvent({
            psid: senderId,
            type: 'pass_thread_control',
            newOwnerAppId: event.pass_thread_control?.new_owner_app_id
              ? String(event.pass_thread_control.new_owner_app_id)
              : undefined,
            previousOwnerAppId: event.pass_thread_control?.previous_owner_app_id
              ? String(event.pass_thread_control.previous_owner_app_id)
              : undefined,
            metadata:
              typeof event.pass_thread_control?.metadata === 'string'
                ? event.pass_thread_control.metadata
                : undefined,
          });
          continue;
        }

        if (event?.take_thread_control && senderId) {
          handoverCount++;
          await handleMessengerHandoverEvent({
            psid: senderId,
            type: 'take_thread_control',
            newOwnerAppId: event.take_thread_control?.new_owner_app_id
              ? String(event.take_thread_control.new_owner_app_id)
              : undefined,
            previousOwnerAppId: event.take_thread_control?.previous_owner_app_id
              ? String(event.take_thread_control.previous_owner_app_id)
              : undefined,
            metadata:
              typeof event.take_thread_control?.metadata === 'string'
                ? event.take_thread_control.metadata
                : undefined,
          });
          continue;
        }

        // Standard Messenger incoming message or postback -> full booking flow (with Agent handover on general queries)
        if (event?.message && !event.message.is_echo && senderId) {
          messageCount++;
          const eventKey =
            typeof event.message.mid === 'string' && event.message.mid.trim()
              ? `mid:${event.message.mid.trim()}`
              : `msg:${senderId}:${event.timestamp || ''}:${event.message.text || ''}`;

          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: 'messaging',
            text: typeof event.message.text === 'string' ? event.message.text : '',
            payload:
              typeof event.message?.quick_reply?.payload === 'string'
                ? event.message.quick_reply.payload
                : undefined,
            timestamp: typeof event.timestamp === 'number' ? event.timestamp : undefined,
          });
        } else if (event?.postback && senderId) {
          postbackCount++;
          const payloadStr =
            typeof event.postback.payload === 'string' ? event.postback.payload : '';
          const eventKey = `postback:${senderId}:${event.timestamp || ''}:${payloadStr}`;

          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: 'messaging',
            text: typeof event.postback.title === 'string' ? event.postback.title : payloadStr,
            payload: payloadStr,
            timestamp: typeof event.timestamp === 'number' ? event.timestamp : undefined,
          });
        } else {
          otherCount++;
        }
      }

      // Standby channel events (when Meta Business Agent / Page Inbox currently owns the thread)
      const standbyList = Array.isArray(entry?.standby) ? entry.standby : [];
      for (const event of standbyList) {
        const senderId = typeof event?.sender?.id === 'string' ? event.sender.id.trim() : '';
        if (!senderId) {
          otherCount++;
          continue;
        }
        if (event?.message && !event.message.is_echo) {
          standbyCount++;
          const eventKey =
            typeof event.message.mid === 'string' && event.message.mid.trim()
              ? `mid:${event.message.mid.trim()}`
              : `standby:${senderId}:${event.timestamp || ''}:${event.message.text || ''}`;

          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: 'standby',
            text: typeof event.message.text === 'string' ? event.message.text : '',
            payload:
              typeof event.message?.quick_reply?.payload === 'string'
                ? event.message.quick_reply.payload
                : undefined,
            timestamp: typeof event.timestamp === 'number' ? event.timestamp : undefined,
          });
        } else if (event?.postback) {
          standbyCount++;
          const payloadStr =
            typeof event.postback.payload === 'string' ? event.postback.payload : '';
          const eventKey = `standby_postback:${senderId}:${event.timestamp || ''}:${payloadStr}`;

          await processMessengerEvent({
            psid: senderId,
            eventKey,
            channel: 'standby',
            text: typeof event.postback.title === 'string' ? event.postback.title : payloadStr,
            payload: payloadStr,
            timestamp: typeof event.timestamp === 'number' ? event.timestamp : undefined,
          });
        } else {
          otherCount++;
        }
      }
    }
  }

  console.log(
    `[Messenger Webhook] Verified page event received (messages=${messageCount}, postbacks=${postbackCount}, standby=${standbyCount}, handovers=${handoverCount}, other=${otherCount}).`
  );

  res.status(200).type('text/plain').send('EVENT_RECEIVED');
});
