import { CELEBRE_CONFIG, ORIENTAL_SWEET_CONFIG } from '../data/defaultMeals';
import { getMealCanonicalUrl, SITE_URL } from '../data/seoCatalog';
import { Booking, BookingStatus, DrinkModification, Meal, OrientalSweetOption } from '../types';
import { db } from './db';
import {
  getHandoverTargetAppId,
  MessengerAttachment,
  MessengerGenericElement,
  MessengerQuickReply,
  OutboundMessengerMessage,
  passThreadControl,
  sendMessengerMessage,
  takeThreadControl,
} from './messengerClient';
import {
  isSessionExpired,
  MessengerCartItem,
  MessengerSession,
  MessengerThreadOwner,
  messengerSessionStore,
  resolveSessionThreadOwner,
} from './messengerSessionStore';

export interface MessengerIncomingEvent {
  psid: string;
  eventKey: string;
  channel?: 'messaging' | 'standby';
  text?: string;
  payload?: string;
  timestamp?: number;
}

export interface MessengerHandoverNotification {
  psid: string;
  type: 'pass_thread_control' | 'take_thread_control';
  newOwnerAppId?: string;
  previousOwnerAppId?: string;
  metadata?: string;
}

export interface PricedMessengerCartItem extends MessengerCartItem {
  mealName: string;
  unitDistributorPrice: number;
  lineTotalDistributorPrice: number;
  drinkLabel: string;
  orientalSweetLabel?: string;
}

export interface MessengerCartSummary {
  items: PricedMessengerCartItem[];
  totalMealsCount: number;
  totalDistributorPrice: number;
  meetsMinimumOrder: boolean;
  missingMealsCount: number;
}

export interface MessengerFlowResult {
  handled: boolean;
  psid: string;
  step: MessengerSession['step'];
  threadOwner?: MessengerThreadOwner;
  action:
    | 'GREETING'
    | 'MENU_SHOWN'
    | 'MEAL_SELECTED'
    | 'ITEM_ADDED'
    | 'MINIMUM_NOT_MET'
    | 'DATA_COLLECTED'
    | 'VALIDATION_ERROR'
    | 'SUMMARY_SHOWN'
    | 'CONFIRMATION_REJECTED'
    | 'BOOKING_CREATED'
    | 'DUPLICATE_PREVENTED'
    | 'TRACKING_SHOWN'
    | 'SESSION_EXPIRED'
    | 'HANDED_TO_AGENT'
    | 'STANDBY_IGNORED'
    | 'STANDBY_HANDOVER_DENIED'
    | 'DB_ERROR'
    | 'CANCELLED'
    | 'IGNORED';
  bookingId?: string;
  bookingCode?: string;
  source?: Booking['source'];
  totalDistributorPrice?: number;
  deliveryFailed?: boolean;
  replySent: OutboundMessengerMessage | null;
}

const MINIMUM_ORDER_MEALS = 50;
const MEALS_PER_CAROUSEL_PAGE = 6;

const EXPLICIT_BOOKING_PAYLOADS = new Set([
  'GET_STARTED',
  'START_BOOKING',
  'ORDER_NOW',
  'INSTANT_ORDER',
  'BACK_TO_CATEGORIES',
  'BACK_TO_MENU',
  'CATEGORY:mix_box',
  'CATEGORY:sandwich_box',
  'MIX_BOX',
  'SANDWICH_BOX',
  'ADD_MORE_MEALS',
  'VIEW_CART',
  'CART_CLEAR',
  'CART_MANAGE_LIST',
  'PROCEED_CHECKOUT',
  'TRACK_BOOKING',
  'TRACK_ANOTHER_BOOKING',
  'EDIT_DETAILS',
  'BACK_TO_SUMMARY',
]);

function isStaleDraftAction(command: string, rawPayload?: string): boolean {
  const value = (rawPayload || command || '').trim();
  if (!value) return false;
  if (
    value === 'PROCEED_CHECKOUT' ||
    value === 'CART_CLEAR' ||
    value === 'CART_MANAGE_LIST' ||
    value === 'EDIT_DETAILS' ||
    value === 'BACK_TO_SUMMARY' ||
    value === 'SKIP_NOTES' ||
    value === 'KEEP_NOTES' ||
    value === 'EDIT'
  ) {
    return true;
  }
  return (
    value.startsWith('SELECT_QTY:') ||
    value.startsWith('DRINK:') ||
    value.startsWith('SWEET:') ||
    value.startsWith('CART_INC_10:') ||
    value.startsWith('CART_REMOVE:') ||
    value.startsWith('CART_EDIT_QTY:') ||
    value.startsWith('CART_DELTA:') ||
    value.startsWith('CART_SET_QTY:') ||
    value.startsWith('EDIT_FIELD:') ||
    value.startsWith('GOV:') ||
    value.startsWith('EVENT:')
  );
}

function isOutOfStepStalePayload(
  command: string,
  rawPayload: string,
  session: MessengerSession
): boolean {
  const token = (rawPayload || command || '').trim();
  if (!token) return false;
  if (token.startsWith('SELECT_QTY:')) {
    return session.step !== 'SELECTING_QTY' || !session.pendingMealCode;
  }
  if (token.startsWith('DRINK:')) {
    return session.step !== 'SELECTING_DRINK' || !session.pendingMealCode || !session.pendingQuantity;
  }
  if (token.startsWith('SWEET:')) {
    return session.step !== 'SELECTING_SWEET' || !session.pendingMealCode || !session.pendingQuantity;
  }
  if (token.startsWith('CART_DELTA:') || token.startsWith('CART_SET_QTY:')) {
    return session.step !== 'CART_EDIT_ITEM';
  }
  if (
    token.startsWith('EDIT_FIELD:') ||
    token === 'EDIT_DETAILS' ||
    token === 'BACK_TO_SUMMARY'
  ) {
    return session.step !== 'AWAITING_CONFIRMATION';
  }
  if (token === 'SKIP_NOTES' || token === 'KEEP_NOTES') {
    return session.step !== 'COLLECT_NOTES';
  }
  if (token.startsWith('GOV:')) {
    return session.step !== 'COLLECT_GOVERNORATE';
  }
  if (token.startsWith('EVENT:')) {
    return session.step !== 'COLLECT_EVENT_NAME';
  }
  return false;
}

const psidSerializationTails = new Map<string, Promise<unknown>>();

async function runSerializedByPsid<T>(psid: string, task: () => Promise<T>): Promise<T> {
  const previous = psidSerializationTails.get(psid) || Promise.resolve();
  const current = previous.catch(() => undefined).then(task);
  const trackedTail = current.then(
    () => undefined,
    () => undefined
  );
  psidSerializationTails.set(psid, trackedTail);
  try {
    return await current;
  } finally {
    if (psidSerializationTails.get(psid) === trackedTail) {
      psidSerializationTails.delete(psid);
    }
  }
}

/**
 * Determines whether an incoming IDLE/CONFIRMED message is an explicit meal-booking
 * or post-booking tracking intent. General greetings or questions return false so
 * Meta Business Agent handles general inquiries without interference.
 */
export function isExplicitBookingIntent(command: string, rawPayload?: string): boolean {
  const payload = (rawPayload || '').trim();
  if (
    payload &&
    (EXPLICIT_BOOKING_PAYLOADS.has(payload) ||
      payload.startsWith('SELECT_MEAL:') ||
      payload.startsWith('MEAL_DETAILS:') ||
      payload.startsWith('MENU_PAGE:') ||
      payload.startsWith('SELECT_QTY:') ||
      payload.startsWith('DRINK:') ||
      payload.startsWith('SWEET:') ||
      payload.startsWith('EDIT_FIELD:') ||
      payload.startsWith('GOV:') ||
      payload.startsWith('EVENT:') ||
      payload === 'SKIP_NOTES' ||
      payload === 'KEEP_NOTES' ||
      payload.startsWith('TRACK_BOOKING:') ||
      payload.startsWith('CART_'))
  ) {
    return true;
  }

  const normalized = normalizeArabicDigits((command || '').trim());
  if (!normalized) return false;

  if (
    EXPLICIT_BOOKING_PAYLOADS.has(normalized) ||
    normalized.startsWith('SELECT_MEAL:') ||
    normalized.startsWith('MEAL_DETAILS:') ||
    normalized.startsWith('MENU_PAGE:') ||
    normalized.startsWith('SELECT_QTY:') ||
    normalized.startsWith('DRINK:') ||
    normalized.startsWith('SWEET:') ||
    normalized.startsWith('EDIT_FIELD:') ||
    normalized.startsWith('TRACK_BOOKING:') ||
    normalized.startsWith('CART_')
  ) {
    return true;
  }

  if (/\bSale[-\s]?(0?[1-9]|1[0-8])\b/i.test(normalized)) {
    return true;
  }

  if (
    /^(بدء حجز جديد|بدء حجز|ابدأ حجز|ابدا حجز|حجز جديد|حجز وجبات|احجز وجبات|احجز الآن|احجز الان|حجز|احجز|ابدأ الطلب|ابدا الطلب|طلب جديد|طلب حجز|طلب وجبات|اطلب فورًا|اطلب فورا|أطلب فورًا|أطلب فورا|اطلب الآن|اطلب الان|أطلب الآن|أطلب الان|اطلب وجبات|أطلب وجبات|عايز احجز|عاوز احجز|عايزة احجز|اريد حجز|أريد حجز|ابغى احجز|عايز اطلب|عاوز اطلب|ميكس بوكس|سندوتش بوكس|ساندوتش بوكس|متابعة الحجز|متابعة حالة الحجز|تتبع الحجز|متابعة الطلب|حالة الحجز|متابعة حجز آخر|ادخال رقم حجز آخر|إدخال رقم حجز آخر|العودة للقائمة الرئيسية|القائمة الرئيسية|العودة للأقسام|العوده للاقسام|mix\s*box|sandwich\s*box|start\s*booking|book\s*now|order\s*now|new\s*booking|track\s*booking)$/i.test(
      normalized
    )
  ) {
    return true;
  }

  if (
    /(عايز|عاوز|عايزة|اريد|أريد|محتاج|محتاجه|ممكن)\s+(احجز|أحجز|حجز|اطلب|أطلب|اتابع|أتابع)(\s+(وجب|بوكس|اوردر|أوردر|كاترينج|مناسب|حجز|طلب))?/i.test(
      normalized
    )
  ) {
    return true;
  }

  if (/^(احجز|أحجز|بدء حجز|عمل حجز|متابعة حجز)\s+/i.test(normalized)) {
    return true;
  }

  return false;
}

export async function handleMessengerHandoverEvent(
  notification: MessengerHandoverNotification
): Promise<MessengerThreadOwner> {
  const psid = (notification.psid || '').trim();
  if (!psid) return 'AGENT';

  const session = await messengerSessionStore.getSessionAsync(psid);
  const agentAppId = getHandoverTargetAppId();
  const ourAppId = (process.env.META_APP_ID || '').trim();

  let nextOwner: MessengerThreadOwner = resolveSessionThreadOwner(session);

  if (notification.type === 'take_thread_control') {
    if (ourAppId && notification.newOwnerAppId === ourAppId) {
      nextOwner = 'BOOKING_FLOW';
    } else {
      nextOwner = 'AGENT';
    }
  } else if (notification.type === 'pass_thread_control') {
    if (notification.newOwnerAppId && notification.newOwnerAppId === agentAppId) {
      nextOwner = 'AGENT';
    } else if (ourAppId && notification.newOwnerAppId === ourAppId) {
      nextOwner = 'BOOKING_FLOW';
    } else if (notification.newOwnerAppId) {
      nextOwner = 'AGENT';
    }
  }

  session.threadOwner = nextOwner;
  await messengerSessionStore.saveSessionAsync(session);
  return nextOwner;
}

export function calculateMessengerCartPricing(
  cartItems: MessengerCartItem[],
  mealsPool: Meal[]
): MessengerCartSummary {
  const pricedItems: PricedMessengerCartItem[] = [];
  let totalMealsCount = 0;
  let totalDistributorPrice = 0;

  for (const item of cartItems) {
    const meal = mealsPool.find(
      (m) => m.code.toLowerCase() === item.mealCode.toLowerCase() && m.isActive
    );
    if (!meal) {
      throw new Error(`الوجبة ${item.mealCode} غير متوفرة حالياً في المنيو الرسمي`);
    }

    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 0));
    const sweetOpt: OrientalSweetOption =
      item.orientalSweetOption === 'add_with_juice' ||
      item.orientalSweetOption === 'replace_juice'
        ? item.orientalSweetOption
        : 'none';
    const effectiveDrink: DrinkModification =
      sweetOpt === 'replace_juice'
        ? 'standard'
        : item.drinkOption === 'no_juice' || item.drinkOption === 'pepsi'
        ? item.drinkOption
        : 'standard';

    let sweetDelta = 0;
    let sweetLabel: string | undefined = undefined;
    if (sweetOpt === 'add_with_juice') {
      sweetDelta = CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer;
      sweetLabel = ORIENTAL_SWEET_CONFIG.add_with_juice.customerLabel;
    } else if (sweetOpt === 'replace_juice') {
      sweetDelta = CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer;
      sweetLabel = ORIENTAL_SWEET_CONFIG.replace_juice.customerLabel;
    }

    let drinkDelta = 0;
    let drinkLabel = 'عصير بخيرة';
    if (sweetOpt === 'replace_juice') {
      drinkLabel = 'العصير مستبدل بقطعة شرقي (+15 ج)';
    } else if (meal.hasJuice) {
      if (effectiveDrink === 'no_juice') {
        drinkDelta = -CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount;
        drinkLabel = 'بدون عصير (-5 ج)';
      } else if (effectiveDrink === 'pepsi') {
        drinkDelta = CELEBRE_CONFIG.drinkAdjustments.pepsiExtra;
        drinkLabel = 'استبدال ببيبسي (+10 ج)';
      }
    }

    const unitDistributorPrice = Math.max(0, meal.distributorPrice + drinkDelta + sweetDelta);
    const lineTotalDistributorPrice = unitDistributorPrice * quantity;

    totalMealsCount += quantity;
    totalDistributorPrice += lineTotalDistributorPrice;

    pricedItems.push({
      mealCode: meal.code,
      mealName: meal.name,
      quantity,
      drinkOption: effectiveDrink,
      orientalSweetOption: sweetOpt,
      unitDistributorPrice,
      lineTotalDistributorPrice,
      drinkLabel,
      orientalSweetLabel: sweetLabel,
    });
  }

  return {
    items: pricedItems,
    totalMealsCount,
    totalDistributorPrice,
    meetsMinimumOrder: totalMealsCount >= MINIMUM_ORDER_MEALS,
    missingMealsCount: Math.max(0, MINIMUM_ORDER_MEALS - totalMealsCount),
  };
}

function normalizeArabicDigits(input: string): string {
  const map: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
  };
  return input.replace(/[٠-٩]/g, (ch) => map[ch] || ch);
}

