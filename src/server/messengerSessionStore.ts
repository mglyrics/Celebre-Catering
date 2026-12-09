import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { DrinkModification, OrientalSweetOption } from '../types';

export type MessengerConversationStep =
  | 'IDLE'
  | 'BROWSING_CATEGORY'
  | 'SELECTING_MEAL'
  | 'SELECTING_QTY'
  | 'SELECTING_DRINK'
  | 'SELECTING_SWEET'
  | 'CART_REVIEW'
  | 'CART_EDIT_ITEM'
  | 'COLLECT_NAME'
  | 'COLLECT_PHONE'
  | 'COLLECT_EVENT_NAME'
  | 'COLLECT_EVENT_DATE'
  | 'COLLECT_DELIVERY_TIME'
  | 'COLLECT_GOVERNORATE'
  | 'COLLECT_ADDRESS'
  | 'COLLECT_NOTES'
  | 'AWAITING_CONFIRMATION'
  | 'CONFIRMED';

export interface MessengerCartItem {
  mealCode: string;
  quantity: number;
  drinkOption: DrinkModification;
  orientalSweetOption: OrientalSweetOption;
}

export type MessengerThreadOwner = 'AGENT' | 'BOOKING_FLOW';

export interface MessengerSession {
  psid: string;
  draftId: string;
  step: MessengerConversationStep;
  threadOwner?: MessengerThreadOwner;
  selectedCategory?: 'mix_box' | 'sandwich_box';
  menuPage?: number;
  editingCartIndex?: number;
  pendingMealCode?: string;
  pendingQuantity?: number;
  pendingDrinkOption?: DrinkModification;
  items: MessengerCartItem[];
  customerName?: string;
  customerPhone?: string;
  eventName?: string;
  eventDate?: string;
  deliveryTime?: string;
  deliveryGovernorate?: string;
  deliveryAddress?: string;
  notes?: string;
  confirmedBookingId?: string;
  confirmedBookingCode?: string;
  confirmedSecurityCode?: string;
  confirmedTotalDistributorPrice?: number;
  updatedAt: string;
}

export interface ProcessedEventRecord {
  eventKey: string;
  psid: string;
  bookingId?: string;
  bookingCode?: string;
  securityCode?: string;
  totalDistributorPrice?: number;
  processedAt: string;
}

interface SessionStoreSchema {
  sessions: Record<string, MessengerSession>;
  processedEvents: Record<string, ProcessedEventRecord>;
}

function getSessionStoreFilePath(): string {
  const baseDir = process.env.CELEBRE_TEST_DB_DIR
    ? path.resolve(process.env.CELEBRE_TEST_DB_DIR)
    : os.tmpdir();
  return path.join(baseDir, 'celebre-messenger-sessions.json');
}

// In-memory lock per PSID / event key to prevent concurrent duplicate webhook races
const activeLocks = new Set<string>();

