import crypto from 'crypto';
import { Request, Response, Router } from 'express';

/**
 * Independent Facebook Messenger Webhook (Phase 1: Connection Only)
 *
 * Strictly isolated from bookings, Prisma/PostgreSQL, pricing, and Admin UI.
 * Uses server-side secret environment variables only:
 *   - META_MESSENGER_VERIFY_TOKEN
 *   - META_APP_SECRET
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
 * Phase 1 only: validates signature and acknowledges receipt without touching DB or bookings.
 */
messengerWebhookRouter.post('/', (req: Request, res: Response) => {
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

  const body = req.body;
  if (!body || body.object !== 'page') {
    res.status(200).type('text/plain').send('EVENT_RECEIVED');
    return;
  }

  let messageCount = 0;
  let postbackCount = 0;
  let otherCount = 0;

  if (Array.isArray(body.entry)) {
    for (const entry of body.entry) {
      const messagingList = Array.isArray(entry?.messaging) ? entry.messaging : [];
      for (const event of messagingList) {
        if (event?.message && !event.message.is_echo) {
          messageCount++;
        } else if (event?.postback) {
          postbackCount++;
        } else {
          otherCount++;
        }
      }
    }
  }

  console.log(
    `[Messenger Webhook] Verified page event received (messages=${messageCount}, postbacks=${postbackCount}, other=${otherCount}).`
  );

  res.status(200).type('text/plain').send('EVENT_RECEIVED');
});
