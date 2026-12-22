import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db, buildFactoryWhatsAppMessage } from './db';
import { CELEBRE_CONFIG } from '../data/defaultMeals';
import { AdminUser } from '../types';
import {
  handleMetaWebhookVerification,
  handleMetaWebhookEvent,
  getMetaDiagnosticStatus,
  buildBookingWhatsAppMessage,
  notifyBookingViaMeta,
  isMetaAutomatedConfigured,
  sendAdminRecoveryOtpViaMeta,
  META_CONFIG,
} from './metaService';
import { messengerWebhookRouter } from './messengerWebhook';
import { generateMenuPdfHtml } from './menuPdfGenerator';
import { generateBookingPdfHtml } from './bookingPdfGenerator';
import { logServerError } from './safeLogger';
import { getPrismaClient, getSafeConnectionMetadata, formatDatabaseUrl, SUPABASE_ROOT_CA } from '../lib/prisma';
import { runSafeMigration } from '../../scripts/migrate-to-postgres';
import { ensureSchemaReady, checkTablesStatus, REQUIRED_TABLES, ensureRlsSecurity, getRlsStatusReport } from './schemaInit';
import {
  createAdminSession,
  validateAdminSession,
  revokeAdminSession,
  revokeAllUserSessions,
  INACTIVITY_TIMEOUT_MS,
  JWT_SECRET,
} from './authSession';
import pg from 'pg';

export const apiRouter = Router();

// Middleware for authentication with 15-minute inactivity timeout enforcement
interface AuthenticatedRequest extends Request {
  user?: AdminUser;
  sessionId?: string;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: () => void) {
  const result = validateAdminSession(req, res);
  if (!result.valid || !result.user) {
    res.status(401).json({
      error: result.error || 'غير مصرح: يلزم تسجيل الدخول',
      code: result.code || 'UNAUTHORIZED',
    });
    return;
  }

  req.user = result.user;
  req.sessionId = result.session?.sessionId;
  next();
}

function requireRole(allowedRoles: ('super_admin' | 'admin' | 'factory')[]) {
  return (req: AuthenticatedRequest, res: Response, next: () => void) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'ليس لديك صلاحية لتنفيذ هذا الإجراء' });
      return;
    }
    next();
  };
}

// -----------------------------------------------------------------------------
// PUBLIC ROUTES
// -----------------------------------------------------------------------------

// API Root Status
apiRouter.get('/', (_req, res) => {
  res.json({
    name: 'Celebre Catering API',
    status: 'healthy',
    version: '2.1.0',
    timestamp: new Date().toISOString(),
  });
});

// Health check endpoint (Live real-time active database ping with dual-engine diagnostics)
apiRouter.get('/health', async (_req, res) => {
  let isDbLive = false;
  let tablesReady = false;
  let latencyMs: number | undefined = undefined;
  let dbDiagnostic = 'resilient_storage';
  let dbDiagnosticReason: string | undefined = undefined;
  let existingTablesList: string[] = [];
  let schemaInitDetails: any = undefined;

  let pgEngineCheck: {
    tested: boolean;
    connected: boolean;
    phase: string;
    code?: string;
    message?: string;
    latencyMs?: number;
  } = { tested: false, connected: false, phase: 'idle' };

  if (process.env.DATABASE_URL) {
    const rawUrl = process.env.DATABASE_URL;
    const formattedUrl = formatDatabaseUrl(rawUrl);

    // 1. Independent node-postgres ping (Direct TLS/SSL handshake & credentials check)
    pgEngineCheck.tested = true;
    const pgStart = Date.now();
    const pgUrl = new URL(formattedUrl);
    pgUrl.searchParams.delete('sslmode'); // Prevents pg-connection-string from overwriting explicit ssl.ca configuration

    const pgClient = new pg.Client({
      connectionString: pgUrl.toString(),
      connectionTimeoutMillis: 7000,
      ssl: {
        rejectUnauthorized: true,
        ca: SUPABASE_ROOT_CA,
        servername: pgUrl.hostname,
      },
    });

    try {
      pgEngineCheck.phase = 'connecting';
      await pgClient.connect();
      pgEngineCheck.phase = 'query';
      await pgClient.query('SELECT 1');
      pgEngineCheck.phase = 'ready';
      pgEngineCheck.connected = true;
      pgEngineCheck.latencyMs = Date.now() - pgStart;
    } catch (pgErr: any) {
      pgEngineCheck.code = pgErr?.code || pgErr?.name || 'ERR_CONNECT';
      const cleanPgMsg = String(pgErr?.message || '')
        .replace(/postgresql:\/\/[^@]+@/, 'postgresql://***:***@')
        .replace(/postgres:[^@]+@/, 'postgres:***@');
      pgEngineCheck.message = cleanPgMsg.slice(0, 160);
    } finally {
      try {
        await pgClient.end();
      } catch {}
    }

    // 2. Prisma ORM check
    const start = Date.now();
    try {
      const client = getPrismaClient();
      if (client) {
        await client.$queryRaw`SELECT 1`;
        isDbLive = true;
        latencyMs = Date.now() - start;

        // Check and safely ensure all required tables exist non-destructively
        const schemaInitResult = await ensureSchemaReady(client);
        tablesReady = schemaInitResult.success;
        existingTablesList = schemaInitResult.tablesFound;
        schemaInitDetails = {
          created: schemaInitResult.created,
          errors: schemaInitResult.errors,
        };
        dbDiagnostic = 'postgresql';
      }
    } catch (err: any) {
      logServerError(err, 'HealthCheck.DB');
      dbDiagnostic = 'postgresql_error';

      // Parse multi-line error cleanly without being fooled by initial newlines or wrapper headers
      const rawLines = String(err?.message || '')
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length > 0 && !l.startsWith('Invalid `'));
      
      const firstRealLine = rawLines[0] || String(err?.name || 'PrismaConnectionError');
      const cleanMsg = firstRealLine
        .replace(/postgresql:\/\/[^@]+@/, 'postgresql://***:***@')
        .replace(/postgres:[^@]+@/, 'postgres:***@');

      dbDiagnosticReason = cleanMsg.slice(0, 180);
    }
  }

  res.json({
    status: 'ok',
    database: dbDiagnostic,
    connected: isDbLive,
    tablesReady,
    latencyMs,
    tables: {
      ready: tablesReady,
      count: existingTablesList.length,
      required: REQUIRED_TABLES.length,
      existing: existingTablesList,
      created: schemaInitDetails?.created || [],
      errors: schemaInitDetails?.errors || [],
    },
    diagnostic: dbDiagnosticReason || (isDbLive ? 'ready' : (process.env.DATABASE_URL ? 'connection_failed' : 'no_database_url')),
    pgTest: pgEngineCheck.tested ? pgEngineCheck : undefined,
    connection: getSafeConnectionMetadata(),
    timestamp: new Date().toISOString(),
  });
});