function readStore(): SessionStoreSchema {
  const filePath = getSessionStoreFilePath();
  try {
    if (!fs.existsSync(filePath)) {
      return { sessions: {}, processedEvents: {} };
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as SessionStoreSchema;
    return {
      sessions: parsed?.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      processedEvents:
        parsed?.processedEvents && typeof parsed.processedEvents === 'object'
          ? parsed.processedEvents
          : {},
    };
  } catch {
    return { sessions: {}, processedEvents: {} };
  }
}

function writeStore(store: SessionStoreSchema): void {
  const filePath = getSessionStoreFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  // Keep processedEvents bounded to latest 2000 keys
  const keys = Object.keys(store.processedEvents);
  if (keys.length > 2000) {
    const sorted = keys.sort((a, b) =>
      (store.processedEvents[a]?.processedAt || '').localeCompare(
        store.processedEvents[b]?.processedAt || ''
      )
    );
    for (const oldKey of sorted.slice(0, keys.length - 2000)) {
      delete store.processedEvents[oldKey];
    }
  }
  fs.writeFileSync(filePath, JSON.stringify(store, null, 2), 'utf8');
}

export function resolveSessionThreadOwner(session: Pick<MessengerSession, 'step' | 'threadOwner'>): MessengerThreadOwner {
  if (session.threadOwner === 'AGENT' || session.threadOwner === 'BOOKING_FLOW') {
    return session.threadOwner;
  }
  return session.step === 'IDLE' || session.step === 'CONFIRMED' ? 'AGENT' : 'BOOKING_FLOW';
}

export function createEmptySession(psid: string): MessengerSession {
  return {
    psid,
    draftId: `draft-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    step: 'IDLE',
    threadOwner: 'AGENT',
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

import { getPrismaClient } from '../lib/prisma';

const SESSION_BOOKING_CODE = 'MESSENGER_SESSION';
const EVENT_BOOKING_CODE = 'MESSENGER_EVENT';

function getSessionRowId(psid: string): string {
  return `ms-sess:${psid}`;
}

function getEventRowId(eventKey: string): string {
  const digest = crypto.createHash('sha256').update(eventKey, 'utf8').digest('hex').slice(0, 48);
  return `ms-evt:${digest}`;
}

export const messengerSessionStore = {
  getSession(psid: string): MessengerSession {
    const store = readStore();
    return store.sessions[psid] || createEmptySession(psid);
  },

  async getSessionAsync(psid: string): Promise<MessengerSession> {
    if (process.env.DATABASE_URL) {
      try {
        const client = getPrismaClient();
        if (client) {
          const row = await client.auditLog.findUnique({
            where: { id: getSessionRowId(psid) },
          });
          if (row?.details) {
            const parsed = JSON.parse(row.details) as MessengerSession;
            if (parsed && parsed.psid === psid) {
              this.saveSession(parsed);
              return parsed;
            }
          }
        }
      } catch (err: any) {
        console.warn('[Messenger SessionStore] DB read fallback to local:', err?.message || err);
      }
    }
    return this.getSession(psid);
  },

  saveSession(session: MessengerSession): MessengerSession {
    const store = readStore();
    const updated: MessengerSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };
    store.sessions[session.psid] = updated;
    writeStore(store);
    return updated;
  },

  async saveSessionAsync(session: MessengerSession): Promise<MessengerSession> {
    const updated = this.saveSession(session);
    if (process.env.DATABASE_URL) {
      try {
        const client = getPrismaClient();
        if (client) {
          const rowId = getSessionRowId(updated.psid);
          const serialized = JSON.stringify(updated);
          await client.auditLog.upsert({
            where: { id: rowId },
            create: {
              id: rowId,
              bookingId: null,
              bookingCode: SESSION_BOOKING_CODE,
              action: 'MESSENGER_STATE',
              performedBy: updated.psid,
              details: serialized,
            },
            update: {
              details: serialized,
              timestamp: new Date(),
            },
          });
        }
      } catch (err: any) {
        console.warn('[Messenger SessionStore] DB save fallback to local:', err?.message || err);
      }
    }
    return updated;
  },

  resetSession(psid: string): MessengerSession {
    const fresh = createEmptySession(psid);
    return this.saveSession(fresh);
  },

  async resetSessionAsync(psid: string): Promise<MessengerSession> {
    const fresh = createEmptySession(psid);
    return await this.saveSessionAsync(fresh);
  },

  getProcessedEvent(eventKey: string): ProcessedEventRecord | null {
    if (!eventKey) return null;
    const store = readStore();
    return store.processedEvents[eventKey] || null;
  },

  async getProcessedEventAsync(eventKey: string): Promise<ProcessedEventRecord | null> {
    if (!eventKey) return null;
    const local = this.getProcessedEvent(eventKey);
    if (local) return local;

    if (process.env.DATABASE_URL) {
      try {
        const client = getPrismaClient();
        if (client) {
          const row = await client.auditLog.findUnique({
            where: { id: getEventRowId(eventKey) },
          });
          if (row?.details) {
            const parsed = JSON.parse(row.details) as ProcessedEventRecord;
            if (parsed?.eventKey === eventKey) {
              this.markEventProcessed(parsed);
              return parsed;
            }
          }
        }
      } catch {}
    }
    return null;
  },

  markEventProcessed(record: ProcessedEventRecord): void {
    if (!record.eventKey) return;
    const store = readStore();
    store.processedEvents[record.eventKey] = record;
    writeStore(store);
  },

  async markEventProcessedAsync(record: ProcessedEventRecord): Promise<void> {
    if (!record.eventKey) return;
    this.markEventProcessed(record);
    if (process.env.DATABASE_URL) {
      try {
        const client = getPrismaClient();
        if (client) {
          const rowId = getEventRowId(record.eventKey);
          const serialized = JSON.stringify(record);
          await client.auditLog.upsert({
            where: { id: rowId },
            create: {
              id: rowId,
              bookingId: record.bookingId || null,
              bookingCode: EVENT_BOOKING_CODE,
              action: 'MESSENGER_EVENT',
              performedBy: record.psid,
              details: serialized,
            },
            update: {
              bookingId: record.bookingId || null,
              details: serialized,
              timestamp: new Date(),
            },
          });
        }
      } catch {}
    }
  },

  acquireLock(lockKey: string): boolean {
    if (!lockKey || activeLocks.has(lockKey)) return false;
    activeLocks.add(lockKey);
    return true;
  },

  releaseLock(lockKey: string): void {
    activeLocks.delete(lockKey);
  },

  clearAllForTests(): void {
    activeLocks.clear();
    const filePath = getSessionStoreFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  },
};

