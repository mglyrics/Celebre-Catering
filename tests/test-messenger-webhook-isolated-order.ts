import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import app from '../src/server/api';
import { db } from '../src/server/db';
import {
  clearIsolatedTestBookings,
  getIsolatedTestBookingById,
  getIsolatedTestDbPath,
} from '../src/server/isolatedTestStore';

function signMetaPayload(rawBody: string, secret: string): string {
  const digest = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  return `sha256=${digest}`;
}

function sha256File(filePath: string): string {
  if (!fs.existsSync(filePath)) return 'MISSING';
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

async function runIsolatedWebhookOrderTest() {
  console.log('================================================================');
  console.log('🧪 تنفيذ اختبار Webhook الفعلي في بيئة اختبار معزولة تمامًا');
  console.log('   المستخدم التجريبي: test_user_001 | الطلب: 2 × Sale-11 (78 ج)');
  console.log('================================================================\n');

  const prodDbFile = path.resolve(process.cwd(), 'data', 'db.json');
  const prodHashBefore = sha256File(prodDbFile);
  const prodBookingsBefore = (await db.getBookings()).length;
  const protectedBookingBefore = await db.getBookingById('CLB-2026-5131');
  const protectedFactoryBefore = await db.getFactoryOrderById('FO-2026-109');

  clearIsolatedTestBookings();

  const prevVerifyToken = process.env.META_MESSENGER_VERIFY_TOKEN;
  const prevAppSecret = process.env.META_APP_SECRET;
  const TEST_SECRET = `isolated_test_secret_${crypto.randomBytes(12).toString('hex')}`;
  const TEST_VERIFY_TOKEN = `isolated_verify_${crypto.randomBytes(8).toString('hex')}`;

  process.env.META_APP_SECRET = TEST_SECRET;
  process.env.META_MESSENGER_VERIFY_TOKEN = TEST_VERIFY_TOKEN;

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

  try {
    // 1. Actual signed Messenger Webhook POST for test_user_001 ordering 2 x Sale-11 (78 EGP)
    const testWebhookBody = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'celebre_isolated_test_page',
          time: Date.now(),
          messaging: [
            {
              sender: { id: 'test_user_001' },
              recipient: { id: 'celebre_isolated_test_page' },
              timestamp: Date.now(),
              message: {
                mid: 'mid.isolated.test_user_001.sale11',
                text: 'TEST_BOOKING: Sale-11 x 2',
              },
            },
          ],
        },
      ],
    });

    const res = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(testWebhookBody, TEST_SECRET),
      },
      body: testWebhookBody,
    });

    const responseJson = await res.json();
    console.log('\n📩 الاستجابة الفعلية من POST /api/messenger/webhook:');
    console.log(`HTTP Status: ${res.status}`);
    console.log(JSON.stringify(responseJson, null, 2));
    console.log('');

    assert(
      res.status === 200 &&
        responseJson?.ok === true &&
        responseJson?.status === 'SUCCESS' &&
        typeof responseJson?.booking_id === 'string' &&
        responseJson.booking_id.startsWith('TEST-BK-') &&
        responseJson.test_user_id === 'test_user_001' &&
        responseJson.total_meals === 2 &&
        responseJson.total_amount_egp === 78,
      '1. تنفيذ Webhook وإرجاع booking_id تجريبي وإجمالي 78 جنيهًا لـ test_user_001',
      `booking_id=${responseJson?.booking_id}`
    );

    // 2. Verify actual INSERT persisted inside the isolated sandbox store
    const storedRecord = getIsolatedTestBookingById(responseJson.booking_id);
    console.log('🗄️ السجل المقروء فعليًا من مخزن الاختبار المعزول:');
    console.log(`Sandbox Path: ${getIsolatedTestDbPath()}`);
    console.log(JSON.stringify(storedRecord, null, 2));
    console.log('');

    assert(
      Boolean(storedRecord) &&
        storedRecord?.booking_id === responseJson.booking_id &&
        storedRecord?.table === 'test_webhook_bookings' &&
        storedRecord?.environment === 'ISOLATED_TEST_SANDBOX' &&
        storedRecord?.test_user_id === 'test_user_001' &&
        storedRecord?.items?.[0]?.meal_code === 'Sale-11' &&
        storedRecord?.items?.[0]?.quantity === 2 &&
        storedRecord?.items?.[0]?.unit_price === 39 &&
        storedRecord?.total_amount_egp === 78,
      '2. تأكيد تنفيذ INSERT الفعلي داخل البيئة المعزولة (test_webhook_bookings) ومطابقة السجل'
    );

    // 3. Guard check: Real customer name/phone MUST be strictly blocked
    const forbiddenCustomerPayload = JSON.stringify({
      object: 'page',
      entry: [
        {
          id: 'celebre_isolated_test_page',
          time: Date.now(),
          messaging: [
            {
              sender: { id: 'test_user_001' },
              recipient: { id: 'celebre_isolated_test_page' },
              timestamp: Date.now(),
              message: {
                mid: 'mid.blocked.real_customer',
                text: 'محمود 01158855911 Sale-11 x 2',
              },
            },
          ],
        },
      ],
    });

    const blockedRes = await fetch(`${baseUrl}/api/messenger/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signMetaPayload(forbiddenCustomerPayload, TEST_SECRET),
      },
      body: forbiddenCustomerPayload,
    });
    const blockedJson = await blockedRes.json();
    assert(
      blockedRes.status === 400 && blockedJson?.code === 'REAL_CUSTOMER_DATA_FORBIDDEN',
      '3. رفض ومنع استخدام أي اسم أو رقم عميل حقيقي في بيئة الاختبار',
      `status=${blockedRes.status}, code=${blockedJson?.code}`
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevVerifyToken !== undefined) process.env.META_MESSENGER_VERIFY_TOKEN = prevVerifyToken;
    else delete process.env.META_MESSENGER_VERIFY_TOKEN;

    if (prevAppSecret !== undefined) process.env.META_APP_SECRET = prevAppSecret;
    else delete process.env.META_APP_SECRET;
  }

  // 4. Verify production data/db.json and protected real bookings are 100% untouched
  const prodHashAfter = sha256File(prodDbFile);
  const prodBookingsAfter = (await db.getBookings()).length;
  const protectedBookingAfter = await db.getBookingById('CLB-2026-5131');
  const protectedFactoryAfter = await db.getFactoryOrderById('FO-2026-109');

  assert(
    prodHashBefore === prodHashAfter &&
      prodBookingsBefore === prodBookingsAfter &&
      JSON.stringify(protectedBookingBefore) === JSON.stringify(protectedBookingAfter) &&
      JSON.stringify(protectedFactoryBefore) === JSON.stringify(protectedFactoryAfter),
    '4. عدم تأثر بيانات الإنتاج أو data/db.json أو الحجز CLB-2026-5131 أو أمر المصنع FO-2026-109 نهائيًا',
    `bookingsCount=${prodBookingsAfter} (unchanged), dbHashMatch=${prodHashBefore === prodHashAfter}`
  );

  console.log('\n================================================================');
  console.log(`📊 النتيجة النهائية: نجح ${passed} من أصل ${total} اختبار`);
  console.log('================================================================');

  if (passed < total) {
    process.exit(1);
  }
  process.exit(0);
}

runIsolatedWebhookOrderTest().catch((err) => {
  console.error('❌ خطأ في اختبار Webhook المعزول:', err);
  process.exit(1);
});