// Public app configuration & contact info
apiRouter.get('/config', (req, res) => {
  res.json({
    ...CELEBRE_CONFIG,
    currentYear: 2026,
    version: '2.1.0',
    meta: {
      supabaseReady: true,
      databaseType: db.isPostgres() ? 'PostgreSQL' : 'Resilient File/Memory DB',
      customDomain: 'https://celebre-eg.com',
      metaWebhookEndpoint: '/api/webhooks/meta',
      messengerLink: 'https://m.me/celebre.catering',
      whatsappNumber: CELEBRE_CONFIG.whatsappNumber,
    }
  });
});

// Official Central Menu PDF / HTML Generator Endpoint
apiRouter.get('/menu/pdf', async (req, res) => {
  try {
    const { download, print } = req.query;
    const meals = await db.getMeals(false);
    const html = generateMenuPdfHtml(meals, print === 'true');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (download === 'true') {
      res.setHeader('Content-Disposition', 'attachment; filename="Celebre-Catering-Official-Menu.html"');
    }
    res.send(html);
  } catch (err: any) {
    console.error('Error rendering menu PDF HTML:', err);
    res.status(500).json({ error: 'تعذر توليد قائمة المنيو الرسمية' });
  }
});

// Meta Webhook Verification (GET /api/webhooks/meta) - Standard Meta Graph API handshake
apiRouter.get('/webhooks/meta', (req, res) => {
  handleMetaWebhookVerification(req, res);
});

// Meta Webhook Event Ingestion (POST /api/webhooks/meta) - Messenger & WhatsApp Cloud
apiRouter.post('/webhooks/meta', (req, res) => {
  handleMetaWebhookEvent(req, res);
});

// Independent Facebook Messenger Webhook (Phase 1: GET Verification + Signed POST Receipt Only)
apiRouter.use('/messenger/webhook', messengerWebhookRouter);

// Transparent Meta Integration Diagnostic Status
apiRouter.get('/meta/status', (req, res) => {
  res.json(getMetaDiagnosticStatus());
});

// Public meals list (Strictly excludes factoryPrice)
apiRouter.get('/meals', async (req, res) => {
  try {
    const meals = await db.getMeals(false);
    // Strictly active meals sorted Sale-01 through Sale-20 numerically
    const sorted = [...meals]
      .filter((m) => m.isActive !== false)
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(sorted);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'خطأ في جلب قائمة الوجبات' });
  }
});

// Public booking submission with server-authoritative calculation
apiRouter.post('/bookings', async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      customerWhatsapp,
      preferredContact,
      eventName,
      eventDate,
      deliveryTime,
      deliveryGovernorate,
      deliveryAddress,
      notes,
      items,
    } = req.body || {};

    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    // Validation
    if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
      res.status(400).json({ success: false, error: 'يرجى إدخال اسم العميل بشكل صحيح' });
      return;
    }

    if (!customerPhone || typeof customerPhone !== 'string' || customerPhone.trim().length < 10) {
      res.status(400).json({ success: false, error: 'يرجى إدخال رقم هاتف صحيح (11 رقم)' });
      return;
    }

    if (!eventName || !eventDate || !deliveryTime || !deliveryGovernorate || !deliveryAddress) {
      res.status(400).json({ success: false, error: 'يرجى استكمال جميع بيانات المناسبة ومكان وموعد التسليم' });
      return;
    }

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, error: 'يجب اختيار وجبة واحدة على الأقل لإتمام الحجز' });
      return;
    }

    // Minimum Order Rule: 50 meals total
    const totalMealsRequested = items.reduce((sum: number, it: any) => sum + Math.max(1, Math.floor(Number(it.quantity) || 0)), 0);
    if (totalMealsRequested < 50) {
      res.status(400).json({
        success: false,
        error: `الحد الأدنى للطلب 50 وجبة. إجمالي عدد الوجبات المحددة حالياً (${totalMealsRequested} وجبة) أقل من الحد الأدنى. يرجى زيادة الكمية إلى 50 وجبة على الأقل لإتمام الحجز.`
      });
      return;
    }

    // STEP 1: Persist safely in PostgreSQL / database FIRST (100% authoritative)
    const booking = await db.createBooking({
      customerName,
      customerPhone,
      customerWhatsapp,
      preferredContact: preferredContact === 'phone' ? 'phone' : 'whatsapp',
      eventName,
      eventDate,
      deliveryTime,
      deliveryGovernorate,
      deliveryAddress,
      notes,
      source: 'الموقع الإلكتروني',
      items,
    });

    // STEP 2: Build formatted WhatsApp message and direct link
    let whatsappUrl = '';
    let messageText = '';
    try {
      const wa = buildBookingWhatsAppMessage(booking);
      whatsappUrl = wa.directUrl;
      messageText = wa.messageText;
    } catch (waErr: any) {
      console.warn('[WhatsApp Build Warning]:', waErr?.message || waErr);
    }
    const messengerUrl = 'https://m.me/celebre.catering';

    // STEP 3: Safe, non-blocking Meta automated notification attempt
    let metaDispatchResult: {
      attempted: boolean;
      delivered: boolean;
      channel: 'DIRECT_LINK_FALLBACK' | 'META_GRAPH_API';
      note: string;
    } = {
      attempted: false,
      delivered: false,
      channel: 'DIRECT_LINK_FALLBACK',
      note: 'الحجز مسجل في قاعدة البيانات ومحمي من أي انقطاع خارجي.',
    };

    try {
      metaDispatchResult = await notifyBookingViaMeta(booking);
    } catch (metaErr: any) {
      console.warn('[Meta Dispatch Non-blocking Warning]:', metaErr?.message || metaErr);
    }

    // Return sanitized booking info (stripping factory price and profit margin)
    const { totalFactoryPrice, profitMargin, ...clientBooking } = booking;
    res.status(201).json({
      success: true,
      booking: clientBooking,
      whatsappUrl,
      whatsappMessage: messageText,
      messengerUrl,
      metaStatus: metaDispatchResult,
      persistenceConfirmed: true,
    });
  } catch (err: any) {
    const sanitized = logServerError(err, 'POST /api/bookings');
    res.status(500).json({ 
      success: false, 
      error: sanitized.errorMessage || 'حدث خطأ في الخادم أثناء حفظ بيانات الحجز. يرجى المحاولة مرة أخرى.',
      code: sanitized.errorCode,
    });
  }
});

