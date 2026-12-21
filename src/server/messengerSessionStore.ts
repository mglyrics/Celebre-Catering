import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { getPrismaClient } from '../lib/prisma';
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
  | 'CONFIRMED'
  | 'TRACKING_CODE'
  | 'TRACKING_VERIFY';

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
  stateVersion?: number;
  threadOwner?: MessengerThreadOwner;
  selectedCategory?: 'standard' | 'mix_box' | 'sandwich_box' | string;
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
  confirmedTotalMealsCount?: number;
  confirmedTotalDistributorPrice?: number;
  confirmedEventDate?: string;
  confirmedDeliveryTime?: string;
  confirmedDeliveryAddress?: string;
  trackingBookingCode?: string;
  updatedAt: string;
}

export const DEFAULT_MESSENGER_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_PSID_LOCK_TTL_MS = 15 * 1000;
const DEFAULT_PSID_LOCK_WAIT_MS = 8 * 1000;
const STALE_EVENT_CLAIM_MS = 60 * 1000;

export function getMessengerSessionTtlMs(): number {
  const raw = Number(process.env.MESSENGER_SESSION_TTL_MS);
  if (Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  return DEFAULT_MESSENGER_SESSION_TTL_MS;
}

export function isSessionExpired(session: MessengerSession, nowMs = Date.now()): boolean {
  if (!session || session.step === 'IDLE' || session.step === 'CONFIRMED') {
    return false;
  }
  const updatedMs = Date.parse(session.updatedAt || '');
  if (!Number.isFinite(updatedMs)) {
    return false;
  }
  return nowMs - updatedMs > getMessengerSessionTtlMs();
}

export interface ProcessedEventRecord {
  eventKey: string;
  psid: string;
  status?: 'IN_PROGRESS' | 'PROCESSED';
  bookingId?: string;
  bookingCode?: string;
  securityCode?: string;
  totalDistributorPrice?: number;
  processedAt: string;
}

export interface EventClaimResult {
  acquired: boolean;
  existing?: ProcessedEventRecord | null;
  backend: 'postgresql' | 'local';
}

export interface PsidLockHandle {
  acquired: boolean;
  psid: string;
  token: string;
  backend: 'postgresql' | 'local';
}

export interface MinimalSessionPrismaClient {
  auditLog: {
    findUnique: (args: { where: { id: string } }) => Promise<any>;
    create: (args: { data: any }) => Promise<any>;
    upsert: (args: { where: { id: string }; create: any; update: any }) => Promise<any>;
    deleteMany: (args: { where: any }) => Promise<any>;
  };
}

interface SessionStoreSchema {
  sessions: Record<string, MessengerSession>;
  processedEvents: Record<string, ProcessedEventRecord>;
}

let testPrismaClientOverride: MinimalSessionPrismaClient | null | undefined = undefined;

function getActivePrismaClient(): MinimalSessionPrismaClient | null {
  if (testPrismaClientOverride !== undefined) {
    return testPrismaClientOverride;
  }
  if (!process.env.DATABASE_URL) {
    return null;
  }
  return getPrismaClient() as unknown as MinimalSessionPrismaClient | null;
}

function getSessionStoreFilePath(): string {
  const baseDir = process.env.CELEBRE_TEST_DB_DIR
    ? path.resolve(process.env.CELEBRE_TEST_DB_DIR)
    : os.tmpdir();
  return path.join(baseDir, 'celebre-messenger-sessions.json');
}

// Local in-process lock fallback (used ONLY when PostgreSQL is unavailable)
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

export function resolveSessionThreadOwner(
  session: Pick<MessengerSession, 'step' | 'threadOwner'>
): MessengerThreadOwner {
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
    stateVersion: 1,
    threadOwner: 'AGENT',
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

const SESSION_BOOKING_CODE = 'MESSENGER_SESSION';
const EVENT_BOOKING_CODE = 'MESSENGER_EVENT';
const LOCK_BOOKING_CODE = 'MESSENGER_LOCK';

function getSessionRowId(psid: string): string {
  return `ms-sess:${psid}`;
}

function getLockRowId(psid: string): string {
  return `ms-lock:${psid}`;
}

function buildCompositeEventKey(psid: string, eventKey: string): string {
  const cleanKey = (eventKey || '').trim();
  const cleanPsid = (psid || '').trim();
  if (!cleanPsid) return cleanKey;
  return `${cleanPsid}::${cleanKey}`;
}

function getEventRowId(psid: string, eventKey: string): string {
  const composite = buildCompositeEventKey(psid, eventKey);
  const digest = crypto.createHash('sha256').update(composite, 'utf8').digest('hex').slice(0, 48);
  return `ms-evt:${digest}`;
}

function isUniqueConstraintError(err: any): boolean {
  if (!err) return false;
  if (err.code === 'P2002') return true;
  const msg = String(err.message || '').toLowerCase();
  return msg.includes('unique constraint') || msg.includes('duplicate key');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isClaimCurrentlyBlocking(record: ProcessedEventRecord | null, nowMs = Date.now()): boolean {
  if (!record) return false;
  if (record.status !== 'IN_PROGRESS') {
    return true;
  }
  const claimedMs = Date.parse(record.processedAt || '');
  if (!Number.isFinite(claimedMs)) {
    return true;
  }
  return nowMs - claimedMs < STALE_EVENT_CLAIM_MS;
}

export const messengerSessionStore = {
  setPrismaClientForTests(client: MinimalSessionPrismaClient | null | undefined): void {
    testPrismaClientOverride = client;
  },

  isDatabasePersistenceEnabled(): boolean {
    return Boolean(getActivePrismaClient());
  },

  getSession(psid: string): MessengerSession {
    const store = readStore();
    return store.sessions[psid] || createEmptySession(psid);
  },

  async getSessionAsync(psid: string): Promise<MessengerSession> {
    const client = getActivePrismaClient();
    if (client) {
      try {
        const row = await client.auditLog.findUnique({
          where: { id: getSessionRowId(psid) },
        });
        if (row?.details) {
          const parsed = JSON.parse(row.details) as MessengerSession;
          if (parsed && parsed.psid === psid) {
            this.saveSession(parsed, { preserveUpdatedAt: true, preserveStateVersion: true });
            return parsed;
          }
        }
        // DB succeeded with no existing session row: authoritative empty session (ignore stale /tmp)
        const fresh = createEmptySession(psid);
        this.saveSession(fresh, { preserveUpdatedAt: true, preserveStateVersion: true });
        return fresh;
      } catch (err: any) {
        console.warn('[Messenger SessionStore] DB read fallback to local:', err?.message || err);
      }
    }
    return this.getSession(psid);
  },

  saveSession(
    session: MessengerSession,
    options?: { preserveUpdatedAt?: boolean; preserveStateVersion?: boolean }
  ): MessengerSession {
    const store = readStore();
    const prevVersion =
      typeof session.stateVersion === 'number' && session.stateVersion >= 1
        ? session.stateVersion
        : 0;
    const nextVersion = options?.preserveStateVersion
      ? prevVersion || 1
      : prevVersion + 1;
    const updated: MessengerSession = {
      ...session,
      stateVersion: nextVersion,
      updatedAt:
        options?.preserveUpdatedAt && session.updatedAt
          ? session.updatedAt
          : new Date().toISOString(),
    };
    store.sessions[session.psid] = updated;
    writeStore(store);
    return updated;
  },

  async saveSessionAsync(
    session: MessengerSession,
    options?: { preserveUpdatedAt?: boolean; preserveStateVersion?: boolean }
  ): Promise<MessengerSession> {
    const updated = this.saveSession(session, options);
    const client = getActivePrismaClient();
    if (client) {
      try {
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
      } catch (err: any) {
        console.warn('[Messenger SessionStore] DB save fallback to local:', err?.message || err);
      }
    }
    return updated;
  },

  resetSession(psid: string): MessengerSession {
    const fresh = createEmptySession(psid);
    return this.saveSession(fresh, { preserveStateVersion: true });
  },

  async resetSessionAsync(psid: string): Promise<MessengerSession> {
    const fresh = createEmptySession(psid);
    return await this.saveSessionAsync(fresh, { preserveStateVersion: true });
  },

  getProcessedEvent(eventKey: string, psid = ''): ProcessedEventRecord | null {
    if (!eventKey) return null;
    const store = readStore();
    const composite = buildCompositeEventKey(psid, eventKey);
    return store.processedEvents[composite] || store.processedEvents[eventKey] || null;
  },

  async getProcessedEventAsync(eventKey: string, psid = ''): Promise<ProcessedEventRecord | null> {
    if (!eventKey) return null;
    const client = getActivePrismaClient();
    if (client) {
      try {
        const row = await client.auditLog.findUnique({
          where: { id: getEventRowId(psid, eventKey) },
        });
        if (row?.details) {
          const parsed = JSON.parse(row.details) as ProcessedEventRecord;
          if (parsed?.eventKey === eventKey && isClaimCurrentlyBlocking(parsed)) {
            this.markEventProcessed(parsed);
            return parsed;
          }
        }
        return null;
      } catch (err: any) {
        console.warn('[Messenger SessionStore] Event DB lookup fallback:', err?.message || err);
      }
    }

    const local = this.getProcessedEvent(eventKey, psid);
    return isClaimCurrentlyBlocking(local) ? local : null;
  },

  markEventProcessed(record: ProcessedEventRecord): void {
    if (!record.eventKey) return;
    const normalized: ProcessedEventRecord = {
      ...record,
      status: record.status || 'PROCESSED',
    };
    const store = readStore();
    const composite = buildCompositeEventKey(normalized.psid, normalized.eventKey);
    store.processedEvents[composite] = normalized;
    writeStore(store);
  },

  async markEventProcessedAsync(record: ProcessedEventRecord): Promise<void> {
    if (!record.eventKey) return;
    const normalized: ProcessedEventRecord = {
      ...record,
      status: record.status || 'PROCESSED',
    };
    this.markEventProcessed(normalized);
    const client = getActivePrismaClient();
    if (client) {
      try {
        const rowId = getEventRowId(normalized.psid, normalized.eventKey);
        const serialized = JSON.stringify(normalized);
        await client.auditLog.upsert({
          where: { id: rowId },
          create: {
            id: rowId,
            bookingId: normalized.bookingId || null,
            bookingCode: EVENT_BOOKING_CODE,
            action: normalized.status === 'IN_PROGRESS' ? 'MESSENGER_EVENT_CLAIM' : 'MESSENGER_EVENT',
            performedBy: normalized.psid,
            details: serialized,
          },
          update: {
            bookingId: normalized.bookingId || null,
            action: normalized.status === 'IN_PROGRESS' ? 'MESSENGER_EVENT_CLAIM' : 'MESSENGER_EVENT',
            details: serialized,
            timestamp: new Date(),
          },
        });
      } catch (err: any) {
        console.warn('[Messenger SessionStore] Event DB save warning:', err?.message || err);
      }
    }
  },

  /**
   * Atomically claims `(psid, eventKey)` across Serverless instances using PostgreSQL PK uniqueness (`P2002`).
   * Guarantees that simultaneous duplicate webhooks for the same Message ID / event cannot both execute.
   */
  async tryAcquireEventClaimAsync(psid: string, eventKey: string): Promise<EventClaimResult> {
    if (!eventKey) {
      return { acquired: true, backend: getActivePrismaClient() ? 'postgresql' : 'local' };
    }

    const claimRecord: ProcessedEventRecord = {
      eventKey,
      psid,
      status: 'IN_PROGRESS',
      processedAt: new Date().toISOString(),
    };

    const client = getActivePrismaClient();
    if (client) {
      const rowId = getEventRowId(psid, eventKey);
      const serialized = JSON.stringify(claimRecord);
      try {
        await client.auditLog.create({
          data: {
            id: rowId,
            bookingId: null,
            bookingCode: EVENT_BOOKING_CODE,
            action: 'MESSENGER_EVENT_CLAIM',
            performedBy: psid,
            details: serialized,
          },
        });
        this.markEventProcessed(claimRecord);
        return { acquired: true, backend: 'postgresql' };
      } catch (err: any) {
        if (isUniqueConstraintError(err)) {
          try {
            const existingRow = await client.auditLog.findUnique({ where: { id: rowId } });
            const existing = existingRow?.details
              ? (JSON.parse(existingRow.details) as ProcessedEventRecord)
              : null;

            // Recover stale abandoned IN_PROGRESS claims only after STALE_EVENT_CLAIM_MS
            if (existing && !isClaimCurrentlyBlocking(existing)) {
              await client.auditLog.deleteMany({
                where: {
                  id: rowId,
                  action: 'MESSENGER_EVENT_CLAIM',
                  details: existingRow.details,
                },
              });
              try {
                await client.auditLog.create({
                  data: {
                    id: rowId,
                    bookingId: null,
                    bookingCode: EVENT_BOOKING_CODE,
                    action: 'MESSENGER_EVENT_CLAIM',
                    performedBy: psid,
                    details: serialized,
                  },
                });
                this.markEventProcessed(claimRecord);
                return { acquired: true, backend: 'postgresql' };
              } catch (retryErr: any) {
                if (isUniqueConstraintError(retryErr)) {
                  return { acquired: false, existing, backend: 'postgresql' };
                }
              }
            }

            return { acquired: false, existing, backend: 'postgresql' };
          } catch {
            return { acquired: false, existing: null, backend: 'postgresql' };
          }
        }
        console.warn('[Messenger SessionStore] Atomic event claim DB error, falling back to local:', err?.message || err);
      }
    }

    // Local atomic fallback
    const localExisting = this.getProcessedEvent(eventKey, psid);
    if (localExisting && isClaimCurrentlyBlocking(localExisting)) {
      return { acquired: false, existing: localExisting, backend: 'local' };
    }
    this.markEventProcessed(claimRecord);
    return { acquired: true, backend: 'local' };
  },

  /**
   * Releases an incomplete `IN_PROGRESS` claim if booking/DB temporarily errored before finalization.
   * Never deletes a completed `PROCESSED` event record.
   */
  async releaseEventClaimAsync(psid: string, eventKey: string): Promise<void> {
    if (!eventKey) return;
    const store = readStore();
    const composite = buildCompositeEventKey(psid, eventKey);
    if (store.processedEvents[composite]?.status === 'IN_PROGRESS') {
      delete store.processedEvents[composite];
      writeStore(store);
    }

    const client = getActivePrismaClient();
    if (client) {
      try {
        await client.auditLog.deleteMany({
          where: {
            id: getEventRowId(psid, eventKey),
            action: 'MESSENGER_EVENT_CLAIM',
          },
        });
      } catch {}
    }
  },

  /**
   * Acquires a distributed per-PSID mutex in PostgreSQL `audit_logs` (`ms-lock:${psid}`)
   * so sequential messages from the same customer are strictly ordered even across multiple Serverless instances.
   */
  async acquirePsidLockAsync(
    psid: string,
    options?: { ttlMs?: number; waitTimeoutMs?: number }
  ): Promise<PsidLockHandle> {
    const token = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const ttlMs = options?.ttlMs ?? DEFAULT_PSID_LOCK_TTL_MS;
    const waitTimeoutMs = options?.waitTimeoutMs ?? DEFAULT_PSID_LOCK_WAIT_MS;
    const deadline = Date.now() + waitTimeoutMs;
    const client = getActivePrismaClient();

    if (client) {
      const lockRowId = getLockRowId(psid);
      while (true) {
        const now = Date.now();
        try {
          await client.auditLog.create({
            data: {
              id: lockRowId,
              bookingId: null,
              bookingCode: LOCK_BOOKING_CODE,
              action: 'PSID_LOCK',
              performedBy: token,
              details: JSON.stringify({
                psid,
                token,
                expiresAtMs: now + ttlMs,
              }),
            },
          });
          return { acquired: true, psid, token, backend: 'postgresql' };
        } catch (err: any) {
          if (!isUniqueConstraintError(err)) {
            console.warn('[Messenger SessionStore] Distributed lock DB error, using local fallback:', err?.message || err);
            break;
          }

          // Check if current holder lock has expired (e.g., crashed Serverless worker)
          try {
            const existingLock = await client.auditLog.findUnique({ where: { id: lockRowId } });
            if (existingLock?.details) {
              const parsed = JSON.parse(existingLock.details) as { expiresAtMs?: number };
              if (typeof parsed?.expiresAtMs === 'number' && parsed.expiresAtMs < Date.now()) {
                await client.auditLog.deleteMany({
                  where: {
                    id: lockRowId,
                    performedBy: existingLock.performedBy,
                  },
                });
                continue;
              }
            }
          } catch {}

          if (Date.now() >= deadline) {
            return { acquired: false, psid, token, backend: 'postgresql' };
          }
          await sleep(35 + Math.floor(Math.random() * 35));
        }
      }
    }

    // Local in-memory mutex fallback when PostgreSQL is unavailable
    const localKey = `psid-lock:${psid}`;
    while (activeLocks.has(localKey)) {
      if (Date.now() >= deadline) {
        return { acquired: false, psid, token, backend: 'local' };
      }
      await sleep(15);
    }
    activeLocks.add(localKey);
    return { acquired: true, psid, token, backend: 'local' };
  },

  async releasePsidLockAsync(handle: PsidLockHandle): Promise<void> {
    if (!handle?.acquired) return;
    if (handle.backend === 'postgresql') {
      const client = getActivePrismaClient();
      if (client) {
        try {
          await client.auditLog.deleteMany({
            where: {
              id: getLockRowId(handle.psid),
              performedBy: handle.token,
            },
          });
        } catch {}
      }
    }
    activeLocks.delete(`psid-lock:${handle.psid}`);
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
