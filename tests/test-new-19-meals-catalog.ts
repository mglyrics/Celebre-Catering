import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { INITIAL_MEALS, CELEBRE_CONFIG } from '../src/data/defaultMeals';
import { PUBLIC_MEAL_CATALOG, getMenuJsonLd, getPublicPageSeoMetadata, getAllSitemapUrls } from '../src/data/seoCatalog';
import { generateMenuPdfHtml } from '../src/server/menuPdfGenerator';
import { renderSeoHtmlForPath } from '../src/server/seoHtmlGenerator';
import { generateBookingPdfHtml } from '../src/server/bookingPdfGenerator';
import { buildBookingWhatsAppMessage } from '../src/server/metaService';

const EXPECTED_TABLE = [
  { code: 'Sale-01', factory: 30, distributor: 45, mustInclude: ['جاتوه', 'بيتي بان جبنة رومي كريمي', 'باتون ساليه', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-02', factory: 31, distributor: 46, mustInclude: ['جاتوه', 'بيتي بان جبنة رومي كريمي', 'ميني بيتزا', 'باتون ساليه', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-03', factory: 32, distributor: 47, mustInclude: ['جاتوه', 'بيتي بان جبنة رومي كريمي', 'فيتا/بسطرمة', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-04', factory: 34, distributor: 49, mustInclude: ['جاتوه', 'باتيه بالزبدة بأطعمة', 'جبنة رومي كريمي/زيتون/فيتا/بسطرمة', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-05', factory: 36, distributor: 51, mustInclude: ['جاتوه', 'فرنساوي لانشون كوردن بيف/بسطرمة', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-06', factory: 37, distributor: 52, mustInclude: ['جاتوه', 'بيتي بان جبنة رومي', 'بيتي بان لانشون كوردن بيف', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-07', factory: 37, distributor: 52, mustInclude: ['جاتوه', 'فرنساوي جبنة رومي', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-08', factory: 38, distributor: 53, mustInclude: ['جاتوه', 'فرنساوي تركي مدخن', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-09', factory: 40, distributor: 55, mustInclude: ['جاتوه', 'بيتي بان جبنة رومي', 'بيتي بان تركي مدخن', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-10', factory: 42, distributor: 57, mustInclude: ['جاتوه', 'فرنساوي كفتة مشوية', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-11', factory: 42, distributor: 57, mustInclude: ['جاتوه', 'فرنساوي بانيه', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-12', factory: 44, distributor: 59, mustInclude: ['جاتوه', 'فرنساوي جبنة رومي', 'فرنساوي لانشون بسطرمة', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-13', factory: 45, distributor: 60, mustInclude: ['جاتوه', 'بيتي بان بانيه بلدي', 'بيتي بان جبنة رومي', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-14', factory: 45, distributor: 60, mustInclude: ['جاتوه', 'بيتي بان كفتة مشوية', 'بيتي بان جبنة رومي', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-15', factory: 46, distributor: 61, mustInclude: ['جاتوه', 'فرنساوي جبنة رومي', 'فرنساوي تركي مدخن', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-16', factory: 49, distributor: 64, mustInclude: ['جاتوه', 'بيتي بان بانيه بلدي', 'بيتي بان كفتة مشوية', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-17', factory: 53, distributor: 73, mustInclude: ['جاتوه', 'فرنساوي بانيه', 'فرنساوي جبنة رومي', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-18', factory: 53, distributor: 73, mustInclude: ['جاتوه', 'فرنساوي كفتة مشوية', 'فرنساوي جبنة رومي', 'عصير جهينة', 'شوكة ومنديل'] },
  { code: 'Sale-19', factory: 60, distributor: 80, mustInclude: ['جاتوه', 'فرنساوي كفتة مشوية', 'فرنساوي بانيه', 'عصير جهينة', 'شوكة ومنديل'] },
];

async function run() {
  // Isolate DB to temp directory so production/local data/db.json is never mutated by booking tests
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'celebre-19-meals-test-'));
  process.env.CELEBRE_TEST_DB_DIR = tempDir;

  const { db, FACTORY_PEPSI_ACCOUNTING } = await import('../src/server/db');
  const {
    buildWelcomeCategoryReply,
    buildCategoryMenuReply,
    calculateMessengerCartPricing,
  } = await import('../src/server/messengerBookingFlow');

  console.log('--- CHECK 1: Exactly 19 active meals (Sale-01..Sale-19) ascending by factory price ---');
  assert.equal(INITIAL_MEALS.length, 19, 'INITIAL_MEALS must have 19 offers');
  assert.equal(PUBLIC_MEAL_CATALOG.length, 19, 'PUBLIC_MEAL_CATALOG must have 19 offers');
  for (let i = 0; i < EXPECTED_TABLE.length; i++) {
    const exp = EXPECTED_TABLE[i];
    const m = INITIAL_MEALS[i];
    assert.equal(m.code, exp.code, `Code mismatch at index ${i}`);
    assert.equal(m.name, exp.code, `Meal ${exp.code} must not have a descriptive subtitle`);
    assert.equal(m.factoryPrice, exp.factory, `Factory price mismatch for ${exp.code}`);
    assert.equal(m.distributorPrice, exp.distributor, `Distributor price mismatch for ${exp.code}`);
    assert.equal(m.isActive, true, `${exp.code} must be active`);
    assert.equal(m.hasJuice, true, `${exp.code} must have juice`);
    for (const part of exp.mustInclude) {
      assert.ok(m.ingredients.includes(part), `${exp.code} missing ingredient: ${part}`);
    }
    if (i > 0) {
      assert.ok(
        (m.factoryPrice ?? 0) >= (INITIAL_MEALS[i - 1].factoryPrice ?? 0),
        `Meals must be ascending by factory price at ${m.code}`
      );
    }
  }
  console.log('✅ CHECK 1 PASSED');

  console.log('--- CHECK 2: Zero mix_box / sandwich_box / legacy terms / subtitles in customer outputs ---');
  const forbidden = ['mix_box', 'sandwich_box', 'ميكس بوكس', 'سندوتش بوكس', 'ساندوتش بوكس', 'ميكس سندوتش', 'عصير بخيرة', 'عرض Sale-01 -', 'Sale-01 (Sale-01)', 'Sale-01 — Sale-01', 'Sale-01 | Sale-01'];
  const baseHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const publicMeals = await db.getMeals(false);
  assert.equal(publicMeals.length, 19, 'db.getMeals(false) must return exactly 19 active meals');

  const menuPdfHtml = generateMenuPdfHtml(publicMeals, false);
  const seoHome = renderSeoHtmlForPath(baseHtml, '/').html;
  const seoMenu = renderSeoHtmlForPath(baseHtml, '/menu/').html;
  const seoMeal = renderSeoHtmlForPath(baseHtml, `/meals/${PUBLIC_MEAL_CATALOG[0].slug}/`).html;
  const seoPolicies = renderSeoHtmlForPath(baseHtml, '/policies/').html;
  const sitemapXml = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
  const welcome = buildWelcomeCategoryReply();
  const page1 = buildCategoryMenuReply(publicMeals, 'standard', 1, 0);
  const page2 = buildCategoryMenuReply(publicMeals, 'standard', 2, 0);
  const page3 = buildCategoryMenuReply(publicMeals, 'standard', 3, 0);

  assert.equal(page1.totalPages, 3, '19 meals at 7 per page must span 3 pages');
  assert.ok(page1.text.includes('Sale-01') && page1.text.includes('Sale-07'));
  assert.ok(page2.text.includes('Sale-08') && page2.text.includes('Sale-14'));
  assert.ok(page3.text.includes('Sale-15') && page3.text.includes('Sale-19'));

  const allCustomerStrings = [
    JSON.stringify(PUBLIC_MEAL_CATALOG),
    JSON.stringify(getMenuJsonLd()),
    JSON.stringify(getPublicPageSeoMetadata('home')),
    JSON.stringify(getPublicPageSeoMetadata('menu')),
    JSON.stringify(getAllSitemapUrls()),
    menuPdfHtml,
    seoHome,
    seoMenu,
    seoMeal,
    seoPolicies,
    sitemapXml,
    JSON.stringify(welcome),
    JSON.stringify(page1),
    JSON.stringify(page2),
    JSON.stringify(page3),
  ];

  for (const word of forbidden) {
    for (const s of allCustomerStrings) {
      assert.ok(!s.includes(word), `Forbidden legacy term "${word}" found in customer output!`);
    }
  }
  console.log('✅ CHECK 2 PASSED');

  console.log('--- CHECK 3: Exact distributor prices match all 19 offers ---');
  for (const exp of EXPECTED_TABLE) {
    const pub = publicMeals.find((m) => m.code === exp.code);
    assert.ok(pub, `Missing public meal ${exp.code}`);
    assert.equal(pub.distributorPrice, exp.distributor, `Public price mismatch for ${exp.code}`);
  }
  console.log('✅ CHECK 3 PASSED');

  console.log('--- CHECK 4: Zero factoryPrice exposure in public outputs ---');
  for (const m of publicMeals) {
    assert.equal('factoryPrice' in m && m.factoryPrice !== undefined, false, `factoryPrice leaked on ${m.code}!`);
  }
  for (const s of [
    JSON.stringify(PUBLIC_MEAL_CATALOG),
    seoHome,
    seoMenu,
    seoMeal,
    menuPdfHtml,
    JSON.stringify(page1),
  ]) {
    assert.ok(!s.includes('factoryPrice'), 'factoryPrice key leaked in public output!');
  }
  console.log('✅ CHECK 4 PASSED');

  console.log('--- CHECK 5 & 6: Can replacement (+12 EGP no double-counting) & No-juice (-5 EGP) ---');
  assert.equal(CELEBRE_CONFIG.drinkAdjustments.pepsiExtra, 12);
  assert.equal(CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount, 5);
  assert.equal(FACTORY_PEPSI_ACCOUNTING.pepsiCostAddition, 12);
  assert.equal(FACTORY_PEPSI_ACCOUNTING.netAdjustment, 6); // -5 juice -1 package +12 can = +6 net
  assert.equal(CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer, 20);
  assert.equal(CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer, 15);
  assert.equal(CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceFactory, 10);
  assert.equal(CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceFactory, 5);

  const messengerCart = calculateMessengerCartPricing(
    [
      { mealCode: 'Sale-01', quantity: 20, drinkOption: 'pepsi', orientalSweetOption: 'none' }, // 45 + 12 = 57 * 20 = 1140
      { mealCode: 'Sale-01', quantity: 20, drinkOption: 'no_juice', orientalSweetOption: 'none' }, // 45 - 5 = 40 * 20 = 800
      { mealCode: 'Sale-19', quantity: 10, drinkOption: 'standard', orientalSweetOption: 'none' }, // 80 * 10 = 800
    ],
    publicMeals
  );
  assert.equal(messengerCart.totalMealsCount, 50);
  assert.equal(messengerCart.totalDistributorPrice, 1140 + 800 + 800);
  console.log('✅ CHECK 5 & 6 PASSED');

  console.log('--- CHECK 7: End-to-end Booking, Factory Order, PDF, WhatsApp, and Admin Tracking ---');
  const booking = await db.createBooking({
    customerName: 'عميل اختبار القائمة الجديدة',
    customerPhone: '01012345678',
    preferredContact: 'whatsapp',
    eventName: 'حفل اختبار',
    eventDate: '2027-01-20',
    deliveryTime: '18:00',
    deliveryGovernorate: 'القاهرة',
    deliveryAddress: 'مدينة نصر',
    items: [
      { mealCode: 'Sale-01', quantity: 20, drinkOption: 'pepsi', orientalSweetOption: 'none' }, // dist: (45+12)*20=1140, fact: (30+6)*20=720
      { mealCode: 'Sale-01', quantity: 20, drinkOption: 'no_juice', orientalSweetOption: 'none' }, // dist: (45-5)*20=800, fact: (30-6)*20=480
      { mealCode: 'Sale-19', quantity: 10, drinkOption: 'standard', orientalSweetOption: 'add_with_juice' }, // dist: (80+20)*10=1000, fact: (60+10)*10=700
    ],
  });
  assert.equal(booking.totalMealsCount, 50);
  assert.equal(booking.totalDistributorPrice, 2940);
  assert.equal(booking.totalFactoryPrice, 1900);
  assert.equal(booking.profitMargin, 1040);

  const factoryOrder = await db.createFactoryOrder(booking.id, 'اختبار');
  assert.equal(factoryOrder.factoryCostTotal, 1900);
  const bookingPdf = generateBookingPdfHtml(booking, false);
  assert.ok(bookingPdf.includes('+12 ج'), 'Booking PDF must show +12 EGP can label');
  assert.ok(bookingPdf.includes('-5 ج'), 'Booking PDF must show -5 EGP no-juice label');
  assert.ok(!bookingPdf.includes('factoryPrice'), 'Booking PDF must never leak factoryPrice');

  const wa = buildBookingWhatsAppMessage(booking);
  assert.ok(wa.messageText.includes('(+12ج)'), 'WhatsApp summary must show (+12ج)');
  assert.ok(wa.messageText.includes('عصير جهينة'), 'WhatsApp summary must show عصير جهينة');

  // Verify tracking strips factory prices
  const tracked = await db.trackBooking(booking.bookingCode, booking.securityCode);
  assert.ok(tracked, 'Tracking must return booking');
  assert.equal((tracked as any).totalFactoryPrice, undefined);
  assert.equal((tracked as any).profitMargin, undefined);
  console.log('✅ CHECK 7 PASSED');

  console.log('--- CHECK 8: Cleaned data/db.json preserves real booking & factory order ---');
  const realDb = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'data/db.json'), 'utf8'));
  const activeReal = realDb.meals.filter((m: any) => m.isActive);
  const archivedReal = realDb.meals.filter((m: any) => !m.isActive);
  assert.equal(activeReal.length, 19, 'data/db.json must have 19 active meals');
  assert.equal(archivedReal.length, 18, 'data/db.json must preserve 18 archived legacy meals');
  assert.equal(realDb.bookings.length, 1, 'Only the real booking must remain after cleanup');
  assert.equal(realDb.bookings[0].bookingCode, 'CLB-2026-5131', 'Real booking CLB-2026-5131 must be preserved');
  assert.equal(realDb.bookings[0].isTest, false, 'Remaining booking must not be marked test');
  assert.equal(realDb.payments.length, 0, 'Test payments must be removed');
  assert.equal(realDb.factoryOrders.length, 1, 'Real factory order must be preserved');
  assert.equal(realDb.factoryOrders[0].orderNumber, 'FO-2026-109', 'Factory order FO-2026-109 must be preserved');
  assert.equal(realDb.factoryPayments.length, 0, 'Orphaned test factory payments must be removed');
  assert.equal(realDb.adminUsers.length, 2, 'Admin users must be preserved');
  console.log('✅ CHECK 8 PASSED');

  // Clean up temp dir
  fs.rmSync(tempDir, { recursive: true, force: true });
  console.log('\n🎉 ALL 8 VERIFICATION CHECKS PASSED SUCCESSFULLY!');
}

run().catch((err) => {
  console.error('❌ TEST FAILED:', err);
  process.exit(1);
});
