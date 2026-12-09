export interface MessengerQuickReply {
  content_type: 'text';
  title: string;
  payload: string;
}

export interface OutboundMessengerMessage {
  psid: string;
  text: string;
  quickReplies?: MessengerQuickReply[];
}

export interface MessengerSendResult {
  sent: boolean;
  skipped?: boolean;
  messageId?: string;
  errorStatus?: number;
}

export interface HandoverActionPayload {
  action: 'take_thread_control' | 'pass_thread_control';
  psid: string;
  targetAppId?: string;
  metadata?: string;
}

export interface HandoverActionResult {
  ok: boolean;
  skipped?: boolean;
  permissionDenied?: boolean;
  notSupported?: boolean;
  errorStatus?: number;
  errorCode?: number;
  reason?: string;
}

type TestDispatcherFn = (msg: OutboundMessengerMessage) => Promise<MessengerSendResult> | MessengerSendResult;
type HandoverTestDispatcherFn = (
  payload: HandoverActionPayload
) => Promise<HandoverActionResult> | HandoverActionResult;

let testDispatcher: TestDispatcherFn | null = null;
let handoverTestDispatcher: HandoverTestDispatcherFn | null = null;

/**
 * Default Meta Page Inbox / Business Suite App ID used in Conversation Routing / Handover Protocol.
 * Can be overridden via META_HANDOVER_TARGET_APP_ID in production environment variables.
 */
export const DEFAULT_META_PAGE_INBOX_APP_ID = '263902037430900';

/**
 * Allows automated test suites to capture and assert outbound Messenger replies
 * without performing external network calls to graph.facebook.com.
 */
export function setMessengerTestDispatcher(fn: TestDispatcherFn | null): void {
  testDispatcher = fn;
}

/**
 * Allows automated test suites to capture and assert Meta Thread Control API calls
 * (`take_thread_control` / `pass_thread_control`) without calling graph.facebook.com.
 */
export function setMessengerHandoverTestDispatcher(fn: HandoverTestDispatcherFn | null): void {
  handoverTestDispatcher = fn;
}

function getPageAccessToken(): string {
  return (process.env.META_PAGE_ACCESS_TOKEN || '').trim();
}

export function getHandoverTargetAppId(): string {
  return (process.env.META_HANDOVER_TARGET_APP_ID || DEFAULT_META_PAGE_INBOX_APP_ID).trim();
}

export function isHandoverApiEnabled(): boolean {
  return (process.env.META_HANDOVER_ENABLED || '').trim().toLowerCase() !== 'false';
}

export async function sendMessengerMessage(
  msg: OutboundMessengerMessage
): Promise<MessengerSendResult> {
  if (testDispatcher) {
    return await testDispatcher(msg);
  }

  const pageAccessToken = getPageAccessToken();
  if (!pageAccessToken || pageAccessToken.includes('YOUR_') || pageAccessToken.includes('MY_')) {
    console.warn('[Messenger Client] Reply skipped: META_PAGE_ACCESS_TOKEN is missing or placeholder.');
    return { sent: false, skipped: true };
  }

  const payload: Record<string, unknown> = {
    messaging_type: 'RESPONSE',
    recipient: { id: msg.psid },
    message: {
      text: msg.text.slice(0, 1950),
      ...(Array.isArray(msg.quickReplies) && msg.quickReplies.length > 0
        ? {
            quick_replies: msg.quickReplies.slice(0, 13).map((qr) => ({
              content_type: 'text',
              title: qr.title.slice(0, 20),
              payload: qr.payload,
            })),
          }
        : {}),
    },
  };

  try {
    const response = await fetch('https://graph.facebook.com/v21.0/me/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pageAccessToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let errDetail = '';
      try {
        const errJson = (await response.json()) as { error?: { code?: number; message?: string } };
        if (errJson?.error) {
          errDetail = ` (code=${errJson.error.code || 'unknown'}: ${String(errJson.error.message || '').slice(0, 140)})`;
        }
      } catch {}
      console.warn(`[Messenger Client] Graph API send failed with HTTP ${response.status}${errDetail}`);
      return { sent: false, errorStatus: response.status };
    }

    const data = (await response.json()) as { message_id?: string };
    return { sent: true, messageId: data?.message_id };
  } catch (err: any) {
    console.warn('[Messenger Client] Network error dispatching Messenger reply:', err?.message || err);
    return { sent: false };
  }
}

async function callThreadControlEndpoint(
  endpoint: 'take_thread_control' | 'pass_thread_control',
  psid: string,
  bodyPayload: Record<string, unknown>,
  targetAppId?: string,
  metadata?: string
): Promise<HandoverActionResult> {
  if (!isHandoverApiEnabled()) {
    return { ok: false, skipped: true, reason: 'HANDOVER_DISABLED' };
  }

  if (handoverTestDispatcher) {
    return await handoverTestDispatcher({
      action: endpoint,
      psid,
      targetAppId,
      metadata,
    });
  }

  const pageAccessToken = getPageAccessToken();
  if (!pageAccessToken || pageAccessToken.includes('YOUR_') || pageAccessToken.includes('MY_')) {
    console.warn(`[Messenger Handover] ${endpoint} skipped: META_PAGE_ACCESS_TOKEN is missing or placeholder.`);
    return { ok: false, skipped: true, reason: 'MISSING_PAGE_ACCESS_TOKEN' };
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/me/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pageAccessToken}`,
      },
      body: JSON.stringify(bodyPayload),
    });

    if (!response.ok) {
      let errCode: number | undefined;
      let errMsg = '';
      try {
        const errJson = (await response.json()) as {
          error?: { code?: number; error_subcode?: number; message?: string };
        };
        errCode = errJson?.error?.code;
        errMsg = String(errJson?.error?.message || '').slice(0, 160);
      } catch {}

      const isPermissionErr =
        response.status === 401 ||
        response.status === 403 ||
        errCode === 10 ||
        errCode === 190 ||
        errCode === 200;
      const isNotSupportedOrNotOwner = errCode === 100 || response.status === 400;

      console.warn(
        `[Messenger Handover] ${endpoint} failed HTTP ${response.status} (code=${errCode || 'unknown'}: ${errMsg || 'no_message'})`
      );
      return {
        ok: false,
        permissionDenied: isPermissionErr,
        notSupported: isNotSupportedOrNotOwner,
        errorStatus: response.status,
        errorCode: errCode,
        reason: errMsg || `HTTP_${response.status}`,
      };
    }

    return { ok: true };
  } catch (err: any) {
    console.warn(`[Messenger Handover] Network error calling ${endpoint}:`, err?.message || err);
    return { ok: false, reason: String(err?.message || 'NETWORK_ERROR') };
  }
}

export async function takeThreadControl(
  psid: string,
  metadata?: string
): Promise<HandoverActionResult> {
  const payload: Record<string, unknown> = {
    recipient: { id: psid },
    ...(metadata ? { metadata: metadata.slice(0, 200) } : {}),
  };
  return callThreadControlEndpoint('take_thread_control', psid, payload, undefined, metadata);
}

export async function passThreadControl(
  psid: string,
  options?: { targetAppId?: string; metadata?: string }
): Promise<HandoverActionResult> {
  const targetAppId = (options?.targetAppId || getHandoverTargetAppId()).trim();
  const payload: Record<string, unknown> = {
    recipient: { id: psid },
    target_app_id: targetAppId,
    ...(options?.metadata ? { metadata: options.metadata.slice(0, 200) } : {}),
  };
  return callThreadControlEndpoint('pass_thread_control', psid, payload, targetAppId, options?.metadata);
}
