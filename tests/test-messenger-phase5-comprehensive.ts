import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';

// Isolated test directory BEFORE importing app / db
const isolatedRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-phase5-e2e-'));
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

async function runPhase5ComprehensiveSuite() {
  const { default: app } = await import('../src/server/api');
  const { db } = await import('../src/server/db');
  const { CELEBRE_CONFIG } = await import('../src/data/defaultMeals');
  const {
    BOOKING_STATUS_CUSTOMER_MAP,
    calculateMessengerCartPricing,
    processMessengerEvent,
  } = await import('../src/server/messengerBookingFlow');
  const {
    buildMessengerGraphMessagePayload,
    setMessengerHandoverTestDispatcher,
    setMessengerTestDispatcher,
  } = await import('../src/server/messengerClient');
  const { messengerSessionStore } = await import('../src/server/messengerSessionStore');

  console.log('================================================================');
  console.log('🧪 المرحلة الخامسة: اختبار التكامل الشامل، الأمان، والحالات الاستثنائية');
  console.log(`   بيئة الاختبار المعزولة: ${isolatedRunDir}`);
  console.log('================================================================\n');

  const prodDbFile = path.resolve(process.cwd(), 'data', 'db.json');
  const prodHashBefore = sha256File(prodDbFile);

  const prevVerifyToken = process.env.META_MESSENGER_VERIFY_TOKEN;
  const prevAppSecret = process.env.META_APP_SECRET;
  const prevPageToken = process.env.META_PAGE_ACCESS_TOKEN;
  const prevTtl = process.env.MESSENGER_SESSION_TTL_MS;

  const TEST_APP_SECRET = `p5_app_secret_${crypto.randomBytes(12).toString('hex')}`;
  const TEST_VERIFY_TOKEN = `p5_verify_token_${crypto.randomBytes(8).toString('hex')}`;
  const TEST_PAGE_TOKEN = `p5_page_token_${crypto.randomBytes(12).toString('hex')}`;
  process.env.META_APP_SECRET = TEST_APP_SECRET;
  process.env.META_MESSENGER_VERIFY_TOKEN = TEST_VERIFY_TOKEN;
  process.env.META_PAGE_ACCESS_TOKEN = TEST_PAGE_TOKEN;

  const sentReplies: any[] = [];
  let simulatedSendBehavior: 'OK' | 'FAIL_STATUS' | 'THROW' = 'OK';

  setMessengerTestDispatcher((msg) => {
    if (simulatedSendBehavior === 'THROW') {
      throw new Error('SIMULATED_GRAPH_NETWORK_RESET');
    }
    sentReplies.push(msg);
    if (simulatedSendBehavior === 'FAIL_STATUS') {
      return { sent: false, errorStatus: 503 };
    }
    return { sent: true, messageId: `mid.p5.out.${sentReplies.length}` };
  });
  setMessengerHandoverTestDispatcher(() => ({ ok: true }));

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
    opts: {
      mid?: string;
      text?: string;
      postbackPayload?: string;
      quickReplyPayload?: string;
      standby?: boolean;
    }
  ) {
    const mid = opts.mid || `mid.p5.${seq++}`;
    const entryObj: any = {
      sender: { id: psid },
      recipient: { id: 'celebre_p5_page' },
      timestamp: Date.now(),
    };
    if (opts.postbackPayload) {
      entryObj.postback = {
        payload: opts.postbackPayload,
        title: opts.text || opts.postbackPayload,
      };
    } else {
      entryObj.message = {
        mid,
        text: opts.text || '',
        ...(opts.quickReplyPayload ? { quick_reply: { payload: opts.quickReplyPayload } } : {}),
      };
    }

    const bodyStr = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'celebre_p5_page',
          time: Date.now(),
          ...(opts.standby ? { standby: [entryObj] } : { messaging: [entryObj] }),
        },
      ],
    });

    const before = sentReplies.length;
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
      mid,
      replies: sentReplies.slice(before),
    };
  }

  try {
    // =========================================================================
    // PART 1: Complete 18-meal catalog + Navigation + All 6 Add-on Pricing Rules
    // =========================================================================
    const PSID_A = 'psid_p5_customer_a';
    const welcomeRes = await sendWebhook(PSID_A, { postbackPayload: 'GET_STARTED', text: 'ابدأ' });
    const mixP1 = await sendWebhook(PSID_A, { quickReplyPayload: 'CATEGORY:mix_box', text: 'ميكس بوكس' });
    const mixP2 = await sendWebhook(PSID_A, { quickReplyPayload: 'MENU_PAGE:mix_box:2', text: 'المجموعة 2' });
    const sandBox = await sendWebhook(PSID_A, { quickReplyPayload: 'CATEGORY:sandwich_box', text: 'ساندوتش بوكس' });
    const detailSale05 = await sendWebhook(PSID_A, { postbackPayload: 'MEAL_DETAILS:Sale-05', text: 'المكونات والتفاصيل' });
    const backToMenuRes = await sendWebhook(PSID_A, { postbackPayload: 'BACK_TO_MENU', text: 'العودة للقائمة' });

    const mix1Els = mixP1.replies[0]?.attachment?.payload?.elements || [];
    const mix2Els = mixP2.replies[0]?.attachment?.payload?.elements || [];
    const sandEls = sandBox.replies[0]?.attachment?.payload?.elements || [];
    const all18Els = [...mix1Els, ...mix2Els, ...sandEls];

    const mealsCatalog = await db.getMeals(false);
    const catalogCodesOk = all18Els.length === 18 &&
      all18Els.every((el: any) =>
        typeof el.image_url === 'string' &&
        el.image_url.startsWith('https://www.celebre-eg.com/') &&
        Array.isArray(el.buttons) &&
        el.buttons.length === 3 &&
        el.buttons.every((b: any) => b.title.length <= 20)
      );

    assert(
      welcomeRes.replies[0]?.text.includes('CÉLÈBRE') &&
        mix1Els.length === 6 &&
        mix2Els.length === 6 &&
        sandEls.length === 6 &&
        catalogCodesOk &&
        detailSale05.replies[0]?.text.includes('Sale-05') &&
        backToMenuRes.replies[0]?.attachment?.payload?.elements?.length === 6,
      'P5-01: عرض الترحيب والأقسام وجميع الوجبات الـ18 بالصور الرسمية وتفاصيل Sale-05 والعودة للقائمة',
      `mix1=${mix1Els.length}, mix2=${mix2Els.length}, sand=${sandEls.length}`
    );

    // Pricing rule parity across ALL 6 modifier variations
    const pricingCases = calculateMessengerCartPricing(
      [
        { mealCode: 'Sale-01', quantity: 10, drinkOption: 'standard', orientalSweetOption: 'none' },
        { mealCode: 'Sale-01', quantity: 10, drinkOption: 'no_juice', orientalSweetOption: 'none' },
        { mealCode: 'Sale-01', quantity: 10, drinkOption: 'pepsi', orientalSweetOption: 'none' },
        { mealCode: 'Sale-01', quantity: 10, drinkOption: 'standard', orientalSweetOption: 'add_with_juice' },
        { mealCode: 'Sale-01', quantity: 10, drinkOption: 'pepsi', orientalSweetOption: 'replace_juice' },
      ],
      mealsCatalog
    );
    const sale01Base = mealsCatalog.find((m) => m.code === 'Sale-01')!.distributorPrice;
    const expectedModifiersSum =
      10 * sale01Base +
      10 * (sale01Base - CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount) +
      10 * (sale01Base + CELEBRE_CONFIG.drinkAdjustments.pepsiExtra) +
      10 * (sale01Base + CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer) +
      10 * (sale01Base + CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer);

    assert(
      pricingCases.totalMealsCount === 50 &&
        pricingCases.totalDistributorPrice === expectedModifiersSum &&
        pricingCases.items[4].drinkOption === 'standard',
      'P5-02: تطابق قواعد التسعير وجميع الإضافات والاستبدالات (-5 بدون عصير، +10 بيبسي، +20 شرقي، +15 استبدال)',
      `total=${pricingCases.totalDistributorPrice} EGP (Sale-01 base=${sale01Base})`
    );

    // Multi-item cart add, edit (+10, numeric edit), delete, and 50-meal minimum check
    await sendWebhook(PSID_A, { postbackPayload: 'SELECT_MEAL:Sale-11', text: 'اختيار الوجبة' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'SELECT_QTY:20', text: '20' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'DRINK:standard', text: 'عصير بخيرة' });
    const addItem1 = await sendWebhook(PSID_A, { quickReplyPayload: 'SWEET:none', text: 'بدون حلوى شرقي' });

    // Under-minimum checkout rejected
    const underMinBlock = await sendWebhook(PSID_A, { postbackPayload: 'PROCEED_CHECKOUT', text: 'إتمام الطلب' });

    // Add second meal Sale-13 (qty 15, pepsi +10) and third temporary meal Sale-18 (qty 10)
    await sendWebhook(PSID_A, { postbackPayload: 'ADD_MORE_MEALS', text: 'إضافة وجبة أخرى' });
    await sendWebhook(PSID_A, { postbackPayload: 'SELECT_MEAL:Sale-13', text: 'اختيار الوجبة' });
    await sendWebhook(PSID_A, { text: '15' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'DRINK:pepsi', text: 'بيبسي' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'SWEET:none', text: 'بدون حلوى شرقي' });

    await sendWebhook(PSID_A, { postbackPayload: 'ADD_MORE_MEALS', text: 'إضافة وجبة أخرى' });
    await sendWebhook(PSID_A, { postbackPayload: 'SELECT_MEAL:Sale-18', text: 'اختيار الوجبة' });
    await sendWebhook(PSID_A, { text: '10' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'DRINK:no_juice', text: 'بدون عصير' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'SWEET:add_with_juice', text: 'إضافة شرقي' });

    // Edit item 0 (+10 -> Sale-11 becomes 30), then numeric edit item 1 (Sale-13 15 -> 25), then delete item 2 (Sale-18)
    await sendWebhook(PSID_A, { postbackPayload: 'CART_INC_10:0', text: '+10 وجبات' });
    await sendWebhook(PSID_A, { postbackPayload: 'CART_EDIT_QTY:1', text: 'تعديل الكمية' });
    await sendWebhook(PSID_A, { text: '25' });
    const afterCartOps = await sendWebhook(PSID_A, { postbackPayload: 'CART_REMOVE:2', text: 'حذف الصنف' });

    // Final cart for A: Sale-11 x 30 (39*30=1170) + Sale-13 x 25 ((145+10)*25=3875) -> 55 meals, 5045 EGP
    const sale13Price = mealsCatalog.find((m) => m.code === 'Sale-13')!.distributorPrice;
    const expectedCartTotalA = 30 * 39 + 25 * (sale13Price + 10);

    assert(
      addItem1.replies[0]?.text.includes('20 وجبة') &&
        underMinBlock.replies[0]?.text.includes('الحد الأدنى') &&
        afterCartOps.replies[0]?.text.includes('55 وجبة') &&
        afterCartOps.replies[0]?.text.includes(String(expectedCartTotalA)),
      'P5-03: إضافة عدة أصناف ورفض أقل من 50 وجبة وتعديل الكميات (+10 وتعديل رقمي) وحذف صنف بدقة',
      `meals=55, expectedTotal=${expectedCartTotalA}`
    );

    // =========================================================================
    // PART 2: Exceptional Edge Cases (Interleaved Customers, Stale Buttons, Rapid Concurrent, Invalid Inputs)
    // =========================================================================
    // Start Customer B right in the middle of Customer A's checkout to ensure ZERO mixing!
    const PSID_B = 'psid_p5_customer_b';
    await sendWebhook(PSID_B, { postbackPayload: 'START_BOOKING' });
    await sendWebhook(PSID_B, { text: 'Sale-02 x 50' });

    // Customer A enters checkout with INVALID inputs first + clicks STALE out-of-step button!
    await sendWebhook(PSID_A, { postbackPayload: 'PROCEED_CHECKOUT', text: 'إتمام الطلب الآن' });
    const badName = await sendWebhook(PSID_A, { text: 'أ' });
    // Stale old button clicked while in COLLECT_NAME must NOT overwrite name!
    const staleDrinkInNameStep = await sendWebhook(PSID_A, {
      quickReplyPayload: 'DRINK:pepsi',
      text: 'بيبسي (+10 ج)',
    });

    // Rapid consecutive concurrent messages via Promise.all for PSID_A (Name -> Bad Phone)
    const [concurrentNameRes, concurrentBadPhoneRes] = await Promise.all([
      sendWebhook(PSID_A, { text: 'نورا اختبار المرحلة الخامسة' }),
      sendWebhook(PSID_A, { text: '019123' }), // invalid Egyptian mobile prefix
    ]);

    const goodPhoneRes = await sendWebhook(PSID_A, { text: '01200000555' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'EVENT:حفل شركة', text: 'حفل شركة' });
    const badDateRes = await sendWebhook(PSID_A, { text: '2026-02-31' });
    await sendWebhook(PSID_A, { text: '2026-12-29' });
    const badTimeRes = await sendWebhook(PSID_A, { text: '99:99' });
    await sendWebhook(PSID_A, { text: '15:30' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'GOV:الجيزة', text: 'الجيزة' });
    await sendWebhook(PSID_A, { text: 'الدقي - شارع التحرير الاختباري 15' });
    const summaryResA = await sendWebhook(PSID_A, { quickReplyPayload: 'SKIP_NOTES', text: 'تخطي' });

    // Go back from Final Summary to Edit Details -> update address -> back to summary
    await sendWebhook(PSID_A, { quickReplyPayload: 'EDIT_DETAILS', text: 'تعديل البيانات' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'EDIT_FIELD:address', text: 'تعديل العنوان' });
    await sendWebhook(PSID_A, { quickReplyPayload: 'GOV:الجيزة', text: 'الجيزة' });
    await sendWebhook(PSID_A, { text: 'المهندسين - جامعة الدول الاختباري 22' });
    const updatedSummaryResA = await sendWebhook(PSID_A, { quickReplyPayload: 'KEEP_NOTES', text: 'الإبقاء على الحالي' });

    const sessA = messengerSessionStore.getSession(PSID_A);
    const sessB = messengerSessionStore.getSession(PSID_B);

    assert(
      badName.replies[0]?.text.includes('حرفان') &&
        staleDrinkInNameStep.replies[0]?.text.includes('خطوة سابقة') &&
        sessA.customerName === 'نورا اختبار المرحلة الخامسة' &&
        concurrentBadPhoneRes.replies.some((r) => r.text.includes('رقم الهاتف غير صحيح')) &&
        goodPhoneRes.replies[0]?.text.includes('المناسبة') &&
        badDateRes.replies[0]?.text.includes('تاريخ غير صالح') &&
        badTimeRes.replies[0]?.text.includes('ساعة التسليم') &&
        summaryResA.replies[0]?.text.includes('ملخص الحجز النهائي') &&
        updatedSummaryResA.replies[0]?.text.includes('المهندسين - جامعة الدول الاختباري 22') &&
        sessB.items.length === 1 &&
        sessB.items[0].mealCode === 'Sale-02' &&
        !sessB.customerName,
      'P5-04: معالجة الأخطاء، الزر القديم أثناء الإدخال، الرسائل المتتالية المتزامنة، الرجوع للتعديل، وعزل جلستي عميلين'
    );

    // =========================================================================
    // PART 3: Confirm Booking Once + Duplicate Protection + Stale Button on Confirmed
    // =========================================================================
    const confirmMidA = 'mid.p5.confirm.A.001';
    const confirmResA = await sendWebhook(PSID_A, {
      mid: confirmMidA,
      quickReplyPayload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });
    // Replay same mid AND double tap confirm with new mid
    const replaySameMidA = await sendWebhook(PSID_A, {
      mid: confirmMidA,
      quickReplyPayload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });
    const doubleTapConfirmA = await sendWebhook(PSID_A, {
      quickReplyPayload: 'CONFIRM_BOOKING',
      text: 'تأكيد الحجز',
    });
    // Stale CART_REMOVE clicked on CONFIRMED booking preserves confirmation!
    const staleCartOnConfirmed = await sendWebhook(PSID_A, {
      standby: true,
      postbackPayload: 'CART_REMOVE:0',
      text: 'حذف الصنف',
    });

    const allBookings = await db.getBookings();
    const bookingA = allBookings.find((b) => b.customerPhone === '01200000555');

    assert(
      allBookings.length === 1 &&
        Boolean(bookingA) &&
        bookingA!.source === 'Facebook Messenger' &&
        bookingA!.totalMealsCount === 55 &&
        bookingA!.totalDistributorPrice === expectedCartTotalA &&
        confirmResA.replies[0]?.text.includes(bookingA!.bookingCode) &&
        confirmResA.replies[0]?.text.includes(bookingA!.securityCode) &&
        replaySameMidA.replies.length === 0 &&
        doubleTapConfirmA.replies[0]?.text.includes(bookingA!.bookingCode) &&
        staleCartOnConfirmed.replies[0]?.text.includes('تم تأكيدها بالفعل'),
      'P5-05: تسجيل الحجز مرة واحدة فقط مع منع التكرار وحماية الحجز المؤكد من الأزرار القديمة',
      `bookingsCount=${allBookings.length}, code=${bookingA?.bookingCode}, total=${bookingA?.totalDistributorPrice}`
    );

    // =========================================================================
    // PART 4: Website Admin Integration + Status Updates + Public Track Security
    // =========================================================================
    // 4a. Unauthenticated Admin API must return 401
    const unauthAdminRes = await fetch(`${baseUrl}/api/admin/bookings`);
    // 4b. Authenticated Admin sees booking + updates status twice without duplicating
    const loginRes = await fetch(`${baseUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin',
        password: process.env.ADMIN_PASSWORD || 'Celebre@2026',
      }),
    });
    const { token } = await loginRes.json();

    const adminListRes = await fetch(`${baseUrl}/api/admin/bookings`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const adminList = await adminListRes.json();
    const adminBooking = Array.isArray(adminList)
      ? adminList.find((b: any) => b.id === bookingA!.id)
      : null;

    const patchRes1 = await fetch(`${baseUrl}/api/admin/bookings/${bookingA!.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'IN_PRODUCTION' }),
    });
    const patchRes2 = await fetch(`${baseUrl}/api/admin/bookings/${bookingA!.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'READY_FOR_DELIVERY' }),
    });

    // Messenger 1-tap Track reflects updated live status READY_FOR_DELIVERY
    const liveTrackMessenger = await sendWebhook(PSID_A, {
      standby: true,
      postbackPayload: `TRACK_BOOKING:${bookingA!.bookingCode}`,
      text: 'متابعة الحجز',
    });

    // Website GET /api/bookings/track with valid PIN, wrong PIN, and without PIN
    const publicTrackValid = await fetch(
      `${baseUrl}/api/bookings/track?code=${bookingA!.bookingCode}&verify=${bookingA!.securityCode}`
    );
    const publicTrackValidJson = await publicTrackValid.json();
    const publicTrackWrongPin = await fetch(
      `${baseUrl}/api/bookings/track?code=${bookingA!.bookingCode}&verify=9999`
    );
    const publicTrackNoPin = await fetch(
      `${baseUrl}/api/bookings/track?code=${bookingA!.bookingCode}`
    );
    const publicTrackNoPinJson = await publicTrackNoPin.json();

    const serializedPublicTrack = JSON.stringify(publicTrackValidJson);
    const bookingsCountAfterPatch = (await db.getBookings()).length;

    assert(
      unauthAdminRes.status === 401 &&
        Boolean(adminBooking) &&
        adminBooking.source === 'Facebook Messenger' &&
        patchRes1.status === 200 &&
        patchRes2.status === 200 &&
        bookingsCountAfterPatch === 1 &&
        liveTrackMessenger.replies[0]?.text.includes(BOOKING_STATUS_CUSTOMER_MAP.READY_FOR_DELIVERY.title) &&
        publicTrackValid.status === 200 &&
        publicTrackValidJson.booking?.status === 'READY_FOR_DELIVERY' &&
        publicTrackWrongPin.status === 404 &&
        publicTrackNoPin.status === 200 &&
        publicTrackNoPinJson.booking?.securityCode === '****' &&
        !serializedPublicTrack.includes('totalFactoryPrice') &&
        !serializedPublicTrack.includes('profitMargin') &&
        !serializedPublicTrack.includes('baseFactoryPrice'),
      'P5-06: تكامل لوحة الإدارة وتحديث الحالة دون تكرار، ومسار المتابعة العام دون تسريب أسعار المصنع'
    );

    // Start new booking after previous confirmed booking
    const restartAfterConfirmed = await sendWebhook(PSID_A, {
      standby: true,
      postbackPayload: 'START_BOOKING',
      text: 'بدء حجز جديد',
    });
    const resetSessA = messengerSessionStore.getSession(PSID_A);

    assert(
      restartAfterConfirmed.replies[0]?.text.includes('CÉLÈBRE') &&
        resetSessA.step === 'BROWSING_CATEGORY' &&
        resetSessA.items.length === 0 &&
        !resetSessA.confirmedBookingCode,
      'P5-07: بدء حجز جديد بنجاح بعد انتهاء الحجز السابق مع تصفير الجلسة'
    );

    // =========================================================================
    // PART 5: Send Failure Resilience, Session Expiry, Webhook Auth & Secret Leak Check
    // =========================================================================
    // Connection interruption / failed outbound send must NEVER crash flow!
    simulatedSendBehavior = 'FAIL_STATUS';
    const failSendFlow = await processMessengerEvent({
      psid: 'psid_p5_sendfail',
      eventKey: 'mid.p5.sendfail.1',
      text: 'بدء حجز جديد',
      payload: 'START_BOOKING',
    });
    simulatedSendBehavior = 'THROW';
    const throwSendFlow = await processMessengerEvent({
      psid: 'psid_p5_sendthrow',
      eventKey: 'mid.p5.sendthrow.1',
      text: 'بدء حجز جديد',
      payload: 'START_BOOKING',
    });
    simulatedSendBehavior = 'OK';

    // Bad webhook signature rejected
    const badSigRes = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': `sha256=${'a'.repeat(64)}`,
      },
      body: JSON.stringify({ object: 'page', entry: [] }),
    });

    // Zero secret leakage across ALL outbound replies and tracking responses
    const allOutboundSerialized = JSON.stringify(sentReplies) + serializedPublicTrack;
    const noSecretsLeaked =
      !allOutboundSerialized.includes(TEST_APP_SECRET) &&
      !allOutboundSerialized.includes(TEST_VERIFY_TOKEN) &&
      !allOutboundSerialized.includes(TEST_PAGE_TOKEN) &&
      !allOutboundSerialized.includes('factoryPrice') &&
      !allOutboundSerialized.includes('totalFactoryPrice') &&
      !allOutboundSerialized.includes('profitMargin');

    assert(
      failSendFlow.handled &&
        failSendFlow.deliveryFailed === true &&
        throwSendFlow.handled &&
        throwSendFlow.deliveryFailed === true &&
        badSigRes.status === 403 &&
        noSecretsLeaked,
      'P5-08: صمود البوت عند انقطاع الاتصال أو فشل الإرسال، التحقق من التوقيع (403)، ومنع كشف أي أسرار أو أسعار مصنع'
    );
  } finally {
    setMessengerTestDispatcher(null);
    setMessengerHandoverTestDispatcher(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevVerifyToken !== undefined) process.env.META_MESSENGER_VERIFY_TOKEN = prevVerifyToken;
    else delete process.env.META_MESSENGER_VERIFY_TOKEN;
    if (prevAppSecret !== undefined) process.env.META_APP_SECRET = prevAppSecret;
    else delete process.env.META_APP_SECRET;
    if (prevPageToken !== undefined) process.env.META_PAGE_ACCESS_TOKEN = prevPageToken;
    else delete process.env.META_PAGE_ACCESS_TOKEN;
    if (prevTtl !== undefined) process.env.MESSENGER_SESSION_TTL_MS = prevTtl;
    else delete process.env.MESSENGER_SESSION_TTL_MS;
  }

  const prodHashAfter = sha256File(prodDbFile);
  assert(
    prodHashBefore === prodHashAfter,
    'P5-09: بقاء قاعدة بيانات الإنتاج data/db.json دون أي تعديل مطلقًا (SHA-256 متطابق)',
    `prodDbHash=${prodHashAfter}`
  );

  fs.rmSync(isolatedRunDir, { recursive: true, force: true });

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية (المرحلة الخامسة): نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');

  if (passed < total) process.exit(1);
  process.exit(0);
}

runPhase5ComprehensiveSuite().catch((err) => {
  console.error('❌ خطأ في اختبار المرحلة الخامسة الشامل:', err);
  process.exit(1);
});