// Public tracking endpoint (by booking code and optional security PIN or phone)
apiRouter.get('/bookings/track', async (req, res) => {
  try {
    const { code, verify } = req.query;
    if (!code || typeof code !== 'string' || !code.trim()) {
      res.status(400).json({ error: 'يرجى تقديم رقم الحجز' });
      return;
    }

    const booking = await db.trackBooking(String(code), typeof verify === 'string' ? verify : undefined);
    if (!booking) {
      res.status(404).json({ error: 'لم يتم العثور على حجز يطابق هذا الرقم، يرجى التأكد من كتابة رقم الحجز أو رمز التحقق بشكل صحيح.' });
      return;
    }

    const publicBooking = {
      id: booking.id,
      bookingCode: booking.bookingCode,
      securityCode: booking.securityCode,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      customerWhatsapp: booking.customerWhatsapp,
      preferredContact: booking.preferredContact,
      eventName: booking.eventName,
      eventDate: booking.eventDate,
      deliveryTime: booking.deliveryTime,
      deliveryGovernorate: booking.deliveryGovernorate,
      deliveryAddress: booking.deliveryAddress,
      notes: booking.notes || '',
      totalMealsCount: booking.totalMealsCount,
      totalDistributorPrice: booking.totalDistributorPrice,
      paidAmount: booking.paidAmount,
      remainingAmount: booking.remainingAmount,
      status: booking.status,
      statusNotes: booking.statusNotes || '',
      version: booking.version,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      items: (booking.items || []).map((it) => ({
        mealId: it.mealId,
        mealCode: it.mealCode,
        mealName: it.mealName,
        category: it.category,
        ingredients: it.ingredients,
        quantity: it.quantity,
        drinkOption: it.drinkOption,
        orientalSweetOption: it.orientalSweetOption || 'none',
        ...(it.orientalSweetLabel ? { orientalSweetLabel: it.orientalSweetLabel } : {}),
        baseDistributorPrice: it.baseDistributorPrice,
        unitDistributorPrice: it.unitDistributorPrice,
        totalDistributorPrice: it.totalDistributorPrice,
      })),
      payments: (booking.payments || []).map((p) => ({
        id: p.id,
        bookingId: p.bookingId,
        amount: p.amount,
        method: p.method,
        date: p.date,
        createdAt: p.createdAt,
      })),
    };

    res.json({ success: true, booking: publicBooking });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'خطأ أثناء الاستعلام عن الحجز' });
  }
});

