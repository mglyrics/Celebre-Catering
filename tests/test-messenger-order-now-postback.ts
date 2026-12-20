import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

// Strictly isolated test sandbox — never touches production DB or data/db.json
const isolatedRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-order-now-postback-'));
process.env.CELEBRE_TEST_DB_DIR = isolatedRunDir;
delete process.env.DATABASE_URL;

function sha256File(filePath: string): string {
  if (!fs.existsSync(filePath)) return 'MISSING';
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function collectAllUrls(obj: unknown, urls: string[] = []): string[] {
  if (typeof obj === 'string') {
    const matches = obj.match(/https?:\/\/[^\s"'<>)]+/g);
    if (matches) urls.push(...matches);
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectAllUrls(item, urls);
  } else if (obj && typeof obj === 'object') {
    for (const val of Object.values(obj)) collectAllUrls(val, urls);
  }
  return urls;
}

async function runOrderNowPostbackTests() {
  const { db } = await import('../src/server/db');
  const {
    isExplicitBookingIntent,
    processMessengerEvent,
  } = await import('../src/server/messengerBookingFlow');
  const {
    buildMessengerProfileConfig,
    setMessengerHandoverTestDispatcher,
    setMessengerTestDispatcher,
  } = await import('../src/server/messengerClient');
  const { messengerSessionStore } = await import('../src/server/messengerSessionStore');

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

  const outboundMessages: any[] = [];
  setMessengerTestDispatcher((msg) => {
    outboundMessages.push(msg);
    return { sent: true, messageId: `mid.on.${outboundMessages.length}` };
  });
  setMessengerHandoverTestDispatcher(() => ({ ok: true }));
  messengerSessionStore.clearAllForTests();

  try {
    console.log('================================================================');
    console.log('🧪 اختبار زر «اطلب فورًا» (Postback) والروابط الرسمية في Messenger');
    console.log(`   بيئة الاختبار المعزولة: ${isolatedRunDir}`);
    console.log('================================================================\n');

    // 1. Profile configuration audit
    const profile = buildMessengerProfileConfig();
    const orderNowMenuBtn = profile.persistent_menu[0].call_to_actions[0];
    const siteMenuBtn = profile.persistent_menu[0].call_to_actions[2];
    const profileUrls = collectAllUrls(profile);
    assert(
      profile.get_started.payload === 'GET_STARTED' &&
        orderNowMenuBtn.type === 'postback' &&
        orderNowMenuBtn.title === 'اطلب فورًا' &&
        orderNowMenuBtn.payload === 'ORDER_NOW' &&
        siteMenuBtn.type === 'web_url' &&
        siteMenuBtn.url === 'https://www.celebre-eg.com/' &&
        profileUrls.every((u) => u.startsWith('https://www.celebre-eg.com')) &&
        !JSON.stringify(profile).toLowerCase().includes('vercel.app'),
      'ON-01: إعداد Messenger Profile يجعل «اطلب فورًا» Postback رسمي ويستخدم https://www.celebre-eg.com فقط'
    );

    // 2. Intent detection for postback & Arabic/English phrases
    assert(
      isExplicitBookingIntent('', 'ORDER_NOW') &&
        isExplicitBookingIntent('', 'INSTANT_ORDER') &&
        isExplicitBookingIntent('اطلب فورًا') &&
        isExplicitBookingIntent('اطلب فورا') &&
        isExplicitBookingIntent('اطلب الآن') &&
        isExplicitBookingIntent('order now'),
      'ON-02: التعرف على جميع صيغ زر ونص «اطلب فورًا» كبدء حجز تفاعلي داخل Messenger'
    );

    // 3. Full customer journey starting from «اطلب فورًا» postback (including standby handover)
    const PSID = 'psid_order_now_e2e';
    const step1 = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid.on.1',
      channel: 'standby',
      text: 'اطلب فورًا',
      payload: 'ORDER_NOW',
    });
    const welcomeCard = step1.replySent?.attachment as any;
    const welcomeBtns = welcomeCard?.payload?.elements?.[0]?.buttons || [];

    assert(
      step1.handled &&
        step1.action === 'GREETING' &&
        step1.step === 'BROWSING_CATEGORY' &&
        welcomeBtns.some((b: any) => b.type === 'postback' && b.payload === 'CATEGORY:mix_box') &&
        welcomeBtns.some((b: any) => b.type === 'postback' && b.payload === 'CATEGORY:sandwich_box'),
      'ON-03: الضغط على «اطلب فورًا» من قناة standby يفتح بطاقة الترحيب والأقسام داخل Messenger فورًا'
    );

    // Browse Mix Box page 1 & page 2, then Sandwich Box
    const mix1 = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid.on.2',
      payload: 'CATEGORY:mix_box',
      text: 'ميكس بوكس (12 وجبة)',
    });
    const mix2 = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid.on.3',
      payload: 'MENU_PAGE:mix_box:2',
      text: 'المجموعة 2 (7-12)',
    });
    const sand = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid.on.4',
      payload: 'CATEGORY:sandwich_box',
      text: 'ساندوتش بوكس (6)',
    });

    const mix1Count = (mix1.replySent?.attachment as any)?.payload?.elements?.length || 0;
    const mix2Count = (mix2.replySent?.attachment as any)?.payload?.elements?.length || 0;
    const sandCount = (sand.replySent?.attachment as any)?.payload?.elements?.length || 0;
    assert(
      mix1Count === 6 && mix2Count === 6 && sandCount === 6,
      'ON-04: عرض أقسام الوجبات الـ18 كاملة (ميكس 1-6، ميكس 7-12، ساندوتش 13-18)',
      `mix1=${mix1Count}, mix2=${mix2Count}, sand=${sandCount}`
    );

    // Select Sale-11 x 30 (under minimum warning)
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.5', payload: 'SELECT_MEAL:Sale-11', text: 'اختيار الوجبة' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.6', text: '30' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.7', payload: 'DRINK:standard', text: 'عصير بخيرة' });
    const cartUnderMin = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid.on.8',
      payload: 'SWEET:none',
      text: 'بدون حلوى شرقي',
    });

    // Add Sale-13 x 25 with Pepsi (+10 EGP)
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.9', payload: 'ADD_MORE_MEALS', text: 'إضافة وجبة أخرى' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.10', payload: 'SELECT_MEAL:Sale-13', text: 'اختيار الوجبة' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.11', text: '25' });
    await processMessengerEvent({ psid: PSID, eventKey: 'mid.on.12', payload: 'DRINK:pepsi', text: 'بيبسي (+10 ج)' });
    const cartReady = await processMessengerEvent({
      psid: PSID,
      eventKey: 'mid.on.13',
      payload: 'SWEET:none',
      text: 'بدون حلوى شرقي',
    });

    const meals = await db.getMeals(false);
    const sale11 = meals.find((m) => m.code === 'Sale-11')!;
    const sale13 = meals.find((m) => m.code === 'Sale-13')!;
    const expectedTotal = 30 * sale11.distributorPrice + 25 * (sale13.distributorPrice + 10);

    assert(
      Boolean(
        cartUnderMin.action === 'ITEM_ADDED' &&
          cartUnderMin.replySent?.text.includes('30 وجبة') &&
          cartUnderMin.replySent?.text.includes('الحد الأدنى') &&
          cartReady.action === 'ITEM_ADDED' &&
          cartReady.step === 'CART_REVIEW' &&
          cartReady.totalDistributorPrice === expectedTotal &&
          cartReady.replySent?.text.includes('55 وجبة') &&
          cartReady.replySent?.text.includes('مستوفي الحد الأدنى')
      ),
      'ON-05: إضافة الوجبات والكميات ومراجعة السلة بنجاح (30 -> تحذير حد أدنى، ثم 55 -> مستوفي بسعر دقيق)',
      `total=${cartReady.totalDistributorPrice} EGP (expected=${expectedTotal})`
    );

    // Text-only «اطلب فورًا» from a fresh user also starts interactive booking
    const textStart = await processMessengerEvent({
      psid: 'psid_order_now_text',
      eventKey: 'mid.on.text.1',
      text: 'اطلب فورًا',
    });
    assert(
      textStart.action === 'GREETING' && textStart.step === 'BROWSING_CATEGORY',
      'ON-06: إرسال النص «اطلب فورًا» بدون payload يبدأ الحجز التفاعلي أيضًا'
    );

    // CONFIRMED user clicking «اطلب فورًا» starts a brand-new order cleanly
    const PSID_CONF = 'psid_order_now_confirmed';
    messengerSessionStore.saveSession({
      psid: PSID_CONF,
      draftId: 'draft-prev',
      step: 'CONFIRMED',
      threadOwner: 'AGENT',
      items: [],
      confirmedBookingCode: 'CLB-2026-9999',
      updatedAt: new Date().toISOString(),
    });
    const restartFromConfirmed = await processMessengerEvent({
      psid: PSID_CONF,
      eventKey: 'mid.on.conf.1',
      payload: 'ORDER_NOW',
      text: 'اطلب فورًا',
    });
    const afterConfSess = await messengerSessionStore.getSessionAsync(PSID_CONF);
    assert(
      restartFromConfirmed.action === 'GREETING' &&
        afterConfSess.step === 'BROWSING_CATEGORY' &&
        !afterConfSess.confirmedBookingCode,
      'ON-07: ضغط «اطلب فورًا» بعد حجز مؤكد يبدأ طلبًا جديدًا نظيفًا دون التأثير على الحجز السابق'
    );

    // Audit EVERY outbound URL across ALL replies
    const allOutboundUrls = collectAllUrls(outboundMessages);
    const hasVercel = allOutboundUrls.some((u) => u.toLowerCase().includes('vercel.app'));
    const allOfficialDomain = allOutboundUrls.every((u) =>
      u.startsWith('https://www.celebre-eg.com')
    );
    assert(
      !hasVercel && allOutboundUrls.length > 0 && allOfficialDomain,
      'ON-08: جميع الروابط والصور الصادرة تستخدم https://www.celebre-eg.com فقط ولا يوجد أي رابط vercel.app',
      `checkedUrls=${allOutboundUrls.length}`
    );
  } finally {
    messengerSessionStore.clearAllForTests();
    setMessengerTestDispatcher(null);
    setMessengerHandoverTestDispatcher(null);
    fs.rmSync(isolatedRunDir, { recursive: true, force: true });
  }

  const prodHashAfter = sha256File(prodDbFile);
  assert(
    prodHashBefore === prodHashAfter,
    'ON-09: بقاء قاعدة بيانات الإنتاج data/db.json دون أي تعديل (SHA-256 متطابق)',
    `hash=${prodHashAfter}`
  );

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية: نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');
  if (passed < total) process.exit(1);
}

runOrderNowPostbackTests().catch((err) => {
  console.error('❌ خطأ أثناء اختبار زر اطلب فورًا:', err);
  process.exit(1);
});
