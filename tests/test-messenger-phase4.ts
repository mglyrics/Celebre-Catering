import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';

// Isolated test directory BEFORE importing app / db
const isolatedRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-phase4-'));
process.env.CELEBRE_TEST_DB_DIR = isolatedRunDir;
delete process.env.DATABASE_URL;

function signMetaPayload(rawBody: string, secret: string): string {
  const digest = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  return `sha256=${digest}`;
}

function sha256File(filePath: string): string {
  if (!fs.existsSync(filePath)) return 'MISSING';
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

async function runPhase4Tests() {
  const { default: app } = await import('../src/server/api');
  const { db } = await import('../src/server/db');
  const {
    processMessengerEvent,
    BOOKING_STATUS_CUSTOMER_MAP,
  } = await import('../src/server/messengerBookingFlow');
  const {
    buildMessengerGraphMessagePayload,
    setMessengerHandoverTestDispatcher,
    setMessengerTestDispatcher,
  } = await import('../src/server/messengerClient');
  const { messengerSessionStore } = await import('../src/server/messengerSessionStore');

  console.log('================================================================');
  console.log('🧪 اختبار المرحلة الرابعة: ما بعد التأكيد، المتابعة التفاعلية، ومعالجة الأخطاء');
  console.log(`   بيئة الاختبار المعزولة: ${isolatedRunDir}`);
  console.log('================================================================\n');

  const prodDbFile = path.resolve(process.cwd(), 'data', 'db.json');
  const prodHashBefore = sha256File(prodDbFile);

  const prevVerifyToken = process.env.META_MESSENGER_VERIFY_TOKEN;
  const prevAppSecret = process.env.META_APP_SECRET;
  const prevTtl = process.env.MESSENGER_SESSION_TTL_MS;
  const TEST_APP_SECRET = `p4_secret_${crypto.randomBytes(12).toString('hex')}`;
  const TEST_VERIFY_TOKEN = `p4_verify_${crypto.randomBytes(8).toString('hex')}`;
  process.env.META_APP_SECRET = TEST_APP_SECRET;
  process.env.META_MESSENGER_VERIFY_TOKEN = TEST_VERIFY_TOKEN;

  const sentReplies: any[] = [];
  const handoverCalls: any[] = [];

  setMessengerTestDispatcher((msg) => {
    sentReplies.push(msg);
    return { sent: true, messageId: `mid.p4.reply.${sentReplies.length}` };
  });
  setMessengerHandoverTestDispatcher((payload) => {
    handoverCalls.push(payload);
    return { ok: true };
  });

  messengerSessionStore.clearAllForTests();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as any;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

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

  let seq = 1;
  async function sendWebhook(
    psid: string,
    opts: { text?: string; postbackPayload?: string; quickReplyPayload?: string; standby?: boolean }
  ) {
    const mid = `mid.p4.${seq++}`;
    const eventEntry: any = {
      sender: { id: psid },
      recipient: { id: 'celebre_test_page' },
      timestamp: Date.now(),
    };
    if (opts.postbackPayload) {
      eventEntry.postback = { payload: opts.postbackPayload, title: opts.text || opts.postbackPayload };
    } else {
      eventEntry.message = {
        mid,
        text: opts.text || '',
        ...(opts.quickReplyPayload ? { quick_reply: { payload: opts.quickReplyPayload } } : {}),
      };
    }

    const bodyStr = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'celebre_test_page',
          time: Date.now(),
          ...(opts.standby ? { standby: [eventEntry] } : { messaging: [eventEntry] }),
        },
      ],
    });

    const beforeCount = sentReplies.length;
    const res = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(bodyStr, TEST_APP_SECRET),
      },
      body: bodyStr,
    });
    await res.text();
    return {
      status: res.status,
      replies: sentReplies.slice(beforeCount),
    };
  }

  try {
    // 1. Full booking -> verify Phase 4 confirmation card & Meta Graph v27.0 payload constraints
    const PSID1 = 'psid_p4_main_001';
    await sendWebhook(PSID1, { postbackPayload: 'START_BOOKING' });
    await sendWebhook(PSID1, { quickReplyPayload: 'CATEGORY:mix_box', text: 'ميكس بوكس' });
    await sendWebhook(PSID1, { postbackPayload: 'SELECT_MEAL:Sale-11', text: 'اختيار الوجبة' });
    await sendWebhook(PSID1, { quickReplyPayload: 'SELECT_QTY:50', text: '50 وجبة' });
    await sendWebhook(PSID1, { quickReplyPayload: 'DRINK:standard', text: 'عصير بخيرة' });
    await sendWebhook(PSID1, { quickReplyPayload: 'SWEET:none', text: 'بدون حلوى شرقي' });
    await sendWebhook(PSID1, { postbackPayload: 'PROCEED_CHECKOUT', text: 'إتمام الطلب الآن' });
    await sendWebhook(PSID1, { text: 'أحمد اختبار المرحلة الرابعة' });
    await sendWebhook(PSID1, { text: '01000000444' });
    await sendWebhook(PSID1, { text: 'حفل تخرج اختباري' });
    await sendWebhook(PSID1, { text: '2026-12-30' });
    await sendWebhook(PSID1, { text: '14:00' });
    await sendWebhook(PSID1, { quickReplyPayload: 'GOV:القاهرة', text: 'القاهرة' });
    await sendWebhook(PSID1, { text: 'المعادي - شارع 9 اختباري' });
    await sendWebhook(PSID1, { quickReplyPayload: 'SKIP_NOTES', text: 'لا يوجد / تخطي' });

    const confirmRes = await sendWebhook(PSID1, {
      quickReplyPayload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });

    const booking = (await db.getBookings())[0];
    const confirmMsg = confirmRes.replies[0];
    const graphPayload = buildMessengerGraphMessagePayload(confirmMsg) as any;
    const btnTemplate = graphPayload?.message?.attachment?.payload;
    const btnTitles: string[] = (btnTemplate?.buttons || []).map((b: any) => b.title);

    assert(
      Boolean(booking) &&
        confirmRes.replies.length === 1 &&
        confirmMsg.text.includes('CÉLÈBRE') &&
        confirmMsg.text.includes(booking.bookingCode) &&
        confirmMsg.text.includes('50 وجبة') &&
        confirmMsg.text.includes(String(booking.totalDistributorPrice)) &&
        confirmMsg.text.includes('2026-12-30') &&
        confirmMsg.text.includes('14:00') &&
        confirmMsg.text.includes('المعادي - شارع 9 اختباري') &&
        confirmMsg.text.includes(`https://www.celebre-eg.com/track?code=${booking.bookingCode}&verify=${booking.securityCode}`) &&
        btnTemplate?.template_type === 'button' &&
        btnTemplate?.text?.length <= 640 &&
        btnTemplate?.text?.includes(booking.bookingCode) &&
        btnTemplate?.text?.includes(`https://www.celebre-eg.com/track?code=${booking.bookingCode}&verify=${booking.securityCode}`) &&
        btnTitles.length === 3 &&
        btnTitles[0] === 'متابعة الحجز' &&
        btnTitles[1] === 'بدء حجز جديد' &&
        btnTitles[2] === 'القائمة الرئيسية' &&
        btnTitles.every((t) => t.length <= 20),
      '1. رسالة تأكيد الحجز تحتوي على كافة البيانات ورابط المتابعة والـ 3 أزرار المتوافقة مع Meta v27.0',
      `code=${booking?.bookingCode}, tplLen=${btnTemplate?.text?.length}, btns=[${btnTitles.join(', ')}]`
    );

    // 2. Test clicking "متابعة الحجز" button from standby (live status check across ALL 7 real statuses!)
    const allRealStatuses = [
      'INITIAL',
      'PENDING_CONFIRMATION',
      'CONFIRMED',
      'IN_PRODUCTION',
      'READY_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
    ] as const;

    let allStatusesOk = true;
    for (const st of allRealStatuses) {
      await db.updateBooking(booking.id, { status: st }, 'اختبار المرحلة 4');
      const trackTap = await sendWebhook(PSID1, {
        standby: true,
        postbackPayload: `TRACK_BOOKING:${booking.bookingCode}`,
        text: 'متابعة الحجز',
      });
      const reply = trackTap.replies[0];
      const expectedLabel = BOOKING_STATUS_CUSTOMER_MAP[st].title;
      const serialized = JSON.stringify(reply || {});
      if (
        !reply ||
        !reply.text.includes(expectedLabel) ||
        !reply.text.includes(booking.bookingCode) ||
        serialized.includes('factoryPrice') ||
        serialized.includes('totalFactoryPrice')
      ) {
        allStatusesOk = false;
      }
    }

    assert(
      allStatusesOk && Object.keys(BOOKING_STATUS_CUSTOMER_MAP).length === 7,
      '2. متابعة الحجز تعرض الحالة الفعلية الحية للعميل لجميع الحالات الـ7 دون اختراع حالات ودون كشف أي بيانات مصنع',
      `verifiedStatuses=${allRealStatuses.length}`
    );

    // 3. Test "القائمة الرئيسية" and "بدء حجز جديد" buttons from CONFIRMED state
    const mainMenuTap = await sendWebhook(PSID1, {
      standby: true,
      postbackPayload: 'BACK_TO_CATEGORIES',
      text: 'القائمة الرئيسية',
    });
    const sessionAfterMain = messengerSessionStore.getSession(PSID1);

    // Recreate booking flow start via "بدء حجز جديد"
    const newBookingTap = await sendWebhook(PSID1, {
      postbackPayload: 'START_BOOKING',
      text: 'بدء حجز جديد',
    });
    const sessionAfterNew = messengerSessionStore.getSession(PSID1);

    assert(
      mainMenuTap.replies[0]?.text.includes('CÉLÈBRE') &&
        sessionAfterMain.step === 'BROWSING_CATEGORY' &&
        sessionAfterMain.items.length === 0 &&
        newBookingTap.replies[0]?.text.includes('CÉLÈBRE') &&
        sessionAfterNew.step === 'BROWSING_CATEGORY' &&
        sessionAfterNew.items.length === 0,
      '3. زرا "القائمة الرئيسية" و"بدء حجز جديد" يعيدان تهيئة المسار بنجاح من ما بعد التأكيد',
      `mainStep=${sessionAfterMain.step}, newStep=${sessionAfterNew.step}`
    );

    // 4. Error Case A: Invalid booking number ("رقم حجز غير صحيح")
    const PSID_ERR = 'psid_p4_errors_002';
    await sendWebhook(PSID_ERR, { postbackPayload: 'TRACK_BOOKING', text: 'متابعة الحجز' });
    const badSyntaxRes = await sendWebhook(PSID_ERR, { text: '12' });
    const notFoundRes = await sendWebhook(PSID_ERR, { text: 'CLB-2099-9999' });

    assert(
      badSyntaxRes.replies[0]?.text.includes('رقم الحجز غير صحيح') &&
        notFoundRes.replies[0]?.text.includes('رقم الحجز غير صحيح') &&
        messengerSessionStore.getSession(PSID_ERR).step === 'TRACKING_CODE',
      '4. معالجة خطأ رقم حجز غير صحيح (تنسيق غير صالح ورقم غير موجود) برسالة عربية واضحة'
    );

    // 5. Error Case B: Wrong verification code ("رمز تحقق غير صحيح") -> never leaks data, succeeds with real PIN
    await sendWebhook(PSID_ERR, { text: booking.bookingCode });
    const shortPinRes = await sendWebhook(PSID_ERR, { text: '99' });
    const wrongPinRes = await sendWebhook(PSID_ERR, { text: '0000' });
    const rightPinRes = await sendWebhook(PSID_ERR, { text: booking.securityCode });

    assert(
      shortPinRes.replies[0]?.text.includes('رمز التحقق غير صحيح') &&
        wrongPinRes.replies[0]?.text.includes('رمز التحقق غير صحيح') &&
        !wrongPinRes.replies[0]?.text.includes('01000000444') &&
        rightPinRes.replies[0]?.text.includes(booking.bookingCode) &&
        rightPinRes.replies[0]?.text.includes(BOOKING_STATUS_CUSTOMER_MAP.CANCELLED.title),
      '5. معالجة خطأ رمز التحقق الخاطئ دون كشف أي بيانات، ثم نجاح المتابعة عند إدخال الرمز الصحيح'
    );

    // 6. Error Case C: Expired booking session ("انتهاء جلسة الحجز") — TTL expiry + stale payload click
    const PSID_EXP = 'psid_p4_expired_003';
    await sendWebhook(PSID_EXP, { postbackPayload: 'START_BOOKING' });
    await sendWebhook(PSID_EXP, { quickReplyPayload: 'CATEGORY:mix_box', text: 'ميكس بوكس' });
    process.env.MESSENGER_SESSION_TTL_MS = '5';
    await new Promise((r) => setTimeout(r, 20));
    const ttlExpiredRes = await processMessengerEvent({
      psid: PSID_EXP,
      eventKey: 'mid.p4.ttl.expired.1',
      text: 'Sale-11',
    });
    if (prevTtl !== undefined) process.env.MESSENGER_SESSION_TTL_MS = prevTtl;
    else delete process.env.MESSENGER_SESSION_TTL_MS;

    const staleButtonRes = await processMessengerEvent({
      psid: 'psid_p4_stale_004',
      eventKey: 'mid.p4.stale.click.1',
      text: 'إتمام الطلب',
      payload: 'PROCEED_CHECKOUT',
    });

    assert(
      ttlExpiredRes.action === 'SESSION_EXPIRED' &&
        Boolean(ttlExpiredRes.replySent?.text.includes('انتهت صلاحية جلسة الحجز')) &&
        staleButtonRes.action === 'SESSION_EXPIRED' &&
        Boolean(staleButtonRes.replySent?.text.includes('انتهت صلاحية جلسة الحجز')),
      '6. معالجة انتهاء جلسة الحجز (انتهاء المهلة + النقر على زر قديم) وإتاحة البدء من جديد'
    );

    // 7. Error Case D: Temporary DB/System error ("تعذر تنفيذ الطلب مؤقتًا") across meals/tracking/create
    const mealsFailRes = await processMessengerEvent(
      {
        psid: 'psid_p4_syserr_meals',
        eventKey: 'mid.p4.syserr.1',
        text: 'ميكس بوكس',
        payload: 'CATEGORY:mix_box',
      },
      {
        getMeals: async () => {
          throw new Error('SIMULATED_DB_TIMEOUT');
        },
      }
    );

    const trackFailRes = await processMessengerEvent(
      {
        psid: 'psid_p4_syserr_track',
        eventKey: 'mid.p4.syserr.2',
        text: 'متابعة الحجز',
        payload: `TRACK_BOOKING:${booking.bookingCode}`,
      },
      {
        trackBooking: async () => {
          throw new Error('SIMULATED_TRACK_DB_OUTAGE');
        },
      }
    );

    assert(
      mealsFailRes.action === 'DB_ERROR' &&
        Boolean(mealsFailRes.replySent?.text.includes('تعذر تنفيذ الطلب مؤقتًا')) &&
        trackFailRes.action === 'DB_ERROR' &&
        Boolean(trackFailRes.replySent?.text.includes('تعذر تنفيذ الطلب مؤقتًا')),
      '7. معالجة تعذر تنفيذ الطلب مؤقتًا عند تعطل جلب القائمة أو متابعة الحجز دون انهيار'
    );
  } finally {
    setMessengerTestDispatcher(null);
    setMessengerHandoverTestDispatcher(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevVerifyToken !== undefined) process.env.META_MESSENGER_VERIFY_TOKEN = prevVerifyToken;
    else delete process.env.META_MESSENGER_VERIFY_TOKEN;
    if (prevAppSecret !== undefined) process.env.META_APP_SECRET = prevAppSecret;
    else delete process.env.META_APP_SECRET;
    if (prevTtl !== undefined) process.env.MESSENGER_SESSION_TTL_MS = prevTtl;
    else delete process.env.MESSENGER_SESSION_TTL_MS;
  }

  const prodHashAfter = sha256File(prodDbFile);
  assert(
    prodHashBefore === prodHashAfter,
    '8. بقاء بيانات الإنتاج (data/db.json) دون أي تعديل مطلقًا',
    `prodDbHashMatch=${prodHashBefore === prodHashAfter}`
  );

  fs.rmSync(isolatedRunDir, { recursive: true, force: true });

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية (المرحلة الرابعة): نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');

  if (passed < total) process.exit(1);
  process.exit(0);
}

runPhase4Tests().catch((err) => {
  console.error('❌ خطأ في اختبار المرحلة الرابعة:', err);
  process.exit(1);
});
