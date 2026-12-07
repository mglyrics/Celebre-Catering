import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { INITIAL_MEALS } from '../data/defaultMeals';

/**
 * Completely Isolated Test Sandbox Store for Messenger Webhook Testing.
 *
 * STRICT ISOLATION GUARANTEES:
 * - Zero imports or connections to Prisma, PostgreSQL/Supabase, or production data/db.json.
 * - Writes exclusively to an isolated OS temp sandbox file (`celebre-isolated-webhook-test-db.json`).
 * - Strictly rejects any real customer names or Egyptian mobile numbers.
 */

const ISOLATED_TEST_DB_PATH = path.join(os.tmpdir(), 'celebre-isolated-webhook-test-db.json');

export interface IsolatedTestBookingItem {
  meal_code: string;
  meal_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface IsolatedTestBookingRecord {
  booking_id: string;
  table: 'test_webhook_bookings';
  environment: 'ISOLATED_TEST_SANDBOX';
  test_user_id: string;
  items: IsolatedTestBookingItem[];
  total_meals: number;
  total_amount_egp: number;
  currency: 'EGP';
  source: 'messenger_webhook_test';
  inserted_at: string;
}

interface IsolatedTestDatabaseSchema {
  test_webhook_bookings: IsolatedTestBookingRecord[];
}

const FORBIDDEN_REAL_CUSTOMER_PATTERNS: RegExp[] = [
  /محمود/i,
  /mahmoud/i,
  /أحمد\s*عصام/i,
  /احمد\s*عصام/i,
  /عصام\s*الدين/i,
  /01158855911/,
  /20115885911/,
];

// Reject real Egyptian phone numbers (010/011/012/015 + 8 digits) inside isolated test payloads
const REAL_EGYPTIAN_PHONE_PATTERN = /(?:\+?20|0)1[0125]\d{8}/;

export function containsForbiddenRealCustomerData(rawText: string): boolean {
  if (!rawText) return false;
  for (const pattern of FORBIDDEN_REAL_CUSTOMER_PATTERNS) {
    if (pattern.test(rawText)) return true;
  }
  if (REAL_EGYPTIAN_PHONE_PATTERN.test(rawText.replace(/[\s-]/g, ''))) {
    return true;
  }
  return false;
}

export function isAllowedSyntheticTestUser(userId: string): boolean {
  return /^test_user_[a-zA-Z0-9_-]{1,32}$/.test((userId || '').trim());
}

function readIsolatedStore(): IsolatedTestDatabaseSchema {
  try {
    if (!fs.existsSync(ISOLATED_TEST_DB_PATH)) {
      return { test_webhook_bookings: [] };
    }
    const raw = fs.readFileSync(ISOLATED_TEST_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as IsolatedTestDatabaseSchema;
    return {
      test_webhook_bookings: Array.isArray(parsed?.test_webhook_bookings)
        ? parsed.test_webhook_bookings
        : [],
    };
  } catch {
    return { test_webhook_bookings: [] };
  }
}

function writeIsolatedStore(data: IsolatedTestDatabaseSchema): void {
  fs.writeFileSync(ISOLATED_TEST_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getIsolatedTestDbPath(): string {
  return ISOLATED_TEST_DB_PATH;
}

export function insertIsolatedTestBooking(input: {
  testUserId: string;
  items: { mealCode: string; quantity: number }[];
  rawGuardPayload?: string;
}): IsolatedTestBookingRecord {
  const cleanUserId = (input.testUserId || '').trim();
  if (!isAllowedSyntheticTestUser(cleanUserId)) {
    throw new Error('INVALID_TEST_USER_ID: Allowed only synthetic test_user_* identifiers');
  }

  if (
    containsForbiddenRealCustomerData(cleanUserId) ||
    (input.rawGuardPayload && containsForbiddenRealCustomerData(input.rawGuardPayload))
  ) {
    throw new Error('REAL_CUSTOMER_DATA_FORBIDDEN: Real customer names or phone numbers are blocked in test mode');
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('EMPTY_TEST_ITEMS: At least one meal item is required');
  }

  const calculatedItems: IsolatedTestBookingItem[] = input.items.map((reqItem) => {
    const cleanCode = (reqItem.mealCode || '').trim();
    const meal = INITIAL_MEALS.find(
      (m) => m.code.toLowerCase() === cleanCode.toLowerCase() && m.isActive
    );
    if (!meal) {
      throw new Error(`UNKNOWN_MEAL_CODE: ${cleanCode}`);
    }

    const quantity = Math.floor(Number(reqItem.quantity) || 0);
    if (quantity <= 0 || quantity > 1000) {
      throw new Error(`INVALID_TEST_QUANTITY: ${reqItem.quantity}`);
    }

    const unitPrice = meal.distributorPrice;
    const lineTotal = unitPrice * quantity;

    return {
      meal_code: meal.code,
      meal_name: meal.name,
      quantity,
      unit_price: unitPrice,
      line_total: lineTotal,
    };
  });

  const totalMeals = calculatedItems.reduce((sum, it) => sum + it.quantity, 0);
  const totalAmountEgp = calculatedItems.reduce((sum, it) => sum + it.line_total, 0);

  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const bookingId = `TEST-BK-${Date.now()}-${randomSuffix}`;

  const record: IsolatedTestBookingRecord = {
    booking_id: bookingId,
    table: 'test_webhook_bookings',
    environment: 'ISOLATED_TEST_SANDBOX',
    test_user_id: cleanUserId,
    items: calculatedItems,
    total_meals: totalMeals,
    total_amount_egp: totalAmountEgp,
    currency: 'EGP',
    source: 'messenger_webhook_test',
    inserted_at: new Date().toISOString(),
  };

  const store = readIsolatedStore();
  store.test_webhook_bookings.unshift(record);
  writeIsolatedStore(store);

  return record;
}

export function getIsolatedTestBookingById(bookingId: string): IsolatedTestBookingRecord | null {
  const store = readIsolatedStore();
  return store.test_webhook_bookings.find((b) => b.booking_id === bookingId) || null;
}

export function clearIsolatedTestBookings(): void {
  if (fs.existsSync(ISOLATED_TEST_DB_PATH)) {
    fs.unlinkSync(ISOLATED_TEST_DB_PATH);
  }
}