// Official Client Booking Confirmation PDF / HTML Generator Endpoint
// Available ONLY when booking is CONFIRMED (or beyond) AND deposit is recorded (paidAmount > 0)
apiRouter.get('/bookings/:id/pdf', async (req, res) => {
  try {
    const { id } = req.params;
    const { download, print, verify } = req.query;

    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: 'الحجز غير موجود' });
      return;
    }

    // Optional client verification guard if requested
    if (verify && typeof verify === 'string') {
      const allowed = await db.trackBooking(booking.bookingCode, verify);
      if (!allowed) {
        res.status(403).json({ error: 'رمز التحقق غير متطابق' });
        return;
      }
    }

    const eligibleStatuses = ['CONFIRMED', 'IN_PRODUCTION', 'READY_FOR_DELIVERY', 'DELIVERED', 'COMPLETED'];
    if (!eligibleStatuses.includes(booking.status)) {
      res.status(400).json({
        error: `لا يمكن إصدار إيصال تأكيد الحجز الرسمي لأن الحجز حالياً في حالة (${booking.status}). يشترط تأكيد واعتماد الحجز أولاً.`,
        code: 'BOOKING_NOT_CONFIRMED'
      });
      return;
    }

    const verifiedDeposit = Number(booking.paidAmount) || 0;
    if (verifiedDeposit <= 0) {
      res.status(400).json({
        error: 'لا يمكن إصدار إيصال تأكيد الحجز الرسمي إلا بعد تسجيل دفعة العربون المالية (المبلغ المسدد أكبر من صفر).',
        code: 'DEPOSIT_NOT_RECORDED'
      });
      return;
    }

    const html = generateBookingPdfHtml(booking, print === 'true');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="Celebre-Confirmation-${booking.bookingCode}.html"`);
    }
    res.send(html);
  } catch (err: any) {
    console.error('Error generating client booking PDF:', err);
    res.status(500).json({ error: err.message || 'تعذر إصدار إيصال تأكيد الحجز' });
  }
});

// -----------------------------------------------------------------------------
// ADMIN & FACTORY AUTHENTICATION
// -----------------------------------------------------------------------------

apiRouter.post('/admin/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور' });
      return;
    }

    const user = await db.verifyAdmin(username, password);
    if (!user) {
      res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
      return;
    }

    // Create server-authoritative session with 15-minute inactivity tracking & secure cookie
    const { token, sessionId, session } = createAdminSession(user, res);

    res.json({
      success: true,
      token,
      sessionId,
      user,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'خطأ أثناء تسجيل الدخول' });
  }
});

apiRouter.post('/admin/auth/logout', (req, res) => {
  let sessionId = (req as any).sessionId;

  // Also extract from token if available
  const authHeader = req.headers.authorization;
  let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
  if (!token && req.cookies && req.cookies.celebre_admin_session) {
    token = req.cookies.celebre_admin_session;
  }

  if (token) {
    try {
      const decoded = jwt.decode(token) as any;
      if (decoded && decoded.sessionId) {
        sessionId = decoded.sessionId;
      }
    } catch {}
  }

  if (sessionId) {
    revokeAdminSession(sessionId, res);
  } else if (res && typeof res.clearCookie === 'function') {
    res.clearCookie('celebre_admin_session', { path: '/' });
  }

  res.json({
    success: true,
    message: 'تم تسجيل الخروج بنجاح وإلغاء الجلسة على الخادم',
  });
});

apiRouter.post('/admin/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      res.status(400).json({ error: 'يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة وتأكيدها' });
      return;
    }

    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'كلمة المرور الجديدة غير متطابقة مع التأكيد' });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل' });
      return;
    }

    if (currentPassword === newPassword) {
      res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون مختلفة عن كلمة المرور الحالية' });
      return;
    }

    const username = req.user!.username;
    const verified = await db.verifyAdmin(username, currentPassword);
    if (!verified) {
      res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
      return;
    }

    const salt = bcrypt.genSaltSync(10);
    const newPasswordHash = bcrypt.hashSync(newPassword, salt);

    await db.updateAdminPassword(username, newPasswordHash, req.user!.name || req.user!.username);

    // Revoke all active sessions for this user on the server to enforce immediate re-login
    revokeAllUserSessions(req.user!.id, res);

    res.json({
      success: true,
      message: 'تم تحديث كلمة المرور بنجاح. تم إلغاء جميع الجلسات القديمة على الخادم، يرجى تسجيل الدخول مجدداً بكلمة المرور الجديدة.',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'حدث خطأ أثناء تغيير كلمة المرور' });
  }
});

apiRouter.get('/admin/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

// Rate limiter and replay protection state for password recovery
const recoveryRateBuckets = new Map<string, { count: number; resetAt: number }>();
const usedRecoveryTokens = new Set<string>();
const recoveryOtpAttempts = new Map<string, number>();

function checkRecoveryRateLimit(key: string, maxRequests: number, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const bucket = recoveryRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    recoveryRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function timingSafeHashEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// Public capability check for recovery UI (returns booleans only, never exposes secrets)
apiRouter.get('/admin/auth/recovery-options', (_req, res) => {
  const configuredKey = (process.env.ADMIN_RECOVERY_KEY || '').trim();
  res.json({
    recoveryKeyConfigured: configuredKey.length >= 8,
    metaWhatsAppConfigured: isMetaAutomatedConfigured(),
  });
});

// Step 1 of Server OTP recovery: Issue a time-limited one-time code to server logs / admin WhatsApp
apiRouter.post('/admin/auth/request-reset', async (req, res) => {
  try {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    if (!rawUsername || rawUsername.length > 120) {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني أولاً' });
      return;
    }

    const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    if (!checkRecoveryRateLimit(`req:${clientIp}:${rawUsername.toLowerCase()}`, 5, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'تم تجاوز الحد الأقصى لطلبات الاسترداد. يرجى المحاولة بعد 15 دقيقة.' });
      return;
    }

    const user = await db.findAdminUser(rawUsername);
    const jti = crypto.randomUUID();
    const otp = crypto.randomBytes(5).toString('hex').toUpperCase(); // 10-char high-entropy one-time code
    const otpHmac = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${otp}:${jti}`)
      .digest('hex');

    let deliveredViaWhatsApp = false;
    if (user) {
      // Log exclusively to server console (never returned in HTTP response)
      console.info(
        `[ADMIN_PASSWORD_RESET] Username: ${user.username} | One-Time Recovery Code: ${otp} | Valid for 10 minutes (jti=${jti})`
      );

      deliveredViaWhatsApp = await sendAdminRecoveryOtpViaMeta(user.username, otp);

      await db.addAuditLog({
        bookingId: '',
        bookingCode: 'ADMIN_AUTH',
        action: 'طلب استرداد كلمة مرور الإداري',
        performedBy: user.username,
        details: `تم إصدار رمز تحقق مؤقت لاسترداد كلمة مرور الحساب (${user.username})${deliveredViaWhatsApp ? ' وإرساله عبر WhatsApp API' : ' في سجل الخادم الآمن'}.`,
      });
    }

    // Always issue a signed challengeToken (even for unknown users) to prevent user enumeration
    const challengeToken = jwt.sign(
      {
        purpose: 'admin_password_reset',
        username: user ? user.username : rawUsername,
        jti,
        otpHmac,
      },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    res.json({
      success: true,
      challengeToken,
      expiresInSeconds: 600,
      deliveredViaWhatsApp,
      message:
        'إذا كان الحساب مسجلاً، فقد تم إصدار رمز استرداد صالح لمدة 10 دقائق في سجل الخادم الآمن (Server Logs)' +
        (isMetaAutomatedConfigured() ? ' وإرساله إلى واتساب الإدارة.' : '.'),
    });
  } catch (err: any) {
    logServerError(err, 'admin.auth.requestReset');
    res.status(500).json({ error: 'تعذر معالجة طلب استرداد كلمة المرور' });
  }
});

