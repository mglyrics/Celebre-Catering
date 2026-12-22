import fs from 'fs';
import path from 'path';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { Meal, Booking, BookingStatus, PaymentRecord, FactoryOrder, FactoryPayment, FactoryPaymentStatus, FactoryPaymentType, AuditLog, AdminUser, DrinkModification, OrientalSweetOption } from '../types';
import { INITIAL_MEALS, CELEBRE_CONFIG, ORIENTAL_SWEET_CONFIG } from '../data/defaultMeals';

/**
 * Independent Factory Accounting Configuration for Drink Modifications:
 * 1. Juice Removal (no_juice): Deduct 5 EGP + 1 EGP package = -6 EGP from factory base price.
 * 2. Juice Replacement with Can (pepsi):
 *    - Deduct 5 EGP (juice) + 1 EGP (package) + add 12 EGP (can) = +6 EGP net.
 * Customer and distributor prices use CELEBRE_CONFIG adjustments (-5 / +12).
 */
export const FACTORY_PEPSI_ACCOUNTING = {
  juiceCostDeduction: 5,
  packageCostDeduction: 1,
  totalJuiceDeduction: 6,
  pepsiCostAddition: 12,
  netAdjustment: 6,
} as const;

const VALID_FACTORY_PAYMENT_TYPES: FactoryPaymentType[] = ['DEPOSIT', 'INSTALLMENT', 'FINAL_SETTLEMENT', 'GENERAL'];
const VALID_FACTORY_PAYMENT_METHODS = ['instapay', 'bank_transfer', 'cash', 'vodafone_cash', 'other'] as const;

export function normalizeFactoryPaymentType(val?: string | null): FactoryPaymentType {
  const upper = (val || '').trim().toUpperCase();
  return (VALID_FACTORY_PAYMENT_TYPES as string[]).includes(upper) ? (upper as FactoryPaymentType) : 'GENERAL';
}

export function normalizeFactoryPaymentMethod(val?: string | null): string {
  const clean = (val || '').trim().toLowerCase();
  return (VALID_FACTORY_PAYMENT_METHODS as readonly string[]).includes(clean) ? clean : 'cash';
}

export function calculateFactoryPaymentStatus(paidAmount: number, costTotal: number): FactoryPaymentStatus {
  const paid = Math.round((paidAmount || 0) * 100) / 100;
  const cost = Math.round((costTotal || 0) * 100) / 100;
  if (paid <= 0) return 'UNPAID';
  if (paid < cost) return 'PARTIALLY_PAID';
  if (paid === cost) return 'FULLY_PAID';
  return 'OVERPAID';
}

export function formatFactoryPaymentTypeLabel(paymentType?: string): string {
  switch (normalizeFactoryPaymentType(paymentType)) {
    case 'DEPOSIT':
      return 'عربون تشغيل';
    case 'INSTALLMENT':
      return 'دفعة مالية';
    case 'FINAL_SETTLEMENT':
      return 'تسوية ختامية';
    default:
      return 'دفعة للمصنع';
  }
}

export function formatFactoryPaymentMethodLabel(method?: string): string {
  switch ((method || '').toLowerCase()) {
    case 'instapay':
      return 'إنستاباي';
    case 'bank_transfer':
      return 'تحويل بنكي';
    case 'cash':
      return 'نقدي';
    case 'vodafone_cash':
      return 'فودافون كاش';
    default:
      return 'أخرى';
  }
}

function mapFactoryPaymentRecord(p: any): FactoryPayment {
  return {
    id: p.id,
    factoryOrderId: p.factoryOrderId,
    factoryOrderNumber: p.factoryOrderNumber,
    bookingId: p.bookingId,
    bookingCode: p.bookingCode,
    amount: Number(p.amount) || 0,
    method: p.method || 'cash',
    paymentType: normalizeFactoryPaymentType(p.paymentType),
    date: p.date,
    notes: p.notes || undefined,
    receiptNumber: p.receiptNumber || undefined,
    recordedBy: p.recordedBy || 'الإدارة',
    status: (p.status || 'VALID') as 'VALID' | 'CANCELLED',
    cancelledBy: p.cancelledBy || undefined,
    cancelledAt: p.cancelledAt instanceof Date ? p.cancelledAt.toISOString() : (p.cancelledAt || undefined),
    cancelReason: p.cancelReason || undefined,
    createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : (p.createdAt || new Date().toISOString()),
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : (p.updatedAt || undefined),
  };
}

function hydrateFactoryOrderFinancials(fo: any, rawPayments?: any[]): FactoryOrder {
  let parsedItems = Array.isArray(fo.items) ? fo.items : [];
  if (!Array.isArray(fo.items) && typeof fo.itemsJson === 'string') {
    try {
      parsedItems = JSON.parse(fo.itemsJson);
    } catch {}
  }
  const itemsTotal = parsedItems.reduce((acc: number, item: any) => acc + (Number(item.totalFactoryPrice) || 0), 0);
  const costTotal = (fo.factoryCostTotal !== undefined && fo.factoryCostTotal !== null && Number(fo.factoryCostTotal) > 0)
    ? Number(fo.factoryCostTotal)
    : itemsTotal;

  const sourcePayments = rawPayments !== undefined ? rawPayments : (Array.isArray(fo.payments) ? fo.payments : []);
  const paymentsList: FactoryPayment[] = sourcePayments.map(mapFactoryPaymentRecord);
  const validPayments = paymentsList.filter(p => p.status === 'VALID');
  const paidAmount = validPayments.reduce((sum, p) => sum + p.amount, 0);
  const remainingAmount = costTotal - paidAmount;
  const paymentStatus = calculateFactoryPaymentStatus(paidAmount, costTotal);

  return {
    id: fo.id,
    orderNumber: fo.orderNumber,
    bookingId: fo.bookingId,
    bookingCode: fo.bookingCode,
    version: fo.version || 1,
    status: fo.status as any,
    eventDate: fo.eventDate,
    deliveryTime: fo.deliveryTime,
    deliveryLocation: fo.deliveryLocation,
    factoryCostTotal: costTotal,
    paidToFactoryAmount: paidAmount,
    remainingToFactoryAmount: remainingAmount,
    paymentStatus,
    payments: paymentsList,
    items: parsedItems,
    packagingNotes: fo.packagingNotes || '',
    sentBy: fo.sentBy || undefined,
    sentAt: fo.sentAt || undefined,
    createdAt: fo.createdAt instanceof Date ? fo.createdAt.toISOString() : (fo.createdAt || new Date().toISOString()),
    updatedAt: fo.updatedAt instanceof Date ? fo.updatedAt.toISOString() : (fo.updatedAt || new Date().toISOString()),
  };
}

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || 
  process.env.AWS_LAMBDA_FUNCTION_NAME || 
  process.env.LAMBDA_TASK_ROOT
);

const DATA_DIR = process.env.CELEBRE_TEST_DB_DIR
  ? path.resolve(process.env.CELEBRE_TEST_DB_DIR)
  : IS_SERVERLESS
  ? path.resolve('/tmp', 'celebre-data')
  : path.resolve(process.cwd(), 'data');

const DB_FILE = path.resolve(DATA_DIR, 'db.json');

export type BookingSourceType = 'الموقع الإلكتروني' | 'Facebook Messenger' | 'غير محدد';

export function resolveBookingSource(
  booking?: { source?: string | null } | null
): BookingSourceType {
  if (booking?.source === 'Facebook Messenger') return 'Facebook Messenger';
  if (booking?.source === 'الموقع الإلكتروني') return 'الموقع الإلكتروني';
  return 'غير محدد';
}

interface DatabaseSchema {
  meals: Meal[];
  bookings: Booking[];
  payments: PaymentRecord[];
  factoryOrders: FactoryOrder[];
  factoryPayments: FactoryPayment[];
  auditLogs: AuditLog[];
  adminUsers: (AdminUser & { passwordHash: string })[];
  factoryOrderCounter: number;
}

import { prisma, getPrismaClient } from '../lib/prisma';
import { logServerError, sanitizeError, SanitizedErrorInfo } from './safeLogger';
import { ensureColumnsReady } from './schemaInit';

function isMissingBookingSourceOrIdempotencyColumnError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  const columnMeta = String(err?.meta?.column || '');
  const hasColumnName =
    msg.includes('bookings.source') ||
    msg.includes('bookings.idempotencyKey') ||
    msg.includes('"source"') ||
    msg.includes('"idempotencyKey"') ||
    columnMeta.includes('source') ||
    columnMeta.includes('idempotencyKey');
  return (code === 'P2022' && (hasColumnName || columnMeta === '' || msg.includes('column'))) || hasColumnName;
}

const LEGACY_BOOKING_SELECT = {
  id: true,
  bookingCode: true,
  securityCode: true,
  customerName: true,
  customerPhone: true,
  customerWhatsapp: true,
  preferredContact: true,
  eventName: true,
  eventDate: true,
  deliveryTime: true,
  deliveryGovernorate: true,
  deliveryAddress: true,
  notes: true,
  totalMealsCount: true,
  totalDistributorPrice: true,
  totalFactoryPrice: true,
  profitMargin: true,
  paidAmount: true,
  remainingAmount: true,
  status: true,
  statusNotes: true,
  isTest: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const;

function isSchemaMismatchError(err: any): boolean {
  const msg = String(err?.message || '');
  const code = String(err?.code || '');
  return (
    code === 'P2021' ||
    code === 'P2022' ||
    msg.includes('paymentType') ||
    msg.includes('factory_payments') ||
    msg.includes('factory_orders') ||
    msg.includes('booking_items.') ||
    msg.includes('does not exist')
  );
}

let isPrismaConnected = false;
const databaseUrl = process.env.DATABASE_URL;
const CATALOG_2026_MARKER_ID = 'sys-catalog-rebuild-2026-v2';
let catalog2026Migrated = false;
let catalog2026Promise: Promise<void> | null = null;

// Lazy connection check helper (never blocks module evaluation during cold-start)
export async function ensurePrismaConnected(): Promise<boolean> {
  if (isPrismaConnected || !databaseUrl) return isPrismaConnected;
  try {
    await prisma.$connect();
    isPrismaConnected = true;
    console.log('[DB] Connected to PostgreSQL via Prisma ORM.');
  } catch (err: any) {
    logServerError(err, 'DB.Prisma.EnsureConnect');
    console.warn('[DB] Prisma connection deferred or fallback active:', err?.message || err);
  }
  return isPrismaConnected;
}

// Safely ensure storage directory exists (never crash if filesystem is read-only)
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err: any) {
  console.warn('[DB] Non-writable filesystem detected, fallback storage will use RAM:', err?.message);
}

function getInitialData(): DatabaseSchema {
  const seededMeals: Meal[] = INITIAL_MEALS.map((m, idx) => ({
    ...m,
    id: `meal-${idx + 1}`,
    version: 1,
    updatedAt: new Date().toISOString(),
  }));

  // Initial admin hash for setup (safe default if env set, otherwise requires setup wizard)
  const defaultPassword = process.env.ADMIN_PASSWORD || 'Celebre@2026';
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(defaultPassword, salt);

  return {
    meals: seededMeals,
    bookings: [],
    payments: [],
    factoryOrders: [],
    factoryPayments: [],
    auditLogs: [],
    adminUsers: [
      {
        id: 'admin-1',
        username: 'admin',
        email: 'management@celebre-eg.com',
        role: 'super_admin',
        name: 'إدارة سيليبري',
        passwordHash,
      },
      {
        id: 'factory-1',
        username: 'factory',
        email: 'factory@celebre-eg.com',
        role: 'factory',
        name: 'مسؤول تشغيل المصنع',
        passwordHash: bcrypt.hashSync('Factory@2026', 10),
      }
    ],
    factoryOrderCounter: 100,
  };
}

function loadLocalDB(): DatabaseSchema {
  try {
    const seedFile = path.resolve(process.cwd(), 'data', 'db.json');
    if (!fs.existsSync(DB_FILE)) {
      let initial: DatabaseSchema;
      if (!process.env.CELEBRE_TEST_DB_DIR && fs.existsSync(seedFile)) {
        try {
          initial = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
          if (!initial.factoryPayments) initial.factoryPayments = [];
        } catch {
          initial = getInitialData();
        }
      } else {
        initial = getInitialData();
      }
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
      } catch (writeErr) {
        // Safe to ignore on ephemeral / read-only filesystem
      }
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed.factoryPayments) parsed.factoryPayments = [];
    
    // Ensure active 20 meals exist without deleting historical archived meal records or bookings
    if (!parsed.meals || parsed.meals.filter(m => m.isActive).length === 0) {
      const initial = getInitialData();
      parsed.meals = initial.meals;
      try {
        saveLocalDB(parsed);
      } catch {}
    }
    return parsed;
  } catch (err) {
    const initial = getInitialData();
    return initial;
  }
}

function saveLocalDB(data: DatabaseSchema): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err: any) {
    // Graceful fallback: state is preserved in memoryDB without throwing uncaught errors
  }
}

// In-memory reference that synchronizes with disk when writable
let memoryDB: DatabaseSchema = loadLocalDB();

// Unique Booking Code Generator (e.g. CLB-2026-7842)
export function generateBookingCode(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `CLB-2026-${randomDigits}`;
}

