import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const isolatedRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-phase6-serverless-'));
process.env.CELEBRE_TEST_DB_DIR = isolatedRunDir;
delete process.env.DATABASE_URL;

interface AuditLogRow {
  id: string;
  bookingId: string | null;
  bookingCode: string;
  action: string;
  performedBy: string;
  details: string;
  timestamp: Date;
}

function createSimulatedPostgresAuditStore() {
  const rows = new Map<string, AuditLogRow>();

  const client = {
    auditLog: {
      async findUnique({ where }: { where: { id: string } }) {
        const found = rows.get(where.id);
        return found ? { ...found } : null;
      },
      async create({ data }: { data: any }) {
        if (rows.has(data.id)) {
          const err: any = new Error(
            `Unique constraint failed on the fields: (\`id\`) for row ${data.id}`
          );
          err.code = 'P2002';
          throw err;
        }
        const row: AuditLogRow = {
          id: data.id,
          bookingId: data.bookingId ?? null,
          bookingCode: data.bookingCode,
          action: data.action,
          performedBy: data.performedBy,
          details: data.details,
          timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
        };
        rows.set(row.id, row);
        return { ...row };
      },
      async upsert({ where, create, update }: { where: { id: string }; create: any; update: any }) {
        const existing = rows.get(where.id);
        if (!existing) {
          return client.auditLog.create({ data: create });
        }
        const updated: AuditLogRow = {
          ...existing,
          bookingId: update.bookingId !== undefined ? update.bookingId : existing.bookingId,
          action: update.action !== undefined ? update.action : existing.action,
          details: update.details !== undefined ? update.details : existing.details,
          timestamp: update.timestamp ? new Date(update.timestamp) : new Date(),
        };
        rows.set(where.id, updated);
        return { ...updated };
      },
      async deleteMany({ where }: { where: any }) {
        let count = 0;
        for (const [key, row] of rows.entries()) {
          if (where.id && row.id !== where.id) continue;
          if (where.performedBy && row.performedBy !== where.performedBy) continue;
          if (where.action && row.action !== where.action) continue;
          if (where.details && row.details !== where.details) continue;
          rows.delete(key);
          count++;
        }
        return { count };
      },
    },
  };

  return { rows, client };
}