// Step 2: Verify recovery credential (ADMIN_RECOVERY_KEY or One-Time Server OTP) and reset password
apiRouter.post('/admin/auth/reset-password', async (req, res) => {
  try {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const method = req.body?.method === 'recovery_key' ? 'recovery_key' : 'server_otp';
    const recoveryCode = typeof req.body?.recoveryCode === 'string' ? req.body.recoveryCode.trim() : '';
    const challengeToken = typeof req.body?.challengeToken === 'string' ? req.body.challengeToken.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!rawUsername || !recoveryCode || !newPassword || !confirmPassword) {
      res.status(400).json({ error: 'يرجى استكمال جميع الحقول المطلوبة' });
      return;
    }

    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'كلمة المرور الجديدة غير متطابقة مع التأكيد' });
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور الجديدة من 8 إلى 128 حرفاً' });
      return;
    }

    const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    if (!checkRecoveryRateLimit(`reset:${clientIp}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'تم تجاوز عدد محاولات إعادة التعيين المسموح بها. يرجى الانتظار 15 دقيقة.' });
      return;
    }

    if (method === 'recovery_key') {
      const configuredKey = (process.env.ADMIN_RECOVERY_KEY || '').trim();
      if (configuredKey.length < 8) {
        res.status(400).json({
          error: 'مفتاح الاسترداد السري (ADMIN_RECOVERY_KEY) غير مضبوط على الخادم. استخدم خيار رمز التحقق المؤقت من سجل الخادم.',
        });
        return;
      }

      if (!timingSafeHashEqual(recoveryCode, configuredKey)) {
        res.status(401).json({ error: 'مفتاح الاسترداد السري غير صحيح' });
        return;
      }
    } else {
      if (!challengeToken) {
        res.status(400).json({ error: 'يرجى طلب رمز الاسترداد المؤقت أولاً قبل إعادة التعيين' });
        return;
      }

      let decoded: any;
      try {
        decoded = jwt.verify(challengeToken, JWT_SECRET);
      } catch {
        res.status(401).json({ error: 'انتهت صلاحية رمز الاسترداد أو أنه غير صالح، يرجى طلب رمز جديد' });
        return;
      }

      if (!decoded || decoded.purpose !== 'admin_password_reset' || !decoded.jti || !decoded.otpHmac) {
        res.status(401).json({ error: 'طلب استرداد غير صالح' });
        return;
      }

      if (usedRecoveryTokens.has(decoded.jti)) {
        res.status(401).json({ error: 'تم استخدام رمز الاسترداد هذا مسبقاً أو تم إبطاله، يرجى طلب رمز جديد' });
        return;
      }

      const attempts = recoveryOtpAttempts.get(decoded.jti) || 0;
      if (attempts >= 5) {
        usedRecoveryTokens.add(decoded.jti);
        res.status(429).json({ error: 'تم استنفاد محاولات إدخال الرمز، يرجى طلب رمز استرداد جديد' });
        return;
      }

      const expectedHmac = crypto
        .createHmac('sha256', JWT_SECRET)
        .update(`${recoveryCode.toUpperCase()}:${decoded.jti}`)
        .digest('hex');

      if (!timingSafeHashEqual(expectedHmac, String(decoded.otpHmac))) {
        recoveryOtpAttempts.set(decoded.jti, attempts + 1);
        res.status(401).json({ error: 'رمز الاسترداد المؤقت غير صحيح' });
        return;
      }

      // Check username matches the challenged account
      const userCheck = await db.findAdminUser(rawUsername);
      if (!userCheck || userCheck.username.toLowerCase() !== String(decoded.username).toLowerCase()) {
        res.status(401).json({ error: 'بيانات الحساب لا تطابق طلب الاسترداد' });
        return;
      }

      usedRecoveryTokens.add(decoded.jti);
    }

    const user = await db.findAdminUser(rawUsername);
    if (!user) {
      res.status(404).json({ error: 'تعذر العثور على حساب الإدارة المطلوب' });
      return;
    }

    const salt = bcrypt.genSaltSync(10);
    const newPasswordHash = bcrypt.hashSync(newPassword, salt);

    const updated = await db.updateAdminPassword(
      user.username,
      newPasswordHash,
      `استرداد كلمة المرور (${method === 'recovery_key' ? 'مفتاح الاسترداد' : 'رمز التحقق المؤقت'})`
    );

    if (!updated) {
      res.status(500).json({ error: 'تعذر تحديث كلمة المرور في قاعدة البيانات' });
      return;
    }

    // Revoke all active sessions for this user immediately
    revokeAllUserSessions(user.id, res);

    res.json({
      success: true,
      username: user.username,
      message: 'تم إعادة تعيين كلمة المرور بنجاح وإلغاء جميع الجلسات السابقة. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
    });
  } catch (err: any) {
    logServerError(err, 'admin.auth.resetPassword');
    res.status(500).json({ error: err.message || 'حدث خطأ أثناء إعادة تعيين كلمة المرور' });
  }
});

// -----------------------------------------------------------------------------
// PROTECTED ADMIN APIS
// -----------------------------------------------------------------------------

// Admin meals list (includes secret factory prices)
apiRouter.get('/admin/meals', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    // If role is factory, hide profit / distributor prices or show required data
    const isSuperOrAdmin = req.user?.role === 'super_admin' || req.user?.role === 'admin';
    const includeArchived = req.query.includeArchived === 'true';
    const meals = await db.getMeals(isSuperOrAdmin);
    const filtered = includeArchived ? meals : meals.filter((m) => m.isActive !== false);
    const sorted = [...filtered].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    res.json(sorted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update meal in central menu
apiRouter.put('/admin/meals/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { distributorPrice, factoryPrice, ingredients, name, isActive } = req.body;

    const updated = await db.updateMeal(id, {
      distributorPrice: distributorPrice !== undefined ? Number(distributorPrice) : undefined,
      factoryPrice: factoryPrice !== undefined ? Number(factoryPrice) : undefined,
      ingredients,
      name,
      isActive,
    }, req.user?.name || 'الإدارة');

    if (!updated) {
      res.status(404).json({ error: 'الوجبة غير موجودة' });
      return;
    }

    res.json({ success: true, meal: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List bookings with filters
apiRouter.get('/admin/bookings', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { status, search } = req.query;
    const bookings = await db.getBookings({
      status: status ? String(status) : undefined,
      search: search ? String(search) : undefined,
    });

    // If role is factory, strip out financial profit margins and distributor prices!
    if (req.user?.role === 'factory') {
      const sanitized = bookings.map(b => {
        const { totalDistributorPrice, profitMargin, paidAmount, remainingAmount, items, ...rest } = b;
        return {
          ...rest,
          items: items.map(it => {
            const { baseDistributorPrice, unitDistributorPrice, totalDistributorPrice: tdp, ...kitchenItem } = it;
            return kitchenItem;
          }),
        };
      });
      res.json(sanitized);
      return;
    }

    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single booking
apiRouter.get('/admin/bookings/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: 'الحجز غير موجود' });
      return;
    }

    if (req.user?.role === 'factory') {
      const { totalDistributorPrice, profitMargin, paidAmount, remainingAmount, items, ...rest } = booking;
      res.json({
        ...rest,
        items: items.map(it => {
          const { baseDistributorPrice, unitDistributorPrice, totalDistributorPrice: tdp, ...kitchenItem } = it;
          return kitchenItem;
        }),
      });
      return;
    }

    res.json(booking);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Client Confirmation PDF Endpoint
apiRouter.get('/admin/bookings/:id/pdf', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { download, print } = req.query;

    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: 'الحجز غير موجود' });
      return;
    }

    const eligibleStatuses = ['CONFIRMED', 'IN_PRODUCTION', 'READY_FOR_DELIVERY', 'DELIVERED', 'COMPLETED'];
    if (!eligibleStatuses.includes(booking.status)) {
      res.status(400).json({
        error: `لا يمكن إصدار إيصال تأكيد الحجز الرسمي لأن الحجز حالياً في حالة (${booking.status}). يشترط تأكيد واعتماد الحجز أولاً.`,
        code: 'BOOKING_NOT_CONFIRMED'
      });
      return;
    }

    const verifiedDeposit = Number(booking.paidAmount) || 0;
    if (verifiedDeposit <= 0) {
      res.status(400).json({
        error: 'لا يمكن إصدار إيصال تأكيد الحجز الرسمي إلا بعد تسجيل دفعة العربون المالية (المبلغ المسدد أكبر من صفر).',
        code: 'DEPOSIT_NOT_RECORDED'
      });
      return;
    }

    const html = generateBookingPdfHtml(booking, print === 'true');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="Celebre-Client-Confirmation-${booking.bookingCode}.html"`);
    }
    res.send(html);
  } catch (err: any) {
    console.error('Error generating admin client booking PDF:', err);
    res.status(500).json({ error: err.message || 'تعذر إصدار إيصال تأكيد الحجز' });
  }
});