export function generateSecurityCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export function normalizeBookingCode(str: string): string {
  return (str || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function normalizePhone(phone: string): string {
  return (phone || '').replace(/\D/g, '').replace(/^20/, '');
}

/**
 * SACRED REAL BOOKING IMMUTABLE DEFINITIONS
 * Exactly ONE confirmed customer booking must be strictly protected across all layers:
 * CLB-2026-5131 | أحمد عصام الدين حسين | 01158855911
 */
export const PROTECTED_BOOKINGS = {
  codes: Object.freeze(['CLB-2026-5131']),
  phones: Object.freeze(['01158855911', '201158855911']),
  names: Object.freeze(['أحمد عصام الدين حسين']),
  primaryIds: Object.freeze(['bk-1793362871199-5131']),
};

export function isStrictlyProtectedBooking(booking: {
  id?: string;
  bookingCode?: string;
  customerPhone?: string;
  customerName?: string;
} | null | undefined): boolean {
  if (!booking) return false;
  const code = (booking.bookingCode || '').trim().toUpperCase();
  const phone = normalizePhone(booking.customerPhone || '');
  const name = (booking.customerName || '').trim();
  const id = (booking.id || '').trim();

  if (PROTECTED_BOOKINGS.codes.includes(code)) return true;
  if (PROTECTED_BOOKINGS.primaryIds.includes(id)) return true;
  for (const p of PROTECTED_BOOKINGS.phones) {
    if (phone && normalizePhone(p) === phone) return true;
  }
  if (name.includes('أحمد عصام الدين')) return true;
  return false;
}

export function classifyBookingRecord(b: Booking): 'PROTECTED_REAL' | 'CONFIRMED_TEST' | 'LEGACY_DEMO' {
  if (isStrictlyProtectedBooking(b)) return 'PROTECTED_REAL';

  const testNamePatterns = ['تجرب', 'فحص', 'اختبار', 'تست', 'test', 'شركة النور للمؤتمرات'];
  const testPhonePatterns = [
    '01033334444', '01022223333', '01099887766', '01009988776', 
    '01234567890', '01011223344', '01223344556', '01073746999',
    '01049462574', '01099864798', '01028338678', '01072714940',
    '01071088193', '01037906440'
  ];

  const name = (b.customerName || '').toLowerCase();
  const notes = (b.notes || '').toLowerCase();
  const phone = normalizePhone(b.customerPhone || '');

  const isExplicitTest = Boolean(b.isTest);
  const isNameTest = testNamePatterns.some(p => name.includes(p.toLowerCase()));
  const isNotesTest = notes.includes('فحص') || notes.includes('تجرب') || notes.includes('test');
  const isPhoneTest = testPhonePatterns.some(p => phone === normalizePhone(p));

  if (isExplicitTest || isNameTest || isNotesTest || isPhoneTest) {
    return 'CONFIRMED_TEST';
  }

  return 'LEGACY_DEMO';
}

export function isBookingCodeMatch(storedCode: string, queryCode: string): boolean {
  if (!storedCode || !queryCode) return false;
  const sClean = storedCode.trim().toUpperCase();
  const qClean = queryCode.trim().toUpperCase();
  if (sClean === qClean) return true;

  const sNorm = normalizeBookingCode(storedCode);
  const qNorm = normalizeBookingCode(queryCode);
  if (sNorm === qNorm) return true;

  // Match if user entered the last digits or suffix (e.g. 8934 matching CLB-2026-8934)
  if (qNorm.length >= 4 && sNorm.endsWith(qNorm)) return true;

  return false;
}

export function isVerificationMatch(storedPin: string, storedPhone: string, queryVerify?: string): boolean {
  if (!queryVerify || !queryVerify.trim()) {
    // Optional verification: if not provided, allow public tracking access
    return true;
  }
  const cleanVerify = queryVerify.trim();
  if (storedPin && storedPin.trim() === cleanVerify) return true;

  const qDigits = cleanVerify.replace(/\D/g, '');
  const sPhoneDigits = normalizePhone(storedPhone);
  const qPhoneDigits = normalizePhone(cleanVerify);

  if (sPhoneDigits && qPhoneDigits && (sPhoneDigits === qPhoneDigits || sPhoneDigits.endsWith(qPhoneDigits) || qPhoneDigits.endsWith(sPhoneDigits))) {
    return true;
  }
  if (qDigits.length >= 4 && sPhoneDigits.endsWith(qDigits)) {
    return true;
  }
  return false;
}

const PUBLIC_TRACKING_ITEM_SELECT = {
  mealId: true,
  mealCode: true,
  mealName: true,
  category: true,
  ingredients: true,
  quantity: true,
  drinkOption: true,
  orientalSweetOption: true,
  baseDistributorPrice: true,
  unitDistributorPrice: true,
  totalDistributorPrice: true,
} as const;

const PUBLIC_TRACKING_ITEM_LEGACY_SELECT = {
  mealId: true,
  mealCode: true,
  mealName: true,
  category: true,
  ingredients: true,
  quantity: true,
  drinkOption: true,
  baseDistributorPrice: true,
  unitDistributorPrice: true,
  totalDistributorPrice: true,
} as const;

const PUBLIC_TRACKING_PAYMENT_SELECT = {
  id: true,
  bookingId: true,
  amount: true,
  method: true,
  date: true,
  createdAt: true,
} as const;

const PUBLIC_TRACKING_BOOKING_BASE_SELECT = {
  id: true,
  bookingCode: true,
  securityCode: true,
  customerName: true,
  customerPhone: true,
  customerWhatsapp: true,
  preferredContact: true,
  eventName: true,
  eventDate: true,
  deliveryTime: true,
  deliveryGovernorate: true,
  deliveryAddress: true,
  notes: true,
  totalMealsCount: true,
  totalDistributorPrice: true,
  paidAmount: true,
  remainingAmount: true,
  status: true,
  statusNotes: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} as const;

function maskPhoneForPublicTracking(phone: string): string {
  return (phone || '').replace(/(\d{3})\d+(\d{3})/, '$1*****$2');
}

function getOrientalSweetCustomerLabel(sweetOpt: OrientalSweetOption): string | undefined {
  if (sweetOpt === 'add_with_juice') return 'إضافة قطعة شرقي مع العصير (+20 ج)';
  if (sweetOpt === 'replace_juice') return 'استبدال العصير بقطعة شرقي (+15 ج)';
  return undefined;
}

function buildPublicTrackedBooking(raw: any, payments: any[], hasVerify: boolean): Booking {
  const maskedPhone = maskPhoneForPublicTracking(raw.customerPhone || '');
  const rawWhatsapp = raw.customerWhatsapp || raw.customerPhone || '';
  const createdAtIso = raw.createdAt instanceof Date ? raw.createdAt.toISOString() : String(raw.createdAt || '');
  const updatedAtIso = raw.updatedAt instanceof Date ? raw.updatedAt.toISOString() : String(raw.updatedAt || '');

  return {
    id: raw.id,
    bookingCode: raw.bookingCode,
    securityCode: hasVerify ? raw.securityCode : '****',
    customerName: raw.customerName,
    customerPhone: hasVerify ? raw.customerPhone : maskedPhone,
    customerWhatsapp: hasVerify ? rawWhatsapp : maskPhoneForPublicTracking(rawWhatsapp),
    preferredContact: (raw.preferredContact === 'phone' ? 'phone' : 'whatsapp'),
    eventName: raw.eventName,
    eventDate: raw.eventDate,
    deliveryTime: raw.deliveryTime,
    deliveryGovernorate: raw.deliveryGovernorate,
    deliveryAddress: raw.deliveryAddress,
    notes: raw.notes || '',
    totalMealsCount: raw.totalMealsCount,
    totalDistributorPrice: raw.totalDistributorPrice,
    paidAmount: raw.paidAmount,
    remainingAmount: raw.remainingAmount,
    status: (raw.status || 'INITIAL') as any,
    statusNotes: raw.statusNotes || '',
    version: raw.version,
    createdAt: createdAtIso,
    updatedAt: updatedAtIso,
    items: (Array.isArray(raw.items) ? raw.items : []).map((it: any) => {
      const sweetOpt: OrientalSweetOption =
        it.orientalSweetOption === 'add_with_juice' || it.orientalSweetOption === 'replace_juice'
          ? it.orientalSweetOption
          : 'none';
      const sweetLabel = it.orientalSweetLabel || getOrientalSweetCustomerLabel(sweetOpt);
      return {
        mealId: it.mealId || it.mealCode,
        mealCode: it.mealCode,
        mealName: it.mealName,
        category: it.category,
        ingredients: it.ingredients,
        quantity: it.quantity,
        drinkOption: (it.drinkOption || 'standard') as DrinkModification,
        orientalSweetOption: sweetOpt,
        ...(sweetLabel ? { orientalSweetLabel: sweetLabel } : {}),
        baseDistributorPrice: it.baseDistributorPrice,
        unitDistributorPrice: it.unitDistributorPrice,
        totalDistributorPrice: it.totalDistributorPrice,
      };
    }),
    payments: (Array.isArray(payments) ? payments : []).map((p: any) => ({
      id: p.id,
      bookingId: p.bookingId,
      amount: p.amount,
      method: p.method,
      date: p.date,
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt || ''),
    })),
    factoryOrders: [],
    auditLogs: [],
  };
}

// Database API
export const db = {
  isPostgres(): boolean {
    return isPrismaConnected || !!databaseUrl;
  },

  async ensureCatalog2026Migrated(): Promise<void> {
    if (!databaseUrl || catalog2026Migrated) return;
    if (catalog2026Promise) {
      await catalog2026Promise;
      return;
    }

    catalog2026Promise = (async () => {
      try {
        const existingMarker = await prisma.auditLog.findUnique({
          where: { id: CATALOG_2026_MARKER_ID },
          select: { id: true },
        });
        if (existingMarker) {
          catalog2026Migrated = true;
          return;
        }

        const result = await prisma.$transaction(async (tx) => {
          // Insert idempotency marker first so concurrent serverless instances race safely via PK uniqueness
          await tx.auditLog.create({
            data: {
              id: CATALOG_2026_MARKER_ID,
              bookingCode: 'SYSTEM',
              action: 'CATALOG_REBUILD_2026_V2_APPLIED',
              performedBy: 'auto-migration',
              details: `Atomic rebuild of meals table to ${INITIAL_MEALS.length} official 2026 offers (Sale-01 to Sale-20) with unique porcelain-plate images.`,
            },
          });

          const deleted = await tx.meal.deleteMany({});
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

          const finalCount = await tx.meal.count();
          if (finalCount !== INITIAL_MEALS.length || inserted.count !== INITIAL_MEALS.length) {
            throw new Error(
              `Auto-migration meal count mismatch: finalCount=${finalCount}, inserted=${inserted.count}`
            );
          }

          return { deletedCount: deleted.count, insertedCount: inserted.count };
        });

        catalog2026Migrated = true;
        console.log(
          `[DB] Auto-migrated PostgreSQL meals catalog: deleted ${result.deletedCount} legacy meals, inserted ${result.insertedCount} official 2026 offers.`
        );
      } catch (err: any) {
        if (err?.code === 'P2002') {
          // Another serverless instance already won the race and applied the migration
          catalog2026Migrated = true;
          return;
        }
        logServerError(err, 'DB.EnsureCatalog2026Migrated');
        console.warn('[DB] Auto-migration deferred (will retry):', err?.message || err);
        catalog2026Promise = null;
      }
    })();

    await catalog2026Promise;
  },

  async getMeals(includeSecret = false): Promise<Meal[]> {
    if (databaseUrl) {
      try {
        await this.ensureCatalog2026Migrated();
        const dbMeals = await prisma.meal.findMany({
          orderBy: { code: 'asc' },
        });

        if (dbMeals && dbMeals.length > 0) {
          return dbMeals
            .filter((m: any) => includeSecret || m.isActive !== false)
            .map((m: any) => {
              const baseMeal: Meal = {
                id: m.id,
                code: m.code,
                name: m.name,
                category: m.category,
                ingredients: m.ingredients,
                distributorPrice: m.distributorPrice,
                hasJuice: m.hasJuice,
                isActive: m.isActive,
                image: m.image || undefined,
                version: m.version,
                updatedAt: m.updatedAt.toISOString(),
              };
              if (includeSecret) {
                baseMeal.factoryPrice = m.factoryPrice;
              }
              return baseMeal;
            });
        }
      } catch (err) {
        // Fallback to local storage if PostgreSQL table not yet initialized
      }
    }

    memoryDB = loadLocalDB();
    return memoryDB.meals
      .filter(m => includeSecret || m.isActive !== false)
      .map(m => {
        if (includeSecret) {
          return m;
        }
        // Strip factoryPrice from public output!
        const { factoryPrice, ...publicMeal } = m;
        return publicMeal as Meal;
      });
  },

  async getMealById(id: string): Promise<Meal | undefined> {
    memoryDB = loadLocalDB();
    return memoryDB.meals.find(m => m.id === id || m.code === id);
  },

  async updateMeal(id: string, updates: Partial<Meal>, performedBy = 'الإدارة'): Promise<Meal | null> {
    memoryDB = loadLocalDB();
    const idx = memoryDB.meals.findIndex(m => m.id === id || m.code === id);
    if (idx === -1) return null;

    const current = memoryDB.meals[idx];
    const updated: Meal = {
      ...current,
      ...updates,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };

    memoryDB.meals[idx] = updated;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.meal.updateMany({
            where: {
              OR: [{ id }, { code: id }],
            },
            data: {
              name: updates.name !== undefined ? updates.name : undefined,
              distributorPrice: updates.distributorPrice !== undefined ? updates.distributorPrice : undefined,
              factoryPrice: updates.factoryPrice !== undefined ? updates.factoryPrice : undefined,
              ingredients: updates.ingredients !== undefined ? updates.ingredients : undefined,
              hasJuice: updates.hasJuice !== undefined ? updates.hasJuice : undefined,
              isActive: updates.isActive !== undefined ? updates.isActive : undefined,
              version: { increment: 1 },
              updatedAt: new Date(),
            },
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.updateMeal.prisma');
      }
    }

    this.addAuditLog({
      bookingId: '',
      bookingCode: updated.code || 'MENU_UPDATE',
      action: 'تحديث وجبة في المنيو',
      performedBy,
      details: `تم تحديث الوجبة ${updated.code} (${updated.name}). موزع: ${updated.distributorPrice} ج، مصنع: ${updated.factoryPrice} ج.`,
    });

    saveLocalDB(memoryDB);
    return updated;
  },

  async findBookingByIdempotencyKey(idempotencyKey: string): Promise<Booking | null> {
    const cleanKey = (idempotencyKey || '').trim();
    if (!cleanKey) return null;
    const marker = `[idempotency:${cleanKey}]`;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          try {
            const byCol = await client.booking.findUnique({
              where: { idempotencyKey: cleanKey },
              select: { id: true },
            });
            if (byCol?.id) {
              return await this.getBookingByPrimaryId(byCol.id);
            }
          } catch (colErr: any) {
            if (!isMissingBookingSourceOrIdempotencyColumnError(colErr)) {
              logServerError(colErr, 'db.findBookingByIdempotencyKey.column.prisma');
            }
          }

          const log = await client.auditLog.findFirst({
            where: { details: { contains: marker } },
            orderBy: { timestamp: 'desc' },
          });
          if (log?.bookingId) {
            return await this.getBookingByPrimaryId(log.bookingId);
          }
          if (log?.bookingCode) {
            return await this.getBookingById(log.bookingCode);
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.findBookingByIdempotencyKey.prisma');
      }
    }

    memoryDB = loadLocalDB();
    const memByKey = memoryDB.bookings.find((b) => b.idempotencyKey === cleanKey);
    if (memByKey) {
      return await this.getBookingByPrimaryId(memByKey.id);
    }

    const memLog = memoryDB.auditLogs.find((al) => (al.details || '').includes(marker));
    if (memLog) {
      if (memLog.bookingId) {
        const found = await this.getBookingByPrimaryId(memLog.bookingId);
        if (found) return found;
      }
      if (memLog.bookingCode) {
        const found = await this.getBookingById(memLog.bookingCode);
        if (found) return found;
      }
    }
    return null;
  },

  async createBooking(data: {
    customerName: string;
    customerPhone: string;
    customerWhatsapp?: string;
    preferredContact: 'whatsapp' | 'phone';
    eventName: string;
    eventDate: string;
    deliveryTime: string;
    deliveryGovernorate: string;
    deliveryAddress: string;
    notes?: string;
    isTest?: boolean;
    source?: BookingSourceType;
    idempotencyKey?: string;
    strictPersistence?: boolean;
    items: {
      mealCode: string;
      quantity: number;
      drinkOption: DrinkModification;
      orientalSweetOption?: OrientalSweetOption;
    }[];
  }): Promise<Booking> {
    if (data.idempotencyKey) {
      const existing = await this.findBookingByIdempotencyKey(data.idempotencyKey);
      if (existing) {
        return existing;
      }
    }

    memoryDB = loadLocalDB();
    const availableMeals = await this.getMeals(true);
    const mealPool = availableMeals.length > 0 ? availableMeals : memoryDB.meals;

    let totalMealsCount = 0;
    let totalDistributorPrice = 0;
    let totalFactoryPrice = 0;

    const validatedItems = data.items.map(item => {
      const meal =
        mealPool.find(m => m.code === item.mealCode && m.isActive !== false) ||
        memoryDB.meals.find(m => m.code === item.mealCode && m.isActive !== false);
      if (!meal) {
        throw new Error(`الوجبة ${item.mealCode} غير موجودة أو غير متاحة في المنيو الرسمي`);
      }

      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 0));
      const sweetOpt: OrientalSweetOption =
        item.orientalSweetOption === 'add_with_juice' || item.orientalSweetOption === 'replace_juice'
          ? item.orientalSweetOption
          : 'none';
      const effectiveDrink: DrinkModification =
        sweetOpt === 'replace_juice'
          ? 'standard'
          : item.drinkOption === 'no_juice' || item.drinkOption === 'pepsi'
          ? item.drinkOption
          : 'standard';

      let orientalSweetDistributorDelta = 0;
      let orientalSweetFactoryDelta = 0;
      let sweetLabel: string | undefined = undefined;

      if (sweetOpt === 'add_with_juice') {
        orientalSweetDistributorDelta = CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer;
        orientalSweetFactoryDelta = CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceFactory;
        sweetLabel = 'إضافة قطعة شرقي مع العصير (+20 ج)';
      } else if (sweetOpt === 'replace_juice') {
        orientalSweetDistributorDelta = CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer;
        orientalSweetFactoryDelta = CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceFactory;
        sweetLabel = 'استبدال العصير بقطعة شرقي (+15 ج)';
      }

      let distributorDrinkDelta = 0;
      let factoryDrinkDelta = 0;
      if (sweetOpt !== 'replace_juice' && meal.hasJuice) {
        if (effectiveDrink === 'no_juice') {
          distributorDrinkDelta = -CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount;
          factoryDrinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction;
        } else if (effectiveDrink === 'pepsi') {
          distributorDrinkDelta = CELEBRE_CONFIG.drinkAdjustments.pepsiExtra;
          factoryDrinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment;
        }
      }

      const baseDistributorPrice = meal.distributorPrice;
      const unitDistributorPrice = Math.max(0, baseDistributorPrice + distributorDrinkDelta + orientalSweetDistributorDelta);
      const itemTotalDistributorPrice = unitDistributorPrice * quantity;

      const baseFactoryPrice = meal.factoryPrice || 0;
      const unitFactoryPrice = Math.max(0, baseFactoryPrice + factoryDrinkDelta + orientalSweetFactoryDelta);
      const itemTotalFactoryPrice = unitFactoryPrice * quantity;

      totalMealsCount += quantity;
      totalDistributorPrice += itemTotalDistributorPrice;
      totalFactoryPrice += itemTotalFactoryPrice;

      return {
        mealId: meal.id || meal.code,
        mealCode: meal.code,
        mealName: meal.name,
        ingredients: meal.ingredients,
        category: meal.category,
        quantity,
        drinkOption: effectiveDrink,
        orientalSweetOption: sweetOpt,
        orientalSweetLabel: sweetLabel,
        orientalSweetDistributorAdjustment: orientalSweetDistributorDelta,
        baseDistributorPrice,
        unitDistributorPrice,
        totalDistributorPrice: itemTotalDistributorPrice,
        baseFactoryPrice,
        factoryDrinkAdjustment: factoryDrinkDelta,
        factoryOrientalSweetAdjustment: orientalSweetFactoryDelta,
        unitFactoryPrice,
        totalFactoryPrice: itemTotalFactoryPrice,
      };
    });

    // Enforce Minimum Order: 50 meals
    if (totalMealsCount < 50) {
      throw new Error(`الحد الأدنى للطلب 50 وجبة. إجمالي عدد الوجبات المحددة (${totalMealsCount} وجبة) أقل من الحد الأدنى.`);
    }

    // Ensure unique booking code without collision
    let bookingCode = generateBookingCode();
    let collisionAttempts = 0;
    while (memoryDB.bookings.some(b => b.bookingCode === bookingCode) && collisionAttempts < 10) {
      bookingCode = generateBookingCode();
      collisionAttempts++;
    }

    const securityCode = generateSecurityCode();
    const now = new Date().toISOString();
    const isTest = data.isTest ?? Boolean(
      data.customerName.includes('تجريب') ||
      (data.notes && data.notes.includes('تجريب')) ||
      data.eventName.includes('تجريب')
    );

    const bookingSource: BookingSourceType =
      data.source === 'Facebook Messenger'
        ? 'Facebook Messenger'
        : data.source === 'الموقع الإلكتروني'
        ? 'الموقع الإلكتروني'
        : 'غير محدد';
    const initialStatusNotes =
      bookingSource === 'Facebook Messenger'
        ? 'حجز مبدئي جديد مسجل عبر Facebook Messenger'
        : bookingSource === 'الموقع الإلكتروني'
        ? 'حجز مبدئي جديد مسجل عبر الموقع الإلكتروني'
        : 'حجز مبدئي جديد مسجل في النظام';
    const cleanIdempotencyKey = data.idempotencyKey?.trim() || undefined;

    const newBooking: Booking = {
      id: `bk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookingCode,
      securityCode,
      customerName: data.customerName.trim(),
      customerPhone: data.customerPhone.trim(),
      customerWhatsapp: data.customerWhatsapp?.trim() || data.customerPhone.trim(),
      preferredContact: data.preferredContact,
      eventName: data.eventName.trim(),
      eventDate: data.eventDate,
      deliveryTime: data.deliveryTime,
      deliveryGovernorate: data.deliveryGovernorate,
      deliveryAddress: data.deliveryAddress.trim(),
      notes: data.notes?.trim() || '',
      items: validatedItems,
      totalMealsCount,
      totalDistributorPrice,
      totalFactoryPrice,
      profitMargin: totalDistributorPrice - totalFactoryPrice,
      paidAmount: 0,
      remainingAmount: totalDistributorPrice,
      status: 'INITIAL',
      statusNotes: initialStatusNotes,
      source: bookingSource,
      idempotencyKey: cleanIdempotencyKey,
      isTest,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    memoryDB.bookings.unshift(newBooking);
    saveLocalDB(memoryDB);

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const baseCreateData = {
            id: newBooking.id,
            bookingCode: newBooking.bookingCode,
            securityCode: newBooking.securityCode,
            customerName: newBooking.customerName,
            customerPhone: newBooking.customerPhone,
            customerWhatsapp: newBooking.customerWhatsapp,
            preferredContact: newBooking.preferredContact,
            eventName: newBooking.eventName,
            eventDate: newBooking.eventDate,
            deliveryTime: newBooking.deliveryTime,
            deliveryGovernorate: newBooking.deliveryGovernorate,
            deliveryAddress: newBooking.deliveryAddress,
            notes: newBooking.notes,
            totalMealsCount: newBooking.totalMealsCount,
            totalDistributorPrice: newBooking.totalDistributorPrice,
            totalFactoryPrice: newBooking.totalFactoryPrice,
            profitMargin: newBooking.profitMargin,
            paidAmount: 0,
            remainingAmount: newBooking.remainingAmount,
            status: 'INITIAL',
            statusNotes: newBooking.statusNotes,
            isTest,
            version: 1,
            items: {
              create: validatedItems.map(it => ({
                mealId: it.mealId,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category,
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: it.drinkOption,
                orientalSweetOption: it.orientalSweetOption || 'none',
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice,
                unitFactoryPrice: it.unitFactoryPrice,
                totalFactoryPrice: it.totalFactoryPrice,
              })),
            },
          };

          try {
            await client.booking.create({
              data: {
                ...baseCreateData,
                source: bookingSource,
                idempotencyKey: cleanIdempotencyKey || null,
              },
              select: { id: true },
            });
          } catch (createErr: any) {
            if (createErr?.code === 'P2002' && cleanIdempotencyKey) {
              const concurrentExisting = await this.findBookingByIdempotencyKey(cleanIdempotencyKey);
              if (concurrentExisting) {
                memoryDB.bookings = memoryDB.bookings.filter((b) => b.id !== newBooking.id);
                saveLocalDB(memoryDB);
                return concurrentExisting;
              }
            }
            if (isMissingBookingSourceOrIdempotencyColumnError(createErr)) {
              await client.booking.create({
                data: baseCreateData,
                select: { id: true },
              });
            } else {
              throw createErr;
            }
          }
        }
      } catch (err: any) {
        const sanitized = logServerError(err, 'db.createBooking.prisma');
        if (process.env.STRICT_DB === 'true' || data.strictPersistence) {
          // Roll back local memory/disk copy so no orphaned record remains on persistence failure
          memoryDB.bookings = memoryDB.bookings.filter((b) => b.id !== newBooking.id);
          saveLocalDB(memoryDB);
          const strictError: any = new Error(sanitized.errorMessage);
          strictError.code = sanitized.errorCode;
          throw strictError;
        }
      }
    }

    const idempotencyMarker = cleanIdempotencyKey ? ` [idempotency:${cleanIdempotencyKey}]` : '';
    const auditPerformedBy =
      bookingSource === 'Facebook Messenger'
        ? 'العميل (Facebook Messenger)'
        : bookingSource === 'الموقع الإلكتروني'
        ? 'العميل (الموقع الإلكتروني)'
        : 'العميل (غير محدد)';

    await this.addAuditLog({
      bookingId: newBooking.id,
      bookingCode: newBooking.bookingCode,
      action: 'إنشاء حجز مبدئي',
      performedBy: auditPerformedBy,
      details: `تم إنشاء الحجز رقم ${bookingCode} عبر مصدر: ${bookingSource} بإجمالي ${totalMealsCount} وجبة وقيمة ${totalDistributorPrice} جنيه.${idempotencyMarker}`,
    });

    saveLocalDB(memoryDB);
    return newBooking;
  },

  async getBookings(filters?: { status?: string; search?: string }): Promise<Booking[]> {
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const whereClause: any = {};
          if (filters?.status && filters.status !== 'ALL') {
            whereClause.status = filters.status;
          }
          if (filters?.search) {
            const q = filters.search.trim();
            whereClause.OR = [
              { bookingCode: { contains: q, mode: 'insensitive' } },
              { customerName: { contains: q, mode: 'insensitive' } },
              { customerPhone: { contains: q } },
              { eventName: { contains: q, mode: 'insensitive' } },
            ];
          }

          const bookingInclude = {
            items: true,
            payments: true,
            factoryOrders: {
              include: {
                payments: { orderBy: { createdAt: 'desc' as const } },
              },
              orderBy: { createdAt: 'desc' as const },
            },
            auditLogs: true,
          };

          let dbBookings: any[];
          try {
            dbBookings = await client.booking.findMany({
              where: whereClause,
              include: bookingInclude,
              orderBy: { createdAt: 'desc' },
            });
          } catch (queryErr: any) {
            if (isMissingBookingSourceOrIdempotencyColumnError(queryErr)) {
              dbBookings = await client.booking.findMany({
                where: whereClause,
                select: {
                  ...LEGACY_BOOKING_SELECT,
                  ...bookingInclude,
                },
                orderBy: { createdAt: 'desc' },
              });
            } else if (isSchemaMismatchError(queryErr)) {
              await ensureColumnsReady(client).catch(() => {});
              try {
                dbBookings = await client.booking.findMany({
                  where: whereClause,
                  include: bookingInclude,
                  orderBy: { createdAt: 'desc' },
                });
              } catch (retryErr: any) {
                if (isMissingBookingSourceOrIdempotencyColumnError(retryErr)) {
                  dbBookings = await client.booking.findMany({
                    where: whereClause,
                    select: {
                      ...LEGACY_BOOKING_SELECT,
                      ...bookingInclude,
                    },
                    orderBy: { createdAt: 'desc' },
                  });
                } else {
                  throw retryErr;
                }
              }
            } else {
              throw queryErr;
            }
          }

          if (dbBookings && dbBookings.length > 0) {
            return dbBookings.map(b => ({
              id: b.id,
              bookingCode: b.bookingCode,
              securityCode: b.securityCode,
              customerName: b.customerName,
              customerPhone: b.customerPhone,
              customerWhatsapp: b.customerWhatsapp || b.customerPhone,
              preferredContact: (b.preferredContact || 'whatsapp') as any,
              eventName: b.eventName,
              eventDate: b.eventDate,
              deliveryTime: b.deliveryTime,
              deliveryGovernorate: b.deliveryGovernorate,
              deliveryAddress: b.deliveryAddress,
              notes: b.notes || '',
              totalMealsCount: b.totalMealsCount,
              totalDistributorPrice: b.totalDistributorPrice,
              totalFactoryPrice: b.totalFactoryPrice || 0,
              profitMargin: b.profitMargin || (b.totalDistributorPrice - (b.totalFactoryPrice || 0)),
              paidAmount: b.paidAmount,
              remainingAmount: b.remainingAmount,
              status: (b.status || 'INITIAL') as any,
              statusNotes: b.statusNotes || '',
              source: resolveBookingSource(b),
              idempotencyKey: b.idempotencyKey || undefined,
              isTest: b.isTest ?? (b.bookingCode === 'CLB-2026-1699' || b.customerName.includes('تجريب')),
              version: b.version,
              createdAt: b.createdAt.toISOString(),
              updatedAt: b.updatedAt.toISOString(),
              items: b.items.map((it: any) => {
                const sweetOpt = ((it as any).orientalSweetOption || 'none') as OrientalSweetOption;
                const sweetDist = sweetOpt === 'add_with_juice' ? 20 : sweetOpt === 'replace_juice' ? 15 : 0;
                const sweetFact = sweetOpt === 'add_with_juice' ? 10 : sweetOpt === 'replace_juice' ? 5 : 0;
                return {
                  mealId: it.mealId || it.mealCode,
                  mealCode: it.mealCode,
                  mealName: it.mealName,
                  category: it.category as any,
                  ingredients: it.ingredients,
                  quantity: it.quantity,
                  drinkOption: (it.drinkOption || 'standard') as any,
                  orientalSweetOption: sweetOpt,
                  orientalSweetLabel: sweetOpt === 'add_with_juice' ? 'إضافة قطعة شرقي مع العصير (+20 ج)' : sweetOpt === 'replace_juice' ? 'استبدال العصير بقطعة شرقي (+15 ج)' : undefined,
                  orientalSweetDistributorAdjustment: sweetDist,
                  factoryOrientalSweetAdjustment: sweetFact,
                  baseDistributorPrice: it.baseDistributorPrice,
                  unitDistributorPrice: it.unitDistributorPrice,
                  totalDistributorPrice: it.totalDistributorPrice,
                  baseFactoryPrice: it.baseFactoryPrice || 0,
                  unitFactoryPrice: it.unitFactoryPrice || 0,
                  totalFactoryPrice: it.totalFactoryPrice || 0,
                };
              }),
              payments: b.payments.map((p: any) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method as any,
                date: p.date,
                notes: p.notes || '',
                receiptNumber: p.receiptNumber || '',
                status: (p.notes && p.notes.includes('[ملغاة')) ? 'CANCELLED' : 'VALID',
                createdAt: p.createdAt.toISOString(),
              })),
              factoryOrders: (b.factoryOrders || []).map((fo: any) => hydrateFactoryOrderFinancials(fo)),
              auditLogs: b.auditLogs.map((al: any) => ({
                id: al.id,
                bookingId: al.bookingId || '',
                bookingCode: al.bookingCode || b.bookingCode || '',
                action: al.action,
                performedBy: al.performedBy,
                details: al.details,
                timestamp: al.timestamp.toISOString(),
              })),
            }));
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.getBookings.prisma');
      }
    }

    // Fallback to local memoryDB
    memoryDB = loadLocalDB();
    let results = [...memoryDB.bookings];

    if (filters?.status && filters.status !== 'ALL') {
      results = results.filter(b => b.status === filters.status);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      results = results.filter(b => 
        b.bookingCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.includes(q) ||
        b.eventName.toLowerCase().includes(q)
      );
    }

    return results.map(b => {
      const bookingAuditLogs = memoryDB.auditLogs.filter(al => al.bookingId === b.id);
      return {
        ...b,
        source: resolveBookingSource(b),
        isTest: b.isTest ?? (b.bookingCode === 'CLB-2026-1699' || b.customerName.includes('تجريب')),
        payments: memoryDB.payments.filter(p => p.bookingId === b.id),
        factoryOrders: memoryDB.factoryOrders
          .filter(fo => fo.bookingId === b.id)
          .map(fo => hydrateFactoryOrderFinancials(
            fo,
            (memoryDB.factoryPayments || []).filter(p => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
          )),
        auditLogs: bookingAuditLogs,
      };
    });
  },

  async getBookingById(id: string): Promise<Booking | null> {
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let b: any = null;
          const bookingDetailInclude = {
            items: true,
            payments: true,
            factoryOrders: {
              include: {
                payments: { orderBy: { createdAt: 'desc' as const } },
              },
              orderBy: { createdAt: 'desc' as const },
            },
            auditLogs: true,
          };
          try {
            b = await client.booking.findFirst({
              where: {
                OR: [
                  { id },
                  { bookingCode: id },
                ],
              },
              include: bookingDetailInclude,
            });
          } catch (findErr: any) {
            if (isMissingBookingSourceOrIdempotencyColumnError(findErr)) {
              b = await client.booking.findFirst({
                where: {
                  OR: [
                    { id },
                    { bookingCode: id },
                  ],
                },
                select: {
                  ...LEGACY_BOOKING_SELECT,
                  ...bookingDetailInclude,
                },
              });
            } else if (isSchemaMismatchError(findErr)) {
              await ensureColumnsReady(client).catch(() => {});
              try {
                b = await client.booking.findFirst({
                  where: {
                    OR: [
                      { id },
                      { bookingCode: id },
                    ],
                  },
                  include: bookingDetailInclude,
                });
              } catch (retryErr: any) {
                if (isMissingBookingSourceOrIdempotencyColumnError(retryErr)) {
                  b = await client.booking.findFirst({
                    where: {
                      OR: [
                        { id },
                        { bookingCode: id },
                      ],
                    },
                    select: {
                      ...LEGACY_BOOKING_SELECT,
                      ...bookingDetailInclude,
                    },
                  });
                } else {
                  throw retryErr;
                }
              }
            } else {
              throw findErr;
            }
          }
          if (b) {
            return {
              id: b.id,
              bookingCode: b.bookingCode,
              securityCode: b.securityCode,
              customerName: b.customerName,
              customerPhone: b.customerPhone,
              customerWhatsapp: b.customerWhatsapp || b.customerPhone,
              preferredContact: (b.preferredContact || 'whatsapp') as any,
              eventName: b.eventName,
              eventDate: b.eventDate,
              deliveryTime: b.deliveryTime,
              deliveryGovernorate: b.deliveryGovernorate,
              deliveryAddress: b.deliveryAddress,
              notes: b.notes || '',
              totalMealsCount: b.totalMealsCount,
              totalDistributorPrice: b.totalDistributorPrice,
              totalFactoryPrice: b.totalFactoryPrice || 0,
              profitMargin: b.profitMargin || (b.totalDistributorPrice - (b.totalFactoryPrice || 0)),
              paidAmount: b.paidAmount,
              remainingAmount: b.remainingAmount,
              status: (b.status || 'INITIAL') as any,
              statusNotes: b.statusNotes || '',
              source: resolveBookingSource(b),
              idempotencyKey: b.idempotencyKey || undefined,
              isTest: b.isTest ?? (b.bookingCode === 'CLB-2026-1699' || b.customerName.includes('تجريب')),
              version: b.version,
              createdAt: b.createdAt.toISOString(),
              updatedAt: b.updatedAt.toISOString(),
              items: (b.items || []).map((it: any) => {
                const sweetOpt = ((it as any).orientalSweetOption || 'none') as OrientalSweetOption;
                const sweetDist = sweetOpt === 'add_with_juice' ? 20 : sweetOpt === 'replace_juice' ? 15 : 0;
                const sweetFact = sweetOpt === 'add_with_juice' ? 10 : sweetOpt === 'replace_juice' ? 5 : 0;
                return {
                  mealId: it.mealId || it.mealCode,
                  mealCode: it.mealCode,
                  mealName: it.mealName,
                  category: it.category as any,
                  ingredients: it.ingredients,
                  quantity: it.quantity,
                  drinkOption: (it.drinkOption || 'standard') as any,
                  orientalSweetOption: sweetOpt,
                  orientalSweetLabel: sweetOpt === 'add_with_juice' ? 'إضافة قطعة شرقي مع العصير (+20 ج)' : sweetOpt === 'replace_juice' ? 'استبدال العصير بقطعة شرقي (+15 ج)' : undefined,
                  orientalSweetDistributorAdjustment: sweetDist,
                  factoryOrientalSweetAdjustment: sweetFact,
                  baseDistributorPrice: it.baseDistributorPrice,
                  unitDistributorPrice: it.unitDistributorPrice,
                  totalDistributorPrice: it.totalDistributorPrice,
                  baseFactoryPrice: it.baseFactoryPrice || 0,
                  unitFactoryPrice: it.unitFactoryPrice || 0,
                  totalFactoryPrice: it.totalFactoryPrice || 0,
                };
              }),
              payments: (b.payments || []).map((p: any) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method as any,
                date: p.date,
                notes: p.notes || '',
                receiptNumber: p.receiptNumber || '',
                status: (p.notes && p.notes.includes('[ملغاة')) ? 'CANCELLED' : 'VALID',
                createdAt: p.createdAt.toISOString(),
              })),
              factoryOrders: (b.factoryOrders || []).map((fo: any) => hydrateFactoryOrderFinancials(fo)),
              auditLogs: (b.auditLogs || []).map((al: any) => ({
                id: al.id,
                bookingId: al.bookingId || '',
                bookingCode: al.bookingCode || b.bookingCode || '',
                action: al.action,
                performedBy: al.performedBy,
                details: al.details,
                timestamp: al.timestamp.toISOString(),
              })),
            };
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.getBookingById.prisma');
      }
    }

    memoryDB = loadLocalDB();
    const b = memoryDB.bookings.find(item => item.id === id || item.bookingCode === id);
    if (!b) return null;

    const bookingAuditLogs = memoryDB.auditLogs.filter(al => al.bookingId === b.id);
    return {
      ...b,
      source: resolveBookingSource(b),
      isTest: b.isTest ?? (b.bookingCode === 'CLB-2026-1699' || b.customerName.includes('تجريب')),
      payments: memoryDB.payments.filter(p => p.bookingId === b.id),
      factoryOrders: memoryDB.factoryOrders
        .filter(fo => fo.bookingId === b.id)
        .map(fo => hydrateFactoryOrderFinancials(
          fo,
          (memoryDB.factoryPayments || []).filter(p => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
        )),
      auditLogs: bookingAuditLogs,
    };
  },

  /**
   * Authoritative lookup strictly by primary key ID (b.id).
   * Used for all update, delete, payment, and status modification operations.
   * NEVER falls back to bookingCode to guarantee total data isolation.
   */
  async getBookingByPrimaryId(bookingId: string): Promise<Booking | null> {
    if (!bookingId || typeof bookingId !== 'string') return null;
    const cleanId = bookingId.trim();
    if (!cleanId) return null;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let dbBooking: any = null;
          const primaryInclude = {
            items: true,
            payments: { orderBy: { createdAt: 'desc' as const } },
            factoryOrders: {
              include: {
                payments: { orderBy: { createdAt: 'desc' as const } },
              },
              orderBy: { createdAt: 'desc' as const },
            },
            auditLogs: { orderBy: { timestamp: 'desc' as const } },
          };
          try {
            dbBooking = await client.booking.findUnique({
              where: { id: cleanId },
              include: primaryInclude,
            });
          } catch (findErr: any) {
            if (isMissingBookingSourceOrIdempotencyColumnError(findErr)) {
              dbBooking = await client.booking.findUnique({
                where: { id: cleanId },
                select: {
                  ...LEGACY_BOOKING_SELECT,
                  ...primaryInclude,
                },
              });
            } else if (isSchemaMismatchError(findErr)) {
              await ensureColumnsReady(client).catch(() => {});
              try {
                dbBooking = await client.booking.findUnique({
                  where: { id: cleanId },
                  include: primaryInclude,
                });
              } catch (retryErr: any) {
                if (isMissingBookingSourceOrIdempotencyColumnError(retryErr)) {
                  dbBooking = await client.booking.findUnique({
                    where: { id: cleanId },
                    select: {
                      ...LEGACY_BOOKING_SELECT,
                      ...primaryInclude,
                    },
                  });
                } else {
                  throw retryErr;
                }
              }
            } else {
              throw findErr;
            }
          }
          if (dbBooking) {
            return {
              id: dbBooking.id,
              bookingCode: dbBooking.bookingCode,
              securityCode: dbBooking.securityCode,
              customerName: dbBooking.customerName,
              customerPhone: dbBooking.customerPhone,
              customerWhatsapp: dbBooking.customerWhatsapp || undefined,
              preferredContact: dbBooking.preferredContact as any,
              eventName: dbBooking.eventName,
              eventDate: dbBooking.eventDate,
              deliveryTime: dbBooking.deliveryTime,
              deliveryGovernorate: dbBooking.deliveryGovernorate,
              deliveryAddress: dbBooking.deliveryAddress,
              notes: dbBooking.notes || '',
              totalMealsCount: dbBooking.totalMealsCount,
              totalDistributorPrice: dbBooking.totalDistributorPrice,
              totalFactoryPrice: dbBooking.totalFactoryPrice ?? undefined,
              profitMargin: dbBooking.profitMargin ?? undefined,
              paidAmount: dbBooking.paidAmount,
              remainingAmount: dbBooking.remainingAmount,
              status: dbBooking.status as BookingStatus,
              statusNotes: dbBooking.statusNotes || '',
              source: resolveBookingSource(dbBooking),
              idempotencyKey: dbBooking.idempotencyKey || undefined,
              isTest: dbBooking.isTest,
              version: dbBooking.version,
              createdAt: dbBooking.createdAt.toISOString(),
              updatedAt: dbBooking.updatedAt.toISOString(),
              items: (dbBooking.items || []).map((it: any) => {
                const sweetOpt = (it.orientalSweetOption || 'none') as OrientalSweetOption;
                const sweetDist = sweetOpt === 'add_with_juice' ? 20 : sweetOpt === 'replace_juice' ? 15 : 0;
                const sweetFact = sweetOpt === 'add_with_juice' ? 10 : sweetOpt === 'replace_juice' ? 5 : 0;
                return {
                  mealId: it.mealId,
                  mealCode: it.mealCode,
                  mealName: it.mealName,
                  category: it.category as any,
                  ingredients: it.ingredients,
                  quantity: it.quantity,
                  drinkOption: it.drinkOption as DrinkModification,
                  orientalSweetOption: sweetOpt,
                  orientalSweetLabel: sweetOpt === 'add_with_juice' ? 'إضافة قطعة شرقي مع العصير (+20 ج)' : sweetOpt === 'replace_juice' ? 'استبدال العصير بقطعة شرقي (+15 ج)' : undefined,
                  orientalSweetDistributorAdjustment: sweetDist,
                  factoryOrientalSweetAdjustment: sweetFact,
                  baseDistributorPrice: it.baseDistributorPrice,
                  unitDistributorPrice: it.unitDistributorPrice,
                  totalDistributorPrice: it.totalDistributorPrice,
                  baseFactoryPrice: it.baseFactoryPrice,
                  factoryDrinkAdjustment: it.factoryDrinkAdjustment ?? undefined,
                  unitFactoryPrice: it.unitFactoryPrice,
                  totalFactoryPrice: it.totalFactoryPrice,
                };
              }),
              payments: dbBooking.payments.map((p: any) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method as any,
                date: p.date,
                notes: p.notes || '',
                receiptNumber: p.receiptNumber || undefined,
                recordedBy: p.recordedBy || 'الإدارة',
                status: (p.status || 'VALID') as any,
                createdAt: p.createdAt.toISOString(),
                cancelledBy: p.cancelledBy || undefined,
                cancelledAt: p.cancelledAt?.toISOString() || undefined,
                cancelReason: p.cancelReason || undefined,
              })),
              factoryOrders: (dbBooking.factoryOrders || []).map((fo: any) => hydrateFactoryOrderFinancials(fo)),
              auditLogs: dbBooking.auditLogs.map((al: any) => ({
                id: al.id,
                bookingId: al.bookingId,
                bookingCode: al.bookingCode,
                action: al.action,
                performedBy: al.performedBy,
                details: al.details,
                timestamp: al.timestamp.toISOString(),
              })),
            };
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.getBookingByPrimaryId.prisma');
      }
    }

    memoryDB = loadLocalDB();
    const b = memoryDB.bookings.find(item => item.id === cleanId);
    if (!b) return null;

    const bookingAuditLogs = memoryDB.auditLogs.filter(al => al.bookingId === b.id);
    return {
      ...b,
      source: resolveBookingSource(b),
      payments: memoryDB.payments.filter(p => p.bookingId === b.id),
      factoryOrders: memoryDB.factoryOrders
        .filter(fo => fo.bookingId === b.id)
        .map(fo => hydrateFactoryOrderFinancials(
          fo,
          (memoryDB.factoryPayments || []).filter(p => p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
        )),
      auditLogs: bookingAuditLogs,
    };
  },

  /**
   * Universal, resilient resolver for any booking identifier:
   * Accepts internal ID (UUID/timestamp ID) or external visible bookingCode (e.g. CLB-2026-XXXX).
   * Searches PostgreSQL primary key first, then unique bookingCode, then memoryDB,
   * guaranteeing consistent resolution across all admin operations without failing.
   */
  async resolveBookingAnyIdentifier(rawIdentifier: string): Promise<Booking | null> {
    if (!rawIdentifier || typeof rawIdentifier !== 'string') return null;
    const clean = rawIdentifier.trim();
    if (!clean) return null;

    // 1. Try direct primary ID lookup
    const byPrimary = await this.getBookingByPrimaryId(clean);
    if (byPrimary) return byPrimary;

    // 2. Try general lookup (supports bookingCode as well)
    const byCodeOrId = await this.getBookingById(clean);
    if (byCodeOrId) return byCodeOrId;

    // 3. Fallback check memoryDB
    memoryDB = loadLocalDB();
    const mem = memoryDB.bookings.find(b => b.id === clean || b.bookingCode === clean);
    if (mem) {
      return {
        ...mem,
        source: resolveBookingSource(mem),
        payments: memoryDB.payments.filter(p => p.bookingId === mem.id),
        factoryOrders: memoryDB.factoryOrders.filter(fo => fo.bookingId === mem.id),
        auditLogs: memoryDB.auditLogs.filter(al => al.bookingId === mem.id),
      };
    }

    return null;
  },

  async trackBooking(bookingCode: string, verificationCode?: string): Promise<Booking | null> {
    if (!bookingCode || typeof bookingCode !== 'string' || !bookingCode.trim()) {
      return null;
    }

    const cleanCode = bookingCode.trim();
    const cleanVerify = (verificationCode || '').trim();

    // 1. Check PostgreSQL via Prisma ORM using strict public allow-list SELECT only (never reads factory cost or internal fields)
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const whereClause = {
            OR: [
              { bookingCode: { equals: cleanCode, mode: 'insensitive' as const } },
              { bookingCode: { contains: cleanCode, mode: 'insensitive' as const } },
              { id: cleanCode },
            ],
          };

          let dbBookings: any[];
          try {
            dbBookings = await client.booking.findMany({
              where: whereClause,
              select: {
                ...PUBLIC_TRACKING_BOOKING_BASE_SELECT,
                items: { select: PUBLIC_TRACKING_ITEM_SELECT },
                payments: { select: PUBLIC_TRACKING_PAYMENT_SELECT },
              },
              take: 10,
            });
          } catch (selectErr: any) {
            if (!isSchemaMismatchError(selectErr)) throw selectErr;
            dbBookings = await client.booking.findMany({
              where: whereClause,
              select: {
                ...PUBLIC_TRACKING_BOOKING_BASE_SELECT,
                items: { select: PUBLIC_TRACKING_ITEM_LEGACY_SELECT },
                payments: { select: PUBLIC_TRACKING_PAYMENT_SELECT },
              },
              take: 10,
            });
          }

          const matched = dbBookings.find((b: any) => isBookingCodeMatch(b.bookingCode, cleanCode));
          if (matched && isVerificationMatch(matched.securityCode, matched.customerPhone, cleanVerify)) {
            const hasVerify = Boolean(cleanVerify);
            return buildPublicTrackedBooking(matched, matched.payments || [], hasVerify);
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.trackBooking.prisma');
      }
    }

    // 2. Check local database (memoryDB loaded from data/db.json) using the same strict allow-list DTO
    memoryDB = loadLocalDB();
    const b = memoryDB.bookings.find(item =>
      isBookingCodeMatch(item.bookingCode, cleanCode) &&
      isVerificationMatch(item.securityCode, item.customerPhone, cleanVerify)
    );

    if (!b) return null;

    const hasVerify = Boolean(cleanVerify);
    const publicPayments = memoryDB.payments.filter(p => p.bookingId === b.id);
    return buildPublicTrackedBooking(b, publicPayments, hasVerify);
  },

  async updateBooking(id: string, updates: Partial<Booking>, performedBy = 'الإدارة'): Promise<Booking | null> {
    const cleanId = (id || '').trim();
    if (!cleanId) return null;
    if (cleanId.startsWith('CLB-')) {
      throw new Error('عمليات تعديل الحجز تتطلب المعرف الأساسي bookingId فقط ولا تقبل bookingCode لمنع تداخل السجلات.');
    }

    memoryDB = loadLocalDB();
    const idx = memoryDB.bookings.findIndex(b => b.id === cleanId);
    if (idx === -1) return null;

    const current = memoryDB.bookings[idx];
    const prevStatus = current.status;

    // Recalculate totals if items changed
    let totalMealsCount = updates.totalMealsCount !== undefined ? updates.totalMealsCount : current.totalMealsCount;
    let totalDistributor = updates.totalDistributorPrice !== undefined ? updates.totalDistributorPrice : current.totalDistributorPrice;
    let totalFactory = updates.totalFactoryPrice !== undefined ? updates.totalFactoryPrice : (current.totalFactoryPrice || 0);

    if (updates.items && Array.isArray(updates.items)) {
      totalMealsCount = 0;
      totalDistributor = 0;
      totalFactory = 0;
      updates.items.forEach(it => {
        totalMealsCount += it.quantity;
        totalDistributor += it.totalDistributorPrice;
        totalFactory += (it.totalFactoryPrice || 0);
      });
    }

    const profitMargin = totalDistributor - totalFactory;
    const paidAmount = updates.paidAmount !== undefined ? updates.paidAmount : current.paidAmount;
    const remainingAmount = Math.max(0, totalDistributor - paidAmount);

    const updated: Booking = {
      ...current,
      ...updates,
      totalMealsCount,
      totalDistributorPrice: totalDistributor,
      totalFactoryPrice: totalFactory,
      profitMargin,
      paidAmount,
      remainingAmount,
      version: current.version + 1,
      updatedAt: new Date().toISOString(),
    };

    memoryDB.bookings[idx] = updated;

    let auditDetail = `تم تحديث الحجز (الإصدار v${updated.version})`;
    if (updates.status && updates.status !== prevStatus) {
      auditDetail += `. تغيير الحالة من ${prevStatus} إلى ${updates.status}`;
    }

    this.addAuditLog({
      bookingId: updated.id,
      bookingCode: updated.bookingCode,
      action: 'تعديل الحجز',
      performedBy,
      details: auditDetail,
    });

    saveLocalDB(memoryDB);
    return updated;
  },

  async addPayment(data: {
    bookingId: string;
    amount: number;
    method: PaymentRecord['method'];
    date?: string;
    notes?: string;
    receiptNumber?: string;
    allowOverpayment?: boolean;
    bookingCode?: string;
  }, performedBy = 'الإدارة'): Promise<{ payment: PaymentRecord; booking: Booking }> {
    const numAmount = Number(data.amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      throw new Error('قيمة الدفعة يجب أن تكون أكبر من الصفر');
    }

    const rawIdInput = (data.bookingId || data.bookingCode || '').trim();
    if (!rawIdInput) {
      throw new Error('يرجى تحديد معرّف الحجز أو كود الحجز لتسجيل الدفعة');
    }

    const cleanReceipt = (data.receiptNumber || '').trim();
    const paymentId = `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const paymentDate = data.date || new Date().toISOString().split('T')[0];
    const paymentNotes = (data.notes || '').trim();
    const now = new Date().toISOString();
    const auditLogId = `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    let finalPayment: PaymentRecord | null = null;
    let finalBooking: Booking | null = null;

    // 1. Transactional Execution in PostgreSQL (Authoritative)
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          // Pre-flight non-destructive column check: ensures orientalSweetOption exists before queries
          try {
            await ensureColumnsReady(client);
          } catch {}

          await client.$transaction(async (tx) => {
            // A. Search for the real booking row inside PostgreSQL by ID OR bookingCode
            let dbBooking: any = null;

            const safeFindBooking = async (whereClause: any) => {
              try {
                return await tx.booking.findFirst({
                  where: whereClause,
                  include: { payments: true, items: true },
                });
              } catch (lookupErr: any) {
                // If items lookup failed due to missing column in legacy database, fall back to payments only
                if (String(lookupErr?.message || '').includes('booking_items.')) {
                  return await tx.booking.findFirst({
                    where: whereClause,
                    include: { payments: true },
                  });
                }
                throw lookupErr;
              }
            };

            // Direct primary key lookup if ID is provided and is not a bookingCode
            if (data.bookingId && !data.bookingId.startsWith('CLB-')) {
              dbBooking = await safeFindBooking({ id: data.bookingId.trim() });
            }

            // BookingCode lookup
            const targetCode = data.bookingCode?.trim() || (rawIdInput.startsWith('CLB-') ? rawIdInput : null);
            if (!dbBooking && targetCode) {
              dbBooking = await safeFindBooking({ bookingCode: targetCode });
            }

            // General OR fallback if not yet matched
            if (!dbBooking) {
              dbBooking = await safeFindBooking({
                OR: [
                  { id: rawIdInput },
                  { bookingCode: rawIdInput },
                  ...(data.bookingCode ? [{ bookingCode: data.bookingCode.trim() }] : []),
                  ...(data.bookingId ? [{ id: data.bookingId.trim() }, { bookingCode: data.bookingId.trim() }] : []),
                ],
              });
            }

            // B. If booking not in PostgreSQL, check local persistent storage and auto-sync parent record
            if (!dbBooking) {
              memoryDB = loadLocalDB();
              const memBooking = memoryDB.bookings.find(b => 
                b.id === rawIdInput || 
                b.bookingCode === rawIdInput ||
                (data.bookingCode && b.bookingCode === data.bookingCode.trim()) ||
                (data.bookingId && (b.id === data.bookingId.trim() || b.bookingCode === data.bookingId.trim()))
              );

              if (memBooking) {
                dbBooking = await tx.booking.create({
                  data: {
                    id: memBooking.id,
                    bookingCode: memBooking.bookingCode,
                    securityCode: memBooking.securityCode || '0000',
                    customerName: memBooking.customerName,
                    customerPhone: memBooking.customerPhone,
                    customerWhatsapp: memBooking.customerWhatsapp || memBooking.customerPhone,
                    preferredContact: memBooking.preferredContact || 'whatsapp',
                    eventName: memBooking.eventName,
                    eventDate: memBooking.eventDate,
                    deliveryTime: memBooking.deliveryTime,
                    deliveryGovernorate: memBooking.deliveryGovernorate,
                    deliveryAddress: memBooking.deliveryAddress,
                    notes: memBooking.notes || '',
                    totalMealsCount: memBooking.totalMealsCount,
                    totalDistributorPrice: memBooking.totalDistributorPrice,
                    totalFactoryPrice: memBooking.totalFactoryPrice,
                    profitMargin: memBooking.profitMargin,
                    paidAmount: memBooking.paidAmount || 0,
                    remainingAmount: memBooking.remainingAmount,
                    status: memBooking.status || 'INITIAL',
                    statusNotes: memBooking.statusNotes,
                    isTest: memBooking.isTest ?? false,
                    version: memBooking.version || 1,
                    items: {
                      create: (memBooking.items || []).map(it => ({
                        mealId: it.mealId || it.mealCode,
                        mealCode: it.mealCode,
                        mealName: it.mealName,
                        category: it.category || 'standard',
                        ingredients: it.ingredients || '',
                        quantity: it.quantity,
                        drinkOption: it.drinkOption || 'standard',
                        orientalSweetOption: (it as any).orientalSweetOption || 'none',
                        baseDistributorPrice: it.baseDistributorPrice,
                        unitDistributorPrice: it.unitDistributorPrice,
                        totalDistributorPrice: it.totalDistributorPrice,
                        baseFactoryPrice: it.baseFactoryPrice,
                        unitFactoryPrice: it.unitFactoryPrice,
                        totalFactoryPrice: it.totalFactoryPrice,
                      })),
                    },
                  },
                  include: { payments: true, items: true },
                });
              }
            }

            // C. Validate booking existence in database
            if (!dbBooking) {
              throw new Error(`تعذر العثور على سجل الحجز في قاعدة البيانات (المعرّف أو الكود: "${rawIdInput}"). يرجى التأكد من صحة بيانات الحجز.`);
            }

            // D. Extract the true internal primary key from the PostgreSQL row
            const authoritativeBookingId = dbBooking.id;
            const authoritativeBookingCode = dbBooking.bookingCode;

            // E. Calculate active payments and balance inside transaction
            const activePayments = (dbBooking.payments || []).filter((p: any) => !p.notes || !p.notes.includes('[ملغاة'));
            const currentPaid = activePayments.reduce((acc: number, p: any) => acc + Number(p.amount), 0);
            const currentRemaining = Math.max(0, dbBooking.totalDistributorPrice - currentPaid);

            if (numAmount > currentRemaining && !data.allowOverpayment) {
              throw new Error(`قيمة الدفعة (${numAmount.toLocaleString('ar-EG')} ج) تتجاوز المبلغ المتبقي على العميل (${currentRemaining.toLocaleString('ar-EG')} ج). إذا كانت دفعة تسوية خاصة أو زيادة مقصودة، يرجى تفعيل خيار "سماح بمبلغ تسوية زائد".`);
            }

            // F. Duplicate prevention by receipt number inside transaction
            if (cleanReceipt) {
              const duplicate = activePayments.find((p: any) => p.receiptNumber && p.receiptNumber.trim() === cleanReceipt);
              if (duplicate) {
                throw new Error(`يوجد بالفعل دفعة مسجلة بنفس رقم الإيصال / المرجع (${cleanReceipt}) بقيمة ${duplicate.amount} ج لهذا الحجز.`);
              }
            }

            const newPaidAmount = currentPaid + numAmount;
            const newRemainingAmount = Math.max(0, dbBooking.totalDistributorPrice - newPaidAmount);
            const auditDetails = `تم تسجيل دفعة بقيمة ${numAmount} ج.م بطريقة (${data.method}) للحجز ${authoritativeBookingCode}. المسدد الجديد: ${newPaidAmount} ج، المتبقي: ${newRemainingAmount} ج. مرجع: ${cleanReceipt || 'لا يوجد'}.`;

            // G. Create Payment row using verified bookingId and Prisma relation connection
            await tx.payment.create({
              data: {
                id: paymentId,
                amount: numAmount,
                method: data.method,
                date: paymentDate,
                notes: `[سجلت بواسطة: ${performedBy}] ${paymentNotes}`.trim(),
                receiptNumber: cleanReceipt || null,
                booking: {
                  connect: { id: authoritativeBookingId },
                },
              },
            });

            // H. Update Booking balances in the same transaction
            let updatedBookingRow: any = null;
            const paymentUpdateInclude = {
              items: true,
              payments: { orderBy: { createdAt: 'desc' as const } },
              factoryOrders: {
                include: {
                  payments: { orderBy: { createdAt: 'desc' as const } },
                },
                orderBy: { createdAt: 'desc' as const },
              },
              auditLogs: true,
            };
            try {
              updatedBookingRow = await tx.booking.update({
                where: { id: authoritativeBookingId },
                data: {
                  paidAmount: newPaidAmount,
                  remainingAmount: newRemainingAmount,
                  version: { increment: 1 },
                  updatedAt: new Date(),
                },
                include: paymentUpdateInclude,
              });
            } catch (updateErr: any) {
              if (String(updateErr?.message || '').includes('booking_items.')) {
                updatedBookingRow = await tx.booking.update({
                  where: { id: authoritativeBookingId },
                  data: {
                    paidAmount: newPaidAmount,
                    remainingAmount: newRemainingAmount,
                    version: { increment: 1 },
                    updatedAt: new Date(),
                  },
                  include: {
                    payments: { orderBy: { createdAt: 'desc' as const } },
                    factoryOrders: true,
                    auditLogs: true,
                  },
                });
              } else {
                throw updateErr;
              }
            }

            // I. Record AuditLog in the same transaction
            await tx.auditLog.create({
              data: {
                id: auditLogId,
                bookingId: authoritativeBookingId,
                bookingCode: authoritativeBookingCode,
                action: 'تسجيل دفعة مالية',
                performedBy,
                details: auditDetails,
              },
            });

            finalPayment = {
              id: paymentId,
              bookingId: authoritativeBookingId,
              amount: numAmount,
              method: data.method,
              date: paymentDate,
              notes: paymentNotes,
              receiptNumber: cleanReceipt,
              recordedBy: performedBy,
              status: 'VALID',
              createdAt: now,
            };

            finalBooking = {
              id: updatedBookingRow.id,
              bookingCode: updatedBookingRow.bookingCode,
              securityCode: updatedBookingRow.securityCode,
              customerName: updatedBookingRow.customerName,
              customerPhone: updatedBookingRow.customerPhone,
              customerWhatsapp: updatedBookingRow.customerWhatsapp || undefined,
              preferredContact: updatedBookingRow.preferredContact as any,
              eventName: updatedBookingRow.eventName,
              eventDate: updatedBookingRow.eventDate,
              deliveryTime: updatedBookingRow.deliveryTime,
              deliveryGovernorate: updatedBookingRow.deliveryGovernorate,
              deliveryAddress: updatedBookingRow.deliveryAddress,
              notes: updatedBookingRow.notes || '',
              totalMealsCount: updatedBookingRow.totalMealsCount,
              totalDistributorPrice: updatedBookingRow.totalDistributorPrice,
              totalFactoryPrice: updatedBookingRow.totalFactoryPrice ?? undefined,
              profitMargin: updatedBookingRow.profitMargin ?? undefined,
              paidAmount: updatedBookingRow.paidAmount,
              remainingAmount: updatedBookingRow.remainingAmount,
              status: updatedBookingRow.status as any,
              statusNotes: updatedBookingRow.statusNotes || '',
              isTest: updatedBookingRow.isTest,
              version: updatedBookingRow.version,
              createdAt: updatedBookingRow.createdAt.toISOString(),
              updatedAt: updatedBookingRow.updatedAt.toISOString(),
              items: (updatedBookingRow.items || dbBooking?.items || []).map((it: any) => ({
                mealId: it.mealId || it.mealCode,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category as any,
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: (it.drinkOption || 'standard') as any,
                orientalSweetOption: (it.orientalSweetOption || 'none') as any,
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice ?? undefined,
                unitFactoryPrice: it.unitFactoryPrice ?? undefined,
                totalFactoryPrice: it.totalFactoryPrice ?? undefined,
              })),
              payments: (updatedBookingRow.payments || []).map((p: any) => ({
                id: p.id,
                bookingId: p.bookingId,
                amount: p.amount,
                method: p.method as any,
                date: p.date,
                notes: p.notes || '',
                receiptNumber: p.receiptNumber || '',
                status: (p.notes && p.notes.includes('[ملغاة')) ? 'CANCELLED' : 'VALID',
                createdAt: p.createdAt.toISOString(),
              })),
            };
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.addPayment.prisma');
        throw new Error(`فشل حفظ الدفعة في قاعدة البيانات: ${err?.message || 'خطأ في الاتصال بقاعدة البيانات'}`);
      }
    }

    // 2. MemoryDB / Local Storage Synchronization & Standalone Handling
    memoryDB = loadLocalDB();
    const memBooking = memoryDB.bookings.find(b => 
      b.id === rawIdInput || 
      b.bookingCode === rawIdInput ||
      (data.bookingCode && b.bookingCode === data.bookingCode.trim()) ||
      (data.bookingId && (b.id === data.bookingId.trim() || b.bookingCode === data.bookingId.trim()))
    );

    if (!finalBooking && !memBooking) {
      throw new Error(`الحجز غير موجود (المعرّف المطلوب: "${rawIdInput}"). يرجى التأكد من صحة رقم أو كود الحجز.`);
    }

    const targetMemBooking = memBooking || finalBooking!;
    const authoritativeId = targetMemBooking.id;
    const authoritativeCode = targetMemBooking.bookingCode;

    if (!finalPayment) {
      const existingPayments = (memoryDB.payments || []).filter(p => 
        (p.bookingId === authoritativeId || p.bookingId === authoritativeCode) && 
        p.status !== 'CANCELLED' && 
        (!p.notes || !p.notes.includes('[ملغاة'))
      );
      const currentPaid = existingPayments.reduce((acc, p) => acc + Number(p.amount), 0);
      const currentRemaining = Math.max(0, targetMemBooking.totalDistributorPrice - currentPaid);

      if (numAmount > currentRemaining && !data.allowOverpayment) {
        throw new Error(`قيمة الدفعة (${numAmount.toLocaleString('ar-EG')} ج) تتجاوز المبلغ المتبقي على العميل (${currentRemaining.toLocaleString('ar-EG')} ج). إذا كانت دفعة تسوية خاصة أو زيادة مقصودة، يرجى تفعيل خيار "سماح بمبلغ تسوية زائد".`);
      }

      if (cleanReceipt) {
        const duplicate = existingPayments.find(p => p.receiptNumber && p.receiptNumber.trim() === cleanReceipt);
        if (duplicate) {
          throw new Error(`يوجد بالفعل دفعة مسجلة بنفس رقم الإيصال / المرجع (${cleanReceipt}) بقيمة ${duplicate.amount} ج لهذا الحجز.`);
        }
      }

      const newPaidAmount = currentPaid + numAmount;
      const newRemainingAmount = Math.max(0, targetMemBooking.totalDistributorPrice - newPaidAmount);

      finalPayment = {
        id: paymentId,
        bookingId: authoritativeId,
        amount: numAmount,
        method: data.method,
        date: paymentDate,
        notes: paymentNotes,
        receiptNumber: cleanReceipt,
        recordedBy: performedBy,
        status: 'VALID',
        createdAt: now,
      };

      finalBooking = {
        ...targetMemBooking,
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount,
        version: targetMemBooking.version + 1,
        updatedAt: now,
        payments: [finalPayment, ...existingPayments],
      };
    }

    if (!finalBooking || !finalPayment) {
      throw new Error('فشل إتمام تسجيل الدفعة في قاعدة البيانات أو التخزين الدائم');
    }

    // Keep memoryDB aligned
    const memBookingIdx = memoryDB.bookings.findIndex(b => b.id === authoritativeId || b.bookingCode === authoritativeCode);
    if (memBookingIdx !== -1) {
      memoryDB.bookings[memBookingIdx].paidAmount = finalBooking.paidAmount;
      memoryDB.bookings[memBookingIdx].remainingAmount = finalBooking.remainingAmount;
      memoryDB.bookings[memBookingIdx].version = finalBooking.version;
      memoryDB.bookings[memBookingIdx].updatedAt = now;
    }
    if (!memoryDB.payments.some(p => p.id === finalPayment!.id)) {
      memoryDB.payments.unshift(finalPayment);
    }
    memoryDB.auditLogs.unshift({
      id: auditLogId,
      bookingId: authoritativeId,
      bookingCode: authoritativeCode,
      action: 'تسجيل دفعة مالية',
      performedBy,
      details: `تم تسجيل دفعة بقيمة ${numAmount} ج.م بطريقة (${data.method}) للحجز ${authoritativeCode}. المسدد الجديد: ${finalBooking.paidAmount} ج، المتبقي: ${finalBooking.remainingAmount} ج. مرجع: ${cleanReceipt || 'لا يوجد'}.`,
      timestamp: now,
    });
    saveLocalDB(memoryDB);

    return {
      payment: finalPayment,
      booking: finalBooking,
    };
  },

  async cancelPayment(
    paymentId: string,
    reason: string,
    performedBy = 'الإدارة'
  ): Promise<{ success: boolean; payment: PaymentRecord; booking: Booking }> {
    if (!reason || !reason.trim()) {
      throw new Error('يرجى تحديد سبب إلغاء أو عكس الدفعة المالية لتوثيقها في سجل التدقيق');
    }

    const cleanPaymentId = (paymentId || '').trim();
    if (!cleanPaymentId) {
      throw new Error('معرف الدفعة المالية مطلوب');
    }

    let payment: PaymentRecord | null = null;

    // 1. Check PostgreSQL first
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const dbPayment = await client.payment.findUnique({
            where: { id: cleanPaymentId },
          });
          if (dbPayment) {
            payment = {
              id: dbPayment.id,
              bookingId: dbPayment.bookingId,
              amount: dbPayment.amount,
              method: dbPayment.method as any,
              date: dbPayment.date,
              notes: dbPayment.notes || '',
              receiptNumber: dbPayment.receiptNumber || '',
              status: (dbPayment.notes && dbPayment.notes.includes('[ملغاة')) ? 'CANCELLED' : 'VALID',
              createdAt: dbPayment.createdAt.toISOString(),
            };
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.cancelPayment.findPayment.prisma');
      }
    }

    // 2. Check memoryDB if not found in PostgreSQL
    if (!payment) {
      memoryDB = loadLocalDB();
      const p = memoryDB.payments.find(item => item.id === cleanPaymentId);
      if (p) payment = p;
    }

    if (!payment) {
      throw new Error(`الدفعة المالية غير موجودة (المعرّف: ${cleanPaymentId})`);
    }

    if (payment.status === 'CANCELLED' || (payment.notes && payment.notes.includes('[ملغاة'))) {
      throw new Error('هذه الدفعة ملغاة بالفعل مسبقاً');
    }

    const booking = await this.getBookingById(payment.bookingId);
    if (!booking) {
      throw new Error(`الحجز المرتبط بهذه الدفعة غير موجود (معرّف الحجز: ${payment.bookingId})`);
    }

    const now = new Date().toISOString();
    const updatedNotes = `${payment.notes || ''} [ملغاة بواسطة ${performedBy} في ${new Date().toLocaleString('ar-EG')} - سبب: ${reason.trim()}]`.trim();
    const auditLogId = `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Recalculate balances excluding this cancelled payment
    const remainingPayments = (booking.payments || []).filter(p => p.id !== payment!.id && p.status !== 'CANCELLED');
    const newPaidAmount = remainingPayments.reduce((acc, p) => acc + Number(p.amount), 0);
    const newRemainingAmount = Math.max(0, booking.totalDistributorPrice - newPaidAmount);
    const cancelDetails = `تم إلغاء الدفعة بقيمة ${payment.amount} ج.م للحجز ${booking.bookingCode}. السبب: ${reason.trim()}. الرصيد المسدد الجديد: ${newPaidAmount} ج، والمتبقي: ${newRemainingAmount} ج.`;

    // 3. Atomic transaction in PostgreSQL
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.payment.update({
              where: { id: payment!.id },
              data: { notes: updatedNotes },
            });

            await tx.booking.update({
              where: { id: booking.id },
              data: {
                paidAmount: newPaidAmount,
                remainingAmount: newRemainingAmount,
                version: { increment: 1 },
                updatedAt: new Date(),
              },
              select: { id: true },
            });

            await tx.auditLog.create({
              data: {
                id: auditLogId,
                bookingId: booking.id,
                bookingCode: booking.bookingCode,
                action: 'إلغاء وعكس دفعة مالية',
                performedBy,
                details: cancelDetails,
              },
            });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.cancelPayment.prisma');
        throw new Error(`فشل إلغاء وعكس الدفعة في قاعدة البيانات: ${err?.message || 'خطأ في الاتصال بقاعدة البيانات'}`);
      }
    }

    // 4. Update memoryDB
    memoryDB = loadLocalDB();
    const memPayment = memoryDB.payments.find(p => p.id === payment!.id);
    if (memPayment) {
      memPayment.status = 'CANCELLED';
      memPayment.cancelledBy = performedBy;
      memPayment.cancelledAt = now;
      memPayment.cancelReason = reason.trim();
      memPayment.notes = updatedNotes;
    }
    const memBooking = memoryDB.bookings.find(b => b.id === booking.id);
    if (memBooking) {
      memBooking.paidAmount = newPaidAmount;
      memBooking.remainingAmount = newRemainingAmount;
      memBooking.version += 1;
      memBooking.updatedAt = now;
    }
    memoryDB.auditLogs.unshift({
      id: auditLogId,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: 'إلغاء وعكس دفعة مالية',
      performedBy,
      details: cancelDetails,
      timestamp: now,
    });
    saveLocalDB(memoryDB);

    const freshBooking = await this.getBookingByPrimaryId(booking.id) || await this.getBookingById(booking.id);
    return {
      success: true,
      payment: {
        ...payment,
        status: 'CANCELLED',
        cancelledBy: performedBy,
        cancelledAt: now,
        cancelReason: reason.trim(),
        notes: updatedNotes,
      },
      booking: freshBooking || {
        ...booking,
        paidAmount: newPaidAmount,
        remainingAmount: newRemainingAmount,
      },
    };
  },

  async updateBookingStatus(
    id: string,
    newStatus: BookingStatus,
    performedBy = 'الإدارة',
    statusNotes?: string
  ): Promise<Booking> {
    const allowedStatuses: BookingStatus[] = [
      'INITIAL',
      'PENDING_CONFIRMATION',
      'CONFIRMED',
      'IN_PRODUCTION',
      'READY_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
    ];

    if (!allowedStatuses.includes(newStatus)) {
      throw new Error(`حالة الحجز غير صالحة: ${newStatus}`);
    }

    const cleanId = (id || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد معرف الحجز أو كود الحجز');
    }

    const booking = await this.resolveBookingAnyIdentifier(cleanId);
    if (!booking) {
      throw new Error(`تعذر العثور على سجل الحجز في قاعدة البيانات (المعرّف أو الكود: "${cleanId}")`);
    }

    if (newStatus === 'CONFIRMED' && booking.totalMealsCount < 50) {
      throw new Error(`الحد الأدنى للطلب 50 وجبة. لا يمكن تأكيد حجز يقل إجمالي وجباته عن 50 وجبة (العدد الحالي: ${booking.totalMealsCount} وجبة).`);
    }

    const prevStatus = booking.status;
    const newVersion = booking.version + 1;
    const now = new Date().toISOString();
    const noteText = statusNotes && statusNotes.trim()
      ? statusNotes.trim()
      : `تم تغيير الحالة من (${prevStatus}) إلى (${newStatus}) بواسطة (${performedBy}) في ${new Date().toLocaleString('ar-EG')}.`;

    const updatedBooking: Booking = {
      ...booking,
      status: newStatus,
      statusNotes: noteText,
      version: newVersion,
      updatedAt: now,
    };

    // Update memoryDB (gracefully upsert if missing in local cache)
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex(b => b.id === booking.id || b.bookingCode === booking.bookingCode);
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
    } else {
      memoryDB.bookings.unshift(updatedBooking);
    }

    // If booking is CANCELLED, synchronize and suspend active factory orders
    if (newStatus === 'CANCELLED') {
      const activeOrders = (memoryDB.factoryOrders || []).filter(
        fo => (fo.bookingId === booking.id || fo.bookingCode === booking.bookingCode) && fo.status !== 'CANCELLED' && fo.status !== 'COMPLETED'
      );
      for (const fo of activeOrders) {
        fo.status = 'CANCELLED';
        fo.updatedAt = now;
      }
    }
    saveLocalDB(memoryDB);

    // Update PostgreSQL
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              status: newStatus,
              statusNotes: noteText,
              version: newVersion,
              updatedAt: new Date(),
            },
            select: { id: true },
          });

          // Sync factory order status if cancelled
          if (newStatus === 'CANCELLED') {
            await client.factoryOrder.updateMany({
              where: {
                bookingId: booking.id,
                status: { notIn: ['CANCELLED', 'COMPLETED'] },
              },
              data: {
                status: 'CANCELLED',
                updatedAt: new Date(),
              },
            }).catch(() => {});
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.updateBookingStatus.prisma');
      }
    }

    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: 'تغيير حالة الحجز',
      performedBy,
      details: `قام الإداري (${performedBy}) بتغيير حالة الحجز ${booking.bookingCode} من (${prevStatus}) إلى (${newStatus}). ملاحظات: ${noteText}.`,
    });

    return updatedBooking;
  },

  async getFactoryOrderPreview(bookingId: string) {
    const booking = await this.getBookingById(bookingId);
    if (!booking) {
      throw new Error('الحجز غير موجود لحساب معاينة أمر المصنع');
    }

    const meals = await this.getMeals(true);
    const mealsMap = new Map(meals.map(m => [m.code, m]));

    let totalFactoryCost = 0;
    const previewItems = booking.items.map(item => {
      const meal = mealsMap.get(item.mealCode);
      const baseFactPrice = meal?.factoryPrice ?? item.baseFactoryPrice ?? 0;
      const hasJuice = meal ? meal.hasJuice : true;

      // Oriental Sweet Factory Adjustment
      let sweetDelta = 0;
      let sweetLabel = 'بدون قطعة شرقي';
      const sweetOpt: OrientalSweetOption = item.orientalSweetOption || 'none';

      if (sweetOpt === 'add_with_juice') {
        sweetDelta = 10;
        sweetLabel = 'إضافة قطعة شرقي مع العصير (+10 ج للمصنع)';
      } else if (sweetOpt === 'replace_juice') {
        sweetDelta = 5;
        sweetLabel = 'استبدال العصير بقطعة شرقي (+5 ج للمصنع)';
      }

      // Independent Factory Drink Pricing Formula:
      // 1. Remove juice (no_juice): -5 EGP juice -1 EGP package = -6 EGP from factory base price
      // 2. Replace juice with can (pepsi): -5 (juice) -1 (package) + 12 (can) = +6 EGP net to factory base price
      let factoryDrinkDelta = 0;
      let drinkLabel = 'عصير جهينة القياسي';
      let specialInstructions = 'عصير جهينة القياسي';

      if (sweetOpt === 'replace_juice') {
        drinkLabel = 'العصير مستبدل بقطعة شرقي';
        specialInstructions = 'استبدال العصير بقطعة شرقي حلويات';
      } else if (hasJuice) {
        if (item.drinkOption === 'pepsi') {
          factoryDrinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment; // +6 EGP (-5 juice -1 package +12 can)
          drinkLabel = 'استبدال العصير بكانز';
          specialInstructions = 'استبدال العصير بكانز';
        } else if (item.drinkOption === 'no_juice') {
          factoryDrinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction; // -6 EGP (-5 juice -1 package)
          drinkLabel = 'بدون عصير';
          specialInstructions = 'بدون عصير';
        } else {
          drinkLabel = 'عصير جهينة القياسي';
          specialInstructions = 'عصير جهينة القياسي';
        }
      } else {
        drinkLabel = 'بدون عصير (أصلية)';
        specialInstructions = 'وجبة أصلية بدون عصير';
      }

      const unitFactPrice = Math.max(0, baseFactPrice + factoryDrinkDelta + sweetDelta);
      const totalFactItemPrice = unitFactPrice * item.quantity;
      totalFactoryCost += totalFactItemPrice;

      return {
        mealCode: item.mealCode,
        mealName: meal?.name || item.mealName,
        quantity: item.quantity,
        drinkOption: item.drinkOption,
        drinkLabel,
        orientalSweetOption: sweetOpt,
        orientalSweetLabel: sweetLabel,
        orientalSweetFactoryAdjustment: sweetDelta,
        ingredients: meal?.ingredients || item.ingredients,
        baseFactoryPrice: baseFactPrice,
        factoryDrinkAdjustment: factoryDrinkDelta,
        unitFactoryPrice: unitFactPrice,
        totalFactoryPrice: totalFactItemPrice,
        specialInstructions,
      };
    });

    const existingOrders = (booking.factoryOrders || []).concat(
      memoryDB.factoryOrders.filter(fo => fo.bookingId === booking.id)
    );
    const uniqueExisting = Array.from(new Map(existingOrders.map(o => [o.orderNumber, o])).values());

    return {
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      eventName: booking.eventName,
      eventDate: booking.eventDate,
      deliveryTime: booking.deliveryTime,
      deliveryLocation: `${booking.deliveryGovernorate} - ${booking.deliveryAddress}`,
      totalMealsCount: booking.totalMealsCount,
      totalFactoryCost,
      items: previewItems,
      existingOrdersCount: uniqueExisting.length,
      existingOrders: uniqueExisting,
      packagingNotes: (booking.notes || '').trim(),
    };
  },

  async createFactoryOrder(
    bookingId: string, 
    performedBy = 'الإدارة', 
    options?: { forceNewVersion?: boolean; targetVersion?: number; preserveBookingStatus?: boolean; customAuditDetails?: string }
  ): Promise<FactoryOrder> {
    const cleanId = (bookingId || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد المعرف الأساسي للحجز (bookingId) لإصدار أمر المصنع');
    }
    const booking = await this.getBookingByPrimaryId(cleanId) || await this.getBookingById(cleanId);
    if (!booking) {
      throw new Error('الحجز غير موجود لإصدار أمر المصنع');
    }

    // Minimum 50 meals validation before issuing factory order
    if (booking.totalMealsCount < 50) {
      throw new Error(`لا يمكن إصدار أمر تشغيل للمصنع لحجز يقل إجمالي وجباته عن 50 وجبة (العدد الحالي: ${booking.totalMealsCount} وجبة). يرجى مراجعة وتعديل كميات الحجز إلى 50 وجبة فأكثر أولاً.`);
    }

    memoryDB = loadLocalDB();
    const existingOrders = (booking.factoryOrders || []).concat(
      memoryDB.factoryOrders.filter(fo => fo.bookingId === booking.id)
    );
    const uniqueExisting = Array.from(new Map(existingOrders.map(o => [o.orderNumber, o])).values());

    if (uniqueExisting.length > 0 && !options?.forceNewVersion) {
      const latest = uniqueExisting[uniqueExisting.length - 1];
      throw new Error(`يوجد بالفعل أمر مصنع صادر لهذا الحجز (${latest.orderNumber} - الإصدار v${latest.version}). إذا تم تعديل الحجز وتريد إصدار نسخة عمل جديدة للمصنع، يرجى تأكيد خيار "إصدار نسخة عمل جديدة".`);
    }

    const pgOrderNumbers = new Set<string>();
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const existingPgOrders = await client.factoryOrder.findMany({ select: { orderNumber: true } });
          for (const row of existingPgOrders) {
            if (row.orderNumber) pgOrderNumbers.add(row.orderNumber);
          }
        }
      } catch {}
    }

    const version = options?.targetVersion !== undefined ? options.targetVersion : (uniqueExisting.length + 1);
    memoryDB.factoryOrderCounter = Math.max(memoryDB.factoryOrderCounter || 100, 100);
    do {
      memoryDB.factoryOrderCounter += 1;
    } while (
      pgOrderNumbers.has(`FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, '0')}`) ||
      memoryDB.factoryOrders.some(o => o.orderNumber === `FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, '0')}`) ||
      memoryDB.factoryPayments.some(p => p.factoryOrderNumber === `FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, '0')}`)
    );
    const orderNumber = `FO-2026-${String(memoryDB.factoryOrderCounter).padStart(3, '0')}`;

    const preview = await this.getFactoryOrderPreview(bookingId);

    const factoryOrder: FactoryOrder = {
      id: `fo-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderNumber,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      version,
      status: 'READY_TO_SEND',
      eventDate: booking.eventDate,
      deliveryTime: booking.deliveryTime,
      deliveryLocation: preview.deliveryLocation,
      factoryCostTotal: preview.totalFactoryCost,
      paidToFactoryAmount: 0,
      remainingToFactoryAmount: preview.totalFactoryCost,
      paymentStatus: 'UNPAID',
      payments: [],
      items: preview.items,
      packagingNotes: preview.packagingNotes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save to PostgreSQL first if databaseUrl is present
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {});
          await client.factoryOrder.create({
            data: {
              id: factoryOrder.id,
              orderNumber: factoryOrder.orderNumber,
              bookingId: factoryOrder.bookingId,
              bookingCode: factoryOrder.bookingCode,
              version: factoryOrder.version,
              status: factoryOrder.status,
              eventDate: factoryOrder.eventDate,
              deliveryTime: factoryOrder.deliveryTime,
              deliveryLocation: factoryOrder.deliveryLocation,
              itemsJson: JSON.stringify(factoryOrder.items),
              packagingNotes: factoryOrder.packagingNotes,
              factoryCostTotal: factoryOrder.factoryCostTotal,
              paidAmount: 0,
              remainingAmount: factoryOrder.remainingToFactoryAmount,
              paymentStatus: 'UNPAID',
            },
          });

          if (!options?.preserveBookingStatus) {
            // Transition booking status in PostgreSQL to IN_PRODUCTION
            await client.booking.update({
              where: { id: booking.id },
              data: {
                status: 'IN_PRODUCTION',
                statusNotes: `تم تحويل الحجز للمصنع وإصدار أمر التشغيل ${orderNumber} (الإصدار v${version})`,
                updatedAt: new Date(),
              },
              select: { id: true },
            });
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.createFactoryOrder.prisma');
        throw new Error(`فشل حفظ أمر المصنع في قاعدة البيانات: ${err?.message || 'خطأ في الاتصال بقاعدة البيانات'}`);
      }
    }

    memoryDB.factoryOrders.unshift(factoryOrder);

    // Update memory booking
    const memBooking = memoryDB.bookings.find(b => b.id === booking.id);
    if (memBooking && !options?.preserveBookingStatus) {
      memBooking.status = 'IN_PRODUCTION';
      memBooking.statusNotes = `تم إصدار أمر تشغيل المصنع رقم ${orderNumber} (الإصدار v${version})`;
      memBooking.updatedAt = new Date().toISOString();
    }

    const pepsiAdjustedItems = preview.items.filter(
      it => it.drinkOption === 'pepsi' && (it.factoryDrinkAdjustment ?? 0) === FACTORY_PEPSI_ACCOUNTING.netAdjustment
    );
    const pepsiQty = pepsiAdjustedItems.reduce((acc, it) => acc + it.quantity, 0);
    const pepsiAuditNote = pepsiQty > 0
      ? ` [تم تطبيق معادلة استبدال العصير بكانز للمصنع: -${FACTORY_PEPSI_ACCOUNTING.juiceCostDeduction} ج عصير -${FACTORY_PEPSI_ACCOUNTING.packageCostDeduction} ج عبوة +${FACTORY_PEPSI_ACCOUNTING.pepsiCostAddition} ج كانز = +${FACTORY_PEPSI_ACCOUNTING.netAdjustment} ج على ${pepsiQty} وجبة]`
      : '';

    const auditText = options?.customAuditDetails 
      ? options.customAuditDetails 
      : `تم إصدار أمر تشغيل المصنع ${orderNumber} (الإصدار v${version}) بإجمالي ${booking.totalMealsCount} وجبة وتكلفة مصنع ${preview.totalFactoryCost} ج (خالٍ تماماً من هوامش ربح الموزع).${pepsiAuditNote}`;

    this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: 'إصدار أمر تشغيل المصنع',
      performedBy,
      details: auditText,
    });

    saveLocalDB(memoryDB);
    return factoryOrder;
  },

  async getFactoryOrders(): Promise<FactoryOrder[]> {
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let dbOrders: any[] = [];
          try {
            dbOrders = await client.factoryOrder.findMany({
              include: {
                payments: {
                  orderBy: { createdAt: 'desc' },
                },
              },
              orderBy: { createdAt: 'desc' },
            });
          } catch (queryErr: any) {
            if (isSchemaMismatchError(queryErr)) {
              await ensureColumnsReady(client).catch(() => {});
              dbOrders = await client.factoryOrder.findMany({
                include: {
                  payments: {
                    orderBy: { createdAt: 'desc' },
                  },
                },
                orderBy: { createdAt: 'desc' },
              });
            } else {
              throw queryErr;
            }
          }
          if (dbOrders && dbOrders.length > 0) {
            return dbOrders.map(fo => hydrateFactoryOrderFinancials(fo));
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.getFactoryOrders.prisma');
      }
    }

    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];

    return memoryDB.factoryOrders.map(fo => {
      const paymentsList = memoryDB.factoryPayments.filter(
        p => (p.factoryOrderId ? p.factoryOrderId === fo.id : p.factoryOrderNumber === fo.orderNumber)
      );
      return hydrateFactoryOrderFinancials(fo, paymentsList);
    });
  },

  async getFactoryOrderById(idOrNumber: string): Promise<FactoryOrder | null> {
    const clean = (idOrNumber || '').trim();
    if (!clean) return null;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const fo = await client.factoryOrder.findFirst({
            where: {
              OR: [{ id: clean }, { orderNumber: clean }],
            },
            include: {
              payments: {
                orderBy: { createdAt: 'desc' },
              },
            },
          });
          if (fo) {
            return hydrateFactoryOrderFinancials(fo);
          }
        }
      } catch (err: any) {
        if (isSchemaMismatchError(err)) {
          try {
            const client = getPrismaClient();
            if (client) {
              await ensureColumnsReady(client);
              const fo = await client.factoryOrder.findFirst({
                where: { OR: [{ id: clean }, { orderNumber: clean }] },
                include: { payments: { orderBy: { createdAt: 'desc' } } },
              });
              if (fo) return hydrateFactoryOrderFinancials(fo);
            }
          } catch {}
        }
        logServerError(err, 'db.getFactoryOrderById.prisma');
      }
    }
    const orders = await this.getFactoryOrders();
    return orders.find(o => o.id === clean || o.orderNumber === clean) || null;
  },

  async getFactoryPayments(factoryOrderId?: string): Promise<FactoryPayment[]> {
    if (factoryOrderId) {
      const order = await this.getFactoryOrderById(factoryOrderId);
      return order?.payments || [];
    }

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          let list: any[];
          try {
            list = await client.factoryPayment.findMany({
              orderBy: { createdAt: 'desc' },
            });
          } catch (queryErr: any) {
            if (isSchemaMismatchError(queryErr)) {
              await ensureColumnsReady(client).catch(() => {});
              list = await client.factoryPayment.findMany({
                orderBy: { createdAt: 'desc' },
              });
            } else {
              throw queryErr;
            }
          }
          return list.map(mapFactoryPaymentRecord);
        }
      } catch (err: any) {
        logServerError(err, 'db.getFactoryPayments.prisma');
      }
    }

    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    return [...memoryDB.factoryPayments]
      .map(mapFactoryPaymentRecord)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async addFactoryPayment(data: {
    factoryOrderId: string;
    amount: number;
    method: FactoryPayment['method'];
    paymentType?: FactoryPaymentType;
    date?: string;
    notes?: string;
    receiptNumber?: string;
  }, performedBy = 'الإدارة'): Promise<{ payment: FactoryPayment; factoryOrder: FactoryOrder }> {
    const cleanOrderId = (data.factoryOrderId || '').trim();
    const order = await this.getFactoryOrderById(cleanOrderId);
    if (!order) {
      throw new Error('أمر تشغيل المصنع غير موجود لتسجيل الدفعة');
    }

    const numAmount = Number(data.amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new Error('قيمة دفعة المصنع يجب أن تكون رقماً موجباً أكبر من الصفر');
    }

    const cleanReceipt = data.receiptNumber?.trim();
    if (cleanReceipt) {
      const existingDuplicate = (order.payments || []).find(
        p => p.status === 'VALID' && p.receiptNumber && p.receiptNumber.trim().toLowerCase() === cleanReceipt.toLowerCase()
      );
      if (existingDuplicate) {
        throw new Error(`يوجد بالفعل دفعة مسجلة لنفس أمر المصنع بنفس رقم الإيصال / المرجع (${cleanReceipt}) بقيمة ${existingDuplicate.amount} ج.`);
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const paymentId = `fpay-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const safeMethod = normalizeFactoryPaymentMethod(data.method);
    const safeType = normalizeFactoryPaymentType(data.paymentType);

    const newPayment: FactoryPayment = {
      id: paymentId,
      factoryOrderId: order.id,
      factoryOrderNumber: order.orderNumber,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      amount: numAmount,
      method: safeMethod,
      paymentType: safeType,
      date: data.date?.trim() || nowIso.split('T')[0],
      notes: data.notes?.trim() || undefined,
      receiptNumber: cleanReceipt || undefined,
      recordedBy: performedBy,
      status: 'VALID',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    // Recalculate balances (fallback to itemsTotal for legacy orders with 0/null factoryCostTotal)
    const priorValidPayments = (order.payments || []).filter(p => p.status === 'VALID');
    const newPaid = priorValidPayments.reduce((acc, p) => acc + p.amount, 0) + numAmount;
    const itemsTotal = (order.items || []).reduce((acc: number, item: any) => acc + (Number(item.totalFactoryPrice) || 0), 0);
    const costTotal = (order.factoryCostTotal && order.factoryCostTotal > 0) ? order.factoryCostTotal : itemsTotal;
    const newRemaining = costTotal - newPaid;
    const newStatus = calculateFactoryPaymentStatus(newPaid, costTotal);

    const typeLabel = formatFactoryPaymentTypeLabel(safeType);
    const auditDetail = `تم تسجيل (${typeLabel}) للمصنع بقيمة ${numAmount} ج.م بطريقة (${formatFactoryPaymentMethodLabel(safeMethod)}) لأمر التشغيل ${order.orderNumber} (حجز: ${order.bookingCode}) بواسطة (${performedBy}). المسدد للمصنع: ${newPaid} ج، المتبقي: ${newRemaining} ج.${cleanReceipt ? ` مرجع: ${cleanReceipt}.` : ''}${newStatus === 'OVERPAID' ? ` [تنبيه: سداد بالزيادة قدره ${newPaid - costTotal} ج]` : ''}`;

    // Execute in PostgreSQL transaction if configured
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {});
          await client.$transaction(async (tx) => {
            await tx.factoryPayment.create({
              data: {
                id: newPayment.id,
                factoryOrderId: order.id,
                factoryOrderNumber: order.orderNumber,
                bookingId: order.bookingId,
                bookingCode: order.bookingCode,
                amount: newPayment.amount,
                method: newPayment.method,
                paymentType: safeType,
                date: newPayment.date,
                notes: newPayment.notes,
                receiptNumber: newPayment.receiptNumber,
                recordedBy: newPayment.recordedBy,
                status: newPayment.status,
              },
            });

            await tx.factoryOrder.update({
              where: { id: order.id },
              data: {
                factoryCostTotal: costTotal,
                paidAmount: newPaid,
                remainingAmount: newRemaining,
                paymentStatus: newStatus,
                updatedAt: now,
              },
            });

            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                bookingId: order.bookingId,
                bookingCode: order.bookingCode,
                action: 'تسجيل دفعة مصنع',
                performedBy,
                details: auditDetail,
              },
            });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.addFactoryPayment.prisma');
        throw new Error(`فشل حفظ دفعة المصنع في قاعدة البيانات: ${err?.message || 'خطأ في الاتصال بقاعدة البيانات'}`);
      }
    }

    // Save in memoryDB
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    memoryDB.factoryPayments.unshift(newPayment);

    const memOrderIdx = memoryDB.factoryOrders.findIndex(o => o.id === order.id || o.orderNumber === order.orderNumber);
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx].paidToFactoryAmount = newPaid;
      memoryDB.factoryOrders[memOrderIdx].remainingToFactoryAmount = newRemaining;
      memoryDB.factoryOrders[memOrderIdx].paymentStatus = newStatus;
      memoryDB.factoryOrders[memOrderIdx].updatedAt = nowIso;
    }

    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      action: 'تسجيل دفعة مصنع',
      performedBy,
      details: auditDetail,
      timestamp: nowIso,
    });

    saveLocalDB(memoryDB);

    const updatedOrder = (await this.getFactoryOrderById(order.id)) || {
      ...order,
      paidToFactoryAmount: newPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newStatus,
      payments: [newPayment, ...(order.payments || [])],
    };

    return { payment: newPayment, factoryOrder: updatedOrder };
  },

  async updateFactoryPayment(
    paymentId: string,
    updates: {
      amount?: number;
      method?: FactoryPayment['method'];
      paymentType?: FactoryPaymentType;
      date?: string;
      notes?: string;
      receiptNumber?: string;
    },
    performedBy = 'الإدارة'
  ): Promise<{ payment: FactoryPayment; factoryOrder: FactoryOrder }> {
    const cleanPayId = (paymentId || '').trim();
    if (!cleanPayId) {
      throw new Error('يرجى تحديد معرّف الدفعة المطلوب تعديلها');
    }

    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];

    let payment: FactoryPayment | undefined = memoryDB.factoryPayments.find(p => p.id === cleanPayId);
    let order: FactoryOrder | null = payment
      ? (memoryDB.factoryOrders.find(o => o.id === payment!.factoryOrderId || o.orderNumber === payment!.factoryOrderNumber) || null)
      : null;

    // Resolve from PostgreSQL first if not present in local memoryDB (Vercel/Supabase production)
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {});
          const dbPay = await client.factoryPayment.findUnique({ where: { id: cleanPayId } });
          if (dbPay) {
            payment = mapFactoryPaymentRecord(dbPay);
            const dbOrder = await client.factoryOrder.findUnique({
              where: { id: dbPay.factoryOrderId },
              include: { payments: { orderBy: { createdAt: 'desc' } } },
            });
            if (dbOrder) {
              order = hydrateFactoryOrderFinancials(dbOrder);
            }
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.updateFactoryPayment.resolve');
      }
    }

    if (!payment) {
      throw new Error('دفعة المصنع المراد تعديلها غير موجودة');
    }

    if (!order) {
      order = await this.getFactoryOrderById(payment.factoryOrderId || payment.factoryOrderNumber);
    }
    if (!order) {
      throw new Error('أمر المصنع المرتبط بالدفعة غير موجود');
    }

    const oldAmount = payment.amount;
    const oldMethod = payment.method;
    const oldReceipt = payment.receiptNumber;
    const updatedPayment: FactoryPayment = { ...payment };

    if (updates.amount !== undefined) {
      const num = Number(updates.amount);
      if (!Number.isFinite(num) || num <= 0) {
        throw new Error('قيمة الدفعة المعدلة يجب أن تكون رقماً موجباً أكبر من الصفر');
      }
      updatedPayment.amount = num;
    }

    if (updates.method !== undefined) {
      updatedPayment.method = normalizeFactoryPaymentMethod(updates.method);
    }

    if (updates.paymentType !== undefined) {
      updatedPayment.paymentType = normalizeFactoryPaymentType(updates.paymentType);
    }

    if (updates.date !== undefined) {
      updatedPayment.date = updates.date.trim() || payment.date;
    }

    if (updates.notes !== undefined) {
      updatedPayment.notes = updates.notes.trim() || undefined;
    }

    const siblingPayments = (order.payments && order.payments.length > 0
      ? order.payments
      : memoryDB.factoryPayments.filter(p => p.factoryOrderId === order!.id || p.factoryOrderNumber === order!.orderNumber));

    if (updates.receiptNumber !== undefined) {
      const cleanRec = updates.receiptNumber.trim() || undefined;
      if (cleanRec && cleanRec !== oldReceipt) {
        const dup = siblingPayments.find(
          p => p.id !== cleanPayId && p.status === 'VALID' && p.receiptNumber && p.receiptNumber.trim().toLowerCase() === cleanRec.toLowerCase()
        );
        if (dup) {
          throw new Error(`رقم الإيصال / المرجع (${cleanRec}) مستخدم بالفعل في دفعة أخرى لنفس أمر المصنع.`);
        }
      }
      updatedPayment.receiptNumber = cleanRec;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    updatedPayment.updatedAt = nowIso;

    const mergedPayments = siblingPayments.map(p => (p.id === cleanPayId ? updatedPayment : p));
    if (!mergedPayments.some(p => p.id === cleanPayId)) {
      mergedPayments.unshift(updatedPayment);
    }

    const allValidPayments = mergedPayments.filter(p => p.status === 'VALID');
    const newPaid = allValidPayments.reduce((acc, p) => acc + p.amount, 0);
    const itemsTotal = (order.items || []).reduce((acc: number, item: any) => acc + (item.totalFactoryPrice || 0), 0);
    const costTotal = (order.factoryCostTotal && order.factoryCostTotal > 0) ? order.factoryCostTotal : itemsTotal;
    const newRemaining = costTotal - newPaid;
    const newStatus = calculateFactoryPaymentStatus(newPaid, costTotal);

    const auditDetail = `تم تعديل دفعة المصنع (المعرف: ${updatedPayment.id} - ${formatFactoryPaymentTypeLabel(updatedPayment.paymentType)}) لأمر التشغيل ${order.orderNumber} بواسطة (${performedBy}). المبلغ: كان ${oldAmount} ج وأصبح ${updatedPayment.amount} ج، الطريقة: ${oldMethod} -> ${updatedPayment.method}. المسدد الجديد: ${newPaid} ج، المتبقي: ${newRemaining} ج.`;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {});
          await client.$transaction(async (tx) => {
            await tx.factoryPayment.update({
              where: { id: updatedPayment.id },
              data: {
                amount: updatedPayment.amount,
                method: updatedPayment.method,
                paymentType: normalizeFactoryPaymentType(updatedPayment.paymentType),
                date: updatedPayment.date,
                notes: updatedPayment.notes ?? null,
                receiptNumber: updatedPayment.receiptNumber ?? null,
                updatedAt: now,
              },
            });

            await tx.factoryOrder.update({
              where: { id: order!.id },
              data: {
                factoryCostTotal: costTotal,
                paidAmount: newPaid,
                remainingAmount: newRemaining,
                paymentStatus: newStatus,
                updatedAt: now,
              },
            });

            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                bookingId: order!.bookingId,
                bookingCode: order!.bookingCode,
                action: 'تعديل دفعة مصنع',
                performedBy,
                details: auditDetail,
              },
            });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.updateFactoryPayment.prisma');
        throw new Error(`فشل تعديل دفعة المصنع في قاعدة البيانات: ${err?.message || 'خطأ في الاتصال بقاعدة البيانات'}`);
      }
    }

    const memPayIdx = memoryDB.factoryPayments.findIndex(p => p.id === cleanPayId);
    if (memPayIdx !== -1) {
      memoryDB.factoryPayments[memPayIdx] = updatedPayment;
    } else {
      memoryDB.factoryPayments.unshift(updatedPayment);
    }

    const memOrderIdx = memoryDB.factoryOrders.findIndex(o => o.id === order!.id || o.orderNumber === order!.orderNumber);
    const updatedOrder: FactoryOrder = {
      ...order,
      paidToFactoryAmount: newPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newStatus,
      payments: mergedPayments,
      updatedAt: nowIso,
    };
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx] = updatedOrder;
    }

    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      action: 'تعديل دفعة مصنع',
      performedBy,
      details: auditDetail,
      timestamp: nowIso,
    });

    saveLocalDB(memoryDB);

    return { payment: updatedPayment, factoryOrder: updatedOrder };
  },

  async deleteFactoryPayment(
    paymentId: string,
    performedBy = 'الإدارة',
    reason = 'حذف دفعة مسجلة بالخطأ'
  ): Promise<{ success: boolean; factoryOrder: FactoryOrder }> {
    const cleanPayId = (paymentId || '').trim();
    if (!cleanPayId) {
      throw new Error('يرجى تحديد معرّف الدفعة المطلوب حذفها');
    }

    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];

    let payment: FactoryPayment | undefined = memoryDB.factoryPayments.find(p => p.id === cleanPayId);
    let order: FactoryOrder | null = payment
      ? (memoryDB.factoryOrders.find(o => o.id === payment!.factoryOrderId || o.orderNumber === payment!.factoryOrderNumber) || null)
      : null;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {});
          const dbPay = await client.factoryPayment.findUnique({ where: { id: cleanPayId } });
          if (dbPay) {
            payment = mapFactoryPaymentRecord(dbPay);
            const dbOrder = await client.factoryOrder.findUnique({
              where: { id: dbPay.factoryOrderId },
              include: { payments: { orderBy: { createdAt: 'desc' } } },
            });
            if (dbOrder) {
              order = hydrateFactoryOrderFinancials(dbOrder);
            }
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.deleteFactoryPayment.resolve');
      }
    }

    if (!payment) {
      throw new Error('دفعة المصنع المراد حذفها غير موجودة');
    }

    if (!order) {
      order = await this.getFactoryOrderById(payment.factoryOrderId || payment.factoryOrderNumber);
    }
    if (!order) {
      throw new Error('أمر المصنع المرتبط بالدفعة غير موجود');
    }

    const basePayments = (order.payments && order.payments.length > 0
      ? order.payments
      : memoryDB.factoryPayments.filter(p => p.factoryOrderId === order!.id || p.factoryOrderNumber === order!.orderNumber));

    const remainingAllPayments = basePayments.filter(p => p.id !== cleanPayId);
    const remainingValidPayments = remainingAllPayments.filter(p => p.status === 'VALID');

    const newPaid = remainingValidPayments.reduce((acc, p) => acc + p.amount, 0);
    const itemsTotal = (order.items || []).reduce((acc: number, item: any) => acc + (item.totalFactoryPrice || 0), 0);
    const costTotal = (order.factoryCostTotal && order.factoryCostTotal > 0) ? order.factoryCostTotal : itemsTotal;
    const newRemaining = costTotal - newPaid;
    const newStatus = calculateFactoryPaymentStatus(newPaid, costTotal);
    const now = new Date();
    const nowIso = now.toISOString();

    const auditDetail = `قام الإداري (${performedBy}) بحذف دفعة مصنع بقيمة ${payment.amount} ج.م (${formatFactoryPaymentTypeLabel(payment.paymentType)}، طريقة: ${payment.method}، إيصال: ${payment.receiptNumber || 'بدون'}) لأمر التشغيل ${order.orderNumber}. السبب: ${reason}. المسدد الجديد: ${newPaid} ج، المتبقي: ${newRemaining} ج.`;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.factoryPayment.delete({
              where: { id: cleanPayId },
            });

            await tx.factoryOrder.update({
              where: { id: order!.id },
              data: {
                factoryCostTotal: costTotal,
                paidAmount: newPaid,
                remainingAmount: newRemaining,
                paymentStatus: newStatus,
                updatedAt: now,
              },
            });

            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                bookingId: order!.bookingId,
                bookingCode: order!.bookingCode,
                action: 'حذف دفعة مصنع',
                performedBy,
                details: auditDetail,
              },
            });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.deleteFactoryPayment.prisma');
        throw new Error(`فشل حذف دفعة المصنع من قاعدة البيانات: ${err?.message || 'خطأ في الاتصال بقاعدة البيانات'}`);
      }
    }

    memoryDB.factoryPayments = memoryDB.factoryPayments.filter(p => p.id !== cleanPayId);

    const updatedOrder: FactoryOrder = {
      ...order,
      paidToFactoryAmount: newPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newStatus,
      payments: remainingAllPayments,
      updatedAt: nowIso,
    };

    const memOrderIdx = memoryDB.factoryOrders.findIndex(o => o.id === order!.id || o.orderNumber === order!.orderNumber);
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx] = updatedOrder;
    }

    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookingId: order.bookingId,
      bookingCode: order.bookingCode,
      action: 'حذف دفعة مصنع',
      performedBy,
      details: auditDetail,
      timestamp: nowIso,
    });

    saveLocalDB(memoryDB);

    return { success: true, factoryOrder: updatedOrder };
  },

  async updateFactoryOrderStatus(orderId: string, status: FactoryOrder['status'], performedBy = 'المصنع'): Promise<FactoryOrder | null> {
    memoryDB = loadLocalDB();
    let fo = memoryDB.factoryOrders.find(item => item.id === orderId || item.orderNumber === orderId) || null;
    if (!fo) {
      fo = await this.getFactoryOrderById(orderId);
    }
    if (!fo) return null;

    fo.status = status;
    fo.updatedAt = new Date().toISOString();

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.factoryOrder.updateMany({
            where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
            data: { status, updatedAt: new Date() },
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.updateFactoryOrderStatus.prisma');
      }
    }

    const booking = memoryDB.bookings.find(b => b.id === fo!.bookingId);
    if (booking) {
      if (status === 'COMPLETED') {
        booking.status = 'READY_FOR_DELIVERY';
        booking.statusNotes = 'تم الانتهاء من تجهيز وتغليف كافة الوجبات في المصنع، الوجبات جاهزة للشحن والتسليم.';
      } else if (status === 'PREPARING') {
        booking.status = 'IN_PRODUCTION';
        booking.statusNotes = 'جاري التجهيز والتعبئة في المصنع حالياً.';
      }
      booking.updatedAt = new Date().toISOString();
    }

    this.addAuditLog({
      bookingId: fo.bookingId,
      bookingCode: fo.bookingCode || (booking ? booking.bookingCode : 'FACTORY_ORDER'),
      action: 'تحديث حالة أمر المصنع',
      performedBy,
      details: `تم تحديث حالة أمر المصنع ${fo.orderNumber} إلى ${status}`,
    });

    saveLocalDB(memoryDB);
    return fo;
  },

  async updateFactoryOrder(
    orderId: string,
    updates: {
      items?: {
        mealCode: string;
        quantity: number;
        drinkOption: DrinkModification;
        orientalSweetOption?: OrientalSweetOption;
      }[];
      packagingNotes?: string;
      eventDate?: string;
      deliveryTime?: string;
      deliveryLocation?: string;
      paymentChanges?: {
        add?: {
          amount: number;
          method?: FactoryPayment['method'];
          paymentType?: FactoryPaymentType;
          date?: string;
          notes?: string;
          receiptNumber?: string;
        }[];
        update?: {
          id: string;
          amount?: number;
          method?: FactoryPayment['method'];
          paymentType?: FactoryPaymentType;
          date?: string;
          notes?: string;
          receiptNumber?: string;
        }[];
        deleteIds?: string[];
      };
    },
    performedBy = 'الإدارة'
  ): Promise<FactoryOrder> {
    const cleanOrderId = (orderId || '').trim();
    if (!cleanOrderId) {
      throw new Error('يرجى تحديد معرّف أو رقم أمر تشغيل المصنع للتعديل');
    }

    // Resolve current order from PostgreSQL first, falling back to memoryDB
    const currentOrder = await this.getFactoryOrderById(cleanOrderId);
    if (!currentOrder) {
      throw new Error(`أمر تشغيل المصنع غير موجود: ${cleanOrderId}`);
    }

    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];

    const prevCostTotal = currentOrder.factoryCostTotal || 0;
    const prevPaidTotal = currentOrder.paidToFactoryAmount || 0;
    const meals = await this.getMeals(true);
    const mealsMap = new Map(meals.map(m => [m.code, m]));

    let newItems = currentOrder.items;
    let newCostTotal = prevCostTotal;

    if (updates.items && Array.isArray(updates.items)) {
      if (updates.items.length === 0) {
        throw new Error('يجب أن يحتوي أمر تشغيل المصنع على صنف واحد على الأقل');
      }

      newCostTotal = 0;
      newItems = updates.items.map(it => {
        const meal = mealsMap.get(it.mealCode);
        if (!meal) {
          throw new Error(`الوجبة ${it.mealCode} غير موجودة في المنيو المعتمد`);
        }
        const qty = Math.max(1, Math.floor(Number(it.quantity) || 0));
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error(`كمية غير صالحة للصنف ${it.mealCode}`);
        }
        const baseFactPrice = meal.factoryPrice || 0;
        const hasJuice = meal.hasJuice;

        let sweetDelta = 0;
        let sweetLabel = 'بدون قطعة شرقي';
        const sweetOpt: OrientalSweetOption = it.orientalSweetOption || 'none';

        if (sweetOpt === 'add_with_juice') {
          sweetDelta = 10;
          sweetLabel = 'إضافة قطعة شرقي مع العصير (+10 ج للمصنع)';
        } else if (sweetOpt === 'replace_juice') {
          sweetDelta = 5;
          sweetLabel = 'استبدال العصير بقطعة شرقي (+5 ج للمصنع)';
        }

        let drinkDelta = 0;
        let drinkLabel = 'عصير جهينة القياسي';
        let specialInstructions = 'عصير جهينة القياسي';

        if (sweetOpt === 'replace_juice') {
          drinkLabel = 'العصير مستبدل بقطعة شرقي';
          specialInstructions = 'استبدال العصير بقطعة شرقي حلويات';
        } else if (hasJuice) {
          if (it.drinkOption === 'pepsi') {
            drinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment; // +6 EGP (-5 juice -1 package +12 can)
            drinkLabel = 'استبدال العصير بكانز';
            specialInstructions = 'استبدال العصير بكانز';
          } else if (it.drinkOption === 'no_juice') {
            drinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction; // -6 EGP (-5 juice -1 package)
            drinkLabel = 'بدون عصير';
            specialInstructions = 'بدون عصير';
          }
        } else {
          drinkLabel = 'بدون عصير (أصلية)';
          specialInstructions = 'وجبة أصلية بدون عصير';
        }

        const unitFactPrice = Math.max(0, baseFactPrice + drinkDelta + sweetDelta);
        const itemTotal = unitFactPrice * qty;
        newCostTotal += itemTotal;

        return {
          mealCode: meal.code,
          mealName: meal.name,
          quantity: qty,
          drinkOption: it.drinkOption,
          drinkLabel,
          orientalSweetOption: sweetOpt,
          orientalSweetLabel: sweetLabel,
          orientalSweetFactoryAdjustment: sweetDelta,
          ingredients: meal.ingredients,
          baseFactoryPrice: baseFactPrice,
          factoryDrinkAdjustment: drinkDelta,
          unitFactoryPrice: unitFactPrice,
          totalFactoryPrice: itemTotal,
          specialInstructions,
        };
      });
    }

    // Build authoritative starting list of payments for this factory order
    const existingPayments: FactoryPayment[] = (
      currentOrder.payments && currentOrder.payments.length > 0
        ? currentOrder.payments
        : memoryDB.factoryPayments.filter(
            p => (p.factoryOrderId ? p.factoryOrderId === currentOrder.id : p.factoryOrderNumber === currentOrder.orderNumber)
          )
    ).map(mapFactoryPaymentRecord);

    const now = new Date();
    const nowIso = now.toISOString();

    const paymentChanges = updates.paymentChanges;
    const deleteIdsSet = new Set<string>(
      Array.isArray(paymentChanges?.deleteIds) ? paymentChanges!.deleteIds.map(id => String(id).trim()).filter(Boolean) : []
    );
    const paymentUpdatesList = Array.isArray(paymentChanges?.update) ? paymentChanges!.update : [];
    const paymentAddsList = Array.isArray(paymentChanges?.add) ? paymentChanges!.add : [];

    // Ownership/IDOR validation on deleteIds & update items
    for (const delId of deleteIdsSet) {
      const target = existingPayments.find(p => p.id === delId);
      if (!target) {
        throw new Error(`الدفعة المراد حذفها (${delId}) لا تنتمي إلى أمر المصنع ${currentOrder.orderNumber}`);
      }
    }

    const updatedPaymentsToPersist: FactoryPayment[] = [];
    for (const upd of paymentUpdatesList) {
      const updId = String(upd.id || '').trim();
      if (!updId || deleteIdsSet.has(updId)) continue;
      const target = existingPayments.find(p => p.id === updId);
      if (!target) {
        throw new Error(`الدفعة المراد تعديلها (${updId}) لا تنتمي إلى أمر المصنع ${currentOrder.orderNumber}`);
      }
      const nextAmount = upd.amount !== undefined ? Number(upd.amount) : target.amount;
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        throw new Error('قيمة الدفعة المعدلة للمصنع يجب أن تكون رقماً موجباً أكبر من الصفر');
      }
      updatedPaymentsToPersist.push({
        ...target,
        amount: nextAmount,
        method: upd.method !== undefined ? normalizeFactoryPaymentMethod(upd.method) : target.method,
        paymentType: upd.paymentType !== undefined ? normalizeFactoryPaymentType(upd.paymentType) : normalizeFactoryPaymentType(target.paymentType),
        date: upd.date !== undefined ? (upd.date.trim() || target.date) : target.date,
        notes: upd.notes !== undefined ? (upd.notes.trim() || undefined) : target.notes,
        receiptNumber: upd.receiptNumber !== undefined ? (upd.receiptNumber.trim() || undefined) : target.receiptNumber,
        updatedAt: nowIso,
      });
    }

    const addedPaymentsToPersist: FactoryPayment[] = paymentAddsList.map((addItem, index) => {
      const numAmount = Number(addItem.amount);
      if (!Number.isFinite(numAmount) || numAmount <= 0) {
        throw new Error('قيمة أي دفعة أو عربون جديد للمصنع يجب أن تكون رقماً موجباً أكبر من الصفر');
      }
      return {
        id: `fpay-${Date.now()}-${index}-${Math.floor(100 + Math.random() * 900)}`,
        factoryOrderId: currentOrder.id,
        factoryOrderNumber: currentOrder.orderNumber,
        bookingId: currentOrder.bookingId,
        bookingCode: currentOrder.bookingCode,
        amount: numAmount,
        method: normalizeFactoryPaymentMethod(addItem.method),
        paymentType: normalizeFactoryPaymentType(addItem.paymentType),
        date: addItem.date?.trim() || nowIso.split('T')[0],
        notes: addItem.notes?.trim() || undefined,
        receiptNumber: addItem.receiptNumber?.trim() || undefined,
        recordedBy: performedBy,
        status: 'VALID',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    });

    // Construct post-edit payment list and validate duplicate receipt numbers across active payments
    const updatesMap = new Map(updatedPaymentsToPersist.map(p => [p.id, p]));
    const retainedPayments = existingPayments
      .filter(p => !deleteIdsSet.has(p.id))
      .map(p => updatesMap.get(p.id) || p);
    const resultingPayments = [...addedPaymentsToPersist, ...retainedPayments];

    const seenReceipts = new Set<string>();
    for (const p of resultingPayments) {
      if (p.status === 'VALID' && p.receiptNumber) {
        const key = p.receiptNumber.trim().toLowerCase();
        if (seenReceipts.has(key)) {
          throw new Error(`رقم الإيصال / المرجع (${p.receiptNumber}) مكرر في أكثر من دفعة لنفس أمر المصنع.`);
        }
        seenReceipts.add(key);
      }
    }

    const validPayments = resultingPayments.filter(p => p.status === 'VALID');
    const totalPaid = validPayments.reduce((acc, p) => acc + p.amount, 0);
    const newRemaining = newCostTotal - totalPaid;
    const newPaymentStatus = calculateFactoryPaymentStatus(totalPaid, newCostTotal);

    const newVersion = (currentOrder.version || 1) + 1;

    const updatedOrder: FactoryOrder = {
      ...currentOrder,
      version: newVersion,
      eventDate: updates.eventDate?.trim() || currentOrder.eventDate,
      deliveryTime: updates.deliveryTime?.trim() || currentOrder.deliveryTime,
      deliveryLocation: updates.deliveryLocation?.trim() || currentOrder.deliveryLocation,
      packagingNotes: updates.packagingNotes !== undefined ? updates.packagingNotes : currentOrder.packagingNotes,
      items: newItems,
      factoryCostTotal: newCostTotal,
      paidToFactoryAmount: totalPaid,
      remainingToFactoryAmount: newRemaining,
      paymentStatus: newPaymentStatus,
      payments: resultingPayments,
      updatedAt: nowIso,
    };

    const paymentDiffParts: string[] = [];
    if (addedPaymentsToPersist.length > 0) {
      const addedSum = addedPaymentsToPersist.reduce((s, p) => s + p.amount, 0);
      paymentDiffParts.push(`إضافة ${addedPaymentsToPersist.length} دفعة (${addedSum} ج)`);
    }
    if (updatedPaymentsToPersist.length > 0) {
      paymentDiffParts.push(`تعديل ${updatedPaymentsToPersist.length} دفعة`);
    }
    if (deleteIdsSet.size > 0) {
      paymentDiffParts.push(`حذف ${deleteIdsSet.size} دفعة`);
    }
    const paymentAuditNote = paymentDiffParts.length > 0
      ? ` تعديلات الدفعات: [${paymentDiffParts.join('، ')}] (المسدد كان ${prevPaidTotal} ج وأصبح ${totalPaid} ج).`
      : '';

    const auditDetail = `تم تعديل أمر تشغيل المصنع ${currentOrder.orderNumber} (ترقية للإصدار v${newVersion}) بواسطة (${performedBy}). تكلفة المصنع السابقة: ${prevCostTotal} ج، التكلفة الجديدة: ${newCostTotal} ج. المسدد الفعلي للمصنع: ${totalPaid} ج، المتبقي: ${newRemaining} ج.${paymentAuditNote}${newPaymentStatus === 'OVERPAID' ? ` [تنبيه: سداد بالزيادة قدره ${totalPaid - newCostTotal} ج لصالح المصنع]` : ''}`;

    // Atomic PostgreSQL transaction
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await ensureColumnsReady(client).catch(() => {});
          await client.$transaction(async (tx) => {
            if (deleteIdsSet.size > 0) {
              await tx.factoryPayment.deleteMany({
                where: {
                  id: { in: Array.from(deleteIdsSet) },
                  factoryOrderId: currentOrder.id,
                },
              });
            }

            for (const updPay of updatedPaymentsToPersist) {
              await tx.factoryPayment.update({
                where: { id: updPay.id },
                data: {
                  amount: updPay.amount,
                  method: updPay.method,
                  paymentType: normalizeFactoryPaymentType(updPay.paymentType),
                  date: updPay.date,
                  notes: updPay.notes ?? null,
                  receiptNumber: updPay.receiptNumber ?? null,
                  updatedAt: now,
                },
              });
            }

            for (const addPay of addedPaymentsToPersist) {
              await tx.factoryPayment.create({
                data: {
                  id: addPay.id,
                  factoryOrderId: currentOrder.id,
                  factoryOrderNumber: currentOrder.orderNumber,
                  bookingId: currentOrder.bookingId,
                  bookingCode: currentOrder.bookingCode,
                  amount: addPay.amount,
                  method: addPay.method,
                  paymentType: normalizeFactoryPaymentType(addPay.paymentType),
                  date: addPay.date,
                  notes: addPay.notes ?? null,
                  receiptNumber: addPay.receiptNumber ?? null,
                  recordedBy: addPay.recordedBy,
                  status: addPay.status,
                },
              });
            }

            await tx.factoryOrder.update({
              where: { id: currentOrder.id },
              data: {
                version: newVersion,
                eventDate: updatedOrder.eventDate,
                deliveryTime: updatedOrder.deliveryTime,
                deliveryLocation: updatedOrder.deliveryLocation,
                packagingNotes: updatedOrder.packagingNotes,
                itemsJson: JSON.stringify(updatedOrder.items),
                factoryCostTotal: newCostTotal,
                paidAmount: totalPaid,
                remainingAmount: newRemaining,
                paymentStatus: newPaymentStatus,
                updatedAt: now,
              },
            });

            await tx.auditLog.create({
              data: {
                id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                bookingId: currentOrder.bookingId,
                bookingCode: currentOrder.bookingCode,
                action: 'تعديل أمر تشغيل المصنع والدفعات',
                performedBy,
                details: auditDetail,
              },
            });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.updateFactoryOrder.prisma');
        throw err;
      }
    }

    // Sync memoryDB consistently
    memoryDB = loadLocalDB();
    if (!memoryDB.factoryPayments) memoryDB.factoryPayments = [];
    memoryDB.factoryPayments = memoryDB.factoryPayments.filter(
      p => p.factoryOrderId !== currentOrder.id && p.factoryOrderNumber !== currentOrder.orderNumber
    );
    memoryDB.factoryPayments.unshift(...resultingPayments);

    const memOrderIdx = memoryDB.factoryOrders.findIndex(
      o => o.id === currentOrder.id || o.orderNumber === currentOrder.orderNumber
    );
    if (memOrderIdx !== -1) {
      memoryDB.factoryOrders[memOrderIdx] = updatedOrder;
    } else {
      memoryDB.factoryOrders.unshift(updatedOrder);
    }

    if (!memoryDB.auditLogs) memoryDB.auditLogs = [];
    memoryDB.auditLogs.unshift({
      id: `al-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookingId: currentOrder.bookingId,
      bookingCode: currentOrder.bookingCode,
      action: paymentDiffParts.length > 0 ? 'تعديل أمر تشغيل المصنع والدفعات' : 'تعديل أمر تشغيل المصنع',
      performedBy,
      details: auditDetail,
      timestamp: nowIso,
    });

    saveLocalDB(memoryDB);
    return updatedOrder;
  },

  async addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'> & { bookingCode?: string }): Promise<AuditLog> {
    let bCode = (log.bookingCode || '').trim();
    if (!bCode && log.bookingId) {
      const b = await this.getBookingById(log.bookingId);
      if (b && b.bookingCode) {
        bCode = b.bookingCode.trim();
      }
    }
    if (!bCode) {
      bCode = 'SYSTEM';
    }

    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookingId: log.bookingId || '',
      bookingCode: bCode,
      action: log.action,
      performedBy: log.performedBy,
      details: log.details,
      timestamp: new Date().toISOString(),
    };

    if (!memoryDB || !Array.isArray(memoryDB.auditLogs)) {
      memoryDB = loadLocalDB();
    }
    memoryDB.auditLogs.unshift(newLog);
    saveLocalDB(memoryDB);

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.auditLog.create({
            data: {
              id: newLog.id,
              bookingId: newLog.bookingId || null,
              bookingCode: newLog.bookingCode,
              action: newLog.action,
              performedBy: newLog.performedBy,
              details: newLog.details,
            },
          });
        }
      } catch (err: any) {
        // Safe logging without interrupting response
        logServerError(err, 'db.addAuditLog.prisma');
      }
    }

    return newLog;
  },

  async getAuditLogs(bookingId?: string): Promise<AuditLog[]> {
    const internalCodes = ['MESSENGER_SESSION', 'MESSENGER_EVENT'];
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const whereClause: any = bookingId
            ? {
                AND: [
                  { bookingCode: { notIn: internalCodes } },
                  { OR: [{ bookingId }, { bookingCode: bookingId }] },
                ],
              }
            : { bookingCode: { notIn: internalCodes } };
          const logs = await client.auditLog.findMany({
            where: whereClause,
            orderBy: { timestamp: 'desc' },
            take: 50,
          });
          if (logs && logs.length > 0) {
            return logs.map(l => ({
              id: l.id,
              bookingId: l.bookingId || '',
              bookingCode: l.bookingCode || '',
              action: l.action,
              performedBy: l.performedBy,
              details: l.details,
              timestamp: l.timestamp.toISOString(),
            }));
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.getAuditLogs.prisma');
      }
    }

    memoryDB = loadLocalDB();
    const visibleLogs = memoryDB.auditLogs.filter(l => !internalCodes.includes(l.bookingCode));
    if (bookingId) {
      return visibleLogs.filter(l => l.bookingId === bookingId || l.bookingCode === bookingId);
    }
    return visibleLogs.slice(0, 50);
  },

  async getStats() {
    const bookings = await this.getBookings();
    const totalBookings = bookings.length;
    let totalMeals = 0;
    let totalRevenue = 0;
    let totalFactoryCost = 0;
    let totalCollected = 0;

    bookings.forEach(b => {
      if (b.status !== 'CANCELLED') {
        totalMeals += b.totalMealsCount;
        totalRevenue += b.totalDistributorPrice;
        totalFactoryCost += (b.totalFactoryPrice || 0);
        totalCollected += b.paidAmount;
      }
    });

    const totalProfit = totalRevenue - totalFactoryCost;
    const totalOutstanding = Math.max(0, totalRevenue - totalCollected);
    const meals = await this.getMeals(true);
    const factoryOrders = await this.getFactoryOrders();

    return {
      totalBookings,
      totalMeals,
      totalRevenue,
      totalFactoryCost,
      totalProfit,
      totalCollected,
      totalOutstanding,
      activeMealsCount: meals.filter(m => m.isActive).length,
      factoryOrdersCount: factoryOrders.length,
    };
  },

  async verifyAdmin(username: string, password: string): Promise<AdminUser | null> {
    if (!username || !password) return null;

    // 1. Check PostgreSQL via Prisma ORM
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const dbUser = await client.adminUser.findFirst({
            where: {
              OR: [
                { username: { equals: username, mode: 'insensitive' } },
                { email: { equals: username, mode: 'insensitive' } },
              ],
            },
          });
          if (dbUser) {
            const isValid = bcrypt.compareSync(password, dbUser.passwordHash);
            if (isValid) {
              return {
                id: dbUser.id,
                username: dbUser.username,
                email: dbUser.email,
                name: dbUser.name,
                role: dbUser.role as any,
              };
            }
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.verifyAdmin.prisma');
      }
    }

    // 2. Check local memoryDB
    memoryDB = loadLocalDB();
    const user = memoryDB.adminUsers.find(
      u => u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === username.toLowerCase()
    );
    if (!user) return null;

    const isValid = bcrypt.compareSync(password, user.passwordHash);
    if (!isValid) return null;

    const { passwordHash, ...safeUser } = user;
    return safeUser;
  },

  async findAdminUser(usernameOrEmail: string): Promise<AdminUser | null> {
    const clean = (usernameOrEmail || '').trim();
    if (!clean) return null;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const dbUser = await client.adminUser.findFirst({
            where: {
              OR: [
                { username: { equals: clean, mode: 'insensitive' } },
                { email: { equals: clean, mode: 'insensitive' } },
              ],
            },
          });
          if (dbUser) {
            return {
              id: dbUser.id,
              username: dbUser.username,
              email: dbUser.email,
              name: dbUser.name,
              role: dbUser.role as any,
            };
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.findAdminUser.prisma');
      }
    }

    memoryDB = loadLocalDB();
    const user = memoryDB.adminUsers.find(
      u => u.username.toLowerCase() === clean.toLowerCase() || u.email.toLowerCase() === clean.toLowerCase()
    );
    if (!user) return null;
    const { passwordHash: _ph, ...safeUser } = user;
    return safeUser;
  },

  async updateAdminPassword(username: string, newPasswordHash: string, performedBy = 'الإدارة'): Promise<boolean> {
    const clean = (username || '').trim();
    if (!clean) return false;

    // 1. Update memoryDB
    memoryDB = loadLocalDB();
    const user = memoryDB.adminUsers.find(
      u => u.username.toLowerCase() === clean.toLowerCase() || u.email.toLowerCase() === clean.toLowerCase()
    );
    let updatedLocal = false;
    if (user) {
      user.passwordHash = newPasswordHash;
      saveLocalDB(memoryDB);
      updatedLocal = true;
    }

    // 2. Update PostgreSQL
    let updatedPg = false;
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          const result = await client.adminUser.updateMany({
            where: {
              OR: [
                { username: { equals: clean, mode: 'insensitive' } },
                { email: { equals: clean, mode: 'insensitive' } },
              ],
            },
            data: {
              passwordHash: newPasswordHash,
            },
          });
          if (result.count > 0) {
            updatedPg = true;
          } else if (user) {
            await client.adminUser.upsert({
              where: { username: user.username },
              update: { passwordHash: newPasswordHash },
              create: {
                id: user.id,
                username: user.username,
                email: user.email,
                name: user.name,
                role: user.role,
                passwordHash: newPasswordHash,
              },
            });
            updatedPg = true;
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.updateAdminPassword.prisma');
      }
    }

    if (!updatedLocal && !updatedPg) {
      return false;
    }

    // 3. Log audit event
    await this.addAuditLog({
      bookingId: '',
      bookingCode: 'ADMIN_AUTH',
      action: 'تغيير كلمة مرور الإداري',
      performedBy,
      details: `تم تغيير كلمة المرور للمستخدم (${user?.username || clean}) بنجاح، وتشفيرها عبر bcrypt وإلغاء جميع الجلسات القديمة فوراً.`,
    });

    return true;
  },

  // STRICT TEST BOOKING MANAGEMENT: Only bookings with isTest === true can be modified or deleted
  async updateTestBooking(id: string, updates: Partial<Booking>, performedBy = 'الإدارة'): Promise<Booking> {
    const cleanId = (id || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد المعرف الأساسي للحجز (bookingId)');
    }
    if (cleanId.startsWith('CLB-')) {
      throw new Error('عمليات تعديل الحجز التجريبي تتطلب المعرف الأساسي bookingId فقط ولا تقبل bookingCode.');
    }

    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error('الحجز غير موجود');
    }

    const isTest = Boolean(booking.isTest && booking.bookingCode !== 'CLB-2026-5131');
    if (!isTest) {
      throw new Error('ممنوع: لا يمكن تعديل سوى الحجوزات التجريبية فقط (isTest: true). الحجوزات الحقيقية والتاريخية محمية بالكامل ولا تقبل التعديل من هذا المسار.');
    }

    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex(b => b.id === booking.id);

    const updatedBooking: Booking = {
      ...booking,
      ...updates,
      version: booking.version + 1,
      updatedAt: new Date().toISOString(),
    };

    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
      saveLocalDB(memoryDB);
    }

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              customerName: updates.customerName ?? booking.customerName,
              customerPhone: updates.customerPhone ?? booking.customerPhone,
              eventName: updates.eventName ?? booking.eventName,
              eventDate: updates.eventDate ?? booking.eventDate,
              deliveryTime: updates.deliveryTime ?? booking.deliveryTime,
              deliveryGovernorate: updates.deliveryGovernorate ?? booking.deliveryGovernorate,
              deliveryAddress: updates.deliveryAddress ?? booking.deliveryAddress,
              notes: updates.notes !== undefined ? updates.notes : booking.notes,
              status: updates.status ?? booking.status,
              version: updatedBooking.version,
              updatedAt: new Date(),
            },
            select: { id: true },
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.updateTestBooking.prisma');
      }
    }

    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: 'تعديل حجز تجريبي',
      performedBy,
      details: `تم تعديل بيانات الحجز التجريبي ${booking.bookingCode} (الإصدار v${updatedBooking.version}).`,
    });

    return updatedBooking;
  },

  async deleteTestBooking(id: string, performedBy = 'الإدارة'): Promise<{ success: boolean; bookingCode: string }> {
    const cleanId = (id || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد المعرف الأساسي للحجز (bookingId)');
    }
    if (cleanId.startsWith('CLB-')) {
      throw new Error('عمليات حذف الحجز التجريبي تتطلب المعرف الأساسي bookingId فقط ولا تقبل bookingCode.');
    }

    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error('الحجز غير موجود');
    }

    if (isStrictlyProtectedBooking(booking)) {
      throw new Error('ممنوع منعاً قاطعاً: الحجز CLB-2026-5131 للعميل أحمد عصام الدين حسين هو حجز حقيقي معتمد ومحمي تماماً من الحذف.');
    }

    const isTest = Boolean(booking.isTest) || classifyBookingRecord(booking) !== 'PROTECTED_REAL';
    if (!isTest) {
      throw new Error('ممنوع منعاً باتاً: لا يمكن حذف سوى الحجوزات التجريبية أو التوضيحية. الحجوزات الحقيقية للعملاء محمية ولا يجوز حذفها.');
    }

    const bookingCode = booking.bookingCode;
    const targetId = booking.id;

    // Delete from PostgreSQL
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.bookingItem.deleteMany({ where: { bookingId: targetId } });
            await tx.payment.deleteMany({ where: { bookingId: targetId } });
            await tx.factoryPayment.deleteMany({ where: { factoryOrder: { bookingId: targetId } } });
            await tx.factoryOrder.deleteMany({ where: { bookingId: targetId } });
            await tx.auditLog.deleteMany({ where: { bookingId: targetId } });
            await tx.booking.delete({ where: { id: targetId }, select: { id: true } });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.deleteTestBooking.prisma');
      }
    }

    // Delete from memoryDB - strictly by targetId!
    memoryDB = loadLocalDB();
    memoryDB.bookings = memoryDB.bookings.filter(b => b.id !== targetId);
    memoryDB.payments = memoryDB.payments.filter(p => p.bookingId !== targetId);
    const removedOrderIds = new Set(
      (memoryDB.factoryOrders || []).filter(fo => fo.bookingId === targetId).map(fo => fo.id)
    );
    memoryDB.factoryOrders = memoryDB.factoryOrders.filter(fo => fo.bookingId !== targetId);
    if (memoryDB.factoryPayments) {
      memoryDB.factoryPayments = memoryDB.factoryPayments.filter(fp => !removedOrderIds.has(fp.factoryOrderId));
    }
    saveLocalDB(memoryDB);

    await this.addAuditLog({
      bookingId: '',
      bookingCode,
      action: 'حذف حجز تجريبي',
      performedBy,
      details: `تم حذف الحجز التجريبي رقم ${bookingCode} بكافة بنوده التجريبية بعد التأكيد الصريح.`,
    });

    return { success: true, bookingCode };
  },

  /**
   * Delete an explicitly CANCELLED booking individually.
   * Strictly enforces:
   * - bookingId primary key only (rejects bookingCode)
   * - booking.status === 'CANCELLED' (strictly rejects all active statuses)
   * - Absolute refusal if booking is CLB-2026-5131
   * - No active financial payments or obligations (paidAmount === 0 and no valid payments)
   * - No active factory payments
   * - Cascade cleanup and full audit trail
   */
  async deleteCancelledBooking(id: string, performedBy = 'الإدارة'): Promise<{ success: boolean; bookingCode: string; message: string }> {
    const cleanId = (id || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد المعرف الأساسي للحجز (bookingId)');
    }
    if (cleanId.startsWith('CLB-')) {
      throw new Error('عمليات حذف الحجز تتطلب المعرف الأساسي bookingId فقط ولا تقبل bookingCode لمنع تداخل السجلات.');
    }

    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error('الحجز المطلوب حذفه غير موجود');
    }

    // Absolute protection guard
    if (isStrictlyProtectedBooking(booking)) {
      throw new Error('ممنوع منعاً قاطعاً: الحجز CLB-2026-5131 للعميل أحمد عصام الدين حسين هو حجز حقيقي معتمد ومحمي نهائياً من أي حذف.');
    }

    // Strict status guard
    if (booking.status !== 'CANCELLED') {
      throw new Error(`لا يمكن حذف هذا الحجز: خاصية الحذف مخصصة حصرياً للحجوزات الملغاة (CANCELLED). حالة الحجز الحالية: (${booking.status}) وهو محمي تماماً من الحذف.`);
    }

    // Check financial obligations
    const validPayments = (booking.payments || []).filter(p => p.status !== 'CANCELLED' && p.amount > 0);
    if (validPayments.length > 0 || (booking.paidAmount && booking.paidAmount > 0)) {
      throw new Error(`لا يمكن حذف الحجز لوجود مدفوعات مالية مسجلة بقيمة (${booking.paidAmount} ج.م). يجب إلغاء وتسوية الدفعات المالية أولاً أو الإبقاء على السجل للأغراض المحاسبية.`);
    }

    // Check factory order payments
    const factoryOrdersWithPaid = (booking.factoryOrders || []).filter(fo => (fo.paidToFactoryAmount || 0) > 0);
    if (factoryOrdersWithPaid.length > 0) {
      throw new Error('لا يمكن حذف الحجز لارتباطه بأمر تشغيل مصنع عليه مدفوعات مسددة للمصنع. يرجى تسوية سجلات المصنع أولاً.');
    }

    const bookingCode = booking.bookingCode;
    const targetId = booking.id;

    // Delete from PostgreSQL
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            await tx.bookingItem.deleteMany({ where: { bookingId: targetId } });
            await tx.payment.deleteMany({ where: { bookingId: targetId } });
            await tx.factoryPayment.deleteMany({ where: { factoryOrder: { bookingId: targetId } } });
            await tx.factoryOrder.deleteMany({ where: { bookingId: targetId } });
            await tx.auditLog.deleteMany({ where: { bookingId: targetId } });
            await tx.booking.delete({ where: { id: targetId }, select: { id: true } });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.deleteCancelledBooking.prisma');
        throw new Error(`فشل حذف الحجز في قاعدة البيانات: ${err?.message || 'خطأ غير متوقع'}`);
      }
    }

    // Delete from memoryDB
    memoryDB = loadLocalDB();
    memoryDB.bookings = memoryDB.bookings.filter(b => b.id !== targetId);
    memoryDB.payments = memoryDB.payments.filter(p => p.bookingId !== targetId);
    const removedOrderIds = new Set(
      (memoryDB.factoryOrders || []).filter(fo => fo.bookingId === targetId).map(fo => fo.id)
    );
    memoryDB.factoryOrders = memoryDB.factoryOrders.filter(fo => fo.bookingId !== targetId);
    if (memoryDB.factoryPayments) {
      memoryDB.factoryPayments = memoryDB.factoryPayments.filter(fp => !removedOrderIds.has(fp.factoryOrderId));
    }
    saveLocalDB(memoryDB);

    await this.addAuditLog({
      bookingId: '',
      bookingCode,
      action: 'حذف حجز ملغي',
      performedBy,
      details: `تم حذف الحجز الملغي رقم ${bookingCode} (المعرف: ${targetId}) نهائياً بواسطة (${performedBy}) بعد التحقق من خلوه من أي مدفوعات مالية.`,
    });

    return {
      success: true,
      bookingCode,
      message: `تم حذف الحجز الملغي رقم ${bookingCode} بنجاح.`
    };
  },

  /**
   * Bulk Delete CANCELLED Bookings.
   * Safe iteration validating each booking independently.
   */
  async deleteBatchCancelledBookings(ids: string[], performedBy = 'الإدارة'): Promise<{
    success: boolean;
    totalRequested: number;
    deletedCount: number;
    deletedCodes: string[];
    skipped: { id: string; code?: string; reason: string }[];
  }> {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('يرجى تحديد قائمة معرّفات الحجوزات الملغاة المطلوب حذفها');
    }

    const deletedCodes: string[] = [];
    const skipped: { id: string; code?: string; reason: string }[] = [];

    for (const rawId of ids) {
      const cleanId = (rawId || '').trim();
      if (!cleanId || cleanId.startsWith('CLB-')) {
        skipped.push({ id: rawId, reason: 'المعرف غير صالح أو تم تمرير كود الحجز بدلاً من bookingId' });
        continue;
      }

      try {
        const res = await this.deleteCancelledBooking(cleanId, performedBy);
        deletedCodes.push(res.bookingCode);
      } catch (err: any) {
        skipped.push({ id: cleanId, reason: err.message || 'فشل الحذف' });
      }
    }

    if (deletedCodes.length > 0) {
      await this.addAuditLog({
        bookingId: '',
        bookingCode: 'SYSTEM',
        action: 'حذف جماعي لحجوزات ملغاة',
        performedBy,
        details: `قام (${performedBy}) بعملية حذف جماعي لحجوزات ملغاة: تم حذف (${deletedCodes.length}) حجز بنجاح [${deletedCodes.join(', ')}]، وتخطي (${skipped.length}) حجز لأسباب أمنية أو مالية.`,
      });
    }

    return {
      success: true,
      totalRequested: ids.length,
      deletedCount: deletedCodes.length,
      deletedCodes,
      skipped,
    };
  },

  /**
   * Database Inventory & Pre-Deletion Scan
   * Categorizes all records into:
   * 1. PROTECTED_REAL (CLB-2026-5131)
   * 2. CONFIRMED_TEST (explicit isTest = true or test names/phones)
   * 3. LEGACY_DEMO (mock demo seed records)
   * 4. CANCELLED (all cancelled bookings)
   */
  async getDatabaseInventory(): Promise<{
    summary: {
      total: number;
      protectedReal: number;
      confirmedTest: number;
      legacyDemo: number;
      cancelled: number;
    };
    protectedBookings: Booking[];
    confirmedTestBookings: Booking[];
    legacyDemoBookings: Booking[];
    cancelledBookings: Booking[];
    allBookings: (Booking & { classification: 'PROTECTED_REAL' | 'CONFIRMED_TEST' | 'LEGACY_DEMO' })[];
  }> {
    const all = await this.getBookings();
    const protectedBookings: Booking[] = [];
    const confirmedTestBookings: Booking[] = [];
    const legacyDemoBookings: Booking[] = [];
    const cancelledBookings: Booking[] = [];
    const enrichedAll: (Booking & { classification: 'PROTECTED_REAL' | 'CONFIRMED_TEST' | 'LEGACY_DEMO' })[] = [];

    for (const b of all) {
      const cat = classifyBookingRecord(b);
      enrichedAll.push({ ...b, classification: cat });

      if (cat === 'PROTECTED_REAL') {
        protectedBookings.push(b);
      } else if (cat === 'CONFIRMED_TEST') {
        confirmedTestBookings.push(b);
      } else {
        legacyDemoBookings.push(b);
      }

      if (b.status === 'CANCELLED' && cat !== 'PROTECTED_REAL') {
        cancelledBookings.push(b);
      }
    }

    return {
      summary: {
        total: all.length,
        protectedReal: protectedBookings.length,
        confirmedTest: confirmedTestBookings.length,
        legacyDemo: legacyDemoBookings.length,
        cancelled: cancelledBookings.length,
      },
      protectedBookings,
      confirmedTestBookings,
      legacyDemoBookings,
      cancelledBookings,
      allBookings: enrichedAll,
    };
  },

  /**
   * Permanent Cascade Deletion for Test & Demo Bookings
   * Removes from PostgreSQL tables and JSON storage with 100% cascade.
   * Strictly enforces exclusion and hard refusal for CLB-2026-5131.
   */
  async deleteBookingsPermanently(bookingIds: string[], performedBy = 'الإدارة'): Promise<{
    success: boolean;
    totalRequested: number;
    deletedCount: number;
    deletedCodes: string[];
    skipped: { id: string; code?: string; reason: string }[];
    remainingCount: number;
  }> {
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      throw new Error('يرجى تحديد معرفات الحجوزات المطلوب حذفها نهائياً');
    }

    const deletedCodes: string[] = [];
    const skipped: { id: string; code?: string; reason: string }[] = [];
    const idsToDelete: string[] = [];

    // 1. Strict pre-validation and resolution for each booking
    const bookingsToDelete: Booking[] = [];
    for (const rawId of bookingIds) {
      const cleanId = (rawId || '').trim();
      if (!cleanId) continue;

      const booking = await this.resolveBookingAnyIdentifier(cleanId);
      if (!booking) {
        skipped.push({ id: cleanId, reason: 'الحجز غير موجود في قاعدة البيانات' });
        continue;
      }

      // STRICT SACRED CHECK: Absolute Protection for CLB-2026-5131
      if (isStrictlyProtectedBooking(booking)) {
        skipped.push({
          id: booking.id,
          code: booking.bookingCode,
          reason: 'محظور تماماً: الحجز CLB-2026-5131 هو حجز حقيقي معتمد للعميل أحمد عصام الدين ومحمي نهائياً من أي حذف أو تعديل.'
        });
        continue;
      }

      // Ensure no duplicate IDs in deletion list
      if (!idsToDelete.includes(booking.id)) {
        idsToDelete.push(booking.id);
        deletedCodes.push(booking.bookingCode);
        bookingsToDelete.push(booking);
      }
    }

    if (idsToDelete.length === 0) {
      const remaining = (await this.getBookings()).length;
      return {
        success: true,
        totalRequested: bookingIds.length,
        deletedCount: 0,
        deletedCodes: [],
        skipped,
        remainingCount: remaining,
      };
    }

    // 2. Archive financial snapshot & audit log for each booking prior to removal
    for (const b of bookingsToDelete) {
      const activePayments = (b.payments || []).filter(p => p.status === 'VALID');
      const paidTotal = activePayments.reduce((acc, p) => acc + Number(p.amount), 0);
      const ordersCount = (b.factoryOrders || []).length;
      
      const archiveSummary = `[أرشفة وتوثيق قبل الحذف النهائي]: تم حذف الحجز (${b.bookingCode}) نهائياً بواسطة (${performedBy}). تفاصيل العميل: ${b.customerName} (${b.customerPhone})، الحالة: ${b.status}، إجمالي الوجبات: ${b.totalMealsCount} وجبة، إجمالي القيمة: ${b.totalDistributorPrice} ج، المسدد: ${paidTotal} ج (${activePayments.length} دفعات)، أوامر المصنع: ${ordersCount}. سجل المراجعة محفوظ بالكامل للأغراض المحاسبية.`;

      await this.addAuditLog({
        bookingId: '',
        bookingCode: b.bookingCode,
        action: 'حذف حجز نهائياً وأرشفته',
        performedBy,
        details: archiveSummary,
      });
    }

    // 3. Cascade delete from PostgreSQL in a single atomic transaction
    // CRITICAL: We preserve audit_logs table (only set bookingId to null or keep bookingCode) to ensure auditability!
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.$transaction(async (tx) => {
            // First unlink audit logs so audit history is never erased
            await tx.auditLog.updateMany({
              where: { bookingId: { in: idsToDelete } },
              data: { bookingId: null },
            });
            await tx.bookingItem.deleteMany({ where: { bookingId: { in: idsToDelete } } });
            await tx.payment.deleteMany({ where: { bookingId: { in: idsToDelete } } });
            await tx.factoryPayment.deleteMany({ where: { factoryOrder: { bookingId: { in: idsToDelete } } } });
            await tx.factoryOrder.deleteMany({ where: { bookingId: { in: idsToDelete } } });
            await tx.booking.deleteMany({ where: { id: { in: idsToDelete } } });
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.deleteBookingsPermanently.prisma');
      }
    }

    // 4. Delete from memoryDB & save to data/db.json
    memoryDB = loadLocalDB();
    const idSet = new Set(idsToDelete);
    memoryDB.bookings = memoryDB.bookings.filter(b => !idSet.has(b.id));
    memoryDB.payments = memoryDB.payments.filter(p => !idSet.has(p.bookingId));
    const removedOrderIds = new Set(
      (memoryDB.factoryOrders || []).filter(fo => idSet.has(fo.bookingId)).map(fo => fo.id)
    );
    memoryDB.factoryOrders = memoryDB.factoryOrders.filter(fo => !idSet.has(fo.bookingId));
    if (memoryDB.factoryPayments) {
      memoryDB.factoryPayments = memoryDB.factoryPayments.filter(fp => !removedOrderIds.has(fp.factoryOrderId));
    }
    // Unlink bookingId in memory audit logs
    for (const log of memoryDB.auditLogs) {
      if (log.bookingId && idSet.has(log.bookingId)) {
        log.bookingId = '';
      }
    }
    saveLocalDB(memoryDB);

    const remaining = (await this.getBookings()).length;
    return {
      success: true,
      totalRequested: bookingIds.length,
      deletedCount: deletedCodes.length,
      deletedCodes,
      skipped,
      remainingCount: remaining,
    };
  },

  async updateBookingByAdmin(
    id: string,
    updates: {
      customerName?: string;
      customerPhone?: string;
      customerWhatsapp?: string;
      preferredContact?: 'whatsapp' | 'phone';
      eventName?: string;
      eventDate?: string;
      deliveryTime?: string;
      deliveryGovernorate?: string;
      deliveryAddress?: string;
      notes?: string;
      status?: BookingStatus;
      statusNotes?: string;
      items?: {
        mealCode: string;
        quantity: number;
        drinkOption: DrinkModification;
        orientalSweetOption?: OrientalSweetOption;
      }[];
    },
    performedBy = 'الإدارة'
  ): Promise<Booking> {
    const cleanId = (id || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد معرف الحجز أو كود الحجز');
    }

    const booking = await this.resolveBookingAnyIdentifier(cleanId);
    if (!booking) {
      throw new Error(`تعذر العثور على سجل الحجز في قاعدة البيانات (المعرّف أو الكود: "${cleanId}")`);
    }

    const meals = await this.getMeals(true);
    const mealsMap = new Map(meals.map(m => [m.code, m]));

    let validatedItems = booking.items;
    let totalMealsCount = booking.totalMealsCount;
    let totalDistributorPrice = booking.totalDistributorPrice;
    let totalFactoryPrice = booking.totalFactoryPrice || 0;
    let profitMargin = booking.profitMargin || 0;
    let remainingAmount = booking.remainingAmount;

    if (updates.items && Array.isArray(updates.items)) {
      if (updates.items.length === 0) {
        throw new Error('يجب أن يحتوي الحجز على صنف واحد على الأقل');
      }

      totalMealsCount = 0;
      totalDistributorPrice = 0;
      totalFactoryPrice = 0;

      validatedItems = updates.items.map(item => {
        const meal = mealsMap.get(item.mealCode);
        if (!meal) {
          throw new Error(`الوجبة ${item.mealCode} غير موجودة في المنيو المعتمد`);
        }
        const quantity = Math.max(1, Math.floor(item.quantity));
        totalMealsCount += quantity;

        const baseDistributorPrice = meal.distributorPrice;
        const baseFactoryPrice = meal.factoryPrice || 0;

        const sweetOpt: OrientalSweetOption = item.orientalSweetOption || 'none';
        let orientalSweetDistributorDelta = 0;
        let orientalSweetFactoryDelta = 0;
        let sweetLabel = 'بدون قطعة شرقي';

        if (sweetOpt === 'add_with_juice') {
          orientalSweetDistributorDelta = 20;
          orientalSweetFactoryDelta = 10;
          sweetLabel = 'إضافة قطعة شرقي مع العصير (+20 ج)';
        } else if (sweetOpt === 'replace_juice') {
          orientalSweetDistributorDelta = 15;
          orientalSweetFactoryDelta = 5;
          sweetLabel = 'استبدال العصير بقطعة شرقي (+15 ج)';
        }

        let distributorDrinkDelta = 0;
        let factoryDrinkDelta = 0;

        if (sweetOpt !== 'replace_juice' && meal.hasJuice) {
          if (item.drinkOption === 'no_juice') {
            distributorDrinkDelta = -CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount; // -5 for customer
            factoryDrinkDelta = -FACTORY_PEPSI_ACCOUNTING.totalJuiceDeduction; // -6 for factory (-5 juice -1 package)
          } else if (item.drinkOption === 'pepsi') {
            distributorDrinkDelta = CELEBRE_CONFIG.drinkAdjustments.pepsiExtra; // +12 for customer
            factoryDrinkDelta = FACTORY_PEPSI_ACCOUNTING.netAdjustment; // +6 for factory (-5 juice -1 package +12 can)
          }
        }

        const unitDistributorPrice = Math.max(0, baseDistributorPrice + distributorDrinkDelta + orientalSweetDistributorDelta);
        const unitFactoryPrice = Math.max(0, baseFactoryPrice + factoryDrinkDelta + orientalSweetFactoryDelta);
        const itemTotalDistributor = unitDistributorPrice * quantity;
        const itemTotalFactory = unitFactoryPrice * quantity;

        totalDistributorPrice += itemTotalDistributor;
        totalFactoryPrice += itemTotalFactory;

        return {
          mealId: meal.id,
          mealCode: meal.code,
          mealName: meal.name,
          category: meal.category,
          ingredients: meal.ingredients,
          quantity,
          drinkOption: item.drinkOption,
          orientalSweetOption: sweetOpt,
          orientalSweetLabel: sweetLabel,
          baseDistributorPrice,
          unitDistributorPrice,
          totalDistributorPrice: itemTotalDistributor,
          baseFactoryPrice,
          factoryDrinkAdjustment: factoryDrinkDelta,
          factoryOrientalSweetAdjustment: orientalSweetFactoryDelta,
          unitFactoryPrice,
          totalFactoryPrice: itemTotalFactory,
        };
      });

      profitMargin = totalDistributorPrice - totalFactoryPrice;
      remainingAmount = Math.max(0, totalDistributorPrice - booking.paidAmount);
    }

    const targetStatus = updates.status || booking.status;
    if ((targetStatus === 'CONFIRMED' || targetStatus === 'IN_PRODUCTION') && totalMealsCount < 50) {
      throw new Error(`لا يمكن اعتماد الحجز أو نقله للتشغيل بكمية تقل عن 50 وجبة (الكمية الإجمالية الحالية: ${totalMealsCount} وجبة). يرجى تعديل الكميات أولاً.`);
    }

    const updatedBooking: Booking = {
      ...booking,
      customerName: updates.customerName !== undefined ? updates.customerName.trim() : booking.customerName,
      customerPhone: updates.customerPhone !== undefined ? updates.customerPhone.trim() : booking.customerPhone,
      customerWhatsapp: updates.customerWhatsapp !== undefined ? updates.customerWhatsapp.trim() : booking.customerWhatsapp,
      preferredContact: updates.preferredContact || booking.preferredContact,
      eventName: updates.eventName !== undefined ? updates.eventName.trim() : booking.eventName,
      eventDate: updates.eventDate || booking.eventDate,
      deliveryTime: updates.deliveryTime || booking.deliveryTime,
      deliveryGovernorate: updates.deliveryGovernorate || booking.deliveryGovernorate,
      deliveryAddress: updates.deliveryAddress !== undefined ? updates.deliveryAddress.trim() : booking.deliveryAddress,
      notes: updates.notes !== undefined ? updates.notes.trim() : booking.notes,
      status: targetStatus,
      statusNotes: updates.statusNotes !== undefined ? updates.statusNotes : booking.statusNotes,
      items: validatedItems,
      totalMealsCount,
      totalDistributorPrice,
      totalFactoryPrice,
      profitMargin,
      remainingAmount,
      version: booking.version + 1,
      updatedAt: new Date().toISOString(),
    };

    // Update MemoryDB
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex(b => b.id === booking.id);
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
      saveLocalDB(memoryDB);
    }

    // Update PostgreSQL
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              customerName: updatedBooking.customerName,
              customerPhone: updatedBooking.customerPhone,
              customerWhatsapp: updatedBooking.customerWhatsapp,
              preferredContact: updatedBooking.preferredContact,
              eventName: updatedBooking.eventName,
              eventDate: updatedBooking.eventDate,
              deliveryTime: updatedBooking.deliveryTime,
              deliveryGovernorate: updatedBooking.deliveryGovernorate,
              deliveryAddress: updatedBooking.deliveryAddress,
              notes: updatedBooking.notes,
              status: updatedBooking.status,
              statusNotes: updatedBooking.statusNotes,
              totalMealsCount: updatedBooking.totalMealsCount,
              totalDistributorPrice: updatedBooking.totalDistributorPrice,
              totalFactoryPrice: updatedBooking.totalFactoryPrice,
              profitMargin: updatedBooking.profitMargin,
              remainingAmount: updatedBooking.remainingAmount,
              version: updatedBooking.version,
              updatedAt: new Date(),
            },
            select: { id: true },
          });

          if (updates.items && Array.isArray(updates.items)) {
            await client.bookingItem.deleteMany({ where: { bookingId: booking.id } });
            await client.bookingItem.createMany({
              data: validatedItems.map(it => ({
                bookingId: booking.id,
                mealId: it.mealId,
                mealCode: it.mealCode,
                mealName: it.mealName,
                category: it.category,
                ingredients: it.ingredients,
                quantity: it.quantity,
                drinkOption: it.drinkOption,
                orientalSweetOption: it.orientalSweetOption || 'none',
                baseDistributorPrice: it.baseDistributorPrice,
                unitDistributorPrice: it.unitDistributorPrice,
                totalDistributorPrice: it.totalDistributorPrice,
                baseFactoryPrice: it.baseFactoryPrice,
                unitFactoryPrice: it.unitFactoryPrice,
                totalFactoryPrice: it.totalFactoryPrice,
              })),
            });
          }
        }
      } catch (err: any) {
        logServerError(err, 'db.updateBookingByAdmin.prisma');
      }
    }

    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: 'تعديل حجز بواسطة الإدارة',
      performedBy,
      details: `تم تعديل بيانات الحجز ${booking.bookingCode} (الإصدار v${updatedBooking.version}). إجمالي الوجبات: ${totalMealsCount}، إجمالي القيمة: ${totalDistributorPrice} ج.`,
    });

    return updatedBooking;
  },

  async confirmBooking(id: string, performedBy = 'الإدارة'): Promise<Booking> {
    const cleanId = (id || '').trim();
    if (!cleanId) {
      throw new Error('يرجى تحديد المعرف الأساسي للحجز (bookingId)');
    }
    if (cleanId.startsWith('CLB-')) {
      throw new Error('عمليات تأكيد الحجز تتطلب المعرف الأساسي bookingId فقط ولا تقبل bookingCode.');
    }

    const booking = await this.getBookingByPrimaryId(cleanId);
    if (!booking) {
      throw new Error('الحجز غير موجود');
    }

    if (booking.totalMealsCount < 50) {
      throw new Error(`لا يمكن تأكيد حجز يقل إجمالي وجباته عن 50 وجبة (العدد الحالي: ${booking.totalMealsCount} وجبة). يرجى تعديل الكميات أولاً لتصل إلى 50 وجبة على الأقل.`);
    }

    const prevStatus = booking.status;
    const newVersion = booking.version + 1;
    const now = new Date().toISOString();

    const updatedBooking: Booking = {
      ...booking,
      status: 'CONFIRMED',
      statusNotes: `تم تأكيد واعتماد الحجز رسمياً بواسطة الإدارة (${performedBy}) في ${new Date().toLocaleString('ar-EG')}.`,
      version: newVersion,
      updatedAt: now,
    };

    // Update MemoryDB
    memoryDB = loadLocalDB();
    const memIdx = memoryDB.bookings.findIndex(b => b.id === booking.id);
    if (memIdx !== -1) {
      memoryDB.bookings[memIdx] = updatedBooking;
      saveLocalDB(memoryDB);
    }

    // Update PostgreSQL
    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.booking.update({
            where: { id: booking.id },
            data: {
              status: 'CONFIRMED',
              statusNotes: updatedBooking.statusNotes,
              version: newVersion,
              updatedAt: new Date(),
            },
            select: { id: true },
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.confirmBooking.prisma');
      }
    }

    await this.addAuditLog({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      action: 'تأكيد واعتماد الحجز',
      performedBy,
      details: `تم تأكيد واعتماد الحجز ${booking.bookingCode} (تغيير الحالة من ${prevStatus} إلى CONFIRMED) بواسطة (${performedBy}). إجمالي الوجبات: ${booking.totalMealsCount} وجبة، القيمة: ${booking.totalDistributorPrice} ج.م.`,
    });

    return updatedBooking;
  },

  async confirmFactoryOrderSent(orderId: string, performedBy = 'الإدارة'): Promise<FactoryOrder> {
    memoryDB = loadLocalDB();
    const order = memoryDB.factoryOrders.find(fo => fo.id === orderId || fo.orderNumber === orderId);
    if (!order) {
      throw new Error('أمر المصنع غير موجود');
    }

    const now = new Date().toISOString();
    order.status = 'MANUALLY_CONFIRMED' as any;
    order.sentBy = performedBy;
    order.sentAt = now;
    order.updatedAt = now;

    if (databaseUrl) {
      try {
        const client = getPrismaClient();
        if (client) {
          await client.factoryOrder.updateMany({
            where: { OR: [{ id: order.id }, { orderNumber: order.orderNumber }] },
            data: { status: 'MANUALLY_CONFIRMED', updatedAt: new Date() },
          });
        }
      } catch (err: any) {
        logServerError(err, 'db.confirmFactoryOrderSent.prisma');
      }
    }

    await this.addAuditLog({
      bookingId: order.bookingId,
      bookingCode: order.bookingCode || 'FACTORY_ORDER',
      action: 'تأكيد إرسال أمر التشغيل للمصنع يدوياً',
      performedBy,
      details: `قام الإداري (${performedBy}) بتأكيد إرسال أمر التشغيل ${order.orderNumber} (الإصدار v${order.version}) إلى واتساب المصنع يدوياً في ${now}.`,
    });

    saveLocalDB(memoryDB);
    return order;
  },
};

export function buildFactoryWhatsAppMessage(factoryOrder: FactoryOrder, booking: Booking, factoryPhone?: string): { messageText: string; whatsappUrl: string } {
  const itemsText = factoryOrder.items.map((it, idx) => {
    let drinkText = 'عصير جهينة القياسي';
    if (it.orientalSweetOption === 'replace_juice') {
      drinkText = 'العصير مستبدل بقطعة شرقي';
    } else if (it.drinkOption === 'pepsi') {
      drinkText = 'استبدال العصير بكانز';
    } else if (it.drinkOption === 'no_juice') {
      drinkText = 'بدون عصير';
    } else if (it.drinkLabel) {
      drinkText = it.drinkLabel;
    }

    let sweetText = '';
    if (it.orientalSweetOption === 'add_with_juice') {
      sweetText = 'إضافة قطعة شرقي مع الاحتفاظ بالعصير (+10 ج للمصنع)';
    } else if (it.orientalSweetOption === 'replace_juice') {
      sweetText = 'استبدال العصير بقطعة شرقي (+5 ج للمصنع)';
    } else if (it.orientalSweetLabel && it.orientalSweetLabel !== 'بدون قطعة شرقي') {
      sweetText = it.orientalSweetLabel;
    }

    const itemHeader = factoryOrder.items.length > 1 ? `*طلب (${idx + 1}):* ` : '';
    const mealDisplay = !it.mealName || it.mealName === it.mealCode ? it.mealCode : `${it.mealName} (${it.mealCode})`;
    const unitFactPrice = it.unitFactoryPrice ?? (it.quantity ? Math.round((it.totalFactoryPrice || 0) / it.quantity) : 0);
    const totalFactPrice = it.totalFactoryPrice ?? unitFactPrice * (it.quantity || 0);
    const row = [
      `• ${itemHeader}*الوجبة:* ${mealDisplay}`,
      `  - *سعر المصنع المعدّل للبوكس:* ${unitFactPrice} ج.م`,
      `  - *الكمية:* ${it.quantity} بوكس`,
      `  - *إجمالي الصنف للمصنع:* ${totalFactPrice} ج.م`,
      `  - *خيار المشروب:* ${drinkText}`,
    ];
    if (sweetText) {
      row.push(`  - *إضافة قطعة شرقي:* ${sweetText}`);
    }
    row.push(`  - *المكونات:* ${it.ingredients}`);

    return row.join('\n');
  }).join('\n\n');

  const totalCost = factoryOrder.factoryCostTotal || 0;
  const totalBoxes = factoryOrder.items.reduce((sum, it) => sum + (it.quantity || 0), 0) || booking.totalMealsCount;
  const validPayments = (factoryOrder.payments || []).filter(p => p.status === 'VALID');
  const paidToFactory = factoryOrder.paidToFactoryAmount !== undefined
    ? factoryOrder.paidToFactoryAmount
    : validPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const remainingToFactory = totalCost - paidToFactory;

  const paymentSummaryLines: string[] = [];
  if (paidToFactory > 0 || validPayments.length > 0) {
    paymentSummaryLines.push(
      `*المدفوع للمصنع (العربون / الدفعات):* ${paidToFactory.toLocaleString('ar-EG')} جنيه مصري`
    );
    if (remainingToFactory < 0) {
      paymentSummaryLines.push(
        `*رصيد دائن (سداد بالزيادة للمصنع):* +${Math.abs(remainingToFactory).toLocaleString('ar-EG')} جنيه مصري`
      );
    } else {
      paymentSummaryLines.push(
        `*المتبقي للمصنع:* ${remainingToFactory.toLocaleString('ar-EG')} جنيه مصري`
      );
    }
    if (validPayments.length > 0) {
      paymentSummaryLines.push(`*تفاصيل دفعات المصنع (${validPayments.length}):*`);
      validPayments.forEach((p, idx) => {
        const typeLabel = formatFactoryPaymentTypeLabel(p.paymentType);
        const methodLabel = formatFactoryPaymentMethodLabel(p.method);
        const recPart = p.receiptNumber ? ` | مرجع: ${p.receiptNumber}` : '';
        const notePart = p.notes ? ` (${p.notes})` : '';
        paymentSummaryLines.push(
          `  ${idx + 1}. ${typeLabel}: ${p.amount.toLocaleString('ar-EG')} ج.م - ${methodLabel} - بتاريخ ${p.date}${recPart}${notePart}`
        );
      });
    }
  }

  const lines = [
    `*أمر تشغيل مطبخ ومصنع CÉLÈBRE CATERING*`,
    `-----------------------------------------`,
    `*رقم أمر التشغيل:* ${factoryOrder.orderNumber} (الإصدار v${factoryOrder.version})`,
    `*رقم الحجز المرجعي:* ${booking.bookingCode}`,
    `*بيانات العميل:* ${booking.customerName} | هاتف: ${booking.customerPhone}`,
    ...(booking.customerWhatsapp && booking.customerWhatsapp !== booking.customerPhone
      ? [`*واتساب العميل:* ${booking.customerWhatsapp}`]
      : []),
    ...(booking.eventName ? [`*المناسبة:* ${booking.eventName}`] : []),
    `*التاريخ:* ${factoryOrder.eventDate}`,
    `*الوقت:* ${factoryOrder.deliveryTime}`,
    `*مكان التسليم:* ${factoryOrder.deliveryLocation}`,
    `-----------------------------------------`,
    `*تفاصيل الطلب (${factoryOrder.items.length} ${factoryOrder.items.length > 1 ? 'أصناف' : 'صنف'}):*`,
    itemsText,
    ...(booking.notes && booking.notes.trim()
      ? [`\n*ملاحظات العميل على الطلب:* ${booking.notes.trim()}`]
      : []),
    `-----------------------------------------`,
    `*إجمالي عدد البوكسات:* ${totalBoxes} بوكس`,
    `*إجمالي تكلفة أمر المصنع:* ${totalCost.toLocaleString('ar-EG')} جنيه مصري`,
    ...paymentSummaryLines,
  ];

  const messageText = lines.join('\n');
  const cleanPhone = (factoryPhone || '').replace(/\D/g, '');
  const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}` : '';
  return { messageText, whatsappUrl };
}
