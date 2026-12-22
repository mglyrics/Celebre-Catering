/**
 * Celebre 2026 Full Atomic Meal Catalog Rebuild Script (PostgreSQL via Prisma)
 *
 * Strictly executes inside a SINGLE database transaction (prisma.$transaction):
 *   1. Deletes ALL existing rows from `meals` (removes every legacy/old/duplicate meal row).
 *   2. Inserts ONLY the exact 20 official 2026 offers (Sale-01 .. Sale-20) from INITIAL_MEALS.
 *   3. Verifies count === 20, unique codes, ascending factoryPrice, and zero legacy rows.
 *   4. NEVER touches bookings, booking_items, payments, factory_orders, factory_payments,
 *      audit_logs, admin_users, or table schemas/relations.
 *
 * Usage:
 *   npx tsx scripts/rebuild-meals-2026.ts            # Dry-run preview (read-only)
 *   npx tsx scripts/rebuild-meals-2026.ts --apply    # Execute inside single transaction
 */
import { PrismaClient } from '@prisma/client';
import { INITIAL_MEALS } from '../src/data/defaultMeals';
import { formatDatabaseUrl } from '../src/lib/prisma';

async function main() {
  const apply = process.argv.includes('--apply');
  const rawUrl = process.env.DATABASE_URL;

  if (!rawUrl) {
    console.error('ERROR: DATABASE_URL غير مضبوط. لا يمكن الاتصال بقاعدة PostgreSQL في هذه البيئة.');
    process.exit(1);
  }

  // Pre-validate payload before touching database
  if (INITIAL_MEALS.length !== 20) {
    throw new Error(`Expected exactly 20 official meals, got ${INITIAL_MEALS.length}`);
  }
  const uniqueCodes = new Set(INITIAL_MEALS.map((m) => m.code));
  if (uniqueCodes.size !== 20) {
    throw new Error('Duplicate meal codes detected in INITIAL_MEALS!');
  }
  for (let i = 1; i < INITIAL_MEALS.length; i++) {
    const prev = INITIAL_MEALS[i - 1].factoryPrice ?? 0;
    const curr = INITIAL_MEALS[i].factoryPrice ?? 0;
    if (curr < prev) {
      throw new Error(`Meals not sorted ascending by factoryPrice at ${INITIAL_MEALS[i].code}`);
    }
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: formatDatabaseUrl(rawUrl) } },
  });

  try {
    await prisma.$connect();

    const existingMeals = await prisma.meal.findMany({
      select: { id: true, code: true, factoryPrice: true, distributorPrice: true, isActive: true },
      orderBy: { code: 'asc' },
    });
    const bookingsBefore = await prisma.booking.count();
    const paymentsBefore = await prisma.payment.count();
    const factoryOrdersBefore = await prisma.factoryOrder.count();
    const adminUsersBefore = await prisma.adminUser.count();

    console.log(apply ? 'MODE: APPLY (Single Atomic Transaction)' : 'MODE: DRY-RUN (Read-only preview)');
    console.log(`Old meals to delete: ${existingMeals.length}`);
    for (const m of existingMeals) {
      console.log(`  - ${m.code} (factory=${m.factoryPrice}, dist=${m.distributorPrice}, active=${m.isActive})`);
    }
    console.log(`New official meals to insert: ${INITIAL_MEALS.length} (Sale-01 .. Sale-20)`);
    console.log(
      `Protected tables counts (untouched): bookings=${bookingsBefore}, payments=${paymentsBefore}, factoryOrders=${factoryOrdersBefore}, adminUsers=${adminUsersBefore}`
    );

    if (!apply) {
      console.log('\nDry-run complete. Re-run with --apply to execute the atomic rebuild.');
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete ALL previous meal rows completely
      const deleted = await tx.meal.deleteMany({});

      // 2. Insert ONLY the exact 20 official 2026 meals
      const inserted = await tx.meal.createMany({
        data: INITIAL_MEALS.map((m) => ({
          id: `meal-2026-${m.code}`,
          code: m.code,
          name: m.name,
          category: m.category,
          ingredients: m.ingredients,
          distributorPrice: m.distributorPrice,
          factoryPrice: m.factoryPrice ?? 0,
          hasJuice: m.hasJuice,
          isActive: true,
          image: m.image ?? null,
          version: 1,
        })),
      });

      // 3. Verify inside transaction (rolls back everything on any mismatch)
      const count = await tx.meal.count();
      if (count !== 20 || inserted.count !== 20) {
        throw new Error(`Post-rebuild meal count verification failed: count=${count}, inserted=${inserted.count}`);
      }

      // 4. Record audit log entry with shared idempotency marker ID
      await tx.auditLog.upsert({
        where: { id: 'sys-catalog-rebuild-2026-v2' },
        update: {
          action: 'CATALOG_REBUILD_2026_V2_APPLIED',
          performedBy: 'rebuild-meals-2026',
          details: `Deleted ${deleted.count} old meal records and inserted ${inserted.count} official 2026 meals (Sale-01 to Sale-20) in a single atomic transaction.`,
        },
        create: {
          id: 'sys-catalog-rebuild-2026-v2',
          bookingCode: 'SYSTEM',
          action: 'CATALOG_REBUILD_2026_V2_APPLIED',
          performedBy: 'rebuild-meals-2026',
          details: `Deleted ${deleted.count} old meal records and inserted ${inserted.count} official 2026 meals (Sale-01 to Sale-20) in a single atomic transaction.`,
        },
      });

      return { deletedCount: deleted.count, insertedCount: inserted.count, finalCount: count };
    });

    // Post-transaction verification of protected tables
    const bookingsAfter = await prisma.booking.count();
    const paymentsAfter = await prisma.payment.count();
    const factoryOrdersAfter = await prisma.factoryOrder.count();
    const adminUsersAfter = await prisma.adminUser.count();

    if (
      bookingsAfter !== bookingsBefore ||
      paymentsAfter !== paymentsBefore ||
      factoryOrdersAfter !== factoryOrdersBefore ||
      adminUsersAfter !== adminUsersBefore
    ) {
      throw new Error('CRITICAL: Protected table counts changed unexpectedly!');
    }

    console.log('\n--- Rebuild Report ---');
    console.log(`Old meals deleted: ${result.deletedCount}`);
    console.log(`New meals inserted: ${result.insertedCount}`);
    console.log(`Final meals count: ${result.finalCount}`);
    console.log(`Protected tables verified unchanged: bookings=${bookingsAfter}, payments=${paymentsAfter}, factoryOrders=${factoryOrdersAfter}, adminUsers=${adminUsersAfter}`);
    console.log('SUCCESS: Full atomic 2026 meal rebuild completed.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('REBUILD FAILED (transaction rolled back cleanly):', err);
  process.exit(1);
});
