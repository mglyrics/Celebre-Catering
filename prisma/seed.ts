import { PrismaClient } from '@prisma/client';
import { INITIAL_MEALS } from '../src/data/defaultMeals';

const prisma = new PrismaClient();

export async function seedMeals() {
  console.log(`[Seed] Seeding ${INITIAL_MEALS.length} official Celebre meals...`);

  const activeCodes = INITIAL_MEALS.map((m) => m.code);

  for (const meal of INITIAL_MEALS) {
    await prisma.meal.upsert({
      where: { code: meal.code },
      update: {
        name: meal.name,
        category: meal.category,
        ingredients: meal.ingredients,
        distributorPrice: meal.distributorPrice,
        factoryPrice: meal.factoryPrice ?? 0,
        hasJuice: meal.hasJuice,
        isActive: meal.isActive,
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
        isActive: meal.isActive,
        image: meal.image,
        version: 1,
      },
    });
  }

  // Deactivate any legacy meal codes not in the 19 active official offers
  const deactivated = await prisma.meal.updateMany({
    where: {
      code: { notIn: activeCodes },
      isActive: true,
    },
    data: { isActive: false },
  });

  const activeCount = await prisma.meal.count({ where: { isActive: true } });
  const totalCount = await prisma.meal.count();
  console.log(
    `[Seed] Synced ${activeCodes.length} meals (${activeCount} active, ${totalCount} total, ${deactivated.count} legacy deactivated).`
  );

  // Seed default admin users
  console.log('[Seed] Seeding default admin & factory users...');
  const bcrypt = await import('bcryptjs');
  const defaultAdminPass = process.env.ADMIN_PASSWORD || 'Celebre@2026';
  const adminHash = bcrypt.hashSync(defaultAdminPass, 10);
  const factoryHash = bcrypt.hashSync('Factory@2026', 10);

  await prisma.adminUser.upsert({
    where: { username: 'admin' },
    update: { passwordHash: adminHash },
    create: {
      username: 'admin',
      email: 'management@celebre-eg.com',
      name: 'إدارة سيليبري',
      role: 'super_admin',
      passwordHash: adminHash,
    },
  });

  await prisma.adminUser.upsert({
    where: { username: 'factory' },
    update: { passwordHash: factoryHash },
    create: {
      username: 'factory',
      email: 'factory@celebre-eg.com',
      name: 'مسؤول تشغيل المصنع',
      role: 'factory',
      passwordHash: factoryHash,
    },
  });
  console.log('[Seed] Successfully seeded admin & factory users.');
}

// Execute if run directly
if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  seedMeals()
    .catch((e) => {
      console.error('[Seed] Error during seeding:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