function parseExplicitDate(raw: string): string | null {
  const cleaned = normalizeArabicDigits(raw).trim();
  // YYYY-MM-DD
  const iso = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    return null;
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (isValidCalendarDate(year, month, day)) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }
  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2026 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function parseExplicitTime(raw: string): string | null {
  const cleaned = normalizeArabicDigits(raw).trim().toLowerCase();
  const hhmm = cleaned.match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm|ص|م|صباحا|صباحاً|مساء|مساءً|ظهرا|ظهراً|عصرا|عصراً))?$/i);
  if (hhmm) {
    let hours = Number(hhmm[1]);
    const minutes = Number(hhmm[2]);
    const period = (hhmm[3] || '').toLowerCase();
    if (minutes < 0 || minutes > 59) return null;
    if (['pm', 'م', 'مساء', 'مساءً', 'ظهرا', 'ظهراً', 'عصرا', 'عصراً'].includes(period)) {
      if (hours >= 1 && hours <= 11) hours += 12;
    } else if (['am', 'ص', 'صباحا', 'صباحاً'].includes(period)) {
      if (hours === 12) hours = 0;
    }
    if (hours < 0 || hours > 23) return null;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  const hourOnly = cleaned.match(/^(\d{1,2})\s*(am|pm|ص|م|صباحا|صباحاً|مساء|مساءً|ظهرا|ظهراً|عصرا|عصراً)$/i);
  if (hourOnly) {
    let hours = Number(hourOnly[1]);
    const period = hourOnly[2].toLowerCase();
    if (['pm', 'م', 'مساء', 'مساءً', 'ظهرا', 'ظهراً', 'عصرا', 'عصراً'].includes(period)) {
      if (hours >= 1 && hours <= 11) hours += 12;
    } else if (['am', 'ص', 'صباحا', 'صباحاً'].includes(period)) {
      if (hours === 12) hours = 0;
    }
    if (hours < 0 || hours > 23) return null;
    return `${String(hours).padStart(2, '0')}:00`;
  }
  return null;
}

function parseEgyptianPhone(raw: string): string | null {
  const digits = normalizeArabicDigits(raw).replace(/\D/g, '');
  const withoutCountry = digits.startsWith('20') && digits.length === 12 ? digits.slice(2) : digits;
  if (/^01[0125]\d{8}$/.test(withoutCountry)) {
    return withoutCountry;
  }
  return null;
}

function parseMealSelectionText(
  text: string,
  meals: Meal[]
): {
  mealCode: string;
  quantity?: number;
  drinkOption?: DrinkModification;
  orientalSweetOption?: OrientalSweetOption;
} | null {
  const normalized = normalizeArabicDigits(text).trim();
  const codeMatch = normalized.match(/Sale[-\s]?(\d{1,2})/i);
  let targetMeal: Meal | undefined;

  if (codeMatch) {
    const padded = String(Number(codeMatch[1])).padStart(2, '0');
    const code = `Sale-${padded}`;
    targetMeal = meals.find((m) => m.code.toLowerCase() === code.toLowerCase() && m.isActive);
  } else if (/^\d{1,2}$/.test(normalized)) {
    const num = Number(normalized);
    if (num >= 1 && num <= 18) {
      const code = `Sale-${String(num).padStart(2, '0')}`;
      targetMeal = meals.find((m) => m.code.toLowerCase() === code.toLowerCase() && m.isActive);
    }
  }

  if (!targetMeal) return null;

  const rest = normalized.replace(/Sale[-\s]?\d{1,2}/i, '').trim();
  const qtyMatch = rest.match(/(\d+)/);
  const quantity = qtyMatch ? Number(qtyMatch[1]) : undefined;

  let drinkOption: DrinkModification | undefined;
  if (/بيبسي|pepsi/i.test(normalized)) drinkOption = 'pepsi';
  else if (/بدون\s*عصير|no[_\s]?juice/i.test(normalized)) drinkOption = 'no_juice';
  else if (/عصير|standard/i.test(normalized)) drinkOption = 'standard';

  let orientalSweetOption: OrientalSweetOption | undefined;
  if (/استبدال.*شرقي|replace[_\s]?juice/i.test(normalized)) orientalSweetOption = 'replace_juice';
  else if (/اضافة.*شرقي|إضافة.*شرقي|شرقي|add[_\s]?with[_\s]?juice/i.test(normalized)) {
    orientalSweetOption = 'add_with_juice';
  }

  return {
    mealCode: targetMeal.code,
    quantity: quantity && quantity > 0 ? quantity : undefined,
    drinkOption,
    orientalSweetOption,
  };
}

function toAbsolutePublicImageUrl(imgPath?: string): string {
  const raw = (imgPath || '').trim();
  if (raw.startsWith('https://')) return raw;
  if (raw.startsWith('/')) return `${SITE_URL}${raw}`;
  return `${SITE_URL}${CELEBRE_CONFIG.boxImage}`;
}

function getSortedCategoryMeals(
  meals: Meal[],
  category: 'mix_box' | 'sandwich_box'
): Meal[] {
  return meals
    .filter((m) => m.isActive && m.category === category)
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
}

export function buildWelcomeCategoryReply(introPrefix?: string): {
  text: string;
  attachment: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const header = introPrefix ? `${introPrefix}\n\n` : '';
  const text =
    `${header}${CELEBRE_CONFIG.name}\n` +
    `«${CELEBRE_CONFIG.tagline}»\n\n` +
    `أهلاً بك! يمكنك استكمال حجز وجبات المناسبات بالكامل هنا داخل ماسنجر (الحد الأدنى للطلب ${MINIMUM_ORDER_MEALS} وجبة).\n` +
    `اختر القسم الذي تود استعراضه:`;

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'generic',
      image_aspect_ratio: 'square',
      elements: [
        {
          title: `${CELEBRE_CONFIG.name} — وجبات المناسبات`,
          subtitle: `«${CELEBRE_CONFIG.tagline}» • الحجز بالكامل هنا • الحد الأدنى ${MINIMUM_ORDER_MEALS} وجبة`,
          image_url: toAbsolutePublicImageUrl(CELEBRE_CONFIG.boxImage),
          default_action: {
            type: 'web_url',
            url: `${SITE_URL}/menu/`,
          },
          buttons: [
            {
              type: 'postback',
              title: 'ميكس بوكس (12 وجبة)',
              payload: 'CATEGORY:mix_box',
            },
            {
              type: 'postback',
              title: 'ساندوتش بوكس (6)',
              payload: 'CATEGORY:sandwich_box',
            },
            {
              type: 'web_url',
              title: 'موقع سيليبري الرسمي',
              url: `${SITE_URL}/`,
            },
          ],
        },
      ],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    { content_type: 'text', title: 'ميكس بوكس', payload: 'CATEGORY:mix_box' },
    { content_type: 'text', title: 'ساندوتش بوكس', payload: 'CATEGORY:sandwich_box' },
  ];

  return { text, attachment, quickReplies };
}

export function buildCategoryMenuReply(
  meals: Meal[],
  category: 'mix_box' | 'sandwich_box',
  requestedPage = 1,
  cartTotalMealsCount = 0
): {
  page: number;
  totalPages: number;
  text: string;
  attachment?: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const filtered = getSortedCategoryMeals(meals, category);
  const totalPages = Math.max(1, Math.ceil(filtered.length / MEALS_PER_CAROUSEL_PAGE));
  const page = Math.min(Math.max(1, Math.floor(requestedPage)), totalPages);
  const startIdx = (page - 1) * MEALS_PER_CAROUSEL_PAGE;
  const pageMeals = filtered.slice(startIdx, startIdx + MEALS_PER_CAROUSEL_PAGE);

  const sectionTitle =
    category === 'mix_box'
      ? page === 1
        ? 'ميكس بوكس — المجموعة الأولى (Sale-01 إلى Sale-06)'
        : 'ميكس بوكس — المجموعة الثانية (Sale-07 إلى Sale-12)'
      : 'ساندوتش بوكس — القائمة الكاملة (Sale-13 إلى Sale-18)';

  const lines = pageMeals.map(
    (m) => `• ${m.code} — ${m.name}\n  السعر: ${m.distributorPrice} ج | ${m.ingredients}`
  );

  const text =
    `${sectionTitle}\n` +
    `تُعبأ جميع الوجبات في العلبة البيضاء الرسمية المعتمدة:\n\n` +
    `${lines.join('\n\n')}\n\n` +
    `تنبيه الإضافات عند اختيار الوجبة:\n` +
    `• بدون عصير: خصم ${CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount} ج\n` +
    `• استبدال العصير ببيبسي: +${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} ج\n` +
    `• حلوى شرقي: +${CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer} ج مع العصير | +${CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer} ج بدلاً من العصير\n\n` +
    `اختر الوجبة من البطاقات أعلاه أو اكتب كودها (مثال: Sale-11):`;

  const elements: MessengerGenericElement[] = pageMeals.map((meal) => ({
    title: `${meal.code} | ${meal.name}`,
    subtitle: `${meal.distributorPrice} ج • ${meal.ingredients}`,
    image_url: toAbsolutePublicImageUrl(meal.image),
    default_action: {
      type: 'web_url',
      url: getMealCanonicalUrl(meal.code),
    },
    buttons: [
      {
        type: 'postback',
        title: 'اختيار الوجبة',
        payload: `SELECT_MEAL:${meal.code}`,
      },
      {
        type: 'postback',
        title: 'المكونات والتفاصيل',
        payload: `MEAL_DETAILS:${meal.code}`,
      },
      {
        type: 'web_url',
        title: 'عرض بالموقع',
        url: getMealCanonicalUrl(meal.code),
      },
    ],
  }));

  const attachment: MessengerAttachment | undefined =
    elements.length > 0
      ? {
          type: 'template',
          payload: {
            template_type: 'generic',
            image_aspect_ratio: 'square',
            elements,
          },
        }
      : undefined;

  const quickReplies: MessengerQuickReply[] = [];
  if (category === 'mix_box' && totalPages > 1) {
    if (page === 1) {
      quickReplies.push({
        content_type: 'text',
        title: 'المجموعة 2 (7-12)',
        payload: 'MENU_PAGE:mix_box:2',
      });
    } else {
      quickReplies.push({
        content_type: 'text',
        title: 'المجموعة 1 (1-6)',
        payload: 'MENU_PAGE:mix_box:1',
      });
    }
  }

  if (category === 'mix_box') {
    quickReplies.push({
      content_type: 'text',
      title: 'ساندوتش بوكس (6)',
      payload: 'CATEGORY:sandwich_box',
    });
  } else {
    quickReplies.push({
      content_type: 'text',
      title: 'ميكس بوكس (12)',
      payload: 'CATEGORY:mix_box',
    });
  }

  quickReplies.push({
    content_type: 'text',
    title: 'العودة للأقسام',
    payload: 'BACK_TO_CATEGORIES',
  });

  if (cartTotalMealsCount > 0) {
    quickReplies.push({
      content_type: 'text',
      title: `مراجعة السلة (${cartTotalMealsCount})`.slice(0, 20),
      payload: 'VIEW_CART',
    });
  }

  if (cartTotalMealsCount >= MINIMUM_ORDER_MEALS) {
    quickReplies.push({
      content_type: 'text',
      title: 'إتمام الطلب',
      payload: 'PROCEED_CHECKOUT',
    });
  }

  return { page, totalPages, text, attachment, quickReplies };
}

export function buildMealDetailReply(meal: Meal): {
  text: string;
  attachment: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const categoryLabel = meal.category === 'mix_box' ? 'ميكس بوكس' : 'ساندوتش بوكس';
  const text =
    `${meal.code} — ${meal.name}\n` +
    `القسم: ${categoryLabel}\n` +
    `السعر المعتمد: ${meal.distributorPrice} جنيه مصري\n\n` +
    `المكونات الرسمية:\n${meal.ingredients}\n\n` +
    `التعبئة: العلبة البيضاء الرسمية المعتمدة من سيليبري كاترينج.\n` +
    `التعديلات المتاحة: بدون عصير (-${CELEBRE_CONFIG.drinkAdjustments.noJuiceDiscount} ج) • بيبسي (+${CELEBRE_CONFIG.drinkAdjustments.pepsiExtra} ج) • شرقي (+${CELEBRE_CONFIG.orientalSweetAdjustments.replaceJuiceCustomer} / +${CELEBRE_CONFIG.orientalSweetAdjustments.addWithJuiceCustomer} ج)`;

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'button',
      text: text.slice(0, 640),
      buttons: [
        {
          type: 'postback',
          title: 'اختيار هذه الوجبة',
          payload: `SELECT_MEAL:${meal.code}`,
        },
        {
          type: 'postback',
          title: 'العودة للقائمة',
          payload: 'BACK_TO_MENU',
        },
        {
          type: 'web_url',
          title: 'عرض بالموقع',
          url: getMealCanonicalUrl(meal.code),
        },
      ],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    { content_type: 'text', title: 'اختيار الوجبة', payload: `SELECT_MEAL:${meal.code}` },
    { content_type: 'text', title: 'العودة للقائمة', payload: 'BACK_TO_MENU' },
    { content_type: 'text', title: 'العودة للأقسام', payload: 'BACK_TO_CATEGORIES' },
  ];

  return { text, attachment, quickReplies };
}

function addOrMergeCartItem(session: MessengerSession, newItem: MessengerCartItem): void {
  const existing = session.items.find(
    (it) =>
      it.mealCode.toLowerCase() === newItem.mealCode.toLowerCase() &&
      it.drinkOption === newItem.drinkOption &&
      it.orientalSweetOption === newItem.orientalSweetOption
  );
  if (existing) {
    existing.quantity = Math.min(5000, existing.quantity + newItem.quantity);
  } else {
    session.items.push(newItem);
  }
}

function formatCartText(summary: MessengerCartSummary, banner?: string): string {
  const lines = summary.items.map((it, idx) => {
    const modText = it.orientalSweetLabel ? it.orientalSweetLabel : it.drinkLabel;
    return (
      `${idx + 1}) ${it.mealCode} — ${it.mealName}\n` +
      `   الكمية: ${it.quantity} وجبة | ${modText}\n` +
      `   سعر الوحدة: ${it.unitDistributorPrice} ج | الإجمالي: ${it.lineTotalDistributorPrice} ج`
    );
  });

  const minNote = summary.meetsMinimumOrder
    ? `✅ الطلب مستوفي الحد الأدنى (${summary.totalMealsCount} وجبة).`
    : `⚠️ الحد الأدنى للطلب ${MINIMUM_ORDER_MEALS} وجبة. المتاح حالياً ${summary.totalMealsCount} وجبة (متبقي ${summary.missingMealsCount} وجبة).`;

  const header = banner ? `${banner}\n\n` : '';
  return (
    `${header}🛒 سلة الطلب ومراجعة الأسعار:\n` +
    `${lines.join('\n')}\n` +
    `-----------------------\n` +
    `إجمالي الوجبات: ${summary.totalMealsCount} وجبة\n` +
    `الإجمالي النهائي للطلب: ${summary.totalDistributorPrice} جنيه مصري\n` +
    `${minNote}`
  );
}

