import crypto from 'crypto';
import http from 'http';
import app from '../src/server/api';
import { db } from '../src/server/db';

function signMetaPayload(rawBody: string, secret: string): string {
  const digest = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  return `sha256=${digest}`;
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 اختبار المرحلة الأولى: Webhook مستقل لـ Facebook Messenger');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, name: string, detail?: string) {
    total++;
    if (condition) {
      console.log(`✅ [نجح]: ${name}`);
      if (detail) console.log(`   ℹ️ ${detail}`);
      passed++;
    } else {
      console.error(`❌ [فشل]: ${name}`);
      if (detail) console.error(`   ⚠️ ${detail}`);
      process.exitCode = 1;
    }
  }

  // Baseline DB check: Phase 1 must NEVER create bookings or alter real data
  const baselineBooking = await db.getBookingById('CLB-2026-5131');
  const baselineFO = await db.getFactoryOrderById('FO-2026-109');
  const bookingsCountBefore = (await db.getBookings()).length;

  const prevVerifyToken = process.env.META_MESSENGER_VERIFY_TOKEN;
  const prevAppSecret = process.env.META_APP_SECRET;

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as any;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Refuse GET verification when META_MESSENGER_VERIFY_TOKEN is unset (no hardcoded fallback)
    delete process.env.META_MESSENGER_VERIFY_TOKEN;
    const unconfiguredGet = await fetch(
      `${baseUrl}/api/messenger/webhook?hub.mode=subscribe&hub.verify_token=anything&hub.challenge=CHAL_1`
    );
    assert(
      unconfiguredGet.status === 503,
      '1. رفض التحقق (503) عند عدم ضبط META_MESSENGER_VERIFY_TOKEN (لا توجد أسرار مضمنة بالكود)'
    );

    // 2. GET verification with secret env var
    const TEST_VERIFY_TOKEN = 'test_secret_verify_token_phase1';
    const TEST_APP_SECRET = 'test_secret_app_secret_phase1_123456';
    process.env.META_MESSENGER_VERIFY_TOKEN = TEST_VERIFY_TOKEN;
    process.env.META_APP_SECRET = TEST_APP_SECRET;

    const validGet = await fetch(
      `${baseUrl}/api/messenger/webhook?hub.mode=subscribe&hub.verify_token=${TEST_VERIFY_TOKEN}&hub.challenge=CHALLENGE_PHASE1_OK`
    );
    const validGetBody = await validGet.text();
    assert(
      validGet.status === 200 && validGetBody === 'CHALLENGE_PHASE1_OK',
      '2. نجاح GET /api/messenger/webhook وإرجاع hub.challenge عند تطابق التوكن'
    );

    const wrongGet = await fetch(
      `${baseUrl}/api/messenger/webhook?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=CHALLENGE_PHASE1_OK`
    );
    assert(
      wrongGet.status === 403,
      '3. رفض GET /api/messenger/webhook برمز 403 عند خطأ Verify Token'
    );

    // 3. POST signature verification
    const eventPayload = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'celebre_page_id',
          time: Date.now(),
          messaging: [
            {
              sender: { id: 'psid_test_1' },
              recipient: { id: 'celebre_page_id' },
              timestamp: Date.now(),
              message: { mid: 'mid.phase1.1', text: 'مرحبا' },
            },
          ],
        },
      ],
    });

    const missingSigPost = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: eventPayload,
    });
    assert(
      missingSigPost.status === 401,
      '4. رفض POST /api/messenger/webhook بدون توقيع X-Hub-Signature-256 برمز 401'
    );

    const badSigPost = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': `sha256=${'0'.repeat(64)}`,
      },
      body: eventPayload,
    });
    assert(
      badSigPost.status === 403,
      '5. رفض POST /api/messenger/webhook بتوقيع مزوّر برمز 403'
    );

    const validSigPost = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(eventPayload, TEST_APP_SECRET),
      },
      body: eventPayload,
    });
    const validSigText = await validSigPost.text();
    assert(
      validSigPost.status === 200 && validSigText === 'EVENT_RECEIVED',
      '6. قبول POST /api/messenger/webhook بتوقيع صحيح وإرجاع EVENT_RECEIVED'
    );

    // 4. Confirm unset META_APP_SECRET rejects POST safely
    delete process.env.META_APP_SECRET;
    const noSecretPost = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(eventPayload, TEST_APP_SECRET),
      },
      body: eventPayload,
    });
    assert(
      noSecretPost.status === 403,
      '7. رفض POST عند عدم ضبط META_APP_SECRET على الخادم (403)'
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevVerifyToken !== undefined) process.env.META_MESSENGER_VERIFY_TOKEN = prevVerifyToken;
    else delete process.env.META_MESSENGER_VERIFY_TOKEN;

    if (prevAppSecret !== undefined) process.env.META_APP_SECRET = prevAppSecret;
    else delete process.env.META_APP_SECRET;
  }

  // Verify zero DB mutations
  const afterBooking = await db.getBookingById('CLB-2026-5131');
  const afterFO = await db.getFactoryOrderById('FO-2026-109');
  const bookingsCountAfter = (await db.getBookings()).length;

  assert(
    JSON.stringify(afterBooking) === JSON.stringify(baselineBooking) &&
      JSON.stringify(afterFO) === JSON.stringify(baselineFO) &&
      bookingsCountAfter === bookingsCountBefore,
    '8. عدم إنشاء أي حجوزات أو تعديل قاعدة البيانات أو السجلات الحقيقية في المرحلة الأولى'
  );

  console.log(`\n================================================================`);
  console.log(`📊 النتيجة النهائية: نجح ${passed} من أصل ${total} اختبار`);
  console.log(`================================================================`);

  if (passed < total) {
    process.exit(1);
  }
  process.exit(0);
}

runTests().catch((err) => {
  console.error('❌ خطأ في اختبار المرحلة الأولى:', err);
  process.exit(1);
});