// Update booking details / status
apiRouter.patch('/admin/bookings/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status, statusNotes, ...otherUpdates } = req.body;

    let updated = null;
    if (status) {
      updated = await db.updateBookingStatus(id, status, req.user?.name || req.user?.username || 'الإدارة', statusNotes);
    }
    if (Object.keys(otherUpdates).length > 0) {
      updated = await db.updateBooking(id, otherUpdates, req.user?.name || req.user?.username || 'الإدارة');
    }

    if (!updated) {
      res.status(404).json({ error: 'الحجز غير موجود' });
      return;
    }

    res.json({ success: true, booking: updated });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Dedicated Booking Status Change Endpoint with Audit Logging
apiRouter.post('/admin/bookings/:id/status', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status, statusNotes } = req.body;

    if (!status) {
      res.status(400).json({ error: 'يرجى تحديد حالة الحجز الجديدة' });
      return;
    }

    const updated = await db.updateBookingStatus(
      id,
      status,
      req.user?.name || req.user?.username || 'الإدارة',
      statusNotes
    );

    res.json({ success: true, booking: updated });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Record Payment with Strict Validations and Auto-Calculated Balances
apiRouter.post('/admin/bookings/:id/payments', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { amount, method, date, notes, receiptNumber, allowOverpayment, bookingId, bookingCode } = req.body || {};

    const targetId = (id || bookingId || bookingCode || '').trim();
    if (!targetId || targetId === 'undefined' || targetId === 'null') {
      res.status(400).json({ error: 'يرجى تقديم معرّف أو كود الحجز لتسجيل الدفعة' });
      return;
    }

    if (!amount || Number(amount) <= 0) {
      res.status(400).json({ error: 'قيمة الدفعة يجب أن تكون أكبر من الصفر' });
      return;
    }

    const result = await db.addPayment({
      bookingId: bookingId || targetId,
      bookingCode: bookingCode || (targetId.startsWith('CLB-') ? targetId : undefined),
      amount: Number(amount),
      method: method || 'cash',
      date,
      notes,
      receiptNumber,
      allowOverpayment: Boolean(allowOverpayment),
    }, req.user?.name || req.user?.username || 'الإدارة');

    res.json({ success: true, payment: result.payment, booking: result.booking });
  } catch (err: any) {
    const sanitized = logServerError(err, 'POST /admin/bookings/:id/payments');
    res.status(400).json({ error: sanitized.errorMessage || err.message || 'حدث خطأ أثناء تسجيل الدفعة' });
  }
});

// Cancel / Reverse a Payment (Soft-cancel with audit trail, never hard deleted)
apiRouter.post('/admin/payments/:id/cancel', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      res.status(400).json({ error: 'يرجى تقديم سبب إلغاء أو عكس الدفعة المالية لتوثيقها في سجل التدقيق' });
      return;
    }

    const result = await db.cancelPayment(
      id,
      reason.trim(),
      req.user?.name || req.user?.username || 'الإدارة'
    );

    res.json({ success: true, payment: result.payment, booking: result.booking });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Factory Order Preview (Review modal before issuing order to factory)
apiRouter.get('/admin/bookings/:id/factory-preview', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const preview = await db.getFactoryOrderPreview(id);
    res.json({ success: true, preview });
  } catch (err: any) {
    res.status(404).json({ error: err.message || 'فشل استرجاع معاينة أمر المصنع' });
  }
});