export function buildCartReviewReply(
  items: MessengerCartItem[],
  meals: Meal[],
  banner?: string
): {
  summary: MessengerCartSummary;
  text: string;
  attachment?: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const summary = calculateMessengerCartPricing(items, meals);
  const text = formatCartText(summary, banner);

  const summaryCard: MessengerGenericElement = {
    title: `🛒 السلة: ${summary.totalMealsCount} وجبة | ${summary.totalDistributorPrice} ج`,
    subtitle: summary.meetsMinimumOrder
      ? `✅ مستوفي الحد الأدنى (50+) • اسحب لتعديل أو حذف صنف`
      : `⚠️ متبقي ${summary.missingMealsCount} وجبة للحد الأدنى (50) • اسحب للتعديل`,
    image_url: toAbsolutePublicImageUrl(CELEBRE_CONFIG.boxImage),
    buttons: summary.meetsMinimumOrder
      ? [
          { type: 'postback', title: 'إتمام الطلب الآن', payload: 'PROCEED_CHECKOUT' },
          { type: 'postback', title: 'تعديل / حذف صنف', payload: 'CART_MANAGE_LIST' },
          { type: 'postback', title: 'إضافة وجبة أخرى', payload: 'ADD_MORE_MEALS' },
        ]
      : [
          { type: 'postback', title: 'إضافة وجبة أخرى', payload: 'ADD_MORE_MEALS' },
          { type: 'postback', title: 'تعديل / حذف صنف', payload: 'CART_MANAGE_LIST' },
          { type: 'postback', title: 'تفريغ السلة', payload: 'CART_CLEAR' },
        ],
  };

  const itemCards: MessengerGenericElement[] = summary.items.slice(0, 9).map((it, idx) => {
    const mealObj = meals.find((m) => m.code.toLowerCase() === it.mealCode.toLowerCase());
    const modText = it.orientalSweetLabel ? it.orientalSweetLabel : it.drinkLabel;
    return {
      title: `${idx + 1}) ${it.mealCode} × ${it.quantity} = ${it.lineTotalDistributorPrice} ج`,
      subtitle: `${it.unitDistributorPrice} ج/وجبة • ${modText}`,
      image_url: toAbsolutePublicImageUrl(mealObj?.image),
      buttons: [
        { type: 'postback', title: 'تعديل الكمية', payload: `CART_EDIT_QTY:${idx}` },
        { type: 'postback', title: '+10 وجبات', payload: `CART_INC_10:${idx}` },
        { type: 'postback', title: 'حذف الصنف', payload: `CART_REMOVE:${idx}` },
      ],
    };
  });

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'generic',
      image_aspect_ratio: 'square',
      elements: [summaryCard, ...itemCards],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    ...(summary.meetsMinimumOrder
      ? [{ content_type: 'text' as const, title: 'إتمام الطلب', payload: 'PROCEED_CHECKOUT' }]
      : []),
    { content_type: 'text', title: 'تعديل / حذف صنف', payload: 'CART_MANAGE_LIST' },
    { content_type: 'text', title: 'إضافة وجبة أخرى', payload: 'ADD_MORE_MEALS' },
    { content_type: 'text', title: 'العودة للأقسام', payload: 'BACK_TO_CATEGORIES' },
  ];

  return { summary, text, attachment, quickReplies };
}

