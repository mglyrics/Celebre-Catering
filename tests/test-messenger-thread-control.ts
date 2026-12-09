import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';

// Isolated test directory BEFORE importing app / db
const isolatedRunDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-thread-control-'));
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

async function runThreadControlTests() {
  const { default: app } = await import('../src/server/api');
  const { db } = await import('../src/server/db');
  const {
    setMessengerTestDispatcher,
    setMessengerHandoverTestDispatcher,
    DEFAULT_META_PAGE_INBOX_APP_ID,
  } = await import('../src/server/messengerClient');
  const { messengerSessionStore } = await import('../src/server/messengerSessionStore');

  console.log('================================================================');
  console.log('🧪 اختبار Thread Control & Handover Protocol: Agent ↔ BookingFlow');
  console.log(`   بيئة الاختبار المعزولة: ${isolatedRunDir}`);
  console.log('================================================================\n');

  const prodDbFile = path.resolve(process.cwd(), 'data', 'db.json');
  const prodHashBefore = sha256File(prodDbFile);

  const prevVerifyToken = process.env.META_MESSENGER_VERIFY_TOKEN;
  const prevAppSecret = process.env.META_APP_SECRET;
  const prevAppId = process.env.META_APP_ID;
  const TEST_APP_SECRET = `hc_secret_${crypto.randomBytes(12).toString('hex')}`;
  const TEST_VERIFY_TOKEN = `hc_verify_${crypto.randomBytes(8).toString('hex')}`;
  process.env.META_APP_SECRET = TEST_APP_SECRET;
  process.env.META_MESSENGER_VERIFY_TOKEN = TEST_VERIFY_TOKEN;
  process.env.META_APP_ID = '999000111222';

  const sentReplies: { psid: string; text: string; quickReplies?: any[] }[] = [];
  const handoverCalls: { action: string; psid: string; targetAppId?: string; metadata?: string }[] = [];
  let simulatedAgentRespondsCount = 0;

  setMessengerTestDispatcher((msg) => {
    sentReplies.push({ psid: msg.psid, text: msg.text, quickReplies: msg.quickReplies });
    return { sent: true, messageId: `mid.hc.reply.${sentReplies.length}` };
  });

  let handoverMode: 'ALLOW' | 'PERMISSION_DENIED' = 'ALLOW';
  setMessengerHandoverTestDispatcher((payload) => {
    handoverCalls.push(payload);
    if (handoverMode === 'PERMISSION_DENIED') {
      return {
        ok: false,
        permissionDenied: true,
        errorStatus: 403,
        errorCode: 200,
        reason: 'Permissions error (#200)',
      };
    }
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

  let msgSeq = 1;
  async function postWebhookPayload(entryObj: any) {
    const bodyStr = JSON.stringify({ object: 'page', entry: [entryObj] });
    const beforeReplies = sentReplies.length;
    const beforeHandovers = handoverCalls.length;
    const res = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(bodyStr, TEST_APP_SECRET),
      },
      body: bodyStr,
    });
    const text = await res.text();
    return {
      status: res.status,
      bodyText: text,
      replies: sentReplies.slice(beforeReplies),
      handovers: handoverCalls.slice(beforeHandovers),
    };
  }

  async function sendMessagingText(psid: string, text: string, opts?: { mid?: string; payload?: string }) {
    const mid = opts?.mid || `mid.msg.${msgSeq++}`;
    const msg: any = { mid, text };
    if (opts?.payload) msg.quick_reply = { payload: opts.payload };
    return postWebhookPayload({
      id: 'page_1',
      time: Date.now(),
      messaging: [{ sender: { id: psid }, recipient: { id: 'page_1' }, timestamp: Date.now(), message: msg }],
    });
  }

  async function sendStandbyText(psid: string, text: string, opts?: { mid?: string; payload?: string }) {
    const mid = opts?.mid || `mid.sby.${msgSeq++}`;
    const msg: any = { mid, text };
    if (opts?.payload) msg.quick_reply = { payload: opts.payload };
    return postWebhookPayload({
      id: 'page_1',
      time: Date.now(),
      standby: [{ sender: { id: psid }, recipient: { id: 'page_1' }, timestamp: Date.now(), message: msg }],
    });
  }

  try {
    // 1. General inquiry on messaging -> BookingFlow silent, passes control to Agent
    const psidGeneral = 'psid_tc_general_01';
    const g1 = await sendMessagingText(psidGeneral, 'مرحبا، فين عنوانكم؟');
    if (g1.replies.length === 0 && g1.handovers.some((h) => h.action === 'pass_thread_control')) {
      simulatedAgentRespondsCount++;
    }
    const g1Sess = messengerSessionStore.getSession(psidGeneral);
    assert(
      g1.status === 200 &&
        g1.replies.length === 0 &&
        g1.handovers.length === 1 &&
        g1.handovers[0].action === 'pass_thread_control' &&
        g1.handovers[0].targetAppId === DEFAULT_META_PAGE_INBOX_APP_ID &&
        g1Sess.threadOwner === 'AGENT' &&
        simulatedAgentRespondsCount === 1,
      '1. الرسالة العامة على messaging تمر إلى Meta Business Agent دون رد من البوت (منع الرد المزدوج)',
      `botReplies=${g1.replies.length}, handover=${g1.handovers[0]?.action}->${g1.handovers[0]?.targetAppId}`
    );

    // 2. General inquiry on standby (while Agent owns thread) -> ignored silently, 0 handover calls
    const g2 = await sendStandbyText(psidGeneral, 'ما هي مواعيد العمل اليوم؟');
    if (g2.replies.length === 0 && g2.handovers.length === 0) {
      simulatedAgentRespondsCount++;
    }
    assert(
      g2.status === 200 &&
        g2.replies.length === 0 &&
        g2.handovers.length === 0 &&
        simulatedAgentRespondsCount === 2,
      '2. الرسالة العامة على standby تبقى مع Meta Business Agent فقط بصمت تام',
      `botReplies=${g2.replies.length}, handoverCalls=${g2.handovers.length}`
    );

    // 3. Booking intent on standby -> claims take_thread_control FIRST, then BookingFlow replies exclusively
    const b1 = await sendStandbyText(psidGeneral, 'عايز احجز وجبات لمؤتمر');
    const b1Sess = messengerSessionStore.getSession(psidGeneral);
    assert(
      b1.status === 200 &&
        b1.handovers.length === 1 &&
        b1.handovers[0].action === 'take_thread_control' &&
        b1.replies.length === 1 &&
        b1.replies[0].text.includes('CÉLÈBRE CATERING') &&
        b1Sess.threadOwner === 'BOOKING_FLOW' &&
        b1Sess.step === 'BROWSING_CATEGORY',
      '3. عند نية الحجز على standby يستدعي take_thread_control ثم يتولى MessengerBookingFlow وحده',
      `handover=${b1.handovers[0]?.action}, step=${b1Sess.step}, owner=${b1Sess.threadOwner}`
    );

    // 4. Complete full booking exclusively while threadOwner === BOOKING_FLOW (0 pass_thread_control prematurely)
    const beforeFlowHandovers = handoverCalls.length;
    await sendMessagingText(psidGeneral, 'ميكس بوكس', { payload: 'CATEGORY:mix_box' });
    await sendMessagingText(psidGeneral, 'Sale-11');
    await sendMessagingText(psidGeneral, '50');
    await sendMessagingText(psidGeneral, 'عصير بخيرة', { payload: 'DRINK:standard' });
    await sendMessagingText(psidGeneral, 'بدون حلوى', { payload: 'SWEET:none' });
    await sendMessagingText(psidGeneral, 'إتمام الطلب', { payload: 'PROCEED_CHECKOUT' });
    await sendMessagingText(psidGeneral, 'سارة اختبار التحكم');
    await sendMessagingText(psidGeneral, '01000000123');
    await sendMessagingText(psidGeneral, 'ندوة اختبارية');
    await sendMessagingText(psidGeneral, '2026-12-30');
    await sendMessagingText(psidGeneral, '14:00');
    await sendMessagingText(psidGeneral, 'القاهرة', { payload: 'GOV:القاهرة' });
    await sendMessagingText(psidGeneral, 'التجمع الخامس - شارع التسعين الاختباري');
    await sendMessagingText(psidGeneral, 'تخطي', { payload: 'SKIP_NOTES' });
    const duringFlowHandovers = handoverCalls.slice(beforeFlowHandovers);

    assert(
      duringFlowHandovers.length === 0 &&
        messengerSessionStore.getSession(psidGeneral).threadOwner === 'BOOKING_FLOW',
      '4. أثناء استكمال الحجز يظل MessengerBookingFlow مالكًا حصريًا دون تدخل الوكيل',
      `prematureHandovers=${duringFlowHandovers.length}`
    );

    // 5. Confirm booking -> creates DB booking, sends confirmation once, and passes control back to Agent
    const confirmMid = 'mid.tc.confirm.001';
    const confirmRes = await sendMessagingText(psidGeneral, 'تأكيد الحجز', {
      mid: confirmMid,
      payload: 'CONFIRM_BOOKING',
    });
    const afterConfirmSess = messengerSessionStore.getSession(psidGeneral);
    const createdBookings = await db.getBookings();

    assert(
      createdBookings.length === 1 &&
        confirmRes.replies.length === 1 &&
        confirmRes.replies[0].text.includes(createdBookings[0].bookingCode) &&
        confirmRes.handovers.length === 1 &&
        confirmRes.handovers[0].action === 'pass_thread_control' &&
        confirmRes.handovers[0].targetAppId === DEFAULT_META_PAGE_INBOX_APP_ID &&
        afterConfirmSess.threadOwner === 'AGENT' &&
        afterConfirmSess.step === 'CONFIRMED',
      '5. بعد إتمام الحجز يُسجّل الحجز ويرسل التأكيد ثم يُعيد التحكم إلى Meta Business Agent via pass_thread_control',
      `booking=${createdBookings[0]?.bookingCode}, ownerAfter=${afterConfirmSess.threadOwner}`
    );

    // 6. Duplicate webhook delivery (same mid on messaging AND standby) -> 0 duplicate replies, 0 duplicate bookings
    const dupMsg = await sendMessagingText(psidGeneral, 'تأكيد الحجز', {
      mid: confirmMid,
      payload: 'CONFIRM_BOOKING',
    });
    const dupStandby = await sendStandbyText(psidGeneral, 'تأكيد الحجز', {
      mid: confirmMid,
      payload: 'CONFIRM_BOOKING',
    });
    assert(
      dupMsg.replies.length === 0 &&
        dupStandby.replies.length === 0 &&
        (await db.getBookings()).length === 1,
      '6. منع تكرار معالجة الرسالة ومنع إرسال ردين لنفس mid عبر أي قناة',
      `dupMsgReplies=${dupMsg.replies.length}, dupStandbyReplies=${dupStandby.replies.length}`
    );

    // 7. Post-booking general question goes back to Agent cleanly
    const postGeneral = await sendMessagingText(psidGeneral, 'شكراً جزيلاً');
    assert(
      postGeneral.replies.length === 0 &&
        postGeneral.handovers.length === 1 &&
        postGeneral.handovers[0].action === 'pass_thread_control',
      '7. الاستفسار العام بعد انتهاء الحجز يعود للوكيل تلقائيًا دون فتح حجز جديد'
    );

    // 8. Cancellation returns control to Agent via pass_thread_control
    const psidCancel = 'psid_tc_cancel_02';
    await sendMessagingText(psidCancel, 'بدء حجز جديد', { payload: 'START_BOOKING' });
    const cancelRes = await sendMessagingText(psidCancel, 'إلغاء الحجز', { payload: 'CANCEL_BOOKING' });
    const cancelSess = messengerSessionStore.getSession(psidCancel);
    assert(
      cancelRes.replies.length === 1 &&
        cancelRes.handovers.some((h) => h.action === 'pass_thread_control') &&
        cancelSess.step === 'IDLE' &&
        cancelSess.threadOwner === 'AGENT',
      '8. عند إلغاء الحجز يُعاد تعيين الجلسة ويُعاد التحكم للوكيل عبر pass_thread_control'
    );

    // 9. Permission-denied handover fallback: refuses unauthorized competing reply on standby, never crashes
    handoverMode = 'PERMISSION_DENIED';
    const psidPerm = 'psid_tc_perm_03';
    const permDeniedRes = await sendStandbyText(psidPerm, 'عايز احجز وجبات');
    assert(
      permDeniedRes.status === 200 &&
        permDeniedRes.replies.length === 0 &&
        messengerSessionStore.getSession(psidPerm).threadOwner === 'AGENT',
      '9. عند رفض صلاحية take_thread_control على standby لا يرسل ردًا متنافسًا ولا ينهار الخادم'
    );
    handoverMode = 'ALLOW';

    // 10. Incoming Meta messaging_handovers webhook notification updates threadOwner safely
    const psidNotify = 'psid_tc_notify_04';
    await sendMessagingText(psidNotify, 'بدء حجز جديد', { payload: 'START_BOOKING' });
    await postWebhookPayload({
      id: 'page_1',
      time: Date.now(),
      messaging: [
        {
          sender: { id: psidNotify },
          recipient: { id: 'page_1' },
          timestamp: Date.now(),
          take_thread_control: {
            previous_owner_app_id: '999000111222',
            new_owner_app_id: DEFAULT_META_PAGE_INBOX_APP_ID,
            metadata: 'human_agent_took_control',
          },
        },
      ],
    });
    assert(
      messengerSessionStore.getSession(psidNotify).threadOwner === 'AGENT',
      '10. تحديث ملكية المحادثة عند استلام إشعار messaging_handovers (take_thread_control / pass_thread_control)'
    );
  } finally {
    setMessengerTestDispatcher(null);
    setMessengerHandoverTestDispatcher(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevVerifyToken !== undefined) process.env.META_MESSENGER_VERIFY_TOKEN = prevVerifyToken;
    else delete process.env.META_MESSENGER_VERIFY_TOKEN;
    if (prevAppSecret !== undefined) process.env.META_APP_SECRET = prevAppSecret;
    else delete process.env.META_APP_SECRET;
    if (prevAppId !== undefined) process.env.META_APP_ID = prevAppId;
    else delete process.env.META_APP_ID;
  }

  const prodHashAfter = sha256File(prodDbFile);
  assert(
    prodHashBefore === prodHashAfter,
    '11. بقاء بيانات الإنتاج (data/db.json) دون أي تغيير مطلقًا',
    `prodDbHashUnchanged=${prodHashBefore === prodHashAfter}`
  );

  fs.rmSync(isolatedRunDir, { recursive: true, force: true });

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية: نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');

  if (passed < total) process.exit(1);
  process.exit(0);
}

runThreadControlTests().catch((err) => {
  console.error('❌ خطأ في اختبار Thread Control:', err);
  process.exit(1);
});
