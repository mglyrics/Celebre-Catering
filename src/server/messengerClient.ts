export interface MessengerQuickReply {
  content_type: 'text';
  title: string;
  payload: string;
}

export type MessengerButton =
  | {
      type: 'postback';
      title: string;
      payload: string;
    }
  | {
      type: 'web_url';
      title: string;
      url: string;
      webview_height_ratio?: 'compact' | 'tall' | 'full';
    };

export interface MessengerGenericElement {
  title: string;
  subtitle?: string;
  image_url?: string;
  default_action?: {
    type: 'web_url';
    url: string;
    webview_height_ratio?: 'compact' | 'tall' | 'full';
  };
  buttons?: MessengerButton[];
}

export type MessengerAttachment =
  | {
      type: 'template';
      payload: {
        template_type: 'generic';
        image_aspect_ratio?: 'horizontal' | 'square';
        elements: MessengerGenericElement[];
      };
    }
  | {
      type: 'template';
      payload: {
        template_type: 'button';
        text: string;
        buttons: MessengerButton[];
      };
    }
  | {
      type: 'image';
      payload: {
        url: string;
        is_reusable?: boolean;
      };
    };

export interface OutboundMessengerMessage {
  psid: string;
  text: string;
  attachment?: MessengerAttachment;
  quickReplies?: MessengerQuickReply[];
}