function sha256File(filePath: string): string {
  if (!fs.existsSync(filePath)) return 'MISSING';
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

async function runPhase6ServerlessTests() {
  const { db } = await import('../src/server/db');
  const { processMessengerEvent } = await import('../src/server/messengerBookingFlow');
  const {
    setMessengerHandoverTestDispatcher,
    setMessengerTestDispatcher,
  } = await import('../src/server/messengerClient');
  const { messengerSessionStore } = await import('../src/server/messengerSessionStore');

  console.log('================================================================');
  console.log('🧪 المرحلة السادسة: اختبار جلسات PostgreSQL وبيئة Serverless ومنع التكرار');
  console.log(`   بيئة الاختبار المعزولة: ${isolatedRunDir}`);
  console.log('================================================================\n');

  const prodDbFile = path.resolve(process.cwd(), 'data', 'db.json');
  const prodHashBefore = sha256File(prodDbFile);

  let passed = 0;
  let total = 0;
  function assert(condition: boolean, label: string, detail?: string) {
    total++;
    if (condition) {
      console.log(`✅ [نجح]: ${label}`);
      if (detail) console.log(`   ℹ️ ${detail}`);
      passed++;
    } else {
      console.error(`❌ [فشل]: ${label}`);
      if (detail) console.error(`   ⚠️ ${detail}`);
      process.exitCode = 1;
    }
  }

  const pgStore = createSimulatedPostgresAuditStore();
  messengerSessionStore.setPrismaClientForTests(pgStore.client);
  messengerSessionStore.clearAllForTests();

  const outboundLog: any[] = [];
  let forceSendThrow = false;
  setMessengerTestDispatcher((msg) => {
    if (forceSendThrow) {
      throw new Error('SIMULATED_NETWORK_DISCONNECT');
    }
    outboundLog.push(msg);
    return { sent: true, messageId: `mid.p6.out.${outboundLog.length}` };
  });
  setMessengerHandoverTestDispatcher(() => ({ ok: true }));

  try {
    const PSID = 'psid_p6_serverless_user';

    // 1. Instance A starts conversation and adds 50 meals, saving into PostgreSQL audit_logs
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.p6.1', payload: 'START_BOOKING', text: 'بدء حجز جديد' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.p6.2', payload: 'SELECT_MEAL:Sale-11', text: 'Sale-11' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.p6.3', payload: 'SELECT_QTY:50', text: '50' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.p6.4', payload: 'DRINK:standard', text: 'عصير بخيرة' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.p6.5', payload: 'SWEET:none', text: 'بدون حلوى شرقي' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.p6.6', payload: 'PROCEED_CHECKOUT', text: 'إتمام الطلب' });

    const sessRowBeforeColdStart = pgStore.rows.get(`ms-sess:${PSID}`);
    const parsedBeforeColdStart = sessRowBeforeColdStart ? JSON.parse(sessRowBeforeColdStart.details) : null;

    // 2. Simulate Vercel Cold Start on Instance B: completely wipe /tmp local cache & corrupt/stale local store
    messengerSessionStore.clearAllForTests();
    // Write deliberately stale IDLE state to /tmp to ensure authoritative PostgreSQL overrides stale /tmp
    messengerSessionStore.saveSession({
      psid: PSID,
      draftId: 'stale-local-draft',
      step: 'IDLE',
      items: [],
      updatedAt: new Date().toISOString(),
    });

    const recoveredSession = await messengerSessionStore.getSessionAsync(PSID);
    assert(
      messengerSessionStore.isDatabasePersistenceEnabled() &&
        Boolean(sessRowBeforeColdStart) &&
        parsedBeforeColdStart?.step === 'COLLECT_NAME' &&
        (parsedBeforeColdStart?.stateVersion || 0) >= 6 &&
        recoveredSession.step === 'COLLECT_NAME' &&
        recoveredSession.items.length === 1 &&
        recoveredSession.items[0].quantity === 50 &&
        recoveredSession.draftId === parsedBeforeColdStart.draftId,
      'P6-01: حفظ الجلسة في PostgreSQL واستعادتها عبر Cold Start مع تجاهل الكاش المحلي القديم (/tmp)',
      `step=${recoveredSession.step}, stateVersion=${recoveredSession.stateVersion}`
    );

    // 3. Cross-instance atomic deduplication claim (P2002) using (PSID, EventKey)
    const [claim1, claim2] = await Promise.all([
      messengerSessionStore.tryAcquireEventClaimAsync(PSID, 'mid:concurrent_dup_1'),
      messengerSessionStore.tryAcquireEventClaimAsync(PSID, 'mid:concurrent_dup_1'),
    ]);
    const sameMidAnotherPsid = await messengerSessionStore.tryAcquireEventClaimAsync(
      'psid_p6_other_user',
      'mid:concurrent_dup_1'
    );
    assert(
      [claim1.acquired, claim2.acquired].filter(Boolean).length === 1 &&
        claim1.backend === 'postgresql' &&
        sameMidAnotherPsid.acquired === true,
      'P6-02: منع تكرار معالجة الرسالة ذرياً عبر PostgreSQL (P2002) باستخدام PSID + Message ID'
    );

    // 4. Cross-instance distributed Per-PSID lock ordering & expired worker lock recovery
    const lockA = await messengerSessionStore.acquirePsidLockAsync(PSID, { ttlMs: 5000, waitTimeoutMs: 2000 });
    let lockBAcquiredAt = 0;
    const lockBPromise = messengerSessionStore
      .acquirePsidLockAsync(PSID, { ttlMs: 5000, waitTimeoutMs: 2000 })
      .then((handle) => {
        lockBAcquiredAt = Date.now();
        return handle;
      });
    await new Promise((r) => setTimeout(r, 80));
    const releasedBeforeB = lockBAcquiredAt === 0;
    await messengerSessionStore.releasePsidLockAsync(lockA);
    const lockB = await lockBPromise;
    await messengerSessionStore.releasePsidLockAsync(lockB);

    // Also test expired lock takeover (simulate crashed Lambda that left expired ms-lock row)
    await pgStore.client.auditLog.create({
      data: {
        id: `ms-lock:${PSID}`,
        bookingId: null,
        bookingCode: 'MESSENGER_LOCK',
        action: 'PSID_LOCK',
        performedBy: 'crashed-worker-token',
        details: JSON.stringify({ psid: PSID, expiresAtMs: Date.now() - 5000 }),
      },
    });
    const takeoverLock = await messengerSessionStore.acquirePsidLockAsync(PSID, {
      ttlMs: 5000,
      waitTimeoutMs: 500,
    });
    await messengerSessionStore.releasePsidLockAsync(takeoverLock);

    assert(
      lockA.acquired &&
        lockA.backend === 'postgresql' &&
        releasedBeforeB &&
        lockB.acquired &&
        takeoverLock.acquired,
      'P6-03: قفل PostgreSQL الموزّع لكل PSID يحافظ على ترتيب الرسائل المتتابعة ويتعافى من الأقفال المنتهية'
    );

    // 5. Complete checkout across cold starts + simulate DB failure on confirmation & clean retry
    const stepsAfterColdStart = [
      { key: 'mid.p6.7', text: 'كريم اختبار المرحلة السادسة' },
      { key: 'mid.p6.8', text: '01099001122' },
      { key: 'mid.p6.9', payload: 'EVENT:مؤتمر', text: 'مؤتمر' },
      { key: 'mid.p6.10', text: '2026-12-30' },
      { key: 'mid.p6.11', text: '14:00' },
      { key: 'mid.p6.12', payload: 'GOV:القاهرة', text: 'القاهرة' },
      { key: 'mid.p6.13', text: 'مدينة نصر - شارع عباس العقاد' },
      { key: 'mid.p6.14', payload: 'SKIP_NOTES', text: 'تخطي' },
    ];
    for (const s of stepsAfterColdStart) {
      // Wipe /tmp before EACH step to prove 0 dependence on ephemeral Lambda memory/disk!
      messengerSessionStore.clearAllForTests();
      await processMessengerEvent({
        psid: PSID,
        eventKey: s.key,
        payload: s.payload,
        text: s.text,
      });
    }

    const summarySess = await messengerSessionStore.getSessionAsync(PSID);
    assert(
      summarySess.step === 'AWAITING_CONFIRMATION',
      'P6-04: إكمال جمع بيانات العميل حتى الملخص النهائي عبر 8 خطوات مع مسح الكاش المحلي في كل خطوة'
    );

    // 5a. Simulate transient DB error during final booking write -> claim released so retry works!
    const confirmKey = 'mid:confirm_retry_key';
    const dbDownConfirm = await processMessengerEvent(
      { psid: PSID, eventKey: confirmKey, payload: 'CONFIRM_BOOKING', text: 'تأكيد الحجز' },
      {
        createBooking: async () => {
          throw new Error('POSTGRES_CONNECTION_LOST');
        },
      }
    );
    const bookingsAfterDbError = await db.getBookings();

    // 5b. Retry exact same confirm webhook event after DB reconnects -> MUST create exactly 1 booking!
    const retryConfirm = await processMessengerEvent({
      psid: PSID,
      eventKey: confirmKey,
      payload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });

    // 5c. Replay exact same webhook `confirmKey` AND send rapid duplicate `CONFIRM_BOOKING` with new mid
    messengerSessionStore.clearAllForTests();
    const webhookReplay = await processMessengerEvent({
      psid: PSID,
      eventKey: confirmKey,
      payload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });
    const doubleClickConfirm = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid:confirm_double_tap',
      payload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });

    const bookingsAfterConfirm = await db.getBookings();
    const matchingBookings = bookingsAfterConfirm.filter((b) => b.customerPhone === '01099001122');

    assert(
      dbDownConfirm.action === 'DB_ERROR' &&
        bookingsAfterDbError.length === 0 &&
        retryConfirm.action === 'BOOKING_CREATED' &&
        Boolean(retryConfirm.bookingCode) &&
        webhookReplay.action === 'DUPLICATE_PREVENTED' &&
        webhookReplay.replySent === null &&
        doubleClickConfirm.action === 'DUPLICATE_PREVENTED' &&
        matchingBookings.length === 1 &&
        matchingBookings[0].source === 'Facebook Messenger',
      'P6-05: صمود الحجز عند انقطاع القاعدة، إعادة إرسال Webhook بدون تكرار، وتسجيل حجز واحد فقط في db',
      `bookingCode=${retryConfirm.bookingCode}, count=${matchingBookings.length}`
    );

    // 6. Simulate connection interruption while sending outbound Messenger message -> zero crash + event recorded safely
    forceSendThrow = true;
    const disconnectResult = await processMessengerEvent({
      psid: 'psid_p6_disconnect',
      eventKey: 'mid.p6.disconnect.1',
      payload: 'START_BOOKING',
      text: 'بدء حجز جديد',
    });
    forceSendThrow = false;
    assert(
      disconnectResult.handled === true &&
        disconnectResult.deliveryFailed === true &&
        Boolean(pgStore.rows.get('ms-sess:psid_p6_disconnect')),
      'P6-06: التعامل الآمن مع انقطاع اتصال الإرسال نحو Meta مع حفظ حالة الجلسة في PostgreSQL'
    );
  } finally {
    messengerSessionStore.setPrismaClientForTests(undefined);
    messengerSessionStore.clearAllForTests();
    setMessengerTestDispatcher(null);
    setMessengerHandoverTestDispatcher(null);
    fs.rmSync(isolatedRunDir, { recursive: true, force: true });
  }

  const prodHashAfter = sha256File(prodDbFile);
  assert(
    prodHashBefore === prodHashAfter,
    'P6-07: بقاء قاعدة بيانات الإنتاج data/db.json متطابقة 100% دون أي تعديل (SHA-256)',
    `hash=${prodHashAfter}`
  );

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية (المرحلة السادسة): نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');
  if (passed < total) process.exit(1);
}

runPhase6ServerlessTests().catch((err) => {
  console.error('❌ خطأ في اختبار المرحلة السادسة:', err);
  process.exit(1);
});
