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

type TestDispatcherFn = (msg: OutboundMessengerMessage) => Promise<MessengerSendResult> | MessengerSendResult;

let testDispatcher: TestDispatcherFn | null = null;

/**
 * Allows automated test suites to capture and assert outbound Messenger replies
 * without performing external network calls to graph.facebook.com.
 */
export function setMessengerTestDispatcher(fn: TestDispatcherFn | null): void {
  testDispatcher = fn;
}

function getPageAccessToken(): string {
  return (process.env.META_PAGE_ACCESS_TOKEN || '').trim();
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