export interface MessengerSendResult {
  sent: boolean;
  skipped?: boolean;
  usedFallbackText?: boolean;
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
 * Current Meta Graph API version aligned with Meta App Webhook/Messenger settings.
 * Can be overridden via META_GRAPH_API_VERSION environment variable if needed.
 */
export const DEFAULT_META_GRAPH_API_VERSION = 'v27.0';

export function getMessengerGraphApiVersion(): string {
  const configured = (process.env.META_GRAPH_API_VERSION || DEFAULT_META_GRAPH_API_VERSION).trim();
  return /^v\d+\.\d+$/.test(configured) ? configured : DEFAULT_META_GRAPH_API_VERSION;
}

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

function truncateSafe(value: string, maxLen: number): string {
  const cleaned = value.trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 3)).trim()}...`;
}

function normalizeButtons(buttons?: MessengerButton[]): MessengerButton[] | undefined {
  if (!Array.isArray(buttons) || buttons.length === 0) return undefined;
  return buttons.slice(0, 3).map((btn) => {
    const title = btn.title.trim().slice(0, 20);
    if (btn.type === 'web_url') {
      return {
        type: 'web_url',
        title,
        url: btn.url,
        ...(btn.webview_height_ratio ? { webview_height_ratio: btn.webview_height_ratio } : {}),
      };
    }
    return {
      type: 'postback',
      title,
      payload: btn.payload.slice(0, 1000),
    };
  });
}

function normalizeAttachment(attachment: MessengerAttachment): MessengerAttachment {
  if (attachment.type === 'image') {
    return {
      type: 'image',
      payload: {
        url: attachment.payload.url,
        ...(typeof attachment.payload.is_reusable === 'boolean'
          ? { is_reusable: attachment.payload.is_reusable }
          : {}),
      },
    };
  }

  if (attachment.payload.template_type === 'button') {
    const normalizedBtns = normalizeButtons(attachment.payload.buttons) || [];
    return {
      type: 'template',
      payload: {
        template_type: 'button',
        text: attachment.payload.text.trim().slice(0, 640),
        buttons: normalizedBtns,
      },
    };
  }

  return {
    type: 'template',
    payload: {
      template_type: 'generic',
      image_aspect_ratio: attachment.payload.image_aspect_ratio || 'square',
      elements: attachment.payload.elements.slice(0, 10).map((el) => {
        const normalizedBtns = normalizeButtons(el.buttons);
        return {
          title: truncateSafe(el.title, 80),
          ...(el.subtitle ? { subtitle: truncateSafe(el.subtitle, 80) } : {}),
          ...(el.image_url ? { image_url: el.image_url } : {}),
          ...(el.default_action ? { default_action: el.default_action } : {}),
          ...(normalizedBtns ? { buttons: normalizedBtns } : {}),
        };
      }),
    },
  };
}

export function buildMessengerGraphMessagePayload(
  msg: OutboundMessengerMessage,
  options?: { forceTextOnly?: boolean }
): Record<string, unknown> {
  const quickReplies =
    Array.isArray(msg.quickReplies) && msg.quickReplies.length > 0
      ? msg.quickReplies.slice(0, 13).map((qr) => ({
          content_type: 'text' as const,
          title: qr.title.trim().slice(0, 20),
          payload: qr.payload.slice(0, 1000),
        }))
      : undefined;

  const messageBody: Record<string, unknown> =
    msg.attachment && !options?.forceTextOnly
      ? {
          attachment: normalizeAttachment(msg.attachment),
          ...(quickReplies ? { quick_replies: quickReplies } : {}),
        }
      : {
          text: msg.text.slice(0, 1950),
          ...(quickReplies ? { quick_replies: quickReplies } : {}),
        };

  return {
    messaging_type: 'RESPONSE',
    recipient: { id: msg.psid },
    message: messageBody,
  };
}

async function postGraphMessage(
  apiVersion: string,
  pageAccessToken: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; messageId?: string; errDetail?: string }> {
  const response = await fetch(`https://graph.facebook.com/${apiVersion}/me/messages`, {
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
    return { ok: false, status: response.status, errDetail };
  }

  const data = (await response.json()) as { message_id?: string };
  return { ok: true, status: response.status, messageId: data?.message_id };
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

  const apiVersion = getMessengerGraphApiVersion();
  const payload = buildMessengerGraphMessagePayload(msg);

  try {
    const primaryResult = await postGraphMessage(apiVersion, pageAccessToken, payload);
    if (primaryResult.ok) {
      return { sent: true, messageId: primaryResult.messageId };
    }

    console.warn(
      `[Messenger Client] Graph API (${apiVersion}) send failed with HTTP ${primaryResult.status}${primaryResult.errDetail || ''}`
    );

    // Safe fallback to clean Arabic text if a rich template/image fails on Meta Graph API
    if (msg.attachment && msg.text.trim()) {
      const fallbackPayload = buildMessengerGraphMessagePayload(msg, { forceTextOnly: true });
      const fallbackResult = await postGraphMessage(apiVersion, pageAccessToken, fallbackPayload);
      if (fallbackResult.ok) {
        return {
          sent: true,
          usedFallbackText: true,
          messageId: fallbackResult.messageId,
        };
      }
    }

    return { sent: false, errorStatus: primaryResult.status };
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

  const apiVersion = getMessengerGraphApiVersion();

  try {
    const response = await fetch(`https://graph.facebook.com/${apiVersion}/me/${endpoint}`, {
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
        `[Messenger Handover] ${endpoint} (${apiVersion}) failed HTTP ${response.status} (code=${errCode || 'unknown'}: ${errMsg || 'no_message'})`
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

/**
 * Official Meta Messenger Profile payload (`POST /v27.0/me/messenger_profile`).
 * Ensures the «اطلب فورًا» button starts the interactive booking flow via Postback
 * instead of opening any external or invalid Vercel URL.
 * Pure configuration builder — never executes network calls automatically.
 */
export function buildMessengerProfileConfig(officialSiteUrl = 'https://www.celebre-eg.com'): {
  get_started: { payload: string };
  persistent_menu: Array<{
    locale: string;
    composer_input_disabled: boolean;
    call_to_actions: MessengerButton[];
  }>;
  ice_breakers: Array<{ question: string; payload: string }>;
} {
  const cleanSiteUrl = officialSiteUrl.replace(/\/+$/, '');
  return {
    get_started: {
      payload: 'GET_STARTED',
    },
    persistent_menu: [
      {
        locale: 'default',
        composer_input_disabled: false,
        call_to_actions: [
          {
            type: 'postback',
            title: 'اطلب فورًا',
            payload: 'ORDER_NOW',
          },
          {
            type: 'postback',
            title: 'متابعة الحجز',
            payload: 'TRACK_BOOKING',
          },
          {
            type: 'web_url',
            title: 'موقع سيليبري الرسمي',
            url: `${cleanSiteUrl}/`,
            webview_height_ratio: 'full',
          },
        ],
      },
    ],
    ice_breakers: [
      { question: 'اطلب فورًا', payload: 'ORDER_NOW' },
      { question: 'متابعة الحجز', payload: 'TRACK_BOOKING' },
    ],
  };
}

