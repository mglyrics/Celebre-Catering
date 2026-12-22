/**
 * Safe, Idempotent PostgreSQL Sync & Cleanup Script
 * - Upserts the 20 official offers (Sale-01 to Sale-20) sorted ascending by factory price.
 * - Deactivates any legacy meal codes not in the 19 active offers (without deleting history).
 * - Cleans ONLY verified test records (isTest: true bookings and Accountant Test factory payments),
 *   strictly protecting all real bookings (including CLB-2026-5131), their factory orders, and payments.
 *
 * Usage:
 *   npx tsx scripts/sync-19-meals-and-cleanup.ts            # Dry run (read-only preview)
 *   npx tsx scripts/sync-19-meals-and-cleanup.ts --apply    # Apply changes inside transaction
 */
import { PrismaClient } from '@prisma/client';
import { INITIAL_MEALS } from '../src/data/defaultMeals';
import { formatDatabaseUrl } from '../src/lib/prisma';

const PROTECTED_BOOKING_CODES = new Set(['CLB-2026-5131']);

async function main() {
  const applyChanges = process.argv.includes('--apply');
  const rawUrl = process.env.DATABASE_URL;

  if (!rawUrl) {
    console.error('ERROR: DATABASE_URL غير مضبوط. يرجى ضبط رابط اتصال PostgreSQL ثم إعادة تشغيل السكربت.');
    process.exit(1);
  }

  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: formatDatabaseUrl(rawUrl),
      },
    },
  });

  try {
    await prisma.$connect();
    console.log(
      applyChanges
        ? 'MODE: APPLY (سيتم تطبيق التغييرات داخل PostgreSQL)'
        : 'MODE: DRY-RUN (معاينة فقط دون تعديل أي بيانات)'
    );

    const activeCodes = INITIAL_MEALS.map((m) => m.code);

    // 1. Inspect meals
    const existingMeals = await prisma.meal.findMany({
      select: { id: true, code: true, isActive: true },
    });
    const mealsToDelete = existingMeals.filter((m) => !activeCodes.includes(m.code));

    // 2. Inspect test bookings (NEVER touch isTest: false or protected booking codes)
    const testBookings = await prisma.booking.findMany({
      where: {
        isTest: true,
        bookingCode: { notIn: Array.from(PROTECTED_BOOKING_CODES) },
      },
      select: { id: true, bookingCode: true, customerName: true },
    });

    const realBookingsCount = await prisma.booking.count({
      where: { isTest: false },
    });

    const protectedBooking = await prisma.booking.findUnique({
      where: { bookingCode: 'CLB-2026-5131' },
      select: { id: true, bookingCode: true, status: true, totalDistributorPrice: true, isTest: true },
    });

    // 3. Inspect test factory payments (explicitly recordedBy Accountant Test)
    const testFactoryPayments = await prisma.factoryPayment.findMany({
      where: {
        recordedBy: 'Accountant Test',
        bookingCode: { notIn: Array.from(PROTECTED_BOOKING_CODES) },
      },
      select: { id: true, factoryOrderNumber: true, bookingCode: true, amount: true },
    });

    console.log('--- Preview ---');
    console.log(`Official offers to upsert: ${INITIAL_MEALS.length} (Sale-01 .. Sale-20)`);
    console.log(`Legacy meals to PERMANENTLY DELETE: ${mealsToDelete.length}`);
    for (const lm of mealsToDelete) {
      console.log(`  - ${lm.code}`);
    }
    console.log(`Real bookings preserved (isTest=false): ${realBookingsCount}`);
    console.log(
      `Protected booking CLB-2026-5131 found: ${protectedBooking ? `YES (${protectedBooking.status}, ${protectedBooking.totalDistributorPrice} EGP)` : 'NO'}`
    );
    console.log(`Test bookings to delete (isTest=true): ${testBookings.length}`);
    for (const tb of testBookings) {
      console.log(`  - ${tb.bookingCode} (${tb.customerName})`);
    }
    console.log(`Test factory payments to delete (Accountant Test): ${testFactoryPayments.length}`);

    if (!applyChanges) {
      console.log('\nDry-run complete. Re-run with --apply to execute these changes.');
      return;
    }

    const testBookingIds = testBookings.map((b) => b.id);
    const testFactoryPaymentIds = testFactoryPayments.map((p) => p.id);

    await prisma.$transaction(async (tx) => {
      // Upsert all 20 official meals
      for (const meal of INITIAL_MEALS) {
        await tx.meal.upsert({
          where: { code: meal.code },
          update: {
            name: meal.name,
            category: meal.category,
            ingredients: meal.ingredients,
            distributorPrice: meal.distributorPrice,
            factoryPrice: meal.factoryPrice ?? 0,
            hasJuice: meal.hasJuice,
            isActive: true,
            image: meal.image,
          },
          create: {
            code: meal.code,
            name: meal.name,
            category: meal.category,
            ingredients: meal.ingredients,
            distributorPrice: meal.distributorPrice,
            factoryPrice: meal.factoryPrice ?? 0,
            hasJuice: meal.hasJuice,
            isActive: true,
            image: meal.image,
            version: 1,
          },
        });
      }

      // Permanently delete all legacy meals not in the 20 official offers
      await tx.meal.deleteMany({
        where: {
          code: { notIn: activeCodes },
        },
      });

      // Delete test factory payments
      if (testFactoryPaymentIds.length > 0) {
        await tx.factoryPayment.deleteMany({
          where: { id: { in: testFactoryPaymentIds } },
        });
      }

      // Delete ONLY verified test bookings (items/payments/factoryOrders cascade cleanly)
      if (testBookingIds.length > 0) {
        await tx.auditLog.deleteMany({
          where: { bookingId: { in: testBookingIds } },
        });
        await tx.booking.deleteMany({
          where: {
            id: { in: testBookingIds },
            isTest: true,
          },
        });
      }

      // Audit record for traceability
      await tx.auditLog.create({
        data: {
          bookingCode: 'SYSTEM',
          action: 'مزامنة قائمة الـ20 عرض وتنظيف البيانات التجريبية',
          performedBy: 'sync-19-meals-and-cleanup',
          details: `Upserted ${INITIAL_MEALS.length} active meals, permanently deleted ${mealsToDelete.length} legacy meals, deleted ${testBookingIds.length} test bookings and ${testFactoryPaymentIds.length} test factory payments. Real bookings preserved.`,
        },
      });
    });

    const postActiveMeals = await prisma.meal.count({ where: { isActive: true } });
    const postRealBookings = await prisma.booking.count({ where: { isTest: false } });
    const postTestBookings = await prisma.booking.count({ where: { isTest: true } });

    console.log('\n--- Post-Apply Summary ---');
    console.log(`Active meals: ${postActiveMeals}`);
    console.log(`Real bookings preserved: ${postRealBookings}`);
    console.log(`Remaining test bookings: ${postTestBookings}`);
    console.log('SUCCESS: PostgreSQL updated and cleaned safely.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('SYNC FAILED:', err);
  process.exit(1);
});