// Create Factory Order (strictly authoritative server prices with duplicate warning & versioning)
apiRouter.post('/admin/bookings/:id/factory-order', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { forceNewVersion } = req.body || {};
    const factoryOrder = await db.createFactoryOrder(id, req.user?.name || 'الإدارة', { forceNewVersion });
    res.json({ success: true, factoryOrder });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Admin Review & Edit of Booking (re-calculates authoritative prices from DB & logs audit)
apiRouter.put('/admin/bookings/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await db.updateBookingByAdmin(id, req.body, req.user?.name || req.user?.username || 'الإدارة');
    res.json({ success: true, booking: updated });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Explicit Admin Confirmation Endpoint: Transitions INITIAL/PENDING to CONFIRMED with audit logging
apiRouter.post('/admin/bookings/:id/confirm', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const confirmed = await db.confirmBooking(id, req.user?.name || req.user?.username || 'الإدارة');
    res.json({ success: true, booking: confirmed });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'فشل تأكيد الحجز' });
  }
});

// Generate Factory WhatsApp Message & Dispatch Package
apiRouter.post('/admin/bookings/:id/factory-order/whatsapp', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { factoryPhone, forceNewVersion, kitchenInstructions } = req.body || {};
    const booking = await db.getBookingById(id);
    if (!booking) {
      res.status(404).json({ error: 'الحجز غير موجود' });
      return;
    }

    if (booking.totalMealsCount < 50) {
      res.status(400).json({
        error: `لا يمكن تجهيز طلب المصنع لحجز يقل إجمالي وجباته عن 50 وجبة (العدد الحالي: ${booking.totalMealsCount} وجبة). يرجى مراجعة وتعديل كميات الحجز إلى 50 وجبة فأكثر أولاً.`
      });
      return;
    }

    let factoryOrder = booking.factoryOrders && booking.factoryOrders.length > 0
      ? booking.factoryOrders[booking.factoryOrders.length - 1]
      : null;

    if (!factoryOrder || forceNewVersion) {
      factoryOrder = await db.createFactoryOrder(id, req.user?.name || 'الإدارة', { forceNewVersion: Boolean(forceNewVersion) });
    }

    if (kitchenInstructions) {
      factoryOrder.packagingNotes = `${factoryOrder.packagingNotes || ''} - تعليمات المطبخ: ${kitchenInstructions}`.trim();
    }

    const phoneToUse = factoryPhone || CELEBRE_CONFIG.whatsappNumber;
    const { messageText, whatsappUrl } = buildFactoryWhatsAppMessage(factoryOrder, booking, phoneToUse);

    res.json({
      success: true,
      factoryOrder,
      messageText,
      whatsappUrl,
      factoryPhone: phoneToUse,
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Confirm Factory Order Sent Manually
apiRouter.post('/admin/factory-orders/:id/confirm-sent', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const order = await db.confirmFactoryOrderSent(id, req.user?.name || 'الإدارة');
    res.json({ success: true, factoryOrder: order });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Edit Test Booking Only (Strictly rejects non-test bookings)
apiRouter.put('/admin/bookings/:id/test-edit', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const updated = await db.updateTestBooking(id, req.body, req.user?.name || 'الإدارة');
    res.json({ success: true, booking: updated });
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

// Delete Test Booking Only (Strictly rejects non-test bookings, requires explicit confirmation)
apiRouter.delete('/admin/bookings/:id/test-delete', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const result = await db.deleteTestBooking(id, req.user?.name || 'الإدارة');
    res.json({ success: true, message: `تم حذف الحجز التجريبي ${result.bookingCode} بنجاح` });
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

// Delete Cancelled Booking (Strictly allowed ONLY for CANCELLED status with zero active payments)
apiRouter.delete('/admin/bookings/:id/cancelled', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const result = await db.deleteCancelledBooking(id, req.user?.name || req.user?.username || 'الإدارة');
    res.json({ success: true, message: result.message, bookingCode: result.bookingCode });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Bulk Delete Cancelled Bookings (Strictly validates each booking for CANCELLED status and zero payments)
apiRouter.post('/admin/bookings/bulk-delete-cancelled', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingIds } = req.body || {};
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      res.status(400).json({ error: 'يرجى تحديد قائمة معرّفات الحجوزات الملغاة المطلوب حذفها' });
      return;
    }

    const result = await db.deleteBatchCancelledBookings(bookingIds, req.user?.name || req.user?.username || 'الإدارة');
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Database Inventory & Pre-Deletion Scan (Classifies real, test, demo, and cancelled bookings)
apiRouter.get('/admin/database/inventory', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const inventory = await db.getDatabaseInventory();
    res.json(inventory);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'فشل فحص قاعدة البيانات' });
  }
});

// Permanent Cascade Cleanup of Selected Test & Demo Bookings
apiRouter.post('/admin/test-bookings/clean', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { bookingIds } = req.body || {};
    if (!Array.isArray(bookingIds) || bookingIds.length === 0) {
      res.status(400).json({ error: 'يرجى تحديد قائمة معرفات الحجوزات التجريبية المطلوب حذفها نهائياً' });
      return;
    }

    const result = await db.deleteBookingsPermanently(bookingIds, req.user?.name || req.user?.username || 'الإدارة');
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Generic Permanent Delete of Any Booking (Initial, Confirmed, In Production, Delivered, Cancelled)
apiRouter.delete('/admin/bookings/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    const performer = req.user?.name || req.user?.username || 'الإدارة';
    const auditPerformer = reason ? `${performer} (السبب: ${reason.trim()})` : performer;

    const result = await db.deleteBookingsPermanently([id], auditPerformer);
    if (result.skipped.length > 0 && result.deletedCount === 0) {
      res.status(400).json({ error: result.skipped[0].reason });
      return;
    }
    res.json({ success: true, message: `تم حذف الحجز وأرشفة سجلاته بنجاح`, deletedCodes: result.deletedCodes });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Single Permanent Delete of a Test Booking (backward compatibility)
apiRouter.delete('/admin/bookings/:id/force-test', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const result = await db.deleteBookingsPermanently([id], req.user?.name || req.user?.username || 'الإدارة');
    if (result.skipped.length > 0 && result.deletedCount === 0) {
      res.status(400).json({ error: result.skipped[0].reason });
      return;
    }
    res.json({ success: true, message: `تم حذف الحجز بنجاح`, deletedCodes: result.deletedCodes });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// List Factory Orders
apiRouter.get('/admin/factory-orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const orders = await db.getFactoryOrders();

    if (req.user?.role === 'factory') {
      // Redact financial costs for kitchen staff - only show checklist and quantities
      const sanitized = orders.map(fo => {
        const { factoryCostTotal, ...safeOrder } = fo;
        return {
          ...safeOrder,
          items: safeOrder.items.map(it => {
            const { unitFactoryPrice, totalFactoryPrice, ...kitchenItem } = it;
            return kitchenItem;
          }),
        };
      });
      res.json(sanitized);
      return;
    }

    res.json(orders);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update / Revise Factory Order (recalculates authoritative factory prices, increments version, manages factory payments atomically, handles OVERPAID balance)
apiRouter.put('/admin/factory-orders/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const body = req.body || {};

    if (body.paymentChanges !== undefined && (typeof body.paymentChanges !== 'object' || body.paymentChanges === null)) {
      res.status(400).json({ error: 'صيغة تعديلات الدفعات (paymentChanges) غير صالحة' });
      return;
    }

    const updated = await db.updateFactoryOrder(id, body, req.user?.name || req.user?.username || 'الإدارة');
    res.json({ success: true, factoryOrder: updated });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Update Factory Order Status
apiRouter.patch('/admin/factory-orders/:id/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updated = await db.updateFactoryOrderStatus(id, status, req.user?.name || 'المصنع');
    if (!updated) {
      res.status(404).json({ error: 'أمر المصنع غير موجود' });
      return;
    }

    res.json({ success: true, factoryOrder: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Single Factory Order Details
apiRouter.get('/admin/factory-orders/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const order = await db.getFactoryOrderById(id);
    if (!order) {
      res.status(404).json({ error: 'أمر المصنع غير موجود' });
      return;
    }

    if (req.user?.role === 'factory') {
      const { factoryCostTotal, paidToFactoryAmount, remainingToFactoryAmount, paymentStatus, ...safeOrder } = order;
      res.json(safeOrder);
      return;
    }

    res.json(order);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List Factory Order Payments
apiRouter.get('/admin/factory-orders/:id/payments', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const payments = await db.getFactoryPayments(id);
    res.json(payments);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Record Payment to Factory
apiRouter.post('/admin/factory-orders/:id/payments', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { amount, method, paymentType, date, notes, receiptNumber } = req.body || {};

    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      res.status(400).json({ error: 'قيمة دفعة المصنع يجب أن تكون رقماً أكبر من الصفر' });
      return;
    }

    const result = await db.addFactoryPayment(
      {
        factoryOrderId: id,
        amount: numAmount,
        method: method || 'cash',
        paymentType,
        date,
        notes,
        receiptNumber,
      },
      req.user?.name || req.user?.username || 'الإدارة'
    );

    res.json({ success: true, payment: result.payment, factoryOrder: result.factoryOrder });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Update Factory Payment
apiRouter.put('/admin/factory-payments/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { amount, method, paymentType, date, notes, receiptNumber } = req.body || {};

    let parsedAmount: number | undefined;
    if (amount !== undefined) {
      parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        res.status(400).json({ error: 'قيمة الدفعة المعدلة يجب أن تكون رقماً أكبر من الصفر' });
        return;
      }
    }

    const result = await db.updateFactoryPayment(
      id,
      {
        amount: parsedAmount,
        method,
        paymentType,
        date,
        notes,
        receiptNumber,
      },
      req.user?.name || req.user?.username || 'الإدارة'
    );

    res.json({ success: true, payment: result.payment, factoryOrder: result.factoryOrder });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Delete Factory Payment
apiRouter.delete('/admin/factory-payments/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    const result = await db.deleteFactoryPayment(
      id,
      req.user?.name || req.user?.username || 'الإدارة',
      reason || 'حذف دفعة مسجلة بالخطأ'
    );

    res.json({ success: true, message: 'تم حذف دفعة المصنع بنجاح', factoryOrder: result.factoryOrder });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Overall stats & financial analytics (super_admin / admin only)
apiRouter.get('/admin/stats', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const stats = await db.getStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Audit logs
apiRouter.get('/admin/audit-logs', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const { bookingId } = req.query;
    const logs = await db.getAuditLogs(bookingId ? String(bookingId) : undefined);
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger safe, idempotent migration to PostgreSQL (super_admin only)
apiRouter.post('/admin/system/migrate', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const stats = await runSafeMigration();
    res.json({ success: true, stats });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'فشل تنفيذ الترحيل' });
  }
});

// Check Supabase Row Level Security (RLS) status
apiRouter.get('/admin/system/rls-status', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const client = getPrismaClient();
    if (!client) {
      res.json({
        enabled: false,
        storageMode: 'resilient_storage',
        message: 'النظام يعمل بوضع التخزين المرن (data/db.json). RLS مفعل على بيئة Supabase PostgreSQL.',
      });
      return;
    }
    const report = await getRlsStatusReport(client);
    res.json({
      enabled: report.allSecured,
      ...report,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Enforce/Apply Supabase RLS policies directly from Admin (super_admin only)
apiRouter.post('/admin/system/apply-rls', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res) => {
  try {
    const client = getPrismaClient();
    if (!client) {
      res.status(400).json({ error: 'قاعدة بيانات PostgreSQL غير متصلة حالياً' });
      return;
    }
    const result = await ensureRlsSecurity(client);
    const report = await getRlsStatusReport(client);
    res.json({ success: result.success, result, report });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

