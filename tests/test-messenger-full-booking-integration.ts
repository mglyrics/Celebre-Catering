import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';

// MUST set isolated test DB directory BEFORE dynamically importing db / api
const isolatedRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-messenger-e2e-'));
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

async function runIntegrationTests() {
  const { default: app } = await import('../src/server/api');
  const { db, resolveBookingSource } = await import('../src/server/db');
  const { processMessengerEvent } = await import('../src/server/messengerBookingFlow');
  const { setMessengerTestDispatcher } = await import('../src/server/messengerClient');
  const { messengerSessionStore } = await import('../src/server/messengerSessionStore');

  console.log('================================================================');
  console.log('🧪 اختبار التكامل الكامل: Messenger Webhook ↔ نظام الحجوزات الفعلي');
  console.log(`   بيئة الاختبار المعزولة: ${isolatedRunDir}`);
  console.log('================================================================\n');

  const prodDbFile = path.resolve(process.cwd(), 'data', 'db.json');
  const prodHashBefore = sha256File(prodDbFile);

  const prevVerifyToken = process.env.META_MESSENGER_VERIFY_TOKEN;
  const prevAppSecret = process.env.META_APP_SECRET;
  const TEST_APP_SECRET = `e2e_secret_${crypto.randomBytes(12).toString('hex')}`;
  const TEST_VERIFY_TOKEN = `e2e_verify_${crypto.randomBytes(8).toString('hex')}`;
  process.env.META_APP_SECRET = TEST_APP_SECRET;
  process.env.META_MESSENGER_VERIFY_TOKEN = TEST_VERIFY_TOKEN;

  const sentReplies: { psid: string; text: string; quickReplies?: any[] }[] = [];
  setMessengerTestDispatcher((msg) => {
    sentReplies.push({ psid: msg.psid, text: msg.text, quickReplies: msg.quickReplies });
    return { sent: true, messageId: `mid.reply.${sentReplies.length}` };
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

  let msgCounter = 1;
  async function sendWebhookText(psid: string, text: string, options?: { mid?: string; payload?: string }) {
    const mid = options?.mid || `mid.e2e.${msgCounter++}`;
    const messageObj: any = { mid, text };
    if (options?.payload) {
      messageObj.quick_reply = { payload: options.payload };
    }
    const payloadStr = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'celebre_test_page_id',
          time: Date.now(),
          messaging: [
            {
              sender: { id: psid },
              recipient: { id: 'celebre_test_page_id' },
              timestamp: Date.now(),
              message: messageObj,
            },
          ],
        },
      ],
    });
    const beforeCount = sentReplies.length;
    const res = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(payloadStr, TEST_APP_SECRET),
      },
      body: payloadStr,
    });
    const bodyText = await res.text();
    const newReplies = sentReplies.slice(beforeCount);
    return { status: res.status, bodyText, replies: newReplies, mid };
  }

  const PSID = 'psid_e2e_synthetic_001';

  try {
    // -------------------------------------------------------------------------
    // Test 1: General inquiry goes to Agent (0 bot replies); Booking intent starts MessengerBookingFlow
    // -------------------------------------------------------------------------
    const generalGreet = await sendWebhookText(PSID, 'مرحبا');
    const greet = await sendWebhookText(PSID, 'بدء حجز جديد');
    assert(
      generalGreet.status === 200 &&
        generalGreet.replies.length === 0 &&
        greet.status === 200 &&
        greet.bodyText === 'EVENT_RECEIVED' &&
        greet.replies.length === 1 &&
        greet.replies[0].psid === PSID &&
        greet.replies[0].text.includes('CÉLÈBRE CATERING'),
      '1. تمرير التحية العامة للوكيل (0 ردود) وبدء الحجز عند طلب الحجز وربط المحادثة بـ PSID',
      `generalReplies=${generalGreet.replies.length}, bookingStatus=${greet.status}, bookingReplies=${greet.replies.length}`
    );

    // -------------------------------------------------------------------------
    // Test 2: Meal & quantity selection + 50-meal minimum check
    // -------------------------------------------------------------------------
    await sendWebhookText(PSID, 'ميكس بوكس', { payload: 'CATEGORY:mix_box' });
    const selectMeal1 = await sendWebhookText(PSID, 'Sale-11');
    const qty1 = await sendWebhookText(PSID, '30');
    const drink1 = await sendWebhookText(PSID, 'عصير بخيرة', { payload: 'DRINK:standard' });
    const sweet1 = await sendWebhookText(PSID, 'بدون حلوى', { payload: 'SWEET:none' });

    const blockUnderMin = await sendWebhookText(PSID, 'إتمام الطلب', { payload: 'PROCEED_CHECKOUT' });
    const bookingsWhileUnderMin = await db.getBookings();

    // Add second meal (Sale-02 x 20 with Pepsi -> reaches 50 total!)
    await sendWebhookText(PSID, 'إضافة وجبة أخرى', { payload: 'ADD_MORE_MEALS' });
    await sendWebhookText(PSID, 'Sale-02');
    await sendWebhookText(PSID, '20');
    await sendWebhookText(PSID, 'بيبسي', { payload: 'DRINK:pepsi' });
    const sweet2 = await sendWebhookText(PSID, 'بدون حلوى', { payload: 'SWEET:none' });

    assert(
      selectMeal1.replies[0].text.includes('Sale-11') &&
        qty1.replies[0].text.includes('30') &&
        drink1.replies[0].text.includes('شرقي') &&
        sweet1.replies[0].text.includes('30 وجبة') &&
        blockUnderMin.replies[0].text.includes('50 وجبة') &&
        bookingsWhileUnderMin.length === 0 &&
        sweet2.replies[0].text.includes('50 وجبة'),
      '2. اختيار وجبات (Sale-11 وSale-02) وكمياتها وتطبيق الحد الأدنى 50 وجبة',
      'تم رفض الإتمام عند 30 وجبة ثم تفعيل المتابعة عند 50 وجبة'
    );

    // -------------------------------------------------------------------------
    // Test 3: Total price calculation strictly from system data (no factoryPrice)
    // Sale-11 (39 * 30 = 1170) + Sale-02 with Pepsi ((55 + 10) * 20 = 1300) = 2470 EGP
    // -------------------------------------------------------------------------
    const expectedTotal = 30 * 39 + 20 * (55 + 10); // 2470 EGP
    const allReplyTexts = sentReplies.map((r) => r.text).join('\n');
    assert(
      sweet2.replies[0].text.includes(String(expectedTotal)) &&
        !allReplyTexts.includes('factoryPrice') &&
        !allReplyTexts.includes('سعر المصنع'),
      '3. حساب الإجمالي بدقة من بيانات النظام الرسمية ومنع تسريب أسعار المصنع',
      `expectedTotal=${expectedTotal} EGP`
    );

    // -------------------------------------------------------------------------
    // Test 4: Reject booking creation BEFORE explicit customer confirmation
    // -------------------------------------------------------------------------
    const prematureConfirm = await sendWebhookText(PSID, 'تأكيد الحجز', { payload: 'CONFIRM_BOOKING' });
    const bookingsBeforeConfirm = await db.getBookings();
    assert(
      prematureConfirm.replies[0].text.includes('لا يمكن تأكيد الحجز') &&
        bookingsBeforeConfirm.length === 0,
      '4. رفض إنشاء أي حجز قبل استكمال البيانات وعرض الملخص وموافقة العميل الصريحة'
    );

    // Complete gradual customer & delivery details (strictly explicit, no assumptions)
    await sendWebhookText(PSID, 'إتمام الطلب', { payload: 'PROCEED_CHECKOUT' });
    await sendWebhookText(PSID, 'عميل اختبار ماسنجر الأول'); // Name
    await sendWebhookText(PSID, '01000000088'); // Synthetic test phone
    await sendWebhookText(PSID, 'مؤتمر اختباري معزول'); // Event name
    await sendWebhookText(PSID, '2026-12-28'); // Explicit date
    await sendWebhookText(PSID, '15:00'); // Explicit delivery time
    await sendWebhookText(PSID, 'القاهرة', { payload: 'GOV:القاهرة' }); // Governorate
    await sendWebhookText(PSID, 'مدينة نصر - شارع اختباري معزول رقم 10'); // Address
    const summaryStep = await sendWebhookText(PSID, 'تخطي', { payload: 'SKIP_NOTES' });

    const bookingsAtSummary = await db.getBookings();
    assert(
      summaryStep.replies[0].text.includes('ملخص الحجز النهائي') &&
        summaryStep.replies[0].text.includes('2470') &&
        bookingsAtSummary.length === 0,
      '4b. عرض الملخص النهائي الدقيق وعدم إنشاء الحجز قبل الموافقة الصريحة على الملخص'
    );

    // -------------------------------------------------------------------------
    // Test 5: Create booking AFTER explicit customer confirmation
    // -------------------------------------------------------------------------
    const confirmMid = 'mid.e2e.confirm.unique.001';
    const confirmStep = await sendWebhookText(PSID, 'تأكيد الحجز', {
      mid: confirmMid,
      payload: 'CONFIRM_BOOKING',
    });
    const bookingsAfterConfirm = await db.getBookings();
    const createdBooking = bookingsAfterConfirm[0];

    assert(
      bookingsAfterConfirm.length === 1 &&
        Boolean(createdBooking?.bookingCode?.startsWith('CLB-2026-')) &&
        confirmStep.replies[0].text.includes(createdBooking.bookingCode) &&
        confirmStep.replies[0].text.includes(createdBooking.securityCode) &&
        createdBooking.totalDistributorPrice === expectedTotal &&
        createdBooking.totalMealsCount === 50,
      '5. إنشاء الحجز الفعلي بعد موافقة العميل الصريحة وإرسال رقم الحجز عبر Messenger',
      `bookingCode=${createdBooking?.bookingCode}, total=${createdBooking?.totalDistributorPrice}`
    );

    // -------------------------------------------------------------------------
    // Test 6 & Test 7: Admin Dashboard API visibility + source = Facebook Messenger
    // -------------------------------------------------------------------------
    const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin',
        password: process.env.ADMIN_PASSWORD || 'Celebre@2026',
      }),
    });
    const loginData = await loginRes.json();
    const adminBookingsRes = await fetch(`${baseUrl}/api/admin/bookings`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    const adminBookings = await adminBookingsRes.json();
    const adminMatch = Array.isArray(adminBookings)
      ? adminBookings.find((b: any) => b.id === createdBooking.id)
      : null;

    assert(
      loginRes.status === 200 &&
        adminBookingsRes.status === 200 &&
        Boolean(adminMatch) &&
        adminMatch.bookingCode === createdBooking.bookingCode &&
        adminMatch.totalDistributorPrice === expectedTotal &&
        adminMatch.items?.length === 2,
      '6. ظهور الحجز في لوحة الإدارة (/api/admin/bookings) بنفس خصائص حجوزات الموقع',
      `adminBookingCode=${adminMatch?.bookingCode}`
    );

    assert(
      createdBooking.source === 'Facebook Messenger' &&
        adminMatch?.source === 'Facebook Messenger' &&
        (adminMatch?.statusNotes || '').includes('Facebook Messenger'),
      '7. تسجيل مصدر الحجز بالقيمة Facebook Messenger في قاعدة البيانات ولوحة الإدارة',
      `source=${adminMatch?.source}`
    );

    // -------------------------------------------------------------------------
    // Test 8: Idempotency — duplicate event replay & duplicate confirm
    // -------------------------------------------------------------------------
    const replaySameMid = await sendWebhookText(PSID, 'تأكيد الحجز', {
      mid: confirmMid,
      payload: 'CONFIRM_BOOKING',
    });
    const duplicateConfirmNewMid = await sendWebhookText(PSID, 'تأكيد الحجز', {
      mid: 'mid.e2e.confirm.duplicate.002',
      payload: 'CONFIRM_BOOKING',
    });
    const bookingsAfterDuplicate = await db.getBookings();

    assert(
      replaySameMid.status === 200 &&
        replaySameMid.replies.length === 0 &&
        duplicateConfirmNewMid.status === 200 &&
        bookingsAfterDuplicate.length === 1 &&
        duplicateConfirmNewMid.replies[0].text.includes(createdBooking.bookingCode),
      '8. منع تكرار الحجز ومنع الرد المزدوج (Idempotency) عند إعادة إرسال نفس الحدث أو تكرار التأكيد',
      `replayReplies=${replaySameMid.replies.length}, bookingsCount=${bookingsAfterDuplicate.length}`
    );

    // -------------------------------------------------------------------------
    // Test 9: Database failure simulation — NO fake confirmation sent
    // -------------------------------------------------------------------------
    const PSID_FAIL = 'psid_e2e_db_fail_002';
    const failSession = messengerSessionStore.getSession(PSID_FAIL);
    failSession.step = 'AWAITING_CONFIRMATION';
    failSession.items = [
      { mealCode: 'Sale-11', quantity: 50, drinkOption: 'standard', orientalSweetOption: 'none' },
    ];
    failSession.customerName = 'عميل اختبار فشل قاعدة البيانات';
    failSession.customerPhone = '01000000099';
    failSession.eventName = 'اختبار فشل الحفظ';
    failSession.eventDate = '2026-12-29';
    failSession.deliveryTime = '16:00';
    failSession.deliveryGovernorate = 'الجيزة';
    failSession.deliveryAddress = 'عنوان اختبار فشل قاعدة البيانات';
    messengerSessionStore.saveSession(failSession);

    const dbFailResult = await processMessengerEvent(
      {
        psid: PSID_FAIL,
        eventKey: 'mid.e2e.dbfail.001',
        text: 'تأكيد الحجز',
        payload: 'CONFIRM_BOOKING',
      },
      {
        createBooking: async () => {
          throw new Error('SIMULATED_POSTGRES_CONNECTION_LOST');
        },
      }
    );
    const bookingsAfterDbFail = await db.getBookings();

    assert(
      dbFailResult.action === 'DB_ERROR' &&
        !dbFailResult.bookingCode &&
        bookingsAfterDbFail.length === 1 &&
        Boolean(dbFailResult.replySent?.text.includes('تعذر حفظ الحجز')) &&
        !dbFailResult.replySent?.text.includes('CLB-2026-'),
      '9. رفض إرسال أي تأكيد وهمي عند فشل قاعدة البيانات والحفاظ على عدم تسجيل حجز ناقص',
      `action=${dbFailResult.action}, bookingsCount=${bookingsAfterDbFail.length}`
    );

    // -------------------------------------------------------------------------
    // Test 10: Website booking source ('الموقع الإلكتروني') & historical legacy ('غير محدد')
    // -------------------------------------------------------------------------
    const webRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'عميل اختبار الموقع الإلكتروني',
        customerPhone: '01000000077',
        preferredContact: 'whatsapp',
        eventName: 'اختبار مصدر الموقع',
        eventDate: '2026-12-30',
        deliveryTime: '14:00',
        deliveryGovernorate: 'القاهرة',
        deliveryAddress: 'عنوان اختبار الموقع - المعادي',
        items: [{ mealCode: 'Sale-11', quantity: 50, drinkOption: 'standard' }],
      }),
    });
    const webJson = await webRes.json();
    const webBookingCode = webJson?.booking?.bookingCode;
    const webFetched = webBookingCode ? await db.getBookingById(webBookingCode) : null;

    // Legacy historical booking check: missing source even with statusNotes text must resolve to 'غير محدد'
    const isolatedDbFile = path.join(isolatedRunDir, 'db.json');
    const rawIsolated = JSON.parse(fs.readFileSync(isolatedDbFile, 'utf8'));
    rawIsolated.bookings.push({
      id: 'bk-legacy-historical-001',
      bookingCode: 'CLB-2026-0001',
      securityCode: '1234',
      customerName: 'حجز تاريخي قديم بدون مصدر',
      customerPhone: '01000000066',
      preferredContact: 'whatsapp',
      eventName: 'حجز تاريخي قديم',
      eventDate: '2026-01-15',
      deliveryTime: '13:00',
      deliveryGovernorate: 'القاهرة',
      deliveryAddress: 'عنوان قديم محفوظ',
      notes: '',
      items: [],
      totalMealsCount: 50,
      totalDistributorPrice: 2000,
      paidAmount: 0,
      remainingAmount: 2000,
      status: 'CONFIRMED',
      statusNotes: 'ملاحظة قديمة تحتوي على Facebook Messenger لكنها ليست عمود source',
      isTest: true,
      version: 1,
      createdAt: '2026-01-10T10:00:00.000Z',
      updatedAt: '2026-01-10T10:00:00.000Z',
    });
    fs.writeFileSync(isolatedDbFile, JSON.stringify(rawIsolated, null, 2), 'utf8');
    const legacyFetched = await db.getBookingById('CLB-2026-0001');

    assert(
      webRes.status === 201 &&
        webFetched?.source === 'الموقع الإلكتروني' &&
        resolveBookingSource({ source: undefined }) === 'غير محدد' &&
        resolveBookingSource({ source: null }) === 'غير محدد' &&
        legacyFetched?.source === 'غير محدد',
      '10. تسجيل حجوزات الموقع بـ "الموقع الإلكتروني" وتصنيف الحجوزات التاريخية بـ "غير محدد" دون فحص statusNotes',
      `webSource=${webFetched?.source}, legacySource=${legacyFetched?.source}`
    );
  } finally {
    setMessengerTestDispatcher(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevVerifyToken !== undefined) process.env.META_MESSENGER_VERIFY_TOKEN = prevVerifyToken;
    else delete process.env.META_MESSENGER_VERIFY_TOKEN;
    if (prevAppSecret !== undefined) process.env.META_APP_SECRET = prevAppSecret;
    else delete process.env.META_APP_SECRET;
  }

  // Production isolation verification
  const prodHashAfter = sha256File(prodDbFile);
  assert(
    prodHashBefore === prodHashAfter,
    '10. بقاء بيانات الإنتاج (data/db.json وCLB-2026-5131 وFO-2026-109) دون أي تغيير مطلقًا',
    `prodDbHashUnchanged=${prodHashBefore === prodHashAfter}`
  );

  // Clean up isolated temp folder
  fs.rmSync(isolatedRunDir, { recursive: true, force: true });

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية: نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');

  if (passed < total) {
    process.exit(1);
  }
  process.exit(0);
}

runIntegrationTests().catch((err) => {
  console.error('❌ خطأ في اختبار التكامل:', err);
  process.exit(1);
});
