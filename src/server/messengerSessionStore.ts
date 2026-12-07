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

export interface MessengerSession {
  psid: string;
  draftId: string;
  step: MessengerConversationStep;
  selectedCategory?: 'mix_box' | 'sandwich_box';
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

export function createEmptySession(psid: string): MessengerSession {
  return {
    psid,
    draftId: `draft-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    step: 'IDLE',
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

export const messengerSessionStore = {
  getSession(psid: string): MessengerSession {
    const store = readStore();
    return store.sessions[psid] || createEmptySession(psid);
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

  resetSession(psid: string): MessengerSession {
    const fresh = createEmptySession(psid);
    return this.saveSession(fresh);
  },

  getProcessedEvent(eventKey: string): ProcessedEventRecord | null {
    if (!eventKey) return null;
    const store = readStore();
    return store.processedEvents[eventKey] || null;
  },

  markEventProcessed(record: ProcessedEventRecord): void {
    if (!record.eventKey) return;
    const store = readStore();
    store.processedEvents[record.eventKey] = record;
    writeStore(store);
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