function buildCartItemEditPrompt(
  session: MessengerSession,
  idx: number,
  meals: Meal[]
): {
  text: string;
  quickReplies: MessengerQuickReply[];
} {
  const item = session.items[idx];
  const priced = calculateMessengerCartPricing([item], meals).items[0];
  const modText = priced.orientalSweetLabel ? priced.orientalSweetLabel : priced.drinkLabel;

  const text =
    `تعديل الصنف رقم ${idx + 1}: ${priced.mealCode} — ${priced.mealName}\n` +
    `الكمية الحالية: ${priced.quantity} وجبة\n` +
    `الإضافات: ${modText}\n` +
    `سعر الوحدة: ${priced.unitDistributorPrice} ج | إجمالي الصنف: ${priced.lineTotalDistributorPrice} ج\n\n` +
    `اختر تعديلاً سريعاً من الأزرار بالأسفل أو اكتب الكمية الجديدة مباشرة (مثال: 60):`;

  const quickReplies: MessengerQuickReply[] = [
    { content_type: 'text', title: '+10 وجبات', payload: 'CART_DELTA:10' },
    ...(item.quantity > 10
      ? [{ content_type: 'text' as const, title: '-10 وجبات', payload: 'CART_DELTA:-10' }]
      : []),
    { content_type: 'text', title: '50 وجبة', payload: 'CART_SET_QTY:50' },
    { content_type: 'text', title: 'حذف الصنف', payload: `CART_REMOVE:${idx}` },
    { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
  ];

  return { text, quickReplies };
}

function formatFinalSummaryMessage(session: MessengerSession, summary: MessengerCartSummary): string {
  const lines = summary.items.map((it, idx) => {
    const modText = it.orientalSweetLabel ? it.orientalSweetLabel : it.drinkLabel;
    return (
      `${idx + 1}) ${it.mealCode} — ${it.mealName}\n` +
      `   الكمية: ${it.quantity} وجبة | ${modText}\n` +
      `   سعر الوحدة: ${it.unitDistributorPrice} ج | الإجمالي: ${it.lineTotalDistributorPrice} ج`
    );
  });

  return (
    `📋 ملخص الحجز النهائي — ${CELEBRE_CONFIG.name}\n` +
    `⚠️ تنبيه هام: لا إرجاع للطلبات بعد الاستلام.\n` +
    `-------------------------------------\n` +
    `👤 الاسم: ${session.customerName}\n` +
    `📱 الموبايل: ${session.customerPhone}\n` +
    `🎉 المناسبة: ${session.eventName}\n` +
    `📅 التاريخ: ${session.eventDate}\n` +
    `⏰ موعد التسليم: ${session.deliveryTime}\n` +
    `📍 العنوان: ${session.deliveryGovernorate} - ${session.deliveryAddress}\n` +
    `📝 ملاحظات: ${session.notes || 'لا يوجد'}\n` +
    `-------------------------------------\n` +
    `🍽️ الوجبات المختارة:\n${lines.join('\n')}\n` +
    `-------------------------------------\n` +
    `📦 إجمالي البوكسات: ${summary.totalMealsCount} وجبة\n` +
    `💰 الإجمالي النهائي: ${summary.totalDistributorPrice} جنيه مصري\n\n` +
    `هل توافق على تأكيد وتسجيل هذا الحجز؟\n` +
    `اختر «تأكيد الحجز» للتسجيل النهائي أو «تعديل السلة» للرجوع.`
  );
}

function hasRequiredDeliveryDetails(session: MessengerSession): boolean {
  return Boolean(
    session.customerName &&
      session.customerPhone &&
      session.eventName &&
      session.eventDate &&
      session.deliveryTime &&
      session.deliveryGovernorate &&
      session.deliveryAddress
  );
}

function promptNextMissingDetail(session: MessengerSession): {
  step: MessengerSession['step'];
  text: string;
  quickReplies?: MessengerQuickReply[];
} {
  if (!session.customerName) {
    return {
      step: 'COLLECT_NAME',
      text: '👤 الاسم الكامل:\nمن فضلك أرسل الاسم الكامل لصاحب الحجز:',
      quickReplies: [{ content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' }],
    };
  }
  if (!session.customerPhone) {
    return {
      step: 'COLLECT_PHONE',
      text: '📱 رقم الموبايل:\nمن فضلك أرسل رقم الموبايل المصري (11 رقم يبدأ بـ 01):',
      quickReplies: [{ content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' }],
    };
  }
  if (!session.eventName) {
    return {
      step: 'COLLECT_EVENT_NAME',
      text: '🎉 نوع المناسبة:\nما هو نوع المناسبة؟ يمكنك الاختيار بالأسفل أو كتابة اسم المناسبة:',
      quickReplies: [
        { content_type: 'text', title: 'حفل زفاف', payload: 'EVENT:حفل زفاف' },
        { content_type: 'text', title: 'مؤتمر / شركة', payload: 'EVENT:مؤتمر / شركة' },
        { content_type: 'text', title: 'عيد ميلاد', payload: 'EVENT:عيد ميلاد' },
        { content_type: 'text', title: 'عزومة / إفطار', payload: 'EVENT:عزومة / إفطار' },
        { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
      ],
    };
  }
  if (!session.eventDate) {
    return {
      step: 'COLLECT_EVENT_DATE',
      text: '📅 تاريخ المناسبة:\nمن فضلك حدد تاريخ المناسبة بوضوح بصيغة YYYY-MM-DD أو DD/MM/YYYY (مثال: 2026-12-25):',
      quickReplies: [{ content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' }],
    };
  }
  if (!session.deliveryTime) {
    return {
      step: 'COLLECT_DELIVERY_TIME',
      text: '⏰ موعد التسليم:\nمن فضلك حدد ساعة التسليم المطلوبة بوضوح (مثال: 14:00 أو 2 ظهراً):',
      quickReplies: [
        { content_type: 'text', title: '12:00 ظهراً', payload: '12:00 ظهراً' },
        { content_type: 'text', title: '2:00 ظهراً', payload: '2:00 ظهراً' },
        { content_type: 'text', title: '5:00 عصراً', payload: '5:00 عصراً' },
        { content_type: 'text', title: '8:00 مساءً', payload: '8:00 مساءً' },
        { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
      ],
    };
  }
  if (!session.deliveryGovernorate) {
    return {
      step: 'COLLECT_GOVERNORATE',
      text: '📍 المحافظة:\nفي أي محافظة سيتم التسليم؟',
      quickReplies: [
        { content_type: 'text', title: 'القاهرة', payload: 'GOV:القاهرة' },
        { content_type: 'text', title: 'الجيزة', payload: 'GOV:الجيزة' },
        { content_type: 'text', title: 'القليوبية', payload: 'GOV:القليوبية' },
        { content_type: 'text', title: 'الإسكندرية', payload: 'GOV:الإسكندرية' },
        { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
      ],
    };
  }
  if (!session.deliveryAddress) {
    return {
      step: 'COLLECT_ADDRESS',
      text: '🏠 عنوان التسليم:\nمن فضلك اكتب عنوان التسليم التفصيلي:',
      quickReplies: [{ content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' }],
    };
  }
  return {
    step: 'COLLECT_NOTES',
    text: '📝 ملاحظات إضافية:\nهل توجد أي ملاحظات إضافية للحجز؟ (أو اختر تخطي)',
    quickReplies: [
      ...(session.notes
        ? [{ content_type: 'text' as const, title: 'الإبقاء على الحالي', payload: 'KEEP_NOTES' }]
        : []),
      { content_type: 'text', title: 'لا يوجد / تخطي', payload: 'SKIP_NOTES' },
      { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
    ],
  };
}

export const BOOKING_STATUS_CUSTOMER_MAP: Record<
  BookingStatus,
  { icon: string; title: string; detail: string }
> = {
  INITIAL: {
    icon: '📝',
    title: 'حجز مبدئي',
    detail: 'تم استلام طلبك وتسجيله بنجاح في النظام.',
  },
  PENDING_CONFIRMATION: {
    icon: '⏳',
    title: 'قيد المراجعة والتأكيد',
    detail: 'فريقنا يراجع تفاصيل وموعد الحجز للتأكيد النهائي معك.',
  },
  CONFIRMED: {
    icon: '✅',
    title: 'حجز مؤكد',
    detail: 'تم اعتماد وتأكيد حجزك بالكامل وفق التفاصيل المسجلة.',
  },
  IN_PRODUCTION: {
    icon: '👨‍🍳',
    title: 'جاري التجهيز والتعبئة',
    detail: 'يتم حالياً تحضير الوجبات وتعبئتها في العلبة البيضاء الرسمية.',
  },
  READY_FOR_DELIVERY: {
    icon: '📦',
    title: 'جاهز للتسليم',
    detail: 'تم تجهيز طلبك بالكامل وبانتظار التسليم في الموعد المحدد.',
  },
  DELIVERED: {
    icon: '🎉',
    title: 'تم التسليم',
    detail: 'تم تسليم الطلب بنجاح. نتمنى لك مناسبة سعيدة!',
  },
  CANCELLED: {
    icon: '❌',
    title: 'حجز ملغي',
    detail: 'تم إلغاء هذا الحجز. يمكنك بدء حجز جديد أو التواصل معنا لأي استفسار.',
  },
};

function buildBudgetedTemplateText(
  headerLine: string,
  coreLines: string,
  locationLabel: string,
  fixedFooter: string
): string {
  const safeLocPrefix = '📍 المكان: ';
  const overhead =
    headerLine.length + coreLines.length + fixedFooter.length + safeLocPrefix.length + 6;
  const maxLocationLen = Math.max(20, 635 - overhead);
  const cleanLocation = (locationLabel || 'سيتم التنسيق').trim();
  const truncatedLocation =
    cleanLocation.length > maxLocationLen
      ? `${cleanLocation.slice(0, Math.max(0, maxLocationLen - 3)).trim()}...`
      : cleanLocation;
  return `${headerLine}\n${coreLines}\n${safeLocPrefix}${truncatedLocation}\n${fixedFooter}`.slice(
    0,
    640
  );
}

export function buildBookingConfirmationReply(params: {
  bookingCode: string;
  securityCode: string;
  totalMealsCount?: number;
  totalDistributorPrice?: number;
  eventDate?: string;
  deliveryTime?: string;
  deliveryAddress?: string;
  isAlreadyRecorded?: boolean;
}): {
  text: string;
  attachment: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const trackUrl = `${SITE_URL}/track?code=${params.bookingCode}&verify=${params.securityCode || ''}`;
  const mealsCountText =
    typeof params.totalMealsCount === 'number' && params.totalMealsCount > 0
      ? `${params.totalMealsCount} وجبة`
      : 'مسجل بالحجز';
  const totalPriceText =
    typeof params.totalDistributorPrice === 'number'
      ? `${params.totalDistributorPrice} جنيه مصري`
      : 'وفق ملخص الحجز';
  const scheduleText =
    [params.eventDate, params.deliveryTime].filter(Boolean).join(' • ') || 'وفق الموعد المسجل';
  const locationText = (params.deliveryAddress || '').trim() || 'وفق العنوان المسجل';

  const titleBanner = params.isAlreadyRecorded
    ? `✅ تم تسجيل حجزك بالفعل — ${CELEBRE_CONFIG.name}`
    : `✨ تم تأكيد حجزك بنجاح — ${CELEBRE_CONFIG.name}`;

  const text =
    `${titleBanner}\n` +
    `«${CELEBRE_CONFIG.tagline}»\n` +
    `-------------------------------------\n` +
    `📌 رقم الحجز: ${params.bookingCode}\n` +
    `🔐 رمز التحقق: ${params.securityCode}\n` +
    `🍽️ عدد الوجبات: ${mealsCountText}\n` +
    `💰 الإجمالي النهائي: ${totalPriceText}\n` +
    `📅 موعد التسليم: ${scheduleText}\n` +
    `📍 مكان التسليم: ${locationText}\n` +
    `🔗 رابط متابعة الحجز الرسمي:\n${trackUrl}\n` +
    `-------------------------------------\n` +
    `📞 الخط الساخن: ${CELEBRE_CONFIG.hotline}\n` +
    `يمكنك متابعة حالة حجزك مباشرة أو بدء طلب جديد من الأزرار أدناه:`;

  const templateHeader = params.isAlreadyRecorded
    ? `✅ حجز مسجل بالفعل — ${CELEBRE_CONFIG.name}`
    : `✨ تم تأكيد الحجز — ${CELEBRE_CONFIG.name}`;
  const templateCore =
    `📌 الحجز: ${params.bookingCode} | 🔐 التحقق: ${params.securityCode}\n` +
    `🍽️ العدد: ${mealsCountText} | 💰 الإجمالي: ${totalPriceText}\n` +
    `📅 التسليم: ${scheduleText}`;
  const templateFooter = `🔗 المتابعة: ${trackUrl}`;

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'button',
      text: buildBudgetedTemplateText(templateHeader, templateCore, locationText, templateFooter),
      buttons: [
        {
          type: 'postback',
          title: 'متابعة الحجز',
          payload: `TRACK_BOOKING:${params.bookingCode}`,
        },
        {
          type: 'postback',
          title: 'بدء حجز جديد',
          payload: 'START_BOOKING',
        },
        {
          type: 'postback',
          title: 'القائمة الرئيسية',
          payload: 'BACK_TO_CATEGORIES',
        },
      ],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    {
      content_type: 'text',
      title: 'متابعة الحجز',
      payload: `TRACK_BOOKING:${params.bookingCode}`,
    },
    { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
    { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
  ];

  return { text, attachment, quickReplies };
}

export function buildBookingTrackingStatusReply(booking: Booking): {
  text: string;
  attachment: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const statusMeta =
    BOOKING_STATUS_CUSTOMER_MAP[booking.status] || BOOKING_STATUS_CUSTOMER_MAP.INITIAL;
  const officialTrackUrl = `${SITE_URL}/track?code=${booking.bookingCode}&verify=${booking.securityCode || ''}`;
  const scheduleText = [booking.eventDate, booking.deliveryTime].filter(Boolean).join(' • ');
  const locationText = [booking.deliveryGovernorate, booking.deliveryAddress]
    .filter(Boolean)
    .join(' - ');

  const text =
    `📦 متابعة حالة الحجز — ${CELEBRE_CONFIG.name}\n` +
    `-------------------------------------\n` +
    `📌 رقم الحجز: ${booking.bookingCode}\n` +
    `${statusMeta.icon} الحالة الحالية: ${statusMeta.title}\n` +
    `${statusMeta.detail}\n` +
    `-------------------------------------\n` +
    `🍽️ عدد الوجبات: ${booking.totalMealsCount} وجبة\n` +
    `💰 الإجمالي النهائي: ${booking.totalDistributorPrice} جنيه مصري\n` +
    `💳 المدفوع: ${booking.paidAmount} ج | المتبقي: ${booking.remainingAmount} ج\n` +
    `📅 موعد التسليم: ${scheduleText}\n` +
    `📍 مكان التسليم: ${locationText}\n` +
    `🔗 رابط المتابعة الرسمي:\n${officialTrackUrl}`;

  const templateHeader = `📦 حالة الحجز ${booking.bookingCode} — ${CELEBRE_CONFIG.name}`;
  const templateCore =
    `${statusMeta.icon} الحالة: ${statusMeta.title}\n` +
    `${statusMeta.detail}\n` +
    `🍽️ العدد: ${booking.totalMealsCount} وجبة | 💰 الإجمالي: ${booking.totalDistributorPrice} ج\n` +
    `📅 التسليم: ${scheduleText}`;
  const templateFooter = `🔗 المتابعة: ${officialTrackUrl}`;

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'button',
      text: buildBudgetedTemplateText(templateHeader, templateCore, locationText, templateFooter),
      buttons: [
        {
          type: 'web_url',
          title: 'عرض بالموقع الرسمي',
          url: officialTrackUrl,
        },
        {
          type: 'postback',
          title: 'بدء حجز جديد',
          payload: 'START_BOOKING',
        },
        {
          type: 'postback',
          title: 'القائمة الرئيسية',
          payload: 'BACK_TO_CATEGORIES',
        },
      ],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    { content_type: 'text', title: 'متابعة حجز آخر', payload: 'TRACK_ANOTHER_BOOKING' },
    { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
    { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
  ];

  return { text, attachment, quickReplies };
}

function buildSessionExpiredReply(): {
  text: string;
  attachment: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const text =
    `⏳ انتهت صلاحية جلسة الحجز السابقة لعدم النشاط أو انتهاء الجلسة.\n` +
    `لحرصنا على دقة الأسعار وتوافر المواعيد، يمكنك بدء حجز جديد أو العودة للقائمة الرئيسية من الأزرار أدناه:`;

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'button',
      text: text.slice(0, 640),
      buttons: [
        { type: 'postback', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
        { type: 'postback', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
        { type: 'postback', title: 'متابعة الحجز', payload: 'TRACK_BOOKING' },
      ],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
    { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
    { content_type: 'text', title: 'متابعة الحجز', payload: 'TRACK_BOOKING' },
  ];

  return { text, attachment, quickReplies };
}

function buildTemporarySystemErrorReply(customDetail?: string): {
  text: string;
  attachment: MessengerAttachment;
  quickReplies: MessengerQuickReply[];
} {
  const detailLine =
    customDetail ||
    'يرجى المحاولة مرة أخرى بعد قليل أو التواصل معنا مباشرة عبر الخط الساخن.';
  const text =
    `⚠️ عذرًا، تعذر تنفيذ الطلب مؤقتًا بسبب مشكلة تقنية في النظام.\n` +
    `${detailLine}\n` +
    `📞 الخط الساخن: ${CELEBRE_CONFIG.hotline}`;

  const attachment: MessengerAttachment = {
    type: 'template',
    payload: {
      template_type: 'button',
      text: text.slice(0, 640),
      buttons: [
        { type: 'postback', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
        { type: 'postback', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
        { type: 'postback', title: 'متابعة الحجز', payload: 'TRACK_BOOKING' },
      ],
    },
  };

  const quickReplies: MessengerQuickReply[] = [
    { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
    { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
    { content_type: 'text', title: 'متابعة الحجز', payload: 'TRACK_BOOKING' },
  ];

  return { text, attachment, quickReplies };
}

function normalizeTrackingCodeCandidate(raw: string): string | null {
  const cleaned = normalizeArabicDigits(raw).trim().toUpperCase();
  if (!cleaned) return null;
  const fullCode = cleaned.match(/CLB-\d{4}-[A-Z0-9]{3,8}/i);
  if (fullCode) return fullCode[0].toUpperCase();
  const alnum = cleaned.replace(/[^A-Z0-9-]/g, '');
  if (alnum.length < 4) return null;
  return alnum;
}

export async function processMessengerEvent(
  event: MessengerIncomingEvent,
  deps?: {
    createBooking?: typeof db.createBooking;
    getMeals?: typeof db.getMeals;
    findBookingByIdempotencyKey?: typeof db.findBookingByIdempotencyKey;
    trackBooking?: typeof db.trackBooking;
  }
): Promise<MessengerFlowResult> {
  const psid = (event.psid || '').trim();
  const eventKey = (event.eventKey || '').trim();
  const createBookingFn = deps?.createBooking || ((input: any) => db.createBooking(input));
  const getMealsFn = deps?.getMeals || ((includeInactive?: boolean) => db.getMeals(includeInactive));
  const findByIdempotencyFn =
    deps?.findBookingByIdempotencyKey || ((key: string) => db.findBookingByIdempotencyKey(key));
  const trackBookingFn =
    deps?.trackBooking || ((code: string, verify?: string) => db.trackBooking(code, verify));

  if (!psid) {
    return {
      handled: false,
      psid: '',
      step: 'IDLE',
      threadOwner: 'AGENT',
      action: 'IGNORED',
      replySent: null,
    };
  }

  // 1. Fast Idempotency pre-check on (psid, eventKey) (prevents double processing & double replies)
  const alreadyProcessed = eventKey
    ? await messengerSessionStore.getProcessedEventAsync(eventKey, psid)
    : null;
  if (alreadyProcessed) {
    const existingSession = await messengerSessionStore.getSessionAsync(psid);
    return {
      handled: true,
      psid,
      step: existingSession.step,
      threadOwner: resolveSessionThreadOwner(existingSession),
      action: 'DUPLICATE_PREVENTED',
      bookingId: alreadyProcessed.bookingId,
      bookingCode: alreadyProcessed.bookingCode,
      source: alreadyProcessed.bookingCode ? 'Facebook Messenger' : undefined,
      totalDistributorPrice: alreadyProcessed.totalDistributorPrice,
      replySent: null,
    };
  }

  return runSerializedByPsid(psid, async () => {
    const psidLock = await messengerSessionStore.acquirePsidLockAsync(psid);
    if (!psidLock.acquired) {
      const existingSession = await messengerSessionStore.getSessionAsync(psid);
      return {
        handled: true,
        psid,
        step: existingSession.step,
        threadOwner: resolveSessionThreadOwner(existingSession),
        action: 'DUPLICATE_PREVENTED',
        replySent: null,
      };
    }

    let eventClaimed = false;
    try {
      if (eventKey) {
        const claim = await messengerSessionStore.tryAcquireEventClaimAsync(psid, eventKey);
        if (!claim.acquired) {
          const existingSession = await messengerSessionStore.getSessionAsync(psid);
          return {
            handled: true,
            psid,
            step: existingSession.step,
            threadOwner: resolveSessionThreadOwner(existingSession),
            action: 'DUPLICATE_PREVENTED',
            bookingId: claim.existing?.bookingId,
            bookingCode: claim.existing?.bookingCode,
            source: claim.existing?.bookingCode ? 'Facebook Messenger' : undefined,
            totalDistributorPrice: claim.existing?.totalDistributorPrice,
            replySent: null,
          };
        }
        eventClaimed = true;
      }

    let session = await messengerSessionStore.getSessionAsync(psid);
    const channel = event.channel === 'standby' ? 'standby' : 'messaging';
    const rawText = (event.text || '').trim();
    const rawPayload = (event.payload || '').trim();
    const command = rawPayload || rawText;
    const lowerCmd = command.toLowerCase();
    const currentOwner = resolveSessionThreadOwner(session);
    const bookingIntent = isExplicitBookingIntent(command, rawPayload);

    // 2. Thread Control Gate (Mutual Exclusivity between Meta Business Agent & MessengerBookingFlow)
    if (channel === 'standby') {
      // On standby channel, Meta Business Agent / Inbox owns the thread.
      // General inquiries MUST remain silent here so ONLY Meta Business Agent replies.
      if (!bookingIntent && currentOwner !== 'BOOKING_FLOW') {
        if (eventKey) {
          await messengerSessionStore.markEventProcessedAsync({
            eventKey,
            psid,
            processedAt: new Date().toISOString(),
          });
        }
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'AGENT',
          action: 'STANDBY_IGNORED',
          replySent: null,
        };
      }

      // Booking intent detected on standby -> claim thread control before replying
      const handover = await takeThreadControl(psid, 'booking_flow_started');
      if (!handover.ok && (handover.permissionDenied || handover.notSupported)) {
        console.warn(
          `[Messenger Flow] take_thread_control refused on standby (${handover.reason || 'denied'}); avoiding competing reply.`
        );
        if (eventKey) {
          await messengerSessionStore.markEventProcessedAsync({
            eventKey,
            psid,
            processedAt: new Date().toISOString(),
          });
        }
        return {
          handled: false,
          psid,
          step: session.step,
          threadOwner: 'AGENT',
          action: 'STANDBY_HANDOVER_DENIED',
          replySent: null,
        };
      }

      session.threadOwner = 'BOOKING_FLOW';
      session = await messengerSessionStore.saveSessionAsync(session, { preserveUpdatedAt: true });
    } else if (
      (session.step === 'IDLE' || session.step === 'CONFIRMED') &&
      !bookingIntent &&
      !(
        session.step === 'CONFIRMED' &&
        (rawPayload === 'CONFIRM_BOOKING' || /^(تأكيد الحجز|تاكيد الحجز)$/i.test(command))
      )
    ) {
      // On primary messaging channel, general inquiries outside an active booking
      // MUST NOT be answered by MessengerBookingFlow -> pass control to Meta Business Agent.
      session.threadOwner = 'AGENT';
      await messengerSessionStore.saveSessionAsync(session, { preserveUpdatedAt: true });
      if (eventKey) {
        await messengerSessionStore.markEventProcessedAsync({
          eventKey,
          psid,
          processedAt: new Date().toISOString(),
        });
      }
      await passThreadControl(psid, { metadata: 'general_inquiry_to_agent' });
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'AGENT',
        action: 'HANDED_TO_AGENT',
        replySent: null,
      };
    }

    // Active booking ownership confirmed
    if (session.threadOwner !== 'BOOKING_FLOW') {
      session.threadOwner = 'BOOKING_FLOW';
      session = await messengerSessionStore.saveSessionAsync(session, { preserveUpdatedAt: true });
    }

    let lastDeliveryFailed = false;
    const dispatchReply = async (
      text: string,
      quickReplies?: MessengerQuickReply[],
      markProcessed = true,
      attachment?: MessengerAttachment
    ): Promise<OutboundMessengerMessage> => {
      const msg: OutboundMessengerMessage = {
        psid,
        text,
        ...(attachment ? { attachment } : {}),
        quickReplies,
      };
      try {
        const sendResult = await sendMessengerMessage(msg);
        if (sendResult && sendResult.sent === false && !sendResult.skipped) {
          lastDeliveryFailed = true;
        }
      } catch (sendErr: any) {
        lastDeliveryFailed = true;
        console.warn('[Messenger Flow] Outbound send threw error:', sendErr?.message || sendErr);
      }
      if (markProcessed && eventKey) {
        await messengerSessionStore.markEventProcessedAsync({
          eventKey,
          psid,
          bookingId: session.confirmedBookingId,
          bookingCode: session.confirmedBookingCode,
          securityCode: session.confirmedSecurityCode,
          totalDistributorPrice: session.confirmedTotalDistributorPrice,
          processedAt: new Date().toISOString(),
        });
      }
      return msg;
    };

    const flowResult = await (async (): Promise<MessengerFlowResult> => {
    const sessionAgeExpired = isSessionExpired(session);
    const staleIdleOrConfirmedClick =
      (session.step === 'IDLE' || session.step === 'CONFIRMED') &&
      isStaleDraftAction(command, rawPayload);
    const isFreshStartOrTrack =
      command === 'GET_STARTED' ||
      command === 'START_BOOKING' ||
      command === 'ORDER_NOW' ||
      command === 'INSTANT_ORDER' ||
      command === 'BACK_TO_CATEGORIES' ||
      command === 'TRACK_BOOKING' ||
      command === 'TRACK_ANOTHER_BOOKING' ||
      command.startsWith('TRACK_BOOKING:') ||
      command === 'CANCEL_BOOKING';

    if (staleIdleOrConfirmedClick || (sessionAgeExpired && !isFreshStartOrTrack)) {
      if (session.step === 'CONFIRMED' && session.confirmedBookingCode) {
        session.threadOwner = 'AGENT';
        await messengerSessionStore.saveSessionAsync(session);
        const replySent = await dispatchReply(
          `⏳ هذا الزر يخص جلسة حجز سابقة تم تأكيدها بالفعل برقم (${session.confirmedBookingCode}).\nيمكنك متابعة حجزك الحالي أو بدء حجز جديد من الأزرار أدناه:`,
          [
            {
              content_type: 'text',
              title: 'متابعة الحجز',
              payload: `TRACK_BOOKING:${session.confirmedBookingCode}`,
            },
            { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
            { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
          ]
        );
        await passThreadControl(psid, { metadata: 'stale_button_on_confirmed' });
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'AGENT',
          action: 'SESSION_EXPIRED',
          bookingCode: session.confirmedBookingCode,
          deliveryFailed: lastDeliveryFailed || undefined,
          replySent,
        };
      }

      session = await messengerSessionStore.resetSessionAsync(psid);
      session.threadOwner = 'AGENT';
      await messengerSessionStore.saveSessionAsync(session);
      const expiredReply = buildSessionExpiredReply();
      const replySent = await dispatchReply(
        expiredReply.text,
        expiredReply.quickReplies,
        true,
        expiredReply.attachment
      );
      await passThreadControl(psid, { metadata: 'booking_session_expired' });
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'AGENT',
        action: 'SESSION_EXPIRED',
        deliveryFailed: lastDeliveryFailed || undefined,
        replySent,
      };
    }

    if (isOutOfStepStalePayload(command, rawPayload, session)) {
      const fallbackReplies: MessengerQuickReply[] = [
        ...(session.items.length > 0
          ? [{ content_type: 'text' as const, title: 'العودة للسلة', payload: 'VIEW_CART' }]
          : []),
        { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
        { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
      ];
      const replySent = await dispatchReply(
        '⚠️ هذا الزر يخص خطوة سابقة وقد تغيرت حالة الطلب الحالية.\nيرجى استكمال الخطوة الحالية أو العودة للسلة أو القائمة الرئيسية:',
        fallbackReplies
      );
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'BOOKING_FLOW',
        action: 'VALIDATION_ERROR',
        deliveryFailed: lastDeliveryFailed || undefined,
        replySent,
      };
    }

    // Explicit Cancel / Reset / Human Handover command -> reset & return thread control to Agent
    if (
      command === 'CANCEL_BOOKING' ||
      /^(إلغاء الحجز|الغاء الحجز|إلغاء|الغاء|بدء من جديد|reset|تحدث مع الإدارة|تحدث مع الادارة|تحويل للإدارة|تحويل للادارة|تحدث مع موظف)$/i.test(
        command
      )
    ) {
      session = await messengerSessionStore.resetSessionAsync(psid);
      session.threadOwner = 'AGENT';
      await messengerSessionStore.saveSessionAsync(session);
      if (eventKey) {
        await messengerSessionStore.markEventProcessedAsync({
          eventKey,
          psid,
          processedAt: new Date().toISOString(),
        });
      }
      const replySent = await dispatchReply(
        'تم إعادة تعيين طلب الحجز الحالي وتحويل المحادثة للمساعد والرد العام. يمكنك بدء حجز جديد في أي وقت بكتابة "بدء حجز جديد".',
        [
          { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
          { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
        ]
      );
      await passThreadControl(psid, { metadata: 'booking_cancelled_to_agent' });
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'AGENT',
        action: 'CANCELLED',
        replySent,
      };
    }

    // In-Messenger Booking Tracking entry points (TRACK_BOOKING, TRACK_BOOKING:CLB-..., TRACK_ANOTHER_BOOKING)
    const isTrackAnotherCmd =
      command === 'TRACK_ANOTHER_BOOKING' ||
      /^(متابعة حجز آخر|ادخال رقم حجز آخر|إدخال رقم حجز آخر)$/i.test(command);
    const isTrackCmd =
      command === 'TRACK_BOOKING' ||
      command.startsWith('TRACK_BOOKING:') ||
      /^(متابعة الحجز|متابعة حالة الحجز|تتبع الحجز|متابعة الطلب|حالة الحجز|track\s*booking)$/i.test(
        command
      );

    if (isTrackAnotherCmd || isTrackCmd) {
      const requestedCodeRaw = command.startsWith('TRACK_BOOKING:')
        ? command.slice('TRACK_BOOKING:'.length).trim()
        : '';

      // 1-tap instant live tracking when customer taps "متابعة الحجز" on their own just-confirmed booking
      const canQuickTrackConfirmed =
        !isTrackAnotherCmd &&
        Boolean(session.confirmedBookingCode && session.confirmedSecurityCode) &&
        (!requestedCodeRaw ||
          requestedCodeRaw.toUpperCase() === session.confirmedBookingCode?.toUpperCase());

      if (canQuickTrackConfirmed && session.confirmedBookingCode && session.confirmedSecurityCode) {
        try {
          const liveBooking = await trackBookingFn(
            session.confirmedBookingCode,
            session.confirmedSecurityCode
          );
          if (!liveBooking) {
            const returnStep: MessengerSession['step'] = session.confirmedBookingCode ? 'CONFIRMED' : 'IDLE';
            session.step = returnStep;
            session.trackingBookingCode = undefined;
            session.threadOwner = 'AGENT';
            await messengerSessionStore.saveSessionAsync(session);
            const replySent = await dispatchReply(
              `⚠️ رقم الحجز غير صحيح أو غير متاح حالياً (${session.confirmedBookingCode}).\nيمكنك إدخال رقم حجز آخر أو بدء حجز جديد:`,
              [
                { content_type: 'text', title: 'متابعة حجز آخر', payload: 'TRACK_ANOTHER_BOOKING' },
                { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
                { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
              ]
            );
            await passThreadControl(psid, { metadata: 'tracking_code_not_found' });
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: 'AGENT',
              action: 'VALIDATION_ERROR',
              replySent,
            };
          }

          const statusReply = buildBookingTrackingStatusReply(liveBooking);
          session.step = 'CONFIRMED';
          session.trackingBookingCode = undefined;
          session.threadOwner = 'AGENT';
          await messengerSessionStore.saveSessionAsync(session);
          const replySent = await dispatchReply(
            statusReply.text,
            statusReply.quickReplies,
            true,
            statusReply.attachment
          );
          await passThreadControl(psid, { metadata: `tracking_shown:${liveBooking.bookingCode}` });
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'AGENT',
            action: 'TRACKING_SHOWN',
            bookingId: liveBooking.id,
            bookingCode: liveBooking.bookingCode,
            totalDistributorPrice: liveBooking.totalDistributorPrice,
            replySent,
          };
        } catch (trackErr: any) {
          console.warn('[Messenger Tracking] Quick track failed:', trackErr?.message || trackErr);
          const errReply = buildTemporarySystemErrorReply(
            'تعذر جلب حالة الحجز من قاعدة البيانات مؤقتاً. يرجى المحاولة مرة أخرى بعد قليل.'
          );
          const replySent = await dispatchReply(
            errReply.text,
            errReply.quickReplies,
            false,
            errReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'BOOKING_FLOW',
            action: 'DB_ERROR',
            replySent,
          };
        }
      }

      if (requestedCodeRaw) {
        const candidate = normalizeTrackingCodeCandidate(requestedCodeRaw);
        if (!candidate) {
          session.step = 'TRACKING_CODE';
          session.trackingBookingCode = undefined;
          session.threadOwner = 'BOOKING_FLOW';
          await messengerSessionStore.saveSessionAsync(session);
          const replySent = await dispatchReply(
            `⚠️ رقم الحجز غير صحيح.\nيرجى كتابة رقم الحجز الصحيح (مثال: CLB-2026-1234):`,
            [
              { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
              { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
            ]
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'BOOKING_FLOW',
            action: 'VALIDATION_ERROR',
            replySent,
          };
        }

        try {
          const found = await trackBookingFn(candidate);
          if (!found) {
            session.step = 'TRACKING_CODE';
            session.trackingBookingCode = undefined;
            session.threadOwner = 'BOOKING_FLOW';
            await messengerSessionStore.saveSessionAsync(session);
            const replySent = await dispatchReply(
              `⚠️ رقم الحجز غير صحيح أو غير مسجل لدينا (${candidate}).\nتأكد من الرقم وأعد كتابته (مثال: CLB-2026-1234):`,
              [
                { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
                { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
              ]
            );
            return {
              handled: true,
              psid,
              step: session.step,
              threadOwner: 'BOOKING_FLOW',
              action: 'VALIDATION_ERROR',
              replySent,
            };
          }

          session.step = 'TRACKING_VERIFY';
          session.trackingBookingCode = found.bookingCode;
          session.threadOwner = 'BOOKING_FLOW';
          await messengerSessionStore.saveSessionAsync(session);
          const replySent = await dispatchReply(
            `🔍 تم العثور على الحجز رقم: ${found.bookingCode}\n🔐 للتحقق والأمان، يرجى إدخال رمز التحقق (4 أرقام) أو رقم الموبايل المسجل بالطلب:`,
            [
              { content_type: 'text', title: 'متابعة حجز آخر', payload: 'TRACK_ANOTHER_BOOKING' },
              { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
            ]
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'BOOKING_FLOW',
            action: 'DATA_COLLECTED',
            replySent,
          };
        } catch (trackErr: any) {
          console.warn('[Messenger Tracking] Lookup failed:', trackErr?.message || trackErr);
          const errReply = buildTemporarySystemErrorReply(
            'تعذر التحقق من رقم الحجز مؤقتاً بسبب عطل في الاتصال بالنظام.'
          );
          const replySent = await dispatchReply(
            errReply.text,
            errReply.quickReplies,
            false,
            errReply.attachment
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'BOOKING_FLOW',
            action: 'DB_ERROR',
            replySent,
          };
        }
      }

      session.step = 'TRACKING_CODE';
      session.trackingBookingCode = undefined;
      session.threadOwner = 'BOOKING_FLOW';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(
        `📦 متابعة حالة الحجز — ${CELEBRE_CONFIG.name}\nمن فضلك أرسل رقم الحجز الخاص بك (مثال: CLB-2026-1234):`,
        [
          { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
          { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
        ]
      );
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'BOOKING_FLOW',
        action: 'DATA_COLLECTED',
        replySent,
      };
    }

    // Start Booking / Welcome / Back to Categories (before meals lookup to keep welcome snappy & handle resetting tracking state cleanly)
    if (
      command === 'GET_STARTED' ||
      command === 'START_BOOKING' ||
      command === 'ORDER_NOW' ||
      command === 'INSTANT_ORDER' ||
      command === 'BACK_TO_CATEGORIES' ||
      /^(العودة للأقسام|العوده للاقسام|الأقسام|الاقسام|القائمة الرئيسية|العودة للقائمة الرئيسية)$/i.test(
        command
      ) ||
      (session.step === 'IDLE' &&
        bookingIntent &&
        !/^(ميكس بوكس|سندوتش بوكس|ساندوتش بوكس|CATEGORY:|MENU_PAGE:|MEAL_DETAILS:|SELECT_MEAL:|Sale[-\s]?\d)/i.test(
          command
        ))
    ) {
      if (session.step === 'CONFIRMED') {
        session = await messengerSessionStore.resetSessionAsync(psid);
      } else {
        session.trackingBookingCode = undefined;
      }
      session.step = 'BROWSING_CATEGORY';
      session.threadOwner = 'BOOKING_FLOW';
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.pendingDrinkOption = undefined;
      await messengerSessionStore.saveSessionAsync(session);
      if (eventKey) {
        await messengerSessionStore.markEventProcessedAsync({
          eventKey,
          psid,
          processedAt: new Date().toISOString(),
        });
      }
      const welcome = buildWelcomeCategoryReply();
      const replySent = await dispatchReply(
        welcome.text,
        welcome.quickReplies,
        true,
        welcome.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'BOOKING_FLOW',
        action: 'GREETING',
        replySent,
      };
    }

    // Handle active In-Messenger Tracking input (TRACKING_CODE -> TRACKING_VERIFY -> Status Card)
    if (session.step === 'TRACKING_CODE') {
      const candidate = normalizeTrackingCodeCandidate(rawText);
      if (!candidate) {
        const replySent = await dispatchReply(
          `⚠️ رقم الحجز غير صحيح.\nيرجى كتابة رقم الحجز الصحيح (مثال: CLB-2026-1234 أو آخر 4 أرقام من الكود):`,
          [
            { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
            { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
          ]
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'VALIDATION_ERROR',
          replySent,
        };
      }

      try {
        const found = await trackBookingFn(candidate);
        if (!found) {
          const replySent = await dispatchReply(
            `⚠️ رقم الحجز غير صحيح أو غير مسجل لدينا (${candidate}).\nتأكد من صحة رقم الحجز وأعد إرساله، أو اضغط على «بدء حجز جديد»:`,
            [
              { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
              { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
            ]
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'BOOKING_FLOW',
            action: 'VALIDATION_ERROR',
            replySent,
          };
        }

        session.step = 'TRACKING_VERIFY';
        session.trackingBookingCode = found.bookingCode;
        await messengerSessionStore.saveSessionAsync(session);
        const replySent = await dispatchReply(
          `🔍 تم العثور على الحجز رقم: ${found.bookingCode}\n🔐 من فضلك أدخل رمز التحقق (4 أرقام) أو رقم الموبايل المسجل بالطلب:`,
          [
            { content_type: 'text', title: 'متابعة حجز آخر', payload: 'TRACK_ANOTHER_BOOKING' },
            { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
          ]
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'DATA_COLLECTED',
          replySent,
        };
      } catch (trackErr: any) {
        console.warn('[Messenger Tracking] Code lookup error:', trackErr?.message || trackErr);
        const errReply = buildTemporarySystemErrorReply(
          'تعذر تنفيذ طلب متابعة الحجز مؤقتاً بسبب عطل في الاتصال بالنظام.'
        );
        const replySent = await dispatchReply(
          errReply.text,
          errReply.quickReplies,
          false,
          errReply.attachment
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'DB_ERROR',
          replySent,
        };
      }
    }

    if (session.step === 'TRACKING_VERIFY') {
      const targetCode = session.trackingBookingCode || '';
      const cleanVerify = normalizeArabicDigits(rawText).trim();
      if (!targetCode) {
        session.step = 'TRACKING_CODE';
        await messengerSessionStore.saveSessionAsync(session);
        const replySent = await dispatchReply(
          `📦 يرجى إدخال رقم الحجز أولاً (مثال: CLB-2026-1234):`,
          [
            { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
            { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
          ]
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'VALIDATION_ERROR',
          replySent,
        };
      }

      if (cleanVerify.length < 4) {
        const replySent = await dispatchReply(
          `🔐 رمز التحقق غير صحيح.\nيرجى إدخال رمز التحقق المكوّن من 4 أرقام أو رقم الموبايل المسجل بالطلب:`,
          [
            { content_type: 'text', title: 'متابعة حجز آخر', payload: 'TRACK_ANOTHER_BOOKING' },
            { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
          ]
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'VALIDATION_ERROR',
          replySent,
        };
      }

      try {
        const verifiedBooking = await trackBookingFn(targetCode, cleanVerify);
        if (!verifiedBooking) {
          const replySent = await dispatchReply(
            `🔐 رمز التحقق غير صحيح للحجز ${targetCode}.\nتأكد من رمز التحقق (4 أرقام) أو رقم الموبايل المسجل وأعد المحاولة:`,
            [
              { content_type: 'text', title: 'متابعة حجز آخر', payload: 'TRACK_ANOTHER_BOOKING' },
              { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
              { content_type: 'text', title: 'القائمة الرئيسية', payload: 'BACK_TO_CATEGORIES' },
            ]
          );
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'BOOKING_FLOW',
            action: 'VALIDATION_ERROR',
            replySent,
          };
        }

        const statusReply = buildBookingTrackingStatusReply(verifiedBooking);
        session.trackingBookingCode = undefined;
        session.step = session.confirmedBookingCode ? 'CONFIRMED' : 'IDLE';
        session.threadOwner = 'AGENT';
        await messengerSessionStore.saveSessionAsync(session);
        const replySent = await dispatchReply(
          statusReply.text,
          statusReply.quickReplies,
          true,
          statusReply.attachment
        );
        await passThreadControl(psid, {
          metadata: `tracking_shown:${verifiedBooking.bookingCode}`,
        });
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'AGENT',
          action: 'TRACKING_SHOWN',
          bookingId: verifiedBooking.id,
          bookingCode: verifiedBooking.bookingCode,
          totalDistributorPrice: verifiedBooking.totalDistributorPrice,
          replySent,
        };
      } catch (verifyErr: any) {
        console.warn('[Messenger Tracking] Verify error:', verifyErr?.message || verifyErr);
        const errReply = buildTemporarySystemErrorReply(
          'تعذر تنفيذ طلب التحقق مؤقتاً بسبب عطل في الاتصال بقاعدة البيانات.'
        );
        const replySent = await dispatchReply(
          errReply.text,
          errReply.quickReplies,
          false,
          errReply.attachment
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'DB_ERROR',
          replySent,
        };
      }
    }

    // Load menu catalog cleanly inside try/catch so temporary DB issues return a friendly error
    let meals: Meal[];
    try {
      meals = await getMealsFn(false);
    } catch (mealsErr: any) {
      console.warn('[Messenger Booking] getMeals failed:', mealsErr?.message || mealsErr);
      const errReply = buildTemporarySystemErrorReply(
        'تعذر تحميل قائمة الوجبات مؤقتاً بسبب عطل في الاتصال بقاعدة البيانات.'
      );
      const replySent = await dispatchReply(
        errReply.text,
        errReply.quickReplies,
        false,
        errReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        threadOwner: 'BOOKING_FLOW',
        action: 'DB_ERROR',
        replySent,
      };
    }

    // Explicit Confirmation Command — ONLY valid when session is AWAITING_CONFIRMATION and complete
    const isConfirmCommand =
      command === 'CONFIRM_BOOKING' ||
      /^(تأكيد الحجز|تاكيد الحجز|تأكيد|تاكيد|موافق|نعم|نعم أؤكد|أؤكد|اؤكد)$/i.test(command);

    if (isConfirmCommand) {
      // Idempotency if already confirmed on this session draft (e.g., user typed confirm a second time with new mid)
      if (session.step === 'CONFIRMED' && session.confirmedBookingCode) {
        session.threadOwner = 'AGENT';
        await messengerSessionStore.saveSessionAsync(session);
        const alreadyReply = buildBookingConfirmationReply({
          bookingCode: session.confirmedBookingCode,
          securityCode: session.confirmedSecurityCode || '',
          totalMealsCount: session.confirmedTotalMealsCount,
          totalDistributorPrice: session.confirmedTotalDistributorPrice,
          eventDate: session.confirmedEventDate,
          deliveryTime: session.confirmedDeliveryTime,
          deliveryAddress: session.confirmedDeliveryAddress,
          isAlreadyRecorded: true,
        });
        const replySent = await dispatchReply(
          alreadyReply.text,
          alreadyReply.quickReplies,
          true,
          alreadyReply.attachment
        );
        await passThreadControl(psid, { metadata: `already_confirmed:${session.confirmedBookingCode}` });
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'AGENT',
          action: 'DUPLICATE_PREVENTED',
          bookingId: session.confirmedBookingId,
          bookingCode: session.confirmedBookingCode,
          source: 'Facebook Messenger',
          totalDistributorPrice: session.confirmedTotalDistributorPrice,
          replySent,
        };
      }

      if (session.step !== 'AWAITING_CONFIRMATION') {
        const replySent = await dispatchReply(
          '⚠️ لا يمكن تأكيد الحجز قبل اختيار الوجبات (بحد أدنى 50 وجبة) واستكمال جميع بيانات التسليم ومراجعة الملخص النهائي أولاً.'
        );
        return {
          handled: true,
          psid,
          step: session.step,
          action: 'CONFIRMATION_REJECTED',
          replySent,
        };
      }

      const summary = calculateMessengerCartPricing(session.items, meals);
      if (!summary.meetsMinimumOrder || !hasRequiredDeliveryDetails(session)) {
        const replySent = await dispatchReply(
          '⚠️ بيانات الحجز غير مكتملة أو أقل من الحد الأدنى (50 وجبة). يرجى استكمال البيانات المطلوبة أولاً.'
        );
        return {
          handled: true,
          psid,
          step: session.step,
          action: 'CONFIRMATION_REJECTED',
          replySent,
        };
      }

      // Check persistent DB idempotency & create real booking inside try/catch for temporary DB safety
      try {
        const existingInDb = await findByIdempotencyFn(session.draftId);
        if (existingInDb) {
          const fullAddress = [existingInDb.deliveryGovernorate, existingInDb.deliveryAddress]
            .filter(Boolean)
            .join(' - ');
          session.step = 'CONFIRMED';
          session.threadOwner = 'AGENT';
          session.confirmedBookingId = existingInDb.id;
          session.confirmedBookingCode = existingInDb.bookingCode;
          session.confirmedSecurityCode = existingInDb.securityCode;
          session.confirmedTotalMealsCount = existingInDb.totalMealsCount;
          session.confirmedTotalDistributorPrice = existingInDb.totalDistributorPrice;
          session.confirmedEventDate = existingInDb.eventDate;
          session.confirmedDeliveryTime = existingInDb.deliveryTime;
          session.confirmedDeliveryAddress = fullAddress;
          await messengerSessionStore.saveSessionAsync(session);
          if (eventKey) {
            await messengerSessionStore.markEventProcessedAsync({
              eventKey,
              psid,
              bookingId: existingInDb.id,
              bookingCode: existingInDb.bookingCode,
              securityCode: existingInDb.securityCode,
              totalDistributorPrice: existingInDb.totalDistributorPrice,
              processedAt: new Date().toISOString(),
            });
          }
          const existingReply = buildBookingConfirmationReply({
            bookingCode: existingInDb.bookingCode,
            securityCode: existingInDb.securityCode,
            totalMealsCount: existingInDb.totalMealsCount,
            totalDistributorPrice: existingInDb.totalDistributorPrice,
            eventDate: existingInDb.eventDate,
            deliveryTime: existingInDb.deliveryTime,
            deliveryAddress: fullAddress,
            isAlreadyRecorded: true,
          });
          const replySent = await dispatchReply(
            existingReply.text,
            existingReply.quickReplies,
            true,
            existingReply.attachment
          );
          await passThreadControl(psid, { metadata: `already_confirmed:${existingInDb.bookingCode}` });
          return {
            handled: true,
            psid,
            step: session.step,
            threadOwner: 'AGENT',
            action: 'DUPLICATE_PREVENTED',
            bookingId: existingInDb.id,
            bookingCode: existingInDb.bookingCode,
            source: existingInDb.source || 'Facebook Messenger',
            totalDistributorPrice: existingInDb.totalDistributorPrice,
            replySent,
          };
        }

        const createdBooking = await createBookingFn({
          customerName: session.customerName!,
          customerPhone: session.customerPhone!,
          customerWhatsapp: session.customerPhone!,
          preferredContact: 'whatsapp',
          eventName: session.eventName!,
          eventDate: session.eventDate!,
          deliveryTime: session.deliveryTime!,
          deliveryGovernorate: session.deliveryGovernorate!,
          deliveryAddress: session.deliveryAddress!,
          notes: session.notes || `حجز عبر Facebook Messenger (${psid})`,
          source: 'Facebook Messenger',
          idempotencyKey: session.draftId,
          strictPersistence: true,
          items: session.items.map((it) => ({
            mealCode: it.mealCode,
            quantity: it.quantity,
            drinkOption: it.drinkOption,
            orientalSweetOption: it.orientalSweetOption,
          })),
        });

        if (!createdBooking?.id || !createdBooking?.bookingCode) {
          throw new Error('BOOKING_CREATION_RETURNED_EMPTY');
        }

        const fullAddress = [
          createdBooking.deliveryGovernorate,
          createdBooking.deliveryAddress,
        ]
          .filter(Boolean)
          .join(' - ');

        session.step = 'CONFIRMED';
        session.threadOwner = 'AGENT';
        session.confirmedBookingId = createdBooking.id;
        session.confirmedBookingCode = createdBooking.bookingCode;
        session.confirmedSecurityCode = createdBooking.securityCode;
        session.confirmedTotalMealsCount = createdBooking.totalMealsCount;
        session.confirmedTotalDistributorPrice = createdBooking.totalDistributorPrice;
        session.confirmedEventDate = createdBooking.eventDate;
        session.confirmedDeliveryTime = createdBooking.deliveryTime;
        session.confirmedDeliveryAddress = fullAddress;
        await messengerSessionStore.saveSessionAsync(session);

        if (eventKey) {
          await messengerSessionStore.markEventProcessedAsync({
            eventKey,
            psid,
            bookingId: createdBooking.id,
            bookingCode: createdBooking.bookingCode,
            securityCode: createdBooking.securityCode,
            totalDistributorPrice: createdBooking.totalDistributorPrice,
            processedAt: new Date().toISOString(),
          });
        }

        const confirmReply = buildBookingConfirmationReply({
          bookingCode: createdBooking.bookingCode,
          securityCode: createdBooking.securityCode,
          totalMealsCount: createdBooking.totalMealsCount,
          totalDistributorPrice: createdBooking.totalDistributorPrice,
          eventDate: createdBooking.eventDate,
          deliveryTime: createdBooking.deliveryTime,
          deliveryAddress: fullAddress,
          isAlreadyRecorded: false,
        });

        const replySent = await dispatchReply(
          confirmReply.text,
          confirmReply.quickReplies,
          true,
          confirmReply.attachment
        );

        await passThreadControl(psid, {
          metadata: `booking_completed:${createdBooking.bookingCode}`,
        });

        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'AGENT',
          action: 'BOOKING_CREATED',
          bookingId: createdBooking.id,
          bookingCode: createdBooking.bookingCode,
          source: createdBooking.source || 'Facebook Messenger',
          totalDistributorPrice: createdBooking.totalDistributorPrice,
          replySent,
        };
      } catch (err: any) {
        console.warn('[Messenger Booking] DB creation failed; refusing fake confirmation:', err?.message || err);
        const errReply = buildTemporarySystemErrorReply(
          'تعذر تنفيذ الطلب مؤقتاً؛ تعذر حفظ الحجز في قاعدة البيانات حاليًا ولم يتم تسجيل أي حجز. يرجى إعادة إرسال "تأكيد الحجز" بعد قليل.'
        );
        const replySent = await dispatchReply(
          errReply.text,
          [
            { content_type: 'text', title: 'إعادة التأكيد', payload: 'CONFIRM_BOOKING' },
            ...errReply.quickReplies,
          ],
          false,
          errReply.attachment
        );
        return {
          handled: true,
          psid,
          step: session.step,
          threadOwner: 'BOOKING_FLOW',
          action: 'DB_ERROR',
          replySent,
        };
      }
    }

    // If previous booking was CONFIRMED and user initiates a fresh booking intent (via category or meal code), start a clean draft
    if (session.step === 'CONFIRMED' && bookingIntent) {
      session = await messengerSessionStore.resetSessionAsync(psid);
      session.threadOwner = 'BOOKING_FLOW';
      await messengerSessionStore.saveSessionAsync(session);
    }

    const existingCartMealsCount = session.items.reduce(
      (sum, it) => sum + Math.max(0, Number(it.quantity) || 0),
      0
    );

    // Back to current category menu
    if (command === 'BACK_TO_MENU' || /^(العودة للقائمة|العوده للقائمه)$/i.test(command)) {
      const cat = session.selectedCategory || 'mix_box';
      const menu = buildCategoryMenuReply(
        meals,
        cat,
        session.menuPage || 1,
        existingCartMealsCount
      );
      session.selectedCategory = cat;
      session.menuPage = menu.page;
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.step = 'SELECTING_MEAL';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(menu.text, menu.quickReplies, true, menu.attachment);
      return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
    }

    // Explicit paginated menu navigation (e.g., MENU_PAGE:mix_box:2)
    const menuPageMatch = command.match(/^MENU_PAGE:(mix_box|sandwich_box):(\d+)$/i);
    if (
      menuPageMatch ||
      /^(المجموعة\s*2|المجموعه\s*2|الصفحة\s*التالية|التالي\s*\(7-12\))$/i.test(command) ||
      /^(المجموعة\s*1|المجموعه\s*1|الصفحة\s*السابقة|السابق\s*\(1-6\))$/i.test(command)
    ) {
      const targetCat: 'mix_box' | 'sandwich_box' = menuPageMatch
        ? (menuPageMatch[1].toLowerCase() as 'mix_box' | 'sandwich_box')
        : session.selectedCategory || 'mix_box';
      const targetPage = menuPageMatch
        ? Number(menuPageMatch[2])
        : /2|التالية/.test(command)
        ? 2
        : 1;

      const menu = buildCategoryMenuReply(meals, targetCat, targetPage, existingCartMealsCount);
      session.selectedCategory = targetCat;
      session.menuPage = menu.page;
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.step = 'SELECTING_MEAL';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(menu.text, menu.quickReplies, true, menu.attachment);
      return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
    }

    // Category selection (Mix Box Group 1 or Sandwich Box)
    if (
      command === 'CATEGORY:mix_box' ||
      command === 'MIX_BOX' ||
      /^(ميكس بوكس|ميكس|ميكس بوكس \(12\)|ميكس بوكس \(12 وجبة\)|mix\s*box)$/i.test(command)
    ) {
      const menu = buildCategoryMenuReply(meals, 'mix_box', 1, existingCartMealsCount);
      session.selectedCategory = 'mix_box';
      session.menuPage = menu.page;
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.step = 'SELECTING_MEAL';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(menu.text, menu.quickReplies, true, menu.attachment);
      return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
    }

    if (
      command === 'CATEGORY:sandwich_box' ||
      command === 'SANDWICH_BOX' ||
      /^(سندوتش بوكس|ساندوتش بوكس|سندوتش|ساندوتش|ساندوتش بوكس \(6\)|sandwich\s*box)$/i.test(command)
    ) {
      const menu = buildCategoryMenuReply(meals, 'sandwich_box', 1, existingCartMealsCount);
      session.selectedCategory = 'sandwich_box';
      session.menuPage = menu.page;
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.step = 'SELECTING_MEAL';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(menu.text, menu.quickReplies, true, menu.attachment);
      return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
    }

    // Meal full ingredients & details view (MEAL_DETAILS:Sale-XX)
    if (command.startsWith('MEAL_DETAILS:')) {
      const detailCode = command.slice('MEAL_DETAILS:'.length).trim();
      const parsedDetail = parseMealSelectionText(detailCode, meals);
      if (!parsedDetail) {
        const replySent = await dispatchReply(
          'لم أتعرف على كود الوجبة. يرجى اختيار وجبة من القائمة (Sale-01 إلى Sale-18).'
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      const meal = meals.find((m) => m.code === parsedDetail.mealCode)!;
      session.selectedCategory = meal.category;
      session.step = 'SELECTING_MEAL';
      await messengerSessionStore.saveSessionAsync(session);
      const detailReply = buildMealDetailReply(meal);
      const replySent = await dispatchReply(
        detailReply.text,
        detailReply.quickReplies,
        true,
        detailReply.attachment
      );
      return { handled: true, psid, step: session.step, action: 'MEAL_SELECTED', replySent };
    }

    // Edit summary -> return to interactive cart review or edit customer/delivery details
    if (
      session.step === 'AWAITING_CONFIRMATION' &&
      /^(تعديل|تعديل السلة|رجوع|EDIT)$/i.test(command)
    ) {
      session.step = 'CART_REVIEW';
      session.editingCartIndex = undefined;
      await messengerSessionStore.saveSessionAsync(session);
      const cartReply = buildCartReviewReply(session.items, meals);
      const replySent = await dispatchReply(
        cartReply.text,
        cartReply.quickReplies,
        true,
        cartReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'DATA_COLLECTED',
        totalDistributorPrice: cartReply.summary.totalDistributorPrice,
        replySent,
      };
    }

    if (
      session.step === 'AWAITING_CONFIRMATION' &&
      (command === 'EDIT_DETAILS' || /^(تعديل البيانات|تعديل بيانات التسليم)$/i.test(command))
    ) {
      const replySent = await dispatchReply(
        'اختر المعلومة التي ترغب في تعديلها أو اضغط «العودة للملخص»:',
        [
          { content_type: 'text', title: 'تعديل الاسم', payload: 'EDIT_FIELD:name' },
          { content_type: 'text', title: 'تعديل الموبايل', payload: 'EDIT_FIELD:phone' },
          { content_type: 'text', title: 'تعديل التاريخ', payload: 'EDIT_FIELD:date' },
          { content_type: 'text', title: 'تعديل الموعد', payload: 'EDIT_FIELD:time' },
          { content_type: 'text', title: 'تعديل العنوان', payload: 'EDIT_FIELD:address' },
          { content_type: 'text', title: 'العودة للملخص', payload: 'BACK_TO_SUMMARY' },
        ]
      );
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (
      session.step === 'AWAITING_CONFIRMATION' &&
      (command === 'BACK_TO_SUMMARY' || /^(العودة للملخص|العوده للملخص)$/i.test(command))
    ) {
      const summary = calculateMessengerCartPricing(session.items, meals);
      const replySent = await dispatchReply(formatFinalSummaryMessage(session, summary), [
        { content_type: 'text', title: 'تأكيد الحجز', payload: 'CONFIRM_BOOKING' },
        { content_type: 'text', title: 'تعديل السلة', payload: 'EDIT' },
        { content_type: 'text', title: 'تعديل البيانات', payload: 'EDIT_DETAILS' },
        { content_type: 'text', title: 'إلغاء الحجز', payload: 'CANCEL_BOOKING' },
      ]);
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'SUMMARY_SHOWN',
        totalDistributorPrice: summary.totalDistributorPrice,
        replySent,
      };
    }

    const editFieldMatch = command.match(/^EDIT_FIELD:(name|phone|date|time|address)$/);
    if (session.step === 'AWAITING_CONFIRMATION' && editFieldMatch) {
      const field = editFieldMatch[1];
      if (field === 'name') session.customerName = undefined;
      else if (field === 'phone') session.customerPhone = undefined;
      else if (field === 'date') session.eventDate = undefined;
      else if (field === 'time') session.deliveryTime = undefined;
      else if (field === 'address') {
        session.deliveryGovernorate = undefined;
        session.deliveryAddress = undefined;
      }
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    // View interactive cart anytime
    if (
      command === 'VIEW_CART' ||
      /^(عرض السلة|مراجعة السلة|السلة|مراجعة الطلب|العودة للسلة)$/i.test(command)
    ) {
      session.editingCartIndex = undefined;
      if (session.items.length === 0) {
        session.step = 'BROWSING_CATEGORY';
        await messengerSessionStore.saveSessionAsync(session);
        const emptyWelcome = buildWelcomeCategoryReply('سلة الطلب فارغة حالياً — اختر قسماً للبدء:');
        const replySent = await dispatchReply(
          emptyWelcome.text,
          emptyWelcome.quickReplies,
          true,
          emptyWelcome.attachment
        );
        return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
      }

      session.step = 'CART_REVIEW';
      await messengerSessionStore.saveSessionAsync(session);
      const cartReply = buildCartReviewReply(session.items, meals);
      const replySent = await dispatchReply(
        cartReply.text,
        cartReply.quickReplies,
        true,
        cartReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'DATA_COLLECTED',
        totalDistributorPrice: cartReply.summary.totalDistributorPrice,
        replySent,
      };
    }

    // Clear entire cart
    if (command === 'CART_CLEAR' || /^(تفريغ السلة|مسح السلة)$/i.test(command)) {
      session.items = [];
      session.editingCartIndex = undefined;
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.step = 'BROWSING_CATEGORY';
      await messengerSessionStore.saveSessionAsync(session);
      const clearedWelcome = buildWelcomeCategoryReply('تم تفريغ سلة الطلب. يمكنك بدء الاختيار من جديد:');
      const replySent = await dispatchReply(
        clearedWelcome.text,
        clearedWelcome.quickReplies,
        true,
        clearedWelcome.attachment
      );
      return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
    }

    // Manage/Edit/Delete Cart Items Menu
    if (
      command === 'CART_MANAGE_LIST' ||
      /^(تعديل \/ حذف صنف|تعديل السلة|ادارة السلة|إدارة السلة|حذف صنف)$/i.test(command)
    ) {
      if (session.items.length === 0) {
        session.step = 'BROWSING_CATEGORY';
        session.editingCartIndex = undefined;
        await messengerSessionStore.saveSessionAsync(session);
        const emptyWelcome = buildWelcomeCategoryReply('سلة الطلب فارغة حالياً — اختر قسماً للبدء:');
        const replySent = await dispatchReply(
          emptyWelcome.text,
          emptyWelcome.quickReplies,
          true,
          emptyWelcome.attachment
        );
        return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
      }

      if (session.items.length === 1) {
        session.editingCartIndex = 0;
        session.step = 'CART_EDIT_ITEM';
        await messengerSessionStore.saveSessionAsync(session);
        const editPrompt = buildCartItemEditPrompt(session, 0, meals);
        const replySent = await dispatchReply(editPrompt.text, editPrompt.quickReplies);
        return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
      }

      session.step = 'CART_REVIEW';
      session.editingCartIndex = undefined;
      await messengerSessionStore.saveSessionAsync(session);
      const summary = calculateMessengerCartPricing(session.items, meals);
      const manageLines = summary.items.map(
        (it, i) => `${i + 1}) ${it.mealCode} (${it.quantity} وجبة) — ${it.lineTotalDistributorPrice} ج`
      );
      const manageQuickReplies: MessengerQuickReply[] = [];
      for (let i = 0; i < Math.min(summary.items.length, 4); i++) {
        const it = summary.items[i];
        manageQuickReplies.push({
          content_type: 'text',
          title: `تعديل #${i + 1} ${it.mealCode}`.slice(0, 20),
          payload: `CART_EDIT_QTY:${i}`,
        });
        manageQuickReplies.push({
          content_type: 'text',
          title: `حذف #${i + 1} ${it.mealCode}`.slice(0, 20),
          payload: `CART_REMOVE:${i}`,
        });
      }
      manageQuickReplies.push({ content_type: 'text', title: 'تفريغ السلة', payload: 'CART_CLEAR' });
      manageQuickReplies.push({ content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' });

      const replySent = await dispatchReply(
        `إدارة أصناف السلة:\n${manageLines.join('\n')}\n\nاختر الصنف الذي تريد تعديل كميته أو حذفه:`,
        manageQuickReplies
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'DATA_COLLECTED',
        totalDistributorPrice: summary.totalDistributorPrice,
        replySent,
      };
    }

    // Increment cart item by +10 (CART_INC_10:index)
    const cartIncMatch = command.match(/^CART_INC_10:(\d+)$/);
    if (cartIncMatch) {
      const idx = Number(cartIncMatch[1]);
      if (!Number.isInteger(idx) || idx < 0 || idx >= session.items.length) {
        const replySent = await dispatchReply('تعذر العثور على الصنف المطلوب في السلة.', [
          { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
        ]);
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      session.items[idx].quantity = Math.min(5000, session.items[idx].quantity + 10);
      session.step = 'CART_REVIEW';
      session.editingCartIndex = undefined;
      await messengerSessionStore.saveSessionAsync(session);
      const cartReply = buildCartReviewReply(
        session.items,
        meals,
        `✅ تم زيادة كمية ${session.items[idx].mealCode} إلى ${session.items[idx].quantity} وجبة.`
      );
      const replySent = await dispatchReply(
        cartReply.text,
        cartReply.quickReplies,
        true,
        cartReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'DATA_COLLECTED',
        totalDistributorPrice: cartReply.summary.totalDistributorPrice,
        replySent,
      };
    }

    // Remove item from cart (CART_REMOVE:index)
    const cartRemoveMatch = command.match(/^CART_REMOVE:(\d+)$/);
    if (cartRemoveMatch) {
      const idx = Number(cartRemoveMatch[1]);
      if (!Number.isInteger(idx) || idx < 0 || idx >= session.items.length) {
        const replySent = await dispatchReply('تعذر العثور على الصنف المطلوب حذفه في السلة.', [
          { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
        ]);
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      const removed = session.items[idx];
      session.items.splice(idx, 1);
      session.editingCartIndex = undefined;

      if (session.items.length === 0) {
        session.step = 'BROWSING_CATEGORY';
        await messengerSessionStore.saveSessionAsync(session);
        const emptyAfterRemove = buildWelcomeCategoryReply(
          `تم حذف ${removed.mealCode} من السلة. السلة فارغة حالياً — اختر قسماً لإضافة وجبة:`
        );
        const replySent = await dispatchReply(
          emptyAfterRemove.text,
          emptyAfterRemove.quickReplies,
          true,
          emptyAfterRemove.attachment
        );
        return {
          handled: true,
          psid,
          step: session.step,
          action: 'DATA_COLLECTED',
          totalDistributorPrice: 0,
          replySent,
        };
      }

      session.step = 'CART_REVIEW';
      await messengerSessionStore.saveSessionAsync(session);
      const cartReply = buildCartReviewReply(
        session.items,
        meals,
        `تم حذف ${removed.mealCode} من السلة وتحديث الإجمالي.`
      );
      const replySent = await dispatchReply(
        cartReply.text,
        cartReply.quickReplies,
        true,
        cartReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'DATA_COLLECTED',
        totalDistributorPrice: cartReply.summary.totalDistributorPrice,
        replySent,
      };
    }

    // Enter edit quantity mode for cart item (CART_EDIT_QTY:index)
    const cartEditMatch = command.match(/^CART_EDIT_QTY:(\d+)$/);
    if (cartEditMatch) {
      const idx = Number(cartEditMatch[1]);
      if (!Number.isInteger(idx) || idx < 0 || idx >= session.items.length) {
        const replySent = await dispatchReply('تعذر العثور على الصنف المطلوب تعديله في السلة.', [
          { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
        ]);
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      session.editingCartIndex = idx;
      session.step = 'CART_EDIT_ITEM';
      await messengerSessionStore.saveSessionAsync(session);
      const editPrompt = buildCartItemEditPrompt(session, idx, meals);
      const replySent = await dispatchReply(editPrompt.text, editPrompt.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (command === 'ADD_MORE_MEALS' || /^(اضافة وجبة|إضافة وجبة|إضافة وجبة أخرى)$/i.test(command)) {
      session.step = 'BROWSING_CATEGORY';
      session.editingCartIndex = undefined;
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      await messengerSessionStore.saveSessionAsync(session);
      const addMoreWelcome = buildWelcomeCategoryReply('اختر القسم لإضافة وجبة أخرى للطلب:');
      const replySent = await dispatchReply(
        addMoreWelcome.text,
        addMoreWelcome.quickReplies,
        true,
        addMoreWelcome.attachment
      );
      return { handled: true, psid, step: session.step, action: 'MENU_SHOWN', replySent };
    }

    // Proceed to customer & delivery details (enforces 50 meals minimum!)
    if (
      command === 'PROCEED_CHECKOUT' ||
      /^(إتمام الطلب|اتمام الطلب|التالي|متابعة|checkout)$/i.test(command) ||
      (session.step === 'CART_REVIEW' &&
        /^(تمام|ماشي|كمل|أكمل|اكمل|استكمال|حجز|احجز|تجهيز الحجز|تثبيت الطلب)$/i.test(command))
    ) {
      session.editingCartIndex = undefined;
      if (session.items.length === 0) {
        const replySent = await dispatchReply(
          'سلة الطلب فارغة حاليًا. يرجى اختيار وجبة واحدة على الأقل (الحد الأدنى 50 وجبة).'
        );
        return { handled: true, psid, step: session.step, action: 'MINIMUM_NOT_MET', replySent };
      }

      const summary = calculateMessengerCartPricing(session.items, meals);
      if (!summary.meetsMinimumOrder) {
        session.step = 'CART_REVIEW';
        await messengerSessionStore.saveSessionAsync(session);
        const replySent = await dispatchReply(
          `⚠️ عذرًا، الحد الأدنى للحجز هو 50 وجبة.\n` +
            `إجمالي طلبك الحالي ${summary.totalMealsCount} وجبة، يرجى إضافة ${summary.missingMealsCount} وجبة على الأقل للمتابعة.`,
          [
            { content_type: 'text', title: 'ميكس بوكس', payload: 'CATEGORY:mix_box' },
            { content_type: 'text', title: 'ساندوتش بوكس', payload: 'CATEGORY:sandwich_box' },
            { content_type: 'text', title: 'تعديل / حذف صنف', payload: 'CART_MANAGE_LIST' },
          ]
        );
        return { handled: true, psid, step: session.step, action: 'MINIMUM_NOT_MET', replySent };
      }

      const nextPrompt = promptNextMissingDetail(session);
      session.step = nextPrompt.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(nextPrompt.text, nextPrompt.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    // Handle cart quantity update while in CART_EDIT_ITEM
    if (
      session.step === 'CART_EDIT_ITEM' &&
      typeof session.editingCartIndex === 'number' &&
      session.items[session.editingCartIndex]
    ) {
      const idx = session.editingCartIndex;
      const targetItem = session.items[idx];
      let nextQty: number | null = null;

      const deltaMatch = command.match(/^CART_DELTA:(-?\d+)$/);
      const setMatch = command.match(/^CART_SET_QTY:(\d+)$/);
      if (deltaMatch) {
        nextQty = targetItem.quantity + Number(deltaMatch[1]);
      } else if (setMatch) {
        nextQty = Number(setMatch[1]);
      } else {
        const cleanedQtyInput = normalizeArabicDigits(command).trim();
        const singleQtyMatch = cleanedQtyInput.match(/^(\d+)(?:\s*(?:وجبة|وجبات|بوكس))?$/);
        if (singleQtyMatch) {
          nextQty = Math.floor(Number(singleQtyMatch[1]));
        }
      }

      if (nextQty === null || !Number.isFinite(nextQty) || nextQty < 1 || nextQty > 5000) {
        const replySent = await dispatchReply(
          'يرجى إدخال كمية صحيحة بين 1 و 5000 وجبة، أو الضغط على «حذف الصنف» لإزالته من السلة:',
          [
            { content_type: 'text', title: '+10 وجبات', payload: 'CART_DELTA:10' },
            { content_type: 'text', title: 'حذف الصنف', payload: `CART_REMOVE:${idx}` },
            { content_type: 'text', title: 'العودة للسلة', payload: 'VIEW_CART' },
          ]
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      session.items[idx].quantity = nextQty;
      session.editingCartIndex = undefined;
      session.step = 'CART_REVIEW';
      await messengerSessionStore.saveSessionAsync(session);
      const cartReply = buildCartReviewReply(
        session.items,
        meals,
        `✅ تم تعديل كمية ${targetItem.mealCode} إلى ${nextQty} وجبة وتحديث الإجمالي.`
      );
      const replySent = await dispatchReply(
        cartReply.text,
        cartReply.quickReplies,
        true,
        cartReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'DATA_COLLECTED',
        totalDistributorPrice: cartReply.summary.totalDistributorPrice,
        replySent,
      };
    }

    // Handle meal code selection (either explicit SELECT_MEAL:Sale-XX or text like "Sale-11" or "Sale-11 x 50")
    const mealPayloadCode = command.startsWith('SELECT_MEAL:')
      ? command.slice('SELECT_MEAL:'.length).trim()
      : null;

    if (
      mealPayloadCode ||
      (['IDLE', 'BROWSING_CATEGORY', 'SELECTING_MEAL', 'SELECTING_QTY', 'CART_REVIEW'].includes(
        session.step
      ) &&
        /sale[-\s]?\d{1,2}/i.test(command))
    ) {
      const parsed = mealPayloadCode
        ? parseMealSelectionText(mealPayloadCode, meals)
        : parseMealSelectionText(command, meals);

      if (!parsed) {
        const replySent = await dispatchReply(
          'لم أتعرف على كود الوجبة. يرجى كتابة الكود من Sale-01 إلى Sale-18.'
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      const meal = meals.find((m) => m.code === parsed.mealCode)!;

      // If quantity and modifiers were provided inline (e.g., "Sale-11 x 50"), add directly to cart
      if (parsed.quantity) {
        addOrMergeCartItem(session, {
          mealCode: meal.code,
          quantity: parsed.quantity,
          drinkOption: parsed.drinkOption || 'standard',
          orientalSweetOption: parsed.orientalSweetOption || 'none',
        });
        session.pendingMealCode = undefined;
        session.pendingQuantity = undefined;
        session.pendingDrinkOption = undefined;
        session.editingCartIndex = undefined;
        session.step = 'CART_REVIEW';
        await messengerSessionStore.saveSessionAsync(session);

        const cartReply = buildCartReviewReply(
          session.items,
          meals,
          `✅ تمت إضافة ${meal.code} للسلة بنجاح.`
        );
        const replySent = await dispatchReply(
          cartReply.text,
          cartReply.quickReplies,
          true,
          cartReply.attachment
        );
        return {
          handled: true,
          psid,
          step: session.step,
          action: 'ITEM_ADDED',
          totalDistributorPrice: cartReply.summary.totalDistributorPrice,
          replySent,
        };
      }

      session.pendingMealCode = meal.code;
      session.selectedCategory = meal.category;
      session.step = 'SELECTING_QTY';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(
        `✅ تم اختيار: ${meal.code} — ${meal.name}\n` +
          `المكونات: ${meal.ingredients}\n` +
          `السعر المعتمد: ${meal.distributorPrice} جنيه للوجبة\n\n` +
          `كم عدد الوجبات المطلوب من هذا الصنف؟\nيمكنك اختيار عدد سريع بالأسفل أو كتابة أي رقم (مثال: 50):`,
        [
          { content_type: 'text', title: '50 وجبة', payload: 'SELECT_QTY:50' },
          { content_type: 'text', title: '75 وجبة', payload: 'SELECT_QTY:75' },
          { content_type: 'text', title: '100 وجبة', payload: 'SELECT_QTY:100' },
          { content_type: 'text', title: 'العودة للقائمة', payload: 'BACK_TO_MENU' },
          { content_type: 'text', title: 'العودة للأقسام', payload: 'BACK_TO_CATEGORIES' },
        ]
      );
      return { handled: true, psid, step: session.step, action: 'MEAL_SELECTED', replySent };
    }

    // Handle quantity entry when pendingMealCode is active (supports SELECT_QTY:50 or numeric text)
    if (session.step === 'SELECTING_QTY' && session.pendingMealCode) {
      const qtySource = command.startsWith('SELECT_QTY:')
        ? command.slice('SELECT_QTY:'.length).trim()
        : command;
      const qtyNum = Number(normalizeArabicDigits(qtySource).replace(/[^\d]/g, ''));
      if (!Number.isFinite(qtyNum) || qtyNum <= 0 || qtyNum > 5000) {
        const replySent = await dispatchReply(
          'يرجى إدخال عدد صحيح للوجبات (مثال: 50 أو 25) أو استخدام أزرار التنقل بالأسفل:',
          [
            { content_type: 'text', title: '50 وجبة', payload: 'SELECT_QTY:50' },
            { content_type: 'text', title: '75 وجبة', payload: 'SELECT_QTY:75' },
            { content_type: 'text', title: 'العودة للقائمة', payload: 'BACK_TO_MENU' },
          ]
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      session.pendingQuantity = Math.floor(qtyNum);
      session.step = 'SELECTING_DRINK';
      await messengerSessionStore.saveSessionAsync(session);

      const replySent = await dispatchReply(
        `تم تحديد ${session.pendingQuantity} وجبة من ${session.pendingMealCode}.\nاختر تفضيل المشروب:`,
        [
          { content_type: 'text', title: 'عصير بخيرة (مجاني)', payload: 'DRINK:standard' },
          { content_type: 'text', title: 'بدون عصير (-5 ج)', payload: 'DRINK:no_juice' },
          { content_type: 'text', title: 'بيبسي (+10 ج)', payload: 'DRINK:pepsi' },
        ]
      );
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    // Handle drink option
    if (session.step === 'SELECTING_DRINK' && session.pendingMealCode && session.pendingQuantity) {
      let drink: DrinkModification | null = null;
      if (command === 'DRINK:standard' || /عصير\s*بخيرة|مجاني|standard/i.test(lowerCmd)) {
        drink = 'standard';
      } else if (command === 'DRINK:no_juice' || /بدون\s*عصير|no_juice/i.test(lowerCmd)) {
        drink = 'no_juice';
      } else if (command === 'DRINK:pepsi' || /بيبسي|pepsi/i.test(lowerCmd)) {
        drink = 'pepsi';
      }

      if (!drink) {
        const replySent = await dispatchReply('اختر أحد خيارات المشروب التالية:', [
          { content_type: 'text', title: 'عصير بخيرة (مجاني)', payload: 'DRINK:standard' },
          { content_type: 'text', title: 'بدون عصير (-5 ج)', payload: 'DRINK:no_juice' },
          { content_type: 'text', title: 'بيبسي (+10 ج)', payload: 'DRINK:pepsi' },
        ]);
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      session.pendingDrinkOption = drink;
      session.step = 'SELECTING_SWEET';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(
        'هل ترغب في إضافة حلوى شرقي للعلبة؟',
        [
          { content_type: 'text', title: 'بدون حلوى شرقي', payload: 'SWEET:none' },
          { content_type: 'text', title: 'إضافة شرقي (+20 ج)', payload: 'SWEET:add_with_juice' },
          { content_type: 'text', title: 'استبدال العصير (+15 ج)', payload: 'SWEET:replace_juice' },
        ]
      );
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    // Handle oriental sweet option -> add item to cart
    if (session.step === 'SELECTING_SWEET' && session.pendingMealCode && session.pendingQuantity) {
      let sweet: OrientalSweetOption | null = null;
      if (command === 'SWEET:none' || /بدون\s*حلو|لا|none/i.test(lowerCmd)) {
        sweet = 'none';
      } else if (command === 'SWEET:add_with_juice' || /اضافة|إضافة|20|add_with_juice/i.test(lowerCmd)) {
        sweet = 'add_with_juice';
      } else if (command === 'SWEET:replace_juice' || /استبدال|15|replace_juice/i.test(lowerCmd)) {
        sweet = 'replace_juice';
      }

      if (!sweet) {
        const replySent = await dispatchReply('اختر أحد خيارات الحلوى الشرقي:', [
          { content_type: 'text', title: 'بدون حلوى شرقي', payload: 'SWEET:none' },
          { content_type: 'text', title: 'إضافة شرقي (+20 ج)', payload: 'SWEET:add_with_juice' },
          { content_type: 'text', title: 'استبدال العصير (+15 ج)', payload: 'SWEET:replace_juice' },
        ]);
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }

      addOrMergeCartItem(session, {
        mealCode: session.pendingMealCode,
        quantity: session.pendingQuantity,
        drinkOption: session.pendingDrinkOption || 'standard',
        orientalSweetOption: sweet,
      });
      session.pendingMealCode = undefined;
      session.pendingQuantity = undefined;
      session.pendingDrinkOption = undefined;
      session.editingCartIndex = undefined;
      session.step = 'CART_REVIEW';
      await messengerSessionStore.saveSessionAsync(session);

      const cartReply = buildCartReviewReply(
        session.items,
        meals,
        '✅ تمت إضافة الصنف إلى السلة.'
      );
      const replySent = await dispatchReply(
        cartReply.text,
        cartReply.quickReplies,
        true,
        cartReply.attachment
      );
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'ITEM_ADDED',
        totalDistributorPrice: cartReply.summary.totalDistributorPrice,
        replySent,
      };
    }

    // Gradual Customer & Delivery Data Collection (strictly no assumed defaults!)
    if (session.step === 'COLLECT_NAME') {
      if (rawText.length < 2) {
        const replySent = await dispatchReply('يرجى إدخال اسم العميل بشكل صحيح (حرفان على الأقل).');
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.customerName = rawText;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_PHONE') {
      const phone = parseEgyptianPhone(rawText);
      if (!phone) {
        const replySent = await dispatchReply(
          'رقم الهاتف غير صحيح. يرجى إدخال رقم موبايل مصري صحيح مكون من 11 رقم (مثال: 01000000001).'
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.customerPhone = phone;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_EVENT_NAME') {
      const evName = command.startsWith('EVENT:') ? command.slice(6).trim() : rawText;
      if (evName.length < 2) {
        const replySent = await dispatchReply('يرجى توضيح نوع المناسبة (مثال: مؤتمر، حفل، اجتماع).');
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.eventName = evName;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_EVENT_DATE') {
      const parsedDate = parseExplicitDate(rawText);
      if (!parsedDate) {
        const replySent = await dispatchReply(
          'تاريخ غير صالح. يرجى كتابة التاريخ صراحةً بصيغة YYYY-MM-DD أو DD/MM/YYYY (مثال: 2026-12-25).'
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.eventDate = parsedDate;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_DELIVERY_TIME') {
      const parsedTime = parseExplicitTime(rawText);
      if (!parsedTime) {
        const replySent = await dispatchReply(
          'يرجى تحديد ساعة التسليم بوضوح (مثال: 14:00 أو 2 ظهراً).'
        );
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.deliveryTime = parsedTime;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_GOVERNORATE') {
      const gov = command.startsWith('GOV:') ? command.slice(4).trim() : rawText;
      if (gov.length < 2) {
        const replySent = await dispatchReply('يرجى إدخال اسم المحافظة بشكل صحيح.');
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.deliveryGovernorate = gov;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_ADDRESS') {
      if (rawText.length < 5) {
        const replySent = await dispatchReply('يرجى إدخال عنوان التسليم التفصيلي (5 أحرف على الأقل).');
        return { handled: true, psid, step: session.step, action: 'VALIDATION_ERROR', replySent };
      }
      session.deliveryAddress = rawText;
      const next = promptNextMissingDetail(session);
      session.step = next.step;
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(next.text, next.quickReplies);
      return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
    }

    if (session.step === 'COLLECT_NOTES') {
      if (command === 'KEEP_NOTES') {
        session.notes = session.notes || '';
      } else {
        session.notes =
          command === 'SKIP_NOTES' || /^(لا يوجد|تخطي|لا|skip|none)$/i.test(command)
            ? ''
            : rawText;
      }

      const summary = calculateMessengerCartPricing(session.items, meals);
      if (!summary.meetsMinimumOrder || !hasRequiredDeliveryDetails(session)) {
        const next = promptNextMissingDetail(session);
        session.step = next.step;
        await messengerSessionStore.saveSessionAsync(session);
        const replySent = await dispatchReply(next.text, next.quickReplies);
        return { handled: true, psid, step: session.step, action: 'DATA_COLLECTED', replySent };
      }

      session.step = 'AWAITING_CONFIRMATION';
      await messengerSessionStore.saveSessionAsync(session);
      const replySent = await dispatchReply(formatFinalSummaryMessage(session, summary), [
        { content_type: 'text', title: 'تأكيد الحجز', payload: 'CONFIRM_BOOKING' },
        { content_type: 'text', title: 'تعديل السلة', payload: 'EDIT' },
        { content_type: 'text', title: 'تعديل البيانات', payload: 'EDIT_DETAILS' },
        { content_type: 'text', title: 'إلغاء الحجز', payload: 'CANCEL_BOOKING' },
      ]);
      return {
        handled: true,
        psid,
        step: session.step,
        action: 'SUMMARY_SHOWN',
        totalDistributorPrice: summary.totalDistributorPrice,
        replySent,
      };
    }

    // Fallback help prompt
    const fallbackWelcome = buildWelcomeCategoryReply(
      'لبدء الحجز اختر القسم المطلوب أو اضغط على الزر أدناه:'
    );
    const replySent = await dispatchReply(
      fallbackWelcome.text,
      [
        { content_type: 'text', title: 'بدء حجز جديد', payload: 'START_BOOKING' },
        ...fallbackWelcome.quickReplies,
      ],
      true,
      fallbackWelcome.attachment
    );
    return {
      handled: true,
      psid,
      step: session.step,
      action: 'GREETING',
      replySent,
    };
    })();
    if (lastDeliveryFailed) {
      flowResult.deliveryFailed = true;
    }
    if (eventClaimed && eventKey && flowResult.action === 'DB_ERROR') {
      await messengerSessionStore.releaseEventClaimAsync(psid, eventKey);
    }
    return flowResult;
  } catch (unexpectedErr) {
    if (eventClaimed && eventKey) {
      await messengerSessionStore.releaseEventClaimAsync(psid, eventKey);
    }
    throw unexpectedErr;
  } finally {
    await messengerSessionStore.releasePsidLockAsync(psidLock);
  }
  });
}
