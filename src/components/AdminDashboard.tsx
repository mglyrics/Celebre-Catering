import React, { useState, useEffect } from 'react';
import { Meal, Booking, FactoryOrder, FactoryPayment, FactoryPaymentStatus, FactoryPaymentType, AdminUser, BookingStatus, PaymentRecord, AuditLog, DrinkModification, OrientalSweetOption } from '../types';
import { CELEBRE_CONFIG, calculateDistributorPriceFromFactory, getDistributorMarkup } from '../data/defaultMeals';
import {
  Lock,
  LogOut,
  TrendingUp,
  DollarSign,
  Package,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  FileText,
  Printer,
  Edit,
  Plus,
  Minus,
  RefreshCw,
  Search,
  Filter,
  Eye,
  Shield,
  Send,
  Calendar,
  MapPin,
  Phone,
  MessageCircle,
  Key,
  Trash2,
  Check,
  X,
  Menu,
  ChevronRight,
  Copy,
  RotateCcw,
  CreditCard,
  XCircle,
  Database,
  ShieldCheck
} from 'lucide-react';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onMenuUpdated: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen,
  onClose,
  onMenuUpdated,
}) => {
  // Authentication State
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('celebre_admin_token'));
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('celebre_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Forgot Password / Recovery State
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [recoveryUsername, setRecoveryUsername] = useState('');
  const [recoveryMethod, setRecoveryMethod] = useState<'server_otp' | 'recovery_key'>('server_otp');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryChallengeToken, setRecoveryChallengeToken] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [isRequestingReset, setIsRequestingReset] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoveryInfo, setRecoveryInfo] = useState<string | null>(null);
  const [recoveryOptions, setRecoveryOptions] = useState<{
    recoveryKeyConfigured: boolean;
    metaWhatsAppConfigured: boolean;
  } | null>(null);

  // Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'cancelled_bookings' | 'db_cleanup' | 'factory_orders' | 'menu' | 'audit' | 'system' | 'password'>('overview');

  // Session & notice state
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  // Data states
  const [stats, setStats] = useState<any>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [factoryOrders, setFactoryOrders] = useState<FactoryOrder[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Booking for Modal
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord['method']>('instapay');
  const [paymentReceiptNumber, setPaymentReceiptNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [allowOverpayment, setAllowOverpayment] = useState(false);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Status Change Confirmation Modal State
  const [statusConfirmModal, setStatusConfirmModal] = useState<{
    booking: Booking;
    newStatus: BookingStatus;
  } | null>(null);
  const [statusChangeNote, setStatusChangeNote] = useState('');
  const [isUpdatingBookingStatus, setIsUpdatingBookingStatus] = useState(false);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(null);

  // Payment Cancellation / Reversal Modal State
  const [cancellingPayment, setCancellingPayment] = useState<{
    payment: PaymentRecord;
    booking: Booking;
  } | null>(null);
  const [cancelPaymentReason, setCancelPaymentReason] = useState('');
  const [isCancellingPayment, setIsCancellingPayment] = useState(false);
  const [cancelPaymentError, setCancelPaymentError] = useState<string | null>(null);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Factory Order Review Modal State (strictly server authoritative factory prices & duplicate prevention)
  const [isFactoryReviewOpen, setIsFactoryReviewOpen] = useState(false);
  const [factoryPreviewData, setFactoryPreviewData] = useState<any | null>(null);
  const [isLoadingFactoryPreview, setIsLoadingFactoryPreview] = useState(false);
  const [forceNewVersion, setForceNewVersion] = useState(false);
  const [isSubmittingFactoryOrder, setIsSubmittingFactoryOrder] = useState(false);
  const [factoryOrderError, setFactoryOrderError] = useState<string | null>(null);

  // Factory Order Payments Modal State
  const [selectedFactoryOrderForPayments, setSelectedFactoryOrderForPayments] = useState<FactoryOrder | null>(null);
  const [factoryPaymentAmount, setFactoryPaymentAmount] = useState('');
  const [factoryPaymentDate, setFactoryPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [factoryPaymentMethod, setFactoryPaymentMethod] = useState<'instapay' | 'bank_transfer' | 'cash' | 'vodafone_cash' | 'other'>('instapay');
  const [factoryPaymentType, setFactoryPaymentType] = useState<FactoryPaymentType>('DEPOSIT');
  const [factoryPaymentReceipt, setFactoryPaymentReceipt] = useState('');
  const [factoryPaymentNotes, setFactoryPaymentNotes] = useState('');
  const [editingFactoryPayment, setEditingFactoryPayment] = useState<FactoryPayment | null>(null);
  const [isSubmittingFactoryPayment, setIsSubmittingFactoryPayment] = useState(false);
  const [factoryPaymentError, setFactoryPaymentError] = useState<string | null>(null);

  // Factory Payment Deletion Confirmation
  const [deletingFactoryPayment, setDeletingFactoryPayment] = useState<{
    payment: FactoryPayment;
    order: FactoryOrder;
  } | null>(null);
  const [deleteFactoryPaymentReason, setDeleteFactoryPaymentReason] = useState('حذف دفعة مسجلة بالخطأ');
  const [isDeletingFactoryPayment, setIsDeletingFactoryPayment] = useState(false);
  const [deleteFactoryPaymentError, setDeleteFactoryPaymentError] = useState<string | null>(null);

  // Test Booking Delete Confirmation Modal State
  const [deletingTestBooking, setDeletingTestBooking] = useState<Booking | null>(null);
  const [isDeletingBooking, setIsDeletingBooking] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Test Booking Edit Modal State
  const [editingTestBooking, setEditingTestBooking] = useState<Booking | null>(null);
  const [isSavingTestBooking, setIsSavingTestBooking] = useState(false);
  const [testEditError, setTestEditError] = useState<string | null>(null);

  // Edit Meal State
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);

  // Edit Booking State (Full customer, schedule, and meals review/edit)
  const [isEditBookingModalOpen, setIsEditBookingModalOpen] = useState(false);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerPhone, setEditCustomerPhone] = useState('');
  const [editCustomerWhatsapp, setEditCustomerWhatsapp] = useState('');
  const [editPreferredContact, setEditPreferredContact] = useState<'whatsapp' | 'phone'>('whatsapp');
  const [editEventName, setEditEventName] = useState('');
  const [editEventDate, setEditEventDate] = useState('');
  const [editDeliveryTime, setEditDeliveryTime] = useState('');
  const [editDeliveryGovernorate, setEditDeliveryGovernorate] = useState('القاهرة');
  const [editDeliveryAddress, setEditDeliveryAddress] = useState('');
  const [editStatus, setEditStatus] = useState<BookingStatus>('INITIAL');
  const [editNotes, setEditNotes] = useState('');
  const [editItems, setEditItems] = useState<{ mealCode: string; quantity: number; drinkOption: DrinkModification; orientalSweetOption?: OrientalSweetOption }[]>([]);
  const [editBookingError, setEditBookingError] = useState<string | null>(null);
  const [isSavingBookingEdits, setIsSavingBookingEdits] = useState(false);

  // Factory WhatsApp Dispatch Modal State
  const [isFactoryWhatsappModalOpen, setIsFactoryWhatsappModalOpen] = useState(false);
  const [factoryWhatsappData, setFactoryWhatsappData] = useState<any | null>(null);
  const [customFactoryPhone, setCustomFactoryPhone] = useState(CELEBRE_CONFIG.whatsappNumber || '201284484868');
  const [isGeneratingWhatsapp, setIsGeneratingWhatsapp] = useState(false);
  const [isConfirmingSent, setIsConfirmingSent] = useState(false);
  const [whatsappModalError, setWhatsappModalError] = useState<string | null>(null);

  // Selected Factory Order for printing
  const [printingFactoryOrder, setPrintingFactoryOrder] = useState<FactoryOrder | null>(null);

  // Client Confirmation PDF Preview Modal
  const [previewPdfBooking, setPreviewPdfBooking] = useState<Booking | null>(null);

  // Deletion of CANCELLED bookings (single & bulk)
  const [deletingCancelledBooking, setDeletingCancelledBooking] = useState<Booking | null>(null);
  const [isDeletingCancelledBooking, setIsDeletingCancelledBooking] = useState(false);
  const [deleteCancelledError, setDeleteCancelledError] = useState<string | null>(null);

  const [selectedCancelledBookingIds, setSelectedCancelledBookingIds] = useState<string[]>([]);
  const [isBulkDeletingCancelled, setIsBulkDeletingCancelled] = useState(false);
  const [bulkDeleteCancelledModalOpen, setBulkDeleteCancelledModalOpen] = useState(false);
  const [bulkDeleteError, setBulkDeleteError] = useState<string | null>(null);

  // Database Cleanup & Inventory States
  const [dbInventory, setDbInventory] = useState<{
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
  } | null>(null);
  const [isLoadingInventory, setIsLoadingInventory] = useState(false);
  const [selectedCleanupIds, setSelectedCleanupIds] = useState<string[]>([]);
  const [isCleaningDb, setIsCleaningDb] = useState(false);
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const [cleanupSuccess, setCleanupSuccess] = useState<string | null>(null);
  const [singleDeletingTestBooking, setSingleDeletingTestBooking] = useState<Booking | null>(null);
  const [isSingleDeletingTestBooking, setIsSingleDeletingTestBooking] = useState(false);

  // Filters for Cancelled and Cleanup Tabs
  const [cancelledSearchQuery, setCancelledSearchQuery] = useState('');
  const [cleanupFilterType, setCleanupFilterType] = useState<'all' | 'confirmed_test' | 'legacy_demo'>('all');
  const [cleanupSearchQuery, setCleanupSearchQuery] = useState('');

  // Factory Order Revision Modal (with Logistics, Meals, and Factory Payments / Deposit editing)
  const [editingFactoryOrder, setEditingFactoryOrder] = useState<FactoryOrder | null>(null);
  const [editFactoryOrderEventDate, setEditFactoryOrderEventDate] = useState('');
  const [editFactoryOrderDeliveryTime, setEditFactoryOrderDeliveryTime] = useState('');
  const [editFactoryOrderDeliveryLocation, setEditFactoryOrderDeliveryLocation] = useState('');
  const [editFactoryOrderItems, setEditFactoryOrderItems] = useState<{
    mealCode: string;
    mealName: string;
    quantity: number;
    drinkOption: DrinkModification;
    orientalSweetOption: OrientalSweetOption;
    baseFactoryPrice: number;
    hasJuice: boolean;
  }[]>([]);
  const [editFactoryOrderPackagingNotes, setEditFactoryOrderPackagingNotes] = useState('');
  const [editFactoryPaymentsDraft, setEditFactoryPaymentsDraft] = useState<{
    tempKey: string;
    existingId?: string;
    isNew?: boolean;
    isDeleted?: boolean;
    amount: number;
    method: 'instapay' | 'bank_transfer' | 'cash' | 'vodafone_cash' | 'other';
    paymentType: FactoryPaymentType;
    date: string;
    receiptNumber: string;
    notes: string;
    recordedBy: string;
    status: 'VALID' | 'CANCELLED';
  }[]>([]);
  const [draftPayEditingKey, setDraftPayEditingKey] = useState<string | null>(null);
  const [draftPayType, setDraftPayType] = useState<FactoryPaymentType>('DEPOSIT');
  const [draftPayAmount, setDraftPayAmount] = useState('');
  const [draftPayMethod, setDraftPayMethod] = useState<'instapay' | 'bank_transfer' | 'cash' | 'vodafone_cash' | 'other'>('instapay');
  const [draftPayDate, setDraftPayDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [draftPayReceipt, setDraftPayReceipt] = useState('');
  const [draftPayNotes, setDraftPayNotes] = useState('');
  const [draftPayError, setDraftPayError] = useState<string | null>(null);
  const [isSavingFactoryOrder, setIsSavingFactoryOrder] = useState(false);
  const [saveFactoryOrderError, setSaveFactoryOrderError] = useState<string | null>(null);

  // Mobile Navigation Drawer & Confirmation State
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isConfirmingBookingId, setIsConfirmingBookingId] = useState<string | null>(null);
  // Delete Any Booking from Edit Modal
  const [deleteAnyBookingModal, setDeleteAnyBookingModal] = useState<Booking | null>(null);
  const [isDeletingAnyBooking, setIsDeletingAnyBooking] = useState(false);
  const [deleteAnyBookingReason, setDeleteAnyBookingReason] = useState('');
  const [deleteAnyBookingError, setDeleteAnyBookingError] = useState<string | null>(null);
  const [copiedBookingCode, setCopiedBookingCode] = useState<string | null>(null);

  const copyBookingCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedBookingCode(code);
    setTimeout(() => setCopiedBookingCode(null), 2000);
  };

  // Handle 401 and server-enforced 15-minute inactivity timeout
  const handleAuthError = (status: number, data?: any): boolean => {
    if (status === 401) {
      const isTimeout = data?.code === 'SESSION_INACTIVITY_TIMEOUT';
      const msg = isTimeout 
        ? 'انتهت الجلسة بسبب عدم النشاط (15 دقيقة). يرجى تسجيل الدخول مجدداً.'
        : (data?.error || 'جلسة الدخول منتهية أو غير صالحة، يرجى تسجيل الدخول مجدداً.');
      
      setToken(null);
      setCurrentUser(null);
      localStorage.removeItem('celebre_admin_token');
      localStorage.removeItem('celebre_admin_user');
      setSessionNotice(msg);
      setLoginError(msg);
      return true;
    }
    return false;
  };

  // Load data when authenticated
  useEffect(() => {
    if (token && isOpen) {
      loadAllData();
    }
  }, [token, isOpen]);

  const loadAllData = async () => {
    if (!token) return;
    setIsLoadingData(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Stats
      if (currentUser?.role !== 'factory') {
        const statsRes = await fetch('/api/admin/stats', { headers });
        if (statsRes.status === 401) {
          handleAuthError(401, await statsRes.json());
          return;
        }
        if (statsRes.ok) setStats(await statsRes.json());
      }

      // Bookings & Factory Orders
      let latestBookings: Booking[] | null = null;
      let latestFactoryOrders: FactoryOrder[] | null = null;

      const bookingsRes = await fetch('/api/admin/bookings', { headers });
      if (bookingsRes.status === 401) {
        handleAuthError(401, await bookingsRes.json());
        return;
      }
      if (bookingsRes.ok) {
        latestBookings = await bookingsRes.json();
        setBookings(latestBookings!);
      }

      // Factory Orders
      const foRes = await fetch('/api/admin/factory-orders', { headers });
      if (foRes.status === 401) {
        handleAuthError(401, await foRes.json());
        return;
      }
      if (foRes.ok) {
        latestFactoryOrders = await foRes.json();
        setFactoryOrders(latestFactoryOrders!);
      }

      // Keep currently opened booking modal synced with latest factory orders & payments
      if (latestBookings) {
        setSelectedBooking(prev => {
          if (!prev) return null;
          const fresh = latestBookings!.find(b => b.id === prev.id || b.bookingCode === prev.bookingCode);
          if (!fresh) return prev;
          const linkedFos = (latestFactoryOrders || []).filter(
            fo => fo.bookingId === fresh.id || fo.bookingCode === fresh.bookingCode
          );
          return linkedFos.length > 0 ? { ...fresh, factoryOrders: linkedFos } : fresh;
        });
      }

      // Meals
      const mealsRes = await fetch('/api/admin/meals', { headers });
      if (mealsRes.status === 401) {
        handleAuthError(401, await mealsRes.json());
        return;
      }
      if (mealsRes.ok) setMeals(await mealsRes.json());

      // Audit Logs
      if (currentUser?.role !== 'factory') {
        const auditRes = await fetch('/api/admin/audit-logs', { headers });
        if (auditRes.status === 401) {
          handleAuthError(401, await auditRes.json());
          return;
        }
        if (auditRes.ok) setAuditLogs(await auditRes.json());
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(null);
    setLoginSuccess(null);
    setSessionNotice(null);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'فشل تسجيل الدخول');
      }

      setToken(data.token);
      setCurrentUser(data.user);
      localStorage.setItem('celebre_admin_token', data.token);
      localStorage.setItem('celebre_admin_user', JSON.stringify(data.user));

      if (data.user.role === 'factory') {
        setActiveTab('factory_orders');
      } else {
        setActiveTab('overview');
      }
    } catch (err: any) {
      setLoginError(err.message || 'بيانات الدخول غير صحيحة');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const openForgotPasswordMode = async () => {
    setIsForgotPasswordMode(true);
    setRecoveryUsername(username || 'admin');
    setRecoveryCode('');
    setRecoveryChallengeToken('');
    setRecoveryNewPassword('');
    setRecoveryConfirmPassword('');
    setRecoveryError(null);
    setRecoveryInfo(null);
    setLoginError(null);
    setLoginSuccess(null);

    try {
      const res = await fetch('/api/admin/auth/recovery-options');
      if (res.ok) {
        const data = await res.json();
        setRecoveryOptions(data);
        if (data.recoveryKeyConfigured) {
          setRecoveryMethod('recovery_key');
        } else {
          setRecoveryMethod('server_otp');
        }
      }
    } catch {
      // Ignore capability check failure and default to server_otp
    }
  };

  const handleRequestResetCode = async () => {
    const targetUser = recoveryUsername.trim();
    if (!targetUser) {
      setRecoveryError('يرجى إدخال اسم المستخدم أو البريد الإلكتروني أولاً');
      return;
    }

    setIsRequestingReset(true);
    setRecoveryError(null);
    setRecoveryInfo(null);

    try {
      const res = await fetch('/api/admin/auth/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: targetUser }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر إصدار رمز الاسترداد');
      }
      setRecoveryChallengeToken(data.challengeToken || '');
      setRecoveryInfo(
        data.message ||
          'تم إصدار رمز الاسترداد المؤقت لمدة 10 دقائق في سجل الخادم الآمن (Server Logs).'
      );
    } catch (err: any) {
      setRecoveryError(err.message || 'حدث خطأ أثناء طلب رمز الاسترداد');
    } finally {
      setIsRequestingReset(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setRecoveryError('كلمة المرور الجديدة غير متطابقة مع التأكيد');
      return;
    }

    if (recoveryNewPassword.length < 8) {
      setRecoveryError('يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل');
      return;
    }

    if (recoveryMethod === 'server_otp' && !recoveryChallengeToken) {
      setRecoveryError('يرجى الضغط على زر «إصدار رمز التحقق المؤقت» أولاً ثم إدخال الرمز');
      return;
    }

    setIsResettingPassword(true);
    try {
      const res = await fetch('/api/admin/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: recoveryUsername.trim(),
          method: recoveryMethod,
          recoveryCode: recoveryCode.trim(),
          challengeToken: recoveryChallengeToken,
          newPassword: recoveryNewPassword,
          confirmPassword: recoveryConfirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'فشل إعادة تعيين كلمة المرور');
      }

      setUsername(data.username || recoveryUsername.trim());
      setPassword('');
      setIsForgotPasswordMode(false);
      setLoginSuccess(data.message || 'تم تعيين كلمة المرور الجديدة بنجاح. يمكنك تسجيل الدخول الآن.');
      setLoginError(null);
    } catch (err: any) {
      setRecoveryError(err.message || 'حدث خطأ أثناء إعادة تعيين كلمة المرور');
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (token) {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (err) {
      console.error('Error logging out on server:', err);
    } finally {
      setToken(null);
      setCurrentUser(null);
      localStorage.removeItem('celebre_admin_token');
      localStorage.removeItem('celebre_admin_user');
      setSelectedBooking(null);
      setIsPaymentModalOpen(false);
      setIsFactoryReviewOpen(false);
      setDeletingTestBooking(null);
      setEditingTestBooking(null);
      setSessionNotice('تم تسجيل الخروج بنجاح وإلغاء الجلسة على الخادم.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('كلمة المرور الجديدة غير متطابقة مع التأكيد');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تغيير كلمة المرور');
      }

      setPasswordSuccess(data.message || 'تم تحديث كلمة المرور بنجاح.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Auto force logout after 2.5 seconds to mandate re-login with new password
      setTimeout(() => {
        handleLogout();
        setLoginError('تم تغيير كلمة المرور بنجاح. يرجى تسجيل الدخول بكلمة المرور الجديدة.');
      }, 2500);
    } catch (err: any) {
      setPasswordError(err.message || 'حدث خطأ أثناء تغيير كلمة المرور');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleOpenFactoryReview = async (bookingId: string) => {
    setIsLoadingFactoryPreview(true);
    setFactoryOrderError(null);
    setForceNewVersion(false);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/factory-preview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تحميل معاينة أمر المصنع');
      }
      setFactoryPreviewData(data.preview);
      setIsFactoryReviewOpen(true);
    } catch (err: any) {
      alert(err.message || 'فشل فتح معاينة أمر المصنع');
    } finally {
      setIsLoadingFactoryPreview(false);
    }
  };

  const handleConfirmFactoryOrder = async () => {
    if (!factoryPreviewData) return;
    setIsSubmittingFactoryOrder(true);
    setFactoryOrderError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${factoryPreviewData.bookingId}/factory-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ forceNewVersion }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل إصدار أمر المصنع');
      }

      setIsFactoryReviewOpen(false);
      loadAllData();
      if (selectedBooking && selectedBooking.id === factoryPreviewData.bookingId) {
        const updatedBookingRes = await fetch(`/api/admin/bookings/${factoryPreviewData.bookingId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (updatedBookingRes.ok) {
          setSelectedBooking(await updatedBookingRes.json());
        }
      }
      setPrintingFactoryOrder(data.factoryOrder);
    } catch (err: any) {
      setFactoryOrderError(err.message || 'حدث خطأ أثناء إصدار أمر المصنع');
    } finally {
      setIsSubmittingFactoryOrder(false);
    }
  };

  const handleConfirmDeleteTestBooking = async () => {
    if (!deletingTestBooking) return;
    setIsDeletingBooking(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${deletingTestBooking.id}/test-delete`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حذف الحجز التجريبي');
      }

      setDeletingTestBooking(null);
      if (selectedBooking && selectedBooking.id === deletingTestBooking.id) {
        setSelectedBooking(null);
      }
      loadAllData();
    } catch (err: any) {
      setDeleteError(err.message || 'فشل حذف الحجز');
    } finally {
      setIsDeletingBooking(false);
    }
  };

  const handleSaveTestBookingEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestBooking) return;
    setIsSavingTestBooking(true);
    setTestEditError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${editingTestBooking.id}/test-edit`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: editingTestBooking.customerName,
          customerPhone: editingTestBooking.customerPhone,
          eventName: editingTestBooking.eventName,
          eventDate: editingTestBooking.eventDate,
          deliveryTime: editingTestBooking.deliveryTime,
          deliveryGovernorate: editingTestBooking.deliveryGovernorate,
          deliveryAddress: editingTestBooking.deliveryAddress,
          notes: editingTestBooking.notes,
          status: editingTestBooking.status,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حفظ تعديلات الحجز التجريبي');
      }

      setEditingTestBooking(null);
      if (selectedBooking && selectedBooking.id === editingTestBooking.id) {
        setSelectedBooking(data.booking);
      }
      loadAllData();
    } catch (err: any) {
      setTestEditError(err.message || 'حدث خطأ أثناء تعديل الحجز التجريبي');
    } finally {
      setIsSavingTestBooking(false);
    }
  };

  const getFactoryPaymentStatusInfo = (fo: FactoryOrder): { label: string; bg: string; text: string; border: string; dot: string } => {
    const cost = Number(fo.factoryCostTotal) || 0;
    const paid = Number(fo.paidToFactoryAmount) || 0;
    const status = fo.paymentStatus || (paid <= 0 ? 'UNPAID' : paid < cost ? 'PARTIALLY_PAID' : paid === cost ? 'FULLY_PAID' : 'OVERPAID');

    if (status === 'OVERPAID' || paid > cost) {
      return {
        label: `مسدد بالزيادة (+${(paid - cost).toLocaleString('ar-EG')} ج)`,
        bg: 'bg-purple-50 text-purple-900 border-purple-300',
        text: 'text-purple-700',
        border: 'border-purple-300',
        dot: 'bg-purple-600',
      };
    }
    if (status === 'FULLY_PAID' || (paid >= cost && cost > 0)) {
      return {
        label: 'مدفوع بالكامل',
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        text: 'text-emerald-700',
        border: 'border-emerald-300',
        dot: 'bg-emerald-600',
      };
    }
    if (status === 'PARTIALLY_PAID' || (paid > 0 && paid < cost)) {
      return {
        label: 'مدفوع جزئياً',
        bg: 'bg-amber-50 text-amber-900 border-amber-300',
        text: 'text-amber-700',
        border: 'border-amber-300',
        dot: 'bg-amber-500',
      };
    }
    return {
      label: 'غير مدفوع',
      bg: 'bg-rose-50 text-rose-900 border-rose-300',
      text: 'text-rose-700',
      border: 'border-rose-300',
      dot: 'bg-rose-500',
    };
  };

  const getFactoryPaymentTypeLabel = (type?: FactoryPaymentType | string): string => {
    switch ((type || '').toUpperCase()) {
      case 'DEPOSIT':
        return 'عربون تشغيل';
      case 'INSTALLMENT':
        return 'دفعة مالية';
      case 'FINAL_SETTLEMENT':
        return 'تسوية ختامية';
      default:
        return 'دفعة للمصنع';
    }
  };

  const getFactoryPaymentMethodLabel = (method?: string): string => {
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
  };

  const handleOpenFactoryPaymentsModal = (fo: FactoryOrder) => {
    setSelectedFactoryOrderForPayments(fo);
    setEditingFactoryPayment(null);
    setFactoryPaymentAmount('');
    setFactoryPaymentDate(new Date().toISOString().split('T')[0]);
    setFactoryPaymentMethod('instapay');
    setFactoryPaymentType((fo.payments && fo.payments.some(p => p.status === 'VALID')) ? 'INSTALLMENT' : 'DEPOSIT');
    setFactoryPaymentReceipt('');
    setFactoryPaymentNotes('');
    setFactoryPaymentError(null);
  };

  const handleEditFactoryPaymentClick = (payment: FactoryPayment) => {
    setEditingFactoryPayment(payment);
    setFactoryPaymentAmount(String(payment.amount));
    setFactoryPaymentDate(payment.date || new Date().toISOString().split('T')[0]);
    setFactoryPaymentMethod((payment.method as any) || 'instapay');
    setFactoryPaymentType(payment.paymentType || 'GENERAL');
    setFactoryPaymentReceipt(payment.receiptNumber || '');
    setFactoryPaymentNotes(payment.notes || '');
    setFactoryPaymentError(null);
  };

  const handleCancelEditFactoryPayment = () => {
    setEditingFactoryPayment(null);
    setFactoryPaymentAmount('');
    setFactoryPaymentDate(new Date().toISOString().split('T')[0]);
    setFactoryPaymentMethod('instapay');
    setFactoryPaymentType((selectedFactoryOrderForPayments?.payments?.some(p => p.status === 'VALID')) ? 'INSTALLMENT' : 'DEPOSIT');
    setFactoryPaymentReceipt('');
    setFactoryPaymentNotes('');
    setFactoryPaymentError(null);
  };

  const handleSaveFactoryPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFactoryOrderForPayments) return;

    const numAmount = parseFloat(factoryPaymentAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setFactoryPaymentError('يرجى إدخال مبلغ صحيح أكبر من الصفر');
      return;
    }

    setIsSubmittingFactoryPayment(true);
    setFactoryPaymentError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      let res: Response;
      if (editingFactoryPayment) {
        res = await fetch(`/api/admin/factory-payments/${editingFactoryPayment.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            amount: numAmount,
            method: factoryPaymentMethod,
            paymentType: factoryPaymentType,
            date: factoryPaymentDate,
            receiptNumber: factoryPaymentReceipt.trim() || undefined,
            notes: factoryPaymentNotes.trim() || undefined,
          }),
        });
      } else {
        res = await fetch(`/api/admin/factory-orders/${selectedFactoryOrderForPayments.id}/payments`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            amount: numAmount,
            method: factoryPaymentMethod,
            paymentType: factoryPaymentType,
            date: factoryPaymentDate,
            receiptNumber: factoryPaymentReceipt.trim() || undefined,
            notes: factoryPaymentNotes.trim() || undefined,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حفظ دفعة المصنع');
      }

      setSelectedFactoryOrderForPayments(data.factoryOrder);
      setFactoryOrders(prev => prev.map(o => o.id === data.factoryOrder.id ? data.factoryOrder : o));
      setSelectedBooking(prev => {
        if (!prev || (prev.id !== data.factoryOrder.bookingId && prev.bookingCode !== data.factoryOrder.bookingCode)) return prev;
        const nextFos = (prev.factoryOrders || []).some(o => o.id === data.factoryOrder.id)
          ? (prev.factoryOrders || []).map(o => o.id === data.factoryOrder.id ? data.factoryOrder : o)
          : [data.factoryOrder, ...(prev.factoryOrders || [])];
        return { ...prev, factoryOrders: nextFos };
      });
      handleCancelEditFactoryPayment();
      loadAllData();
    } catch (err: any) {
      setFactoryPaymentError(err.message || 'حدث خطأ أثناء حفظ دفعة المصنع');
    } finally {
      setIsSubmittingFactoryPayment(false);
    }
  };

  const handleConfirmDeleteFactoryPayment = async () => {
    if (!deletingFactoryPayment) return;

    setIsDeletingFactoryPayment(true);
    setDeleteFactoryPaymentError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/admin/factory-payments/${deletingFactoryPayment.payment.id}`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({
          reason: deleteFactoryPaymentReason.trim() || 'حذف دفعة مسجلة بالخطأ',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حذف دفعة المصنع');
      }

      if (data.factoryOrder) {
        setSelectedFactoryOrderForPayments(data.factoryOrder);
        setFactoryOrders(prev => prev.map(o => o.id === data.factoryOrder.id ? data.factoryOrder : o));
        setSelectedBooking(prev => {
          if (!prev || (prev.id !== data.factoryOrder.bookingId && prev.bookingCode !== data.factoryOrder.bookingCode)) return prev;
          const nextFos = (prev.factoryOrders || []).map(o => o.id === data.factoryOrder.id ? data.factoryOrder : o);
          return { ...prev, factoryOrders: nextFos };
        });
      }
      setDeletingFactoryPayment(null);
      setDeleteFactoryPaymentReason('حذف دفعة مسجلة بالخطأ');
      loadAllData();
    } catch (err: any) {
      setDeleteFactoryPaymentError(err.message || 'حدث خطأ أثناء حذف الدفعة');
    } finally {
      setIsDeletingFactoryPayment(false);
    }
  };

  const resetDraftPaymentForm = (hasPriorPayments: boolean) => {
    setDraftPayEditingKey(null);
    setDraftPayType(hasPriorPayments ? 'INSTALLMENT' : 'DEPOSIT');
    setDraftPayAmount('');
    setDraftPayMethod('instapay');
    setDraftPayDate(new Date().toISOString().split('T')[0]);
    setDraftPayReceipt('');
    setDraftPayNotes('');
    setDraftPayError(null);
  };

  const handleOpenEditFactoryOrder = (fo: FactoryOrder) => {
    setEditingFactoryOrder(fo);
    setEditFactoryOrderEventDate(fo.eventDate || '');
    setEditFactoryOrderDeliveryTime(fo.deliveryTime || '');
    setEditFactoryOrderDeliveryLocation(fo.deliveryLocation || '');
    setEditFactoryOrderPackagingNotes(fo.packagingNotes || '');
    setSaveFactoryOrderError(null);
    const mealsMap = new Map(meals.map(m => [m.code, m]));
    setEditFactoryOrderItems(
      (fo.items || []).map(it => {
        const m = mealsMap.get(it.mealCode);
        return {
          mealCode: it.mealCode,
          mealName: it.mealName || m?.name || it.mealCode,
          quantity: it.quantity || 1,
          drinkOption: (it.drinkOption as DrinkModification) || 'standard',
          orientalSweetOption: (it.orientalSweetOption as OrientalSweetOption) || 'none',
          baseFactoryPrice: m?.factoryPrice || it.baseFactoryPrice || 0,
          hasJuice: m ? m.hasJuice : true,
        };
      })
    );
    const existingPayments = (fo.payments || []).map((p, idx) => ({
      tempKey: p.id || `existing-${idx}`,
      existingId: p.id,
      isNew: false,
      isDeleted: false,
      amount: Number(p.amount) || 0,
      method: (p.method as any) || 'cash',
      paymentType: (p.paymentType as FactoryPaymentType) || 'GENERAL',
      date: p.date || new Date().toISOString().split('T')[0],
      receiptNumber: p.receiptNumber || '',
      notes: p.notes || '',
      recordedBy: p.recordedBy || 'الإدارة',
      status: p.status || 'VALID',
    }));
    setEditFactoryPaymentsDraft(existingPayments);
    resetDraftPaymentForm(existingPayments.some(p => p.status === 'VALID'));
  };

  const handleApplyDraftPayment = (): typeof editFactoryPaymentsDraft | null => {
    setDraftPayError(null);
    const numAmount = parseFloat(draftPayAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setDraftPayError('يرجى إدخال قيمة صحيحة أكبر من الصفر');
      return null;
    }

    const cleanReceipt = draftPayReceipt.trim();
    if (cleanReceipt) {
      const dup = editFactoryPaymentsDraft.find(
        p =>
          !p.isDeleted &&
          p.status === 'VALID' &&
          p.tempKey !== draftPayEditingKey &&
          p.receiptNumber.trim().toLowerCase() === cleanReceipt.toLowerCase()
      );
      if (dup) {
        setDraftPayError(`رقم الإيصال / المرجع (${cleanReceipt}) مستخدم بالفعل في دفعة أخرى لنفس أمر المصنع.`);
        return null;
      }
    }

    let nextDraft: typeof editFactoryPaymentsDraft;
    if (draftPayEditingKey) {
      nextDraft = editFactoryPaymentsDraft.map(p =>
        p.tempKey === draftPayEditingKey
          ? {
              ...p,
              amount: numAmount,
              method: draftPayMethod,
              paymentType: draftPayType,
              date: draftPayDate || new Date().toISOString().split('T')[0],
              receiptNumber: cleanReceipt,
              notes: draftPayNotes.trim(),
            }
          : p
      );
    } else {
      const newEntry = {
        tempKey: `new-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        isNew: true,
        isDeleted: false,
        amount: numAmount,
        method: draftPayMethod,
        paymentType: draftPayType,
        date: draftPayDate || new Date().toISOString().split('T')[0],
        receiptNumber: cleanReceipt,
        notes: draftPayNotes.trim(),
        recordedBy: currentUser?.name || currentUser?.username || 'الإدارة',
        status: 'VALID' as const,
      };
      nextDraft = [newEntry, ...editFactoryPaymentsDraft];
    }

    setEditFactoryPaymentsDraft(nextDraft);
    resetDraftPaymentForm(nextDraft.some(p => !p.isDeleted && p.status === 'VALID'));
    return nextDraft;
  };

  const handleSaveFactoryOrder = async () => {
    if (!editingFactoryOrder) return;
    setSaveFactoryOrderError(null);

    let effectiveDraft = editFactoryPaymentsDraft;
    // If user typed a payment/deposit in the inline form without clicking the add button first, apply it cleanly
    if (draftPayAmount.trim() !== '') {
      const applied = handleApplyDraftPayment();
      if (!applied) {
        return;
      }
      effectiveDraft = applied;
    }

    const originalPaymentsMap = new Map((editingFactoryOrder.payments || []).map(p => [p.id, p]));
    const deleteIds = effectiveDraft
      .filter(p => p.existingId && p.isDeleted)
      .map(p => p.existingId!);

    const add = effectiveDraft
      .filter(p => p.isNew && !p.isDeleted)
      .map(p => ({
        amount: p.amount,
        method: p.method,
        paymentType: p.paymentType,
        date: p.date,
        notes: p.notes || undefined,
        receiptNumber: p.receiptNumber || undefined,
      }));

    const update = effectiveDraft
      .filter(p => {
        if (!p.existingId || p.isDeleted) return false;
        const orig = originalPaymentsMap.get(p.existingId);
        if (!orig) return false;
        return (
          Number(orig.amount) !== Number(p.amount) ||
          orig.method !== p.method ||
          (orig.paymentType || 'GENERAL') !== p.paymentType ||
          orig.date !== p.date ||
          (orig.receiptNumber || '') !== p.receiptNumber ||
          (orig.notes || '') !== p.notes
        );
      })
      .map(p => ({
        id: p.existingId!,
        amount: p.amount,
        method: p.method,
        paymentType: p.paymentType,
        date: p.date,
        notes: p.notes || undefined,
        receiptNumber: p.receiptNumber || undefined,
      }));

    setIsSavingFactoryOrder(true);
    try {
      const res = await fetch(`/api/admin/factory-orders/${editingFactoryOrder.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          eventDate: editFactoryOrderEventDate.trim() || undefined,
          deliveryTime: editFactoryOrderDeliveryTime.trim() || undefined,
          deliveryLocation: editFactoryOrderDeliveryLocation.trim() || undefined,
          items: editFactoryOrderItems.map(it => ({
            mealCode: it.mealCode,
            quantity: it.quantity,
            drinkOption: it.orientalSweetOption === 'replace_juice' ? 'standard' : it.drinkOption,
            orientalSweetOption: it.orientalSweetOption,
          })),
          packagingNotes: editFactoryOrderPackagingNotes,
          paymentChanges: (add.length > 0 || update.length > 0 || deleteIds.length > 0)
            ? { add, update, deleteIds }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تحديث أمر المصنع');
      }
      if (data.factoryOrder) {
        setFactoryOrders(prev => prev.map(o => o.id === data.factoryOrder.id ? data.factoryOrder : o));
        setSelectedBooking(prev => {
          if (!prev || (prev.id !== data.factoryOrder.bookingId && prev.bookingCode !== data.factoryOrder.bookingCode)) return prev;
          const nextFos = (prev.factoryOrders || []).some(o => o.id === data.factoryOrder.id)
            ? (prev.factoryOrders || []).map(o => o.id === data.factoryOrder.id ? data.factoryOrder : o)
            : [data.factoryOrder, ...(prev.factoryOrders || [])];
          return { ...prev, factoryOrders: nextFos };
        });
      }
      setEditingFactoryOrder(null);
      loadAllData();
    } catch (err: any) {
      setSaveFactoryOrderError(err.message || 'حدث خطأ أثناء تعديل أمر المصنع');
    } finally {
      setIsSavingFactoryOrder(false);
    }
  };

  const handleConfirmDeleteCancelledBooking = async () => {
    if (!deletingCancelledBooking) return;
    setIsDeletingCancelledBooking(true);
    setDeleteCancelledError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${deletingCancelledBooking.id}/cancelled`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حذف الحجز الملغي');
      }
      setDeletingCancelledBooking(null);
      setSelectedCancelledBookingIds(prev => prev.filter(id => id !== deletingCancelledBooking.id));
      loadAllData();
    } catch (err: any) {
      setDeleteCancelledError(err.message || 'حدث خطأ أثناء حذف الحجز الملغي');
    } finally {
      setIsDeletingCancelledBooking(false);
    }
  };

  const handleConfirmBulkDeleteCancelled = async () => {
    if (selectedCancelledBookingIds.length === 0) return;
    setIsBulkDeletingCancelled(true);
    setBulkDeleteError(null);
    try {
      const res = await fetch('/api/admin/bookings/bulk-delete-cancelled', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ bookingIds: selectedCancelledBookingIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل الحذف الجماعي');
      }
      setSelectedCancelledBookingIds([]);
      setBulkDeleteCancelledModalOpen(false);
      loadAllData();
    } catch (err: any) {
      setBulkDeleteError(err.message || 'حدث خطأ أثناء الحذف الجماعي');
    } finally {
      setIsBulkDeletingCancelled(false);
    }
  };

  const toggleSelectCancelledBooking = (id: string) => {
    setSelectedCancelledBookingIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAllCancelled = (cancelledBookings: Booking[]) => {
    const allIds = cancelledBookings.map(b => b.id);
    const allSelected = allIds.length > 0 && allIds.every(id => selectedCancelledBookingIds.includes(id));
    if (allSelected) {
      setSelectedCancelledBookingIds([]);
    } else {
      setSelectedCancelledBookingIds(allIds);
    }
  };

  const loadDbInventory = async () => {
    if (!token) return;
    setIsLoadingInventory(true);
    setCleanupError(null);
    try {
      const res = await fetch('/api/admin/database/inventory', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (handleAuthError(res.status)) return;
      if (res.ok) {
        const data = await res.json();
        setDbInventory(data);
      }
    } catch (err: any) {
      console.error('Error fetching inventory:', err);
    } finally {
      setIsLoadingInventory(false);
    }
  };

  const handleExecuteCleanup = async () => {
    if (!token || selectedCleanupIds.length === 0) return;
    setIsCleaningDb(true);
    setCleanupError(null);
    try {
      const res = await fetch('/api/admin/test-bookings/clean', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ bookingIds: selectedCleanupIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حذف الحجوزات التجريبية');
      }
      setCleanupSuccess(`تم حذف (${data.deletedCount}) سجل تجريبي نهائياً من قاعدة البيانات بنجاح.`);
      setSelectedCleanupIds([]);
      setCleanupModalOpen(false);
      await loadAllData();
      await loadDbInventory();
    } catch (err: any) {
      setCleanupError(err.message || 'حدث خطأ أثناء تنظيف قاعدة البيانات');
    } finally {
      setIsCleaningDb(false);
    }
  };

  const handleSingleDeleteTestBooking = async (booking: Booking) => {
    if (!token) return;
    setIsSingleDeletingTestBooking(true);
    setCleanupError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}/force-test`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حذف الحجز التجريبي');
      }
      setCleanupSuccess(`تم حذف الحجز التجريبي رقم ${booking.bookingCode} بنجاح.`);
      setSingleDeletingTestBooking(null);
      setSelectedCleanupIds(prev => prev.filter(id => id !== booking.id));
      await loadAllData();
      await loadDbInventory();
    } catch (err: any) {
      setCleanupError(err.message || 'حدث خطأ أثناء حذف الحجز');
    } finally {
      setIsSingleDeletingTestBooking(false);
    }
  };

  const toggleSelectCleanupBooking = (id: string) => {
    if (id === 'bk-1793362871199-5131') return; // Strictly protected
    setSelectedCleanupIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAllConfirmedTestBookings = () => {
    if (!dbInventory) return;
    const testIds = dbInventory.confirmedTestBookings
      .filter(b => b.bookingCode !== 'CLB-2026-5131')
      .map(b => b.id);
    setSelectedCleanupIds(testIds);
  };

  const selectAllTestAndDemoBookings = () => {
    if (!dbInventory) return;
    const allRemovable = [
      ...dbInventory.confirmedTestBookings,
      ...dbInventory.legacyDemoBookings
    ]
      .filter(b => b.bookingCode !== 'CLB-2026-5131')
      .map(b => b.id);
    setSelectedCleanupIds(allRemovable);
  };

  const getBookingPaymentStatusInfo = (b: Booking): { label: string; bg: string; text: string; border: string; dot: string } => {
    const total = Number(b.totalDistributorPrice) || 0;
    const paid = Number(b.paidAmount) || 0;
    const hasCancelled = (b.payments || []).some(p => p.status === 'CANCELLED' || (p.notes && p.notes.includes('[ملغاة')));

    if (paid >= total && total > 0) {
      return {
        label: 'مدفوع بالكامل',
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        text: 'text-emerald-700',
        border: 'border-emerald-300',
        dot: 'bg-emerald-600',
      };
    }
    if (paid > 0 && paid < total) {
      return {
        label: 'مدفوع جزئياً',
        bg: 'bg-amber-50 text-amber-900 border-amber-300',
        text: 'text-amber-700',
        border: 'border-amber-300',
        dot: 'bg-amber-500',
      };
    }
    if (paid === 0 && hasCancelled) {
      return {
        label: 'تسوية / مسترد',
        bg: 'bg-purple-50 text-purple-900 border-purple-300',
        text: 'text-purple-700',
        border: 'border-purple-300',
        dot: 'bg-purple-600',
      };
    }
    return {
      label: 'غير مدفوع',
      bg: 'bg-rose-50 text-rose-800 border-rose-300',
      text: 'text-rose-700',
      border: 'border-rose-300',
      dot: 'bg-rose-500',
    };
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'INITIAL':
        return { label: 'حجز مبدئي', bg: 'bg-amber-100 text-amber-900 border-amber-300', dot: 'bg-amber-500' };
      case 'PENDING_CONFIRMATION':
        return { label: 'قيد المراجعة', bg: 'bg-orange-100 text-orange-900 border-orange-300', dot: 'bg-orange-500' };
      case 'CONFIRMED':
        return { label: 'مؤكد ومُعتمد', bg: 'bg-emerald-100 text-emerald-900 border-emerald-300', dot: 'bg-emerald-600' };
      case 'IN_PRODUCTION':
        return { label: 'بالمصنع (تجهيز)', bg: 'bg-blue-100 text-blue-900 border-blue-300', dot: 'bg-blue-600' };
      case 'READY_FOR_DELIVERY':
        return { label: 'جاهز للشحن', bg: 'bg-purple-100 text-purple-900 border-purple-300', dot: 'bg-purple-600' };
      case 'DELIVERED':
        return { label: 'تم التسليم', bg: 'bg-teal-100 text-teal-900 border-teal-300', dot: 'bg-teal-600' };
      case 'CANCELLED':
        return { label: 'ملغي', bg: 'bg-rose-100 text-rose-900 border-rose-300', dot: 'bg-rose-500' };
      default:
        return { label: status, bg: 'bg-slate-100 text-slate-800 border-slate-300', dot: 'bg-slate-400' };
    }
  };

  const handlePromptStatusChange = (booking: Booking, newStatus: BookingStatus) => {
    if (booking.status === newStatus) return;
    setStatusConfirmModal({ booking, newStatus });
    setStatusChangeNote('');
    setStatusChangeError(null);
  };

  const handleConfirmStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusConfirmModal) return;

    const { booking, newStatus } = statusConfirmModal;
    if (newStatus === 'CONFIRMED' && booking.totalMealsCount < 50) {
      setStatusChangeError(`الحد الأدنى للطلب 50 وجبة. إجمالي وجبات الحجز (${booking.totalMealsCount} وجبة) يقل عن الحد الأدنى، يرجى تعديل الكميات أولاً.`);
      return;
    }

    setIsUpdatingBookingStatus(true);
    setStatusChangeError(null);

    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: newStatus,
          statusNotes: statusChangeNote.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تغيير حالة الحجز');
      }

      if (selectedBooking && selectedBooking.id === booking.id) {
        setSelectedBooking(data.booking);
      }
      setStatusConfirmModal(null);
      setStatusChangeNote('');
      loadAllData();
    } catch (err: any) {
      setStatusChangeError(err.message || 'حدث خطأ أثناء تغيير الحالة');
    } finally {
      setIsUpdatingBookingStatus(false);
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking || !paymentAmount) return;

    const numAmount = parseFloat(paymentAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setPaymentError('قيمة الدفعة يجب أن تكون أكبر من الصفر');
      return;
    }

    if (numAmount > selectedBooking.remainingAmount && !allowOverpayment) {
      setPaymentError(`قيمة الدفعة (${numAmount} ج) تتجاوز المبلغ المتبقي (${selectedBooking.remainingAmount} ج). إذا كانت دفعة تسوية خاصة أو زيادة مقصودة، يرجى تفعيل خيار "سماح بمبلغ تسوية زائد".`);
      return;
    }

    setIsSubmittingPayment(true);
    setPaymentError(null);

    try {
      const targetIdentifier = selectedBooking.id;
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(targetIdentifier)}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId: selectedBooking.id,
          bookingCode: selectedBooking.bookingCode,
          amount: numAmount,
          method: paymentMethod,
          date: paymentDate || new Date().toISOString().split('T')[0],
          notes: paymentNotes,
          receiptNumber: paymentReceiptNumber,
          allowOverpayment,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تسجيل الدفعة');
      }

      setSelectedBooking(data.booking);
      setBookings(prev => prev.map(b => b.id === data.booking.id ? data.booking : b));
      setIsPaymentModalOpen(false);
      setPaymentAmount('');
      setPaymentNotes('');
      setPaymentReceiptNumber('');
      setAllowOverpayment(false);
      loadAllData();
    } catch (err: any) {
      setPaymentError(err.message || 'حدث خطأ أثناء تسجيل الدفعة');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleConfirmCancelPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingPayment || !cancelPaymentReason.trim()) {
      setCancelPaymentError('يرجى تحديد سبب إلغاء أو عكس الدفعة المالية');
      return;
    }

    setIsCancellingPayment(true);
    setCancelPaymentError(null);

    try {
      const res = await fetch(`/api/admin/payments/${cancellingPayment.payment.id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: cancelPaymentReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل إلغاء الدفعة');
      }

      if (selectedBooking && selectedBooking.id === data.booking.id) {
        setSelectedBooking(data.booking);
      }
      setCancellingPayment(null);
      setCancelPaymentReason('');
      loadAllData();
    } catch (err: any) {
      setCancelPaymentError(err.message || 'حدث خطأ أثناء إلغاء الدفعة');
    } finally {
      setIsCancellingPayment(false);
    }
  };

  const handleOpenEditBooking = (b: Booking) => {
    setSelectedBooking(b);
    setEditCustomerName(b.customerName || '');
    setEditCustomerPhone(b.customerPhone || '');
    setEditCustomerWhatsapp(b.customerWhatsapp || b.customerPhone || '');
    setEditPreferredContact(b.preferredContact || 'whatsapp');
    setEditEventName(b.eventName || '');
    setEditEventDate(b.eventDate || '');
    setEditDeliveryTime(b.deliveryTime || '');
    setEditDeliveryGovernorate(b.deliveryGovernorate || 'القاهرة');
    setEditDeliveryAddress(b.deliveryAddress || '');
    setEditStatus(b.status || 'INITIAL');
    setEditNotes(b.notes || '');
    setEditItems(
      (b.items || []).map(it => ({
        mealCode: it.mealCode,
        quantity: it.quantity,
        drinkOption: it.drinkOption || 'standard',
        orientalSweetOption: (it.orientalSweetOption as OrientalSweetOption) || 'none',
      }))
    );
    setEditBookingError(null);
    setIsEditBookingModalOpen(true);
  };

  const handleConfirmBooking = async (bookingId: string) => {
    const target = bookings.find(b => b.id === bookingId) || (selectedBooking?.id === bookingId ? selectedBooking : null);
    if (!target) return;

    if (target.totalMealsCount < 50) {
      alert(`الحد الأدنى للطلب 50 وجبة. لا يمكن تأكيد الحجز لأن إجمالي عدد الوجبات (${target.totalMealsCount} وجبة) أقل من الحد الأدنى. يرجى تعديل الكميات أولاً.`);
      return;
    }

    setIsConfirmingBookingId(bookingId);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/confirm`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تأكيد الحجز');
      }

      if (selectedBooking && selectedBooking.id === bookingId) {
        setSelectedBooking(data.booking);
      }
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'خطأ أثناء تأكيد الحجز');
    } finally {
      setIsConfirmingBookingId(null);
    }
  };

  const handleSaveBookingEdits = async (e: React.FormEvent, confirmDirectly = false) => {
    e.preventDefault();
    if (!selectedBooking) return;

    const totalQty = editItems.reduce((acc, it) => acc + Math.max(1, Number(it.quantity) || 0), 0);
    const targetStatus = confirmDirectly ? 'CONFIRMED' : editStatus;

    if (totalQty < 50 && (targetStatus === 'CONFIRMED' || targetStatus === 'IN_PRODUCTION')) {
      setEditBookingError(`الحد الأدنى للطلب 50 وجبة. لا يمكن اعتماد الحجز والكمية الإجمالية الحالية (${totalQty} وجبة). يرجى زيادة الكمية إلى 50 وجبة على الأقل.`);
      return;
    }

    setIsSavingBookingEdits(true);
    setEditBookingError(null);

    try {
      const res = await fetch(`/api/admin/bookings/${selectedBooking.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: editCustomerName,
          customerPhone: editCustomerPhone,
          customerWhatsapp: editCustomerWhatsapp,
          preferredContact: editPreferredContact,
          eventName: editEventName,
          eventDate: editEventDate,
          deliveryTime: editDeliveryTime,
          deliveryGovernorate: editDeliveryGovernorate,
          deliveryAddress: editDeliveryAddress,
          status: targetStatus,
          notes: editNotes,
          items: editItems,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حفظ تعديلات الحجز');
      }

      setSelectedBooking(data.booking);
      setIsEditBookingModalOpen(false);
      loadAllData();
    } catch (err: any) {
      setEditBookingError(err.message || 'خطأ أثناء حفظ التعديلات');
    } finally {
      setIsSavingBookingEdits(false);
    }
  };

  const handleDeleteAnyBooking = async () => {
    if (!deleteAnyBookingModal) return;
    setIsDeletingAnyBooking(true);
    setDeleteAnyBookingError(null);

    try {
      const res = await fetch(`/api/admin/bookings/${deleteAnyBookingModal.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: deleteAnyBookingReason.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل حذف الحجز');
      }

      // Close both modals
      setDeleteAnyBookingModal(null);
      setDeleteAnyBookingReason('');
      setIsEditBookingModalOpen(false);
      if (selectedBooking?.id === deleteAnyBookingModal.id) {
        setSelectedBooking(null);
      }
      loadAllData();
    } catch (err: any) {
      setDeleteAnyBookingError(err.message || 'حدث خطأ أثناء تنفيذ الحذف');
    } finally {
      setIsDeletingAnyBooking(false);
    }
  };

  const handleOpenFactoryWhatsapp = async (bookingId: string) => {
    setIsGeneratingWhatsapp(true);
    setWhatsappModalError(null);
    try {
      const phoneToUse = customFactoryPhone || CELEBRE_CONFIG.whatsappNumber;
      const res = await fetch(`/api/admin/bookings/${bookingId}/factory-order/whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          factoryPhone: phoneToUse,
          forceNewVersion,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تجهيز طلب المصنع عبر واتساب');
      }

      setFactoryWhatsappData(data);
      setIsFactoryWhatsappModalOpen(true);
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'فشل فتح نموذج طلب المصنع عبر واتساب');
    } finally {
      setIsGeneratingWhatsapp(false);
    }
  };

  const handleConfirmSentToFactory = async (orderId: string) => {
    setIsConfirmingSent(true);
    try {
      const res = await fetch(`/api/admin/factory-orders/${orderId}/confirm-sent`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        if (handleAuthError(res.status, data)) return;
        throw new Error(data.error || 'فشل تأكيد الإرسال');
      }

      if (factoryWhatsappData) {
        setFactoryWhatsappData({
          ...factoryWhatsappData,
          factoryOrder: data.factoryOrder,
        });
      }
      loadAllData();
    } catch (err: any) {
      alert(err.message || 'خطأ أثناء تأكيد الإرسال');
    } finally {
      setIsConfirmingSent(false);
    }
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeal) return;

    try {
      const res = await fetch(`/api/admin/meals/${editingMeal.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          distributorPrice: editingMeal.distributorPrice,
          factoryPrice: editingMeal.factoryPrice,
          ingredients: editingMeal.ingredients,
          name: editingMeal.name,
          isActive: editingMeal.isActive,
        }),
      });

      if (res.ok) {
        setEditingMeal(null);
        loadAllData();
        onMenuUpdated();
      }
    } catch (err) {
      console.error('Error saving meal:', err);
    }
  };

  const handleUpdateFactoryOrderStatus = async (foId: string, status: FactoryOrder['status']) => {
    try {
      const res = await fetch(`/api/admin/factory-orders/${foId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        loadAllData();
      }
    } catch (err) {
      console.error('Error updating factory order status:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-6xl h-full sm:h-auto sm:max-h-[94vh] rounded-none sm:rounded-3xl shadow-2xl border-0 sm:border-2 border-[#7A0C2E]/30 flex flex-col overflow-hidden relative">
        
        {/* Top Navbar */}
        <div className="bg-[#560820] text-white px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between border-b border-[#C59B27]/40 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {currentUser && (
              <button
                onClick={() => setIsMobileNavOpen(true)}
                className="p-2 -mr-1 text-white hover:bg-white/10 rounded-xl md:hidden transition-colors flex items-center justify-center"
                title="فتح قائمة الأقسام"
                aria-label="قائمة الأقسام"
              >
                <Menu className="w-5 h-5 text-[#DFC066]" />
              </button>
            )}
            <div className="w-9 h-9 rounded-full bg-[#FAF8F5] overflow-hidden ring-1 ring-[#DFC066]/60 shadow-xs shrink-0">
              <img src={CELEBRE_CONFIG.logoUrl} alt="CÉLÈBRE" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-xs sm:text-base lg:text-lg flex items-center gap-1.5 sm:gap-2 truncate">
                <span className="truncate">لوحة تحكم CELEBRE</span>
                <span className="text-[10px] sm:text-xs bg-[#C59B27] text-slate-900 px-2 py-0.5 rounded-full font-bold shrink-0">
                  {currentUser ? (currentUser.role === 'factory' ? 'المصنع' : 'الإدارة') : 'محمي'}
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser && (
              <div className="flex items-center gap-1.5 text-xs bg-white/10 px-2 sm:px-3 py-1.5 rounded-xl border border-white/20">
                <span className="text-[#DFC066] font-bold hidden sm:inline">{currentUser.name}</span>
                <button
                  onClick={handleLogout}
                  className="text-white hover:text-rose-300 flex items-center gap-1 sm:border-r border-white/20 sm:pr-2 sm:mr-1 transition-colors font-bold text-[11px] sm:text-xs"
                  title="تسجيل الخروج من لوحة الإدارة"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-300" />
                  <span className="hidden xs:inline">خروج</span>
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
              title="إغلاق لوحة الإدارة"
            >
              <X className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer / Slide-Over */}
        {isMobileNavOpen && currentUser && (
          <div className="fixed inset-0 z-60 md:hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
            <div className="w-[85%] max-w-xs bg-white h-full shadow-2xl flex flex-col p-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-[#560820] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                    C
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-[#560820]">{currentUser.name}</h4>
                    <span className="text-[10px] text-slate-500 font-semibold">{currentUser.role === 'factory' ? 'مسؤول المصنع' : 'الإدارة العامة'}</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileNavOpen(false)}
                  className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 py-2 text-right">
                {currentUser?.role !== 'factory' && (
                  <>
                    <button
                      onClick={() => { setActiveTab('bookings'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'bookings' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <ShoppingBag className={`w-4 h-4 ${activeTab === 'bookings' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                        <span>الحجوزات والطلبات</span>
                      </div>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-bold ${activeTab === 'bookings' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-800'}`}>
                        {bookings.length}
                      </span>
                    </button>

                    <button
                      onClick={() => { setActiveTab('overview'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'overview' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <TrendingUp className={`w-4 h-4 ${activeTab === 'overview' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                        <span>التقارير والمؤشرات المالية</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setActiveTab('cancelled_bookings'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'cancelled_bookings' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <XCircle className={`w-4 h-4 ${activeTab === 'cancelled_bookings' ? 'text-[#DFC066]' : 'text-rose-600'}`} />
                        <span>الحجوزات الملغاة</span>
                      </div>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-bold ${activeTab === 'cancelled_bookings' ? 'bg-white/20 text-white' : 'bg-rose-50 text-rose-700'}`}>
                        {bookings.filter(b => b.status === 'CANCELLED').length}
                      </span>
                    </button>

                    <button
                      onClick={() => { setActiveTab('db_cleanup'); loadDbInventory(); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'db_cleanup' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Database className={`w-4 h-4 ${activeTab === 'db_cleanup' ? 'text-[#DFC066]' : 'text-amber-600'}`} />
                        <span>تنظيف قاعدة البيانات</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        فحص وحذف
                      </span>
                    </button>
                  </>
                )}

                <button
                  onClick={() => { setActiveTab('factory_orders'); setIsMobileNavOpen(false); }}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                    activeTab === 'factory_orders' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Package className={`w-4 h-4 ${activeTab === 'factory_orders' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                    <span>أوامر تشغيل المصنع</span>
                  </div>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-bold ${activeTab === 'factory_orders' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-800'}`}>
                    {factoryOrders.length}
                  </span>
                </button>

                {currentUser?.role !== 'factory' && (
                  <>
                    <button
                      onClick={() => { setActiveTab('menu'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'menu' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className={`w-4 h-4 ${activeTab === 'menu' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                        <span>إدارة المنيو وأسعار الوجبات (18)</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setActiveTab('audit'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'audit' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className={`w-4 h-4 ${activeTab === 'audit' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                        <span>سجل التدقيق والعمليات</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setActiveTab('system'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'system' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Shield className={`w-4 h-4 ${activeTab === 'system' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                        <span>حالة النظام والربط</span>
                      </div>
                    </button>

                    <button
                      onClick={() => { setActiveTab('password'); setIsMobileNavOpen(false); }}
                      className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between font-bold text-xs transition-colors ${
                        activeTab === 'password' ? 'bg-[#7A0C2E] text-white shadow-xs' : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Key className={`w-4 h-4 ${activeTab === 'password' ? 'text-[#DFC066]' : 'text-[#7A0C2E]'}`} />
                        <span>تغيير كلمة المرور</span>
                      </div>
                    </button>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2 shrink-0">
                <button
                  onClick={() => { loadAllData(); setIsMobileNavOpen(false); }}
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
                  <span>تحديث البيانات الآن</span>
                </button>
                <button
                  onClick={() => { handleLogout(); setIsMobileNavOpen(false); }}
                  className="w-full min-h-[44px] px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-rose-200 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>تسجيل الخروج من الإدارة</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content Body: Login OR Dashboard */}
        {!token ? (
          <div className="p-8 sm:p-12 max-w-md mx-auto my-auto w-full text-center space-y-6">
            <div className="w-16 h-16 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-full flex items-center justify-center mx-auto border border-[#7A0C2E]/20">
              {isForgotPasswordMode ? <Key className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
            </div>

            {!isForgotPasswordMode ? (
              <>
                <div className="space-y-1">
                  <h4 className="text-2xl font-black text-[#560820]">
                    تسجيل الدخول للنظام
                  </h4>
                  <p className="text-xs text-slate-500">
                    أدخل بيانات حساب الإدارة أو مسؤول تشغيل المصنع
                  </p>
                </div>

                {sessionNotice && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 flex items-center gap-2 text-right">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600" />
                    <span>{sessionNotice}</span>
                  </div>
                )}

                {loginSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 text-right">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                    <span>{loginSuccess}</span>
                  </div>
                )}

                {loginError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2 text-right">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4 text-right">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      اسم المستخدم أو البريد
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="اسم المستخدم..."
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        كلمة المرور
                      </label>
                      <button
                        type="button"
                        onClick={openForgotPasswordMode}
                        className="text-xs font-bold text-[#7A0C2E] hover:text-[#560820] hover:underline transition-colors"
                      >
                        نسيت كلمة السر؟
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full py-3 bg-[#7A0C2E] hover:bg-[#560820] text-white font-black text-sm rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    {isLoggingIn ? 'جاري التحقق...' : 'تسجيل الدخول'}
                  </button>

                  <div className="pt-2 border-t border-slate-200/80">
                    <button
                      type="button"
                      onClick={openForgotPasswordMode}
                      className="w-full py-2.5 px-3 bg-[#7A0C2E]/5 hover:bg-[#7A0C2E]/10 text-[#7A0C2E] border border-[#7A0C2E]/25 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
                    >
                      <Key className="w-4 h-4 flex-shrink-0" />
                      <span>نسيت كلمة المرور؟ (استعادة حساب السوبر أدمن والإدارة)</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <h4 className="text-2xl font-black text-[#560820]">
                    استعادة كلمة المرور
                  </h4>
                  <p className="text-xs text-slate-500">
                    إعادة تعيين كلمة مرور السوبر أدمن أو الإدارة أو المصنع بشكل آمن ومشفر
                  </p>
                </div>

                {recoveryError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2 text-right">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{recoveryError}</span>
                  </div>
                )}

                {recoveryInfo && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 text-right">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                    <span>{recoveryInfo}</span>
                  </div>
                )}

                {/* Recovery Method Selector */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl text-xs">
                  <button
                    type="button"
                    onClick={() => { setRecoveryMethod('server_otp'); setRecoveryError(null); }}
                    className={`py-2 px-2 rounded-lg font-bold transition-all ${
                      recoveryMethod === 'server_otp'
                        ? 'bg-white text-[#7A0C2E] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    رمز مؤقت (سجل الخادم)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRecoveryMethod('recovery_key'); setRecoveryError(null); }}
                    className={`py-2 px-2 rounded-lg font-bold transition-all ${
                      recoveryMethod === 'recovery_key'
                        ? 'bg-white text-[#7A0C2E] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    مفتاح الاسترداد السري
                  </button>
                </div>

                <form onSubmit={handleResetPassword} className="space-y-3.5 text-right">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      اسم المستخدم أو البريد الإلكتروني
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="admin أو management@celebre-eg.com"
                      value={recoveryUsername}
                      onChange={(e) => setRecoveryUsername(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                    />
                  </div>

                  {recoveryMethod === 'server_otp' ? (
                    <div className="space-y-2.5">
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 space-y-2">
                        <p className="leading-relaxed">
                          اضغط الزر بالأسفل لإصدار رمز تحقق مؤقت لمرة واحدة في <strong>سجل الخادم الآمن (Server / Vercel Logs)</strong>
                          {recoveryOptions?.metaWhatsAppConfigured ? ' وفي واتساب الإدارة' : ''}، ثم أدخل الرمز هنا.
                        </p>
                        <button
                          type="button"
                          onClick={handleRequestResetCode}
                          disabled={isRequestingReset}
                          className="w-full py-2 px-3 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-lg text-xs transition-colors disabled:opacity-50"
                        >
                          {isRequestingReset
                            ? 'جاري إصدار الرمز...'
                            : recoveryChallengeToken
                            ? 'إعادة إصدار رمز تحقق مؤقت جديد'
                            : 'إصدار رمز التحقق المؤقت الآن'}
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          رمز التحقق المؤقت
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="أدخل الرمز المكون من 10 أحرف/أرقام..."
                          value={recoveryCode}
                          onChange={(e) => setRecoveryCode(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm font-mono uppercase focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                        أدخل قيمة المتغير <code className="font-mono font-bold text-[#7A0C2E]">ADMIN_RECOVERY_KEY</code> المضبوط في إعدادات الخادم (Vercel Environment Variables).
                        {recoveryOptions && !recoveryOptions.recoveryKeyConfigured && (
                          <span className="block text-amber-700 font-bold mt-1">
                            ملاحظة: المتغير ADMIN_RECOVERY_KEY غير مفعّل حالياً على هذا الخادم؛ يمكنك استخدام خيار «رمز مؤقت (سجل الخادم)».
                          </span>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          مفتاح الاسترداد السري
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="أدخل مفتاح الاسترداد..."
                          value={recoveryCode}
                          onChange={(e) => setRecoveryCode(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      كلمة المرور الجديدة
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      placeholder="8 أحرف على الأقل..."
                      value={recoveryNewPassword}
                      onChange={(e) => setRecoveryNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      تأكيد كلمة المرور الجديدة
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      placeholder="أعد كتابة كلمة المرور الجديدة..."
                      value={recoveryConfirmPassword}
                      onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isResettingPassword}
                    className="w-full py-3 bg-[#7A0C2E] hover:bg-[#560820] text-white font-black text-sm rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    {isResettingPassword ? 'جاري حفظ كلمة المرور...' : 'تعيين كلمة المرور الجديدة'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPasswordMode(false);
                      setRecoveryError(null);
                      setRecoveryInfo(null);
                    }}
                    className="w-full py-2 text-xs font-bold text-slate-600 hover:text-[#7A0C2E] transition-colors"
                  >
                    العودة إلى تسجيل الدخول
                  </button>
                </form>
              </>
            )}

            <div className="pt-2 text-xs text-slate-400 text-center">
              <span>نظام محمي ومشفر بالكامل لشركة CÉLÈBRE للضيافة والحفلات.</span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            
            {/* Quick Mobile Horizontal Tabs Bar (Single thumb swipe & tap) */}
            <div className="md:hidden flex items-center gap-1.5 p-2 bg-[#FAF8F5] border-b border-[#E8DCC0] overflow-x-auto shrink-0 text-xs font-bold shadow-2xs">
              {currentUser?.role !== 'factory' && (
                <>
                  <button
                    onClick={() => setActiveTab('bookings')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'bookings'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#DFC066]" />
                    <span>الحجوزات ({bookings.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'overview'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-[#DFC066]" />
                    <span>التقارير</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('cancelled_bookings')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'cancelled_bookings'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-500" />
                    <span>الملغاة ({bookings.filter(b => b.status === 'CANCELLED').length})</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('db_cleanup'); loadDbInventory(); }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'db_cleanup'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Database className="w-3.5 h-3.5 text-amber-500" />
                    <span>تنظيف البيانات</span>
                  </button>
                </>
              )}

              <button
                onClick={() => setActiveTab('factory_orders')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                  activeTab === 'factory_orders'
                    ? 'bg-[#7A0C2E] text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Package className="w-3.5 h-3.5 text-[#DFC066]" />
                <span>المصنع ({factoryOrders.length})</span>
              </button>

              {currentUser?.role !== 'factory' && (
                <>
                  <button
                    onClick={() => setActiveTab('menu')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'menu'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-[#DFC066]" />
                    <span>المنيو (18)</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('audit')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'audit'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-[#DFC066]" />
                    <span>السجل</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('password')}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTab === 'password'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Key className="w-3.5 h-3.5 text-[#DFC066]" />
                    <span>كلمة المرور</span>
                  </button>
                </>
              )}

              <button
                onClick={loadAllData}
                className="min-h-[38px] px-3 py-1.5 bg-white text-slate-600 border border-slate-200 rounded-xl whitespace-nowrap flex items-center gap-1 shrink-0 ml-auto"
                title="تحديث البيانات"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Desktop Tabs Header */}
            <div className="hidden md:flex bg-[#FAF8F5] px-6 py-2 border-b border-[#E8DCC0] items-center gap-2 overflow-x-auto text-xs font-bold shrink-0">
              {currentUser?.role !== 'factory' && (
                <>
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'overview'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <TrendingUp className="w-4 h-4" />
                    <span>التقارير والمؤشرات المالية</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('bookings')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'bookings'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>الحجوزات والطلبات ({bookings.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('cancelled_bookings')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'cancelled_bookings'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-rose-500" />
                    <span>الحجوزات الملغاة ({bookings.filter(b => b.status === 'CANCELLED').length})</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('db_cleanup'); loadDbInventory(); }}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'db_cleanup'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <Database className="w-4 h-4 text-amber-500" />
                    <span>تنظيف قاعدة البيانات</span>
                  </button>
                </>
              )}

              <button
                onClick={() => setActiveTab('factory_orders')}
                className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                  activeTab === 'factory_orders'
                    ? 'bg-[#7A0C2E] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#7A0C2E]'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>أوامر تشغيل المصنع ({factoryOrders.length})</span>
              </button>

              {currentUser?.role !== 'factory' && (
                <>
                  <button
                    onClick={() => setActiveTab('menu')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'menu'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>إدارة المنيو وأسعار الوجبات (18)</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('audit')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'audit'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                    <span>سجل التدقيق والعمليات</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('system')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'system'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    <span>حالة النظام والربط (Supabase / Vercel)</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('password')}
                    className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                      activeTab === 'password'
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-700 hover:text-[#7A0C2E]'
                    }`}
                  >
                    <Key className="w-4 h-4" />
                    <span>تغيير كلمة المرور</span>
                  </button>
                </>
              )}

              <div className="mr-auto">
                <button
                  onClick={loadAllData}
                  className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200"
                  title="تحديث البيانات"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Tab 1: OVERVIEW & FINANCIAL STATS */}
            {activeTab === 'overview' && stats && (
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  
                  <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#E8DCC0] space-y-1">
                    <span className="text-xs font-semibold text-slate-500 block">إجمالي مبيعات الموزع</span>
                    <div className="text-2xl font-black text-[#7A0C2E]">
                      {stats.totalRevenue.toLocaleString()} <span className="text-xs font-bold text-slate-500">ج.م</span>
                    </div>
                    <span className="text-[11px] text-slate-400">إجمالي الحجوزات النشطة</span>
                  </div>

                  <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#E8DCC0] space-y-1">
                    <span className="text-xs font-semibold text-slate-500 block">تكلفة المصنع الإجمالية</span>
                    <div className="text-2xl font-black text-slate-800">
                      {stats.totalFactoryCost.toLocaleString()} <span className="text-xs font-bold text-slate-500">ج.م</span>
                    </div>
                    <span className="text-[11px] text-slate-400">سري وغير معلن للعميل</span>
                  </div>

                  <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 space-y-1">
                    <span className="text-xs font-semibold text-emerald-800 block">صافي الربح المتوقع</span>
                    <div className="text-2xl font-black text-emerald-700">
                      {stats.totalProfit.toLocaleString()} <span className="text-xs font-bold text-emerald-600">ج.م</span>
                    </div>
                    <span className="text-[11px] text-emerald-600 font-bold">
                      هامش ربح تقديري: {stats.totalRevenue > 0 ? Math.round((stats.totalProfit / stats.totalRevenue) * 100) : 0}%
                    </span>
                  </div>

                  <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 space-y-1">
                    <span className="text-xs font-semibold text-amber-800 block">المبالغ المحصلة / المتبقية</span>
                    <div className="text-xl font-black text-amber-900">
                      {stats.totalCollected.toLocaleString()} / <span className="text-rose-700">{stats.totalOutstanding.toLocaleString()}</span>
                    </div>
                    <span className="text-[11px] text-amber-700">متبقي قيد التحصيل عند التسليم</span>
                  </div>

                </div>

                {/* Operations Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block">إجمالي عدد الوجبات المطلوبة</span>
                    <span className="text-3xl font-black text-[#560820] mt-1 block">{stats.totalMeals} بوكس</span>
                  </div>
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block">عدد الحجوزات الكلي</span>
                    <span className="text-3xl font-black text-[#560820] mt-1 block">{stats.totalBookings} حجز</span>
                  </div>
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block">أوامر تشغيل المصنع الصادرة</span>
                    <span className="text-3xl font-black text-[#560820] mt-1 block">{stats.factoryOrdersCount} أمر</span>
                  </div>
                </div>

                {/* Recent Bookings Quick View */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 text-sm">أحدث الحجوزات الواردة</h4>
                    <button onClick={() => setActiveTab('bookings')} className="text-xs font-bold text-[#7A0C2E] hover:underline">
                      عرض جميع الحجوزات
                    </button>
                  </div>

                  <div className="space-y-2">
                    {bookings.slice(0, 5).map(b => (
                      <div key={b.id} className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EBDDC3] flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono font-bold text-[#7A0C2E] ml-2">{b.bookingCode}</span>
                          <strong className="text-slate-800">{b.customerName}</strong>
                          <span className="text-slate-500 mr-2">({b.eventName}) - {b.totalMealsCount} وجبة</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[#7A0C2E]">{b.totalDistributorPrice} ج</span>
                          <span className="bg-white px-2 py-0.5 rounded-md border text-[11px] font-bold">
                            {b.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* Tab 2: BOOKINGS MANAGEMENT */}
            {activeTab === 'bookings' && (
              <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4">
                
                {/* Search & Status Filters */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs no-scrollbar">
                    {[
                      { key: 'ALL', label: 'الكل' },
                      { key: 'INITIAL', label: 'مبدئي' },
                      { key: 'PENDING_CONFIRMATION', label: 'قيد المراجعة' },
                      { key: 'CONFIRMED', label: 'مؤكد' },
                      { key: 'IN_PRODUCTION', label: 'بالمصنع' },
                      { key: 'READY_FOR_DELIVERY', label: 'جاهز' },
                      { key: 'DELIVERED', label: 'تم التسليم' },
                      { key: 'CANCELLED', label: 'ملغي' },
                    ].map(st => {
                      const count = st.key === 'ALL' 
                        ? bookings.length 
                        : bookings.filter(b => b.status === st.key).length;
                      return (
                        <button
                          key={st.key}
                          onClick={() => setStatusFilter(st.key)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                            statusFilter === st.key
                              ? 'bg-[#7A0C2E] text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{st.label}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                            statusFilter === st.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full md:w-72 shrink-0">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="بحث برقم الحجز أو العميل أو الهاتف..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pr-9 pl-8 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none shadow-2xs"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute left-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* BOOKINGS LIST (Cards on Mobile / Table on Desktop) */}
                {(() => {
                  const filtered = bookings.filter(b => {
                    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
                    const matchesSearch =
                      b.bookingCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      b.customerPhone.includes(searchQuery) ||
                      (b.eventName || '').toLowerCase().includes(searchQuery.toLowerCase());
                    return matchesStatus && matchesSearch;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div className="p-8 sm:p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
                        <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
                        <h5 className="font-bold text-slate-700 text-sm">لا توجد حجوزات مطابقة</h5>
                        <p className="text-xs text-slate-500">جرب تغيير حالة التصفية أو مسح عبارة البحث</p>
                      </div>
                    );
                  }

                  return (
                    <>
                      {/* Bulk Actions Bar for Cancelled Bookings */}
                      {(() => {
                        const cancelledInFiltered = filtered.filter(b => b.status === 'CANCELLED');
                        if (cancelledInFiltered.length === 0) return null;
                        const allCancelledSelected = cancelledInFiltered.length > 0 && cancelledInFiltered.every(b => selectedCancelledBookingIds.includes(b.id));

                        return (
                          <div className="p-3 bg-rose-50/80 border border-rose-200 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs mb-3">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                id="select-all-cancelled"
                                checked={allCancelledSelected}
                                onChange={() => toggleSelectAllCancelled(cancelledInFiltered)}
                                className="w-4 h-4 text-rose-600 rounded border-rose-300 focus:ring-rose-500 cursor-pointer"
                              />
                              <label htmlFor="select-all-cancelled" className="font-bold text-rose-900 cursor-pointer select-none">
                                تحديد كافة الحجوزات الملغاة ({cancelledInFiltered.length} حجز ملغي)
                              </label>
                              {selectedCancelledBookingIds.length > 0 && (
                                <span className="bg-rose-200 text-rose-800 font-mono font-bold px-2 py-0.5 rounded-full text-[11px]">
                                  محدد: {selectedCancelledBookingIds.length}
                                </span>
                              )}
                            </div>

                            {selectedCancelledBookingIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setBulkDeleteCancelledModalOpen(true)}
                                className="min-h-[36px] px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف الحجوزات الملغاة المحددة ({selectedCancelledBookingIds.length})</span>
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* 1. Mobile Cards View (Hidden on Desktop) */}
                      <div className="block md:hidden space-y-3.5">
                        {filtered.map(b => {
                          const statusInfo = getStatusInfo(b.status);
                          const paymentStatus = getBookingPaymentStatusInfo(b);
                          const isInitialOrPending = b.status === 'INITIAL' || b.status === 'PENDING_CONFIRMATION';
                          const isConfirmed = b.status === 'CONFIRMED';
                          const phoneForWa = (b.customerPhone || '').replace(/\D/g, '').replace(/^20/, '');

                          return (
                            <div
                              key={b.id}
                              className={`bg-white rounded-2xl border-2 p-4 shadow-xs space-y-3 transition-shadow ${
                                b.isTest ? 'border-purple-300 bg-purple-50/20' : 'border-[#E8DCC0]'
                              }`}
                            >
                              {/* Top Bar: Code, Badges, Copy */}
                              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                                <div className="flex items-center gap-1.5">
                                  {b.status === 'CANCELLED' && (
                                    <input
                                      type="checkbox"
                                      checked={selectedCancelledBookingIds.includes(b.id)}
                                      onChange={() => toggleSelectCancelledBooking(b.id)}
                                      className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer ml-1"
                                      title="تحديد لحذف الحجز الملغي"
                                    />
                                  )}
                                  <span className="font-mono font-black text-sm text-[#7A0C2E]">
                                    {b.bookingCode}
                                  </span>
                                  <button
                                    onClick={() => copyBookingCode(b.bookingCode)}
                                    className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100"
                                    title="نسخ رقم الحجز"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  {copiedBookingCode === b.bookingCode && (
                                    <span className="text-[10px] text-emerald-600 font-bold">تم النسخ!</span>
                                  )}
                                  <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-1.5 py-0.5 rounded">
                                    v{b.version}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 justify-end">
                                  {b.source && (
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                        b.source === 'Facebook Messenger'
                                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                                          : b.source === 'الموقع الإلكتروني'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-slate-100 text-slate-600 border-slate-200'
                                      }`}
                                    >
                                      {b.source}
                                    </span>
                                  )}
                                  {b.isTest && (
                                    <span className="text-[10px] bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded-full border border-purple-200">
                                      تجريبي
                                    </span>
                                  )}
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${paymentStatus.bg}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${paymentStatus.dot}`} />
                                    <span>{paymentStatus.label}</span>
                                  </span>
                                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${statusInfo.bg}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                                    <span>{statusInfo.label}</span>
                                  </span>
                                </div>
                              </div>

                              {/* Customer & Phone with 1-tap call & WhatsApp */}
                              <div className="flex items-start justify-between gap-2 bg-[#FAF8F5] p-2.5 rounded-xl border border-[#EFE5D0]">
                                <div>
                                  <strong className="text-slate-900 text-xs block font-bold">
                                    {b.customerName}
                                  </strong>
                                  <span className="text-slate-500 font-mono text-[11px] block mt-0.5" dir="ltr">
                                    {b.customerPhone}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={`tel:${b.customerPhone}`}
                                    className="min-h-[38px] px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-2xs"
                                    title="اتصال هاتفي"
                                  >
                                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                                    <span>اتصال</span>
                                  </a>
                                  <a
                                    href={`https://wa.me/20${phoneForWa}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[38px] px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-2xs"
                                    title="مراسلة واتساب"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>واتساب</span>
                                  </a>
                                </div>
                              </div>

                              {/* Delivery & Event Details */}
                              <div className="text-xs space-y-1 text-slate-700 px-1">
                                <div className="flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                                  <span className="font-semibold text-slate-900">{b.eventName}</span>
                                  <span className="text-slate-500 text-[11px]">({b.eventDate} - {b.deliveryTime})</span>
                                </div>
                                <div className="flex items-start gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-[#7A0C2E] shrink-0 mt-0.5" />
                                  <span className="text-slate-600 text-[11px] leading-snug">
                                    {b.deliveryGovernorate} - {b.deliveryAddress}
                                  </span>
                                </div>
                              </div>

                              {/* Meals & Price Summary */}
                              <div className="grid grid-cols-2 gap-2 bg-[#FAF8F5] p-2.5 rounded-xl border border-[#EFE5D0] text-xs">
                                <div>
                                  <span className="text-[10px] text-slate-500 block">عدد الوجبات:</span>
                                  <span className="font-black text-[#560820] text-sm">
                                    {b.totalMealsCount} بوكس
                                  </span>
                                  <span className="text-[10px] text-slate-400 block truncate">
                                    {b.items?.map(it => `${it.quantity}x ${it.mealCode}`).join(' + ')}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-500 block">إجمالي القيمة:</span>
                                  <strong className="text-[#7A0C2E] text-sm block">
                                    {b.totalDistributorPrice.toLocaleString()} ج.م
                                  </strong>
                                  <span className="text-[10px] text-emerald-700 block font-semibold">
                                    مدفوع: {b.paidAmount} ج | متبقي: {b.remainingAmount} ج
                                  </span>
                                </div>
                              </div>

                              {/* TOUCH-FRIENDLY ACTION BUTTONS (Min Height >= 44px) */}
                              <div className="space-y-2 pt-1">
                                
                                {/* 1. INITIAL or PENDING: Primary Confirm Button + Edit */}
                                {isInitialOrPending && (
                                  <div className="space-y-2">
                                    <button
                                      type="button"
                                      disabled={isConfirmingBookingId === b.id}
                                      onClick={() => handleConfirmBooking(b.id)}
                                      className="w-full min-h-[44px] bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                    >
                                      <CheckCircle2 className="w-4 h-4 text-[#DFC066]" />
                                      <span>
                                        {isConfirmingBookingId === b.id ? 'جاري التأكيد والاعتماد...' : 'تأكيد الحجز (اعتماد رسمي)'}
                                      </span>
                                    </button>

                                    <div className="grid grid-cols-2 gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditBooking(b)}
                                        className="min-h-[44px] bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs"
                                      >
                                        <Edit className="w-3.5 h-3.5 text-[#C59B27]" />
                                        <span>تعديل الحجز</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedBooking(b)}
                                        className="min-h-[44px] bg-[#FAF8F5] hover:bg-[#F2ECE1] text-[#7A0C2E] border border-[#E8DCC0] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>تفاصيل ودفعات</span>
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* 2. CONFIRMED: WhatsApp Factory Order Dispatch + Edit */}
                                {isConfirmed && (
                                  <div className="space-y-2">
                                    <button
                                      type="button"
                                      disabled={isGeneratingWhatsapp}
                                      onClick={() => handleOpenFactoryWhatsapp(b.id)}
                                      className="w-full min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                    >
                                      <MessageCircle className="w-4 h-4 text-emerald-100" />
                                      <span>إرسال أمر تشغيل للمصنع عبر واتساب</span>
                                    </button>

                                    <div className="grid grid-cols-2 gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditBooking(b)}
                                        className="min-h-[44px] bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs"
                                      >
                                        <Edit className="w-3.5 h-3.5 text-[#C59B27]" />
                                        <span>تعديل الحجز</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedBooking(b)}
                                        className="min-h-[44px] bg-[#FAF8F5] hover:bg-[#F2ECE1] text-[#7A0C2E] border border-[#E8DCC0] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>تفاصيل ودفعات</span>
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* 3. IN_PRODUCTION or later: WhatsApp Dispatch + Edit + Details */}
                                {!isInitialOrPending && !isConfirmed && (
                                  <div className="space-y-2">
                                    <button
                                      type="button"
                                      disabled={isGeneratingWhatsapp}
                                      onClick={() => handleOpenFactoryWhatsapp(b.id)}
                                      className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all"
                                    >
                                      <MessageCircle className="w-4 h-4 text-emerald-200" />
                                      <span>أمر المصنع عبر واتساب</span>
                                    </button>

                                    <div className="grid grid-cols-2 gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditBooking(b)}
                                        className="min-h-[44px] bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
                                      >
                                        <Edit className="w-3.5 h-3.5 text-[#C59B27]" />
                                        <span>تعديل الحجز</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedBooking(b)}
                                        className="min-h-[44px] bg-[#FAF8F5] hover:bg-[#F2ECE1] text-[#7A0C2E] border border-[#E8DCC0] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>تفاصيل ودفعات</span>
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* Quick Status Selector for Mobile */}
                                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                                  <span className="text-[11px] text-slate-500 shrink-0 font-bold">تغيير الحالة:</span>
                                  <select
                                    value={b.status}
                                    onChange={(e) => handlePromptStatusChange(b, e.target.value as BookingStatus)}
                                    className="flex-1 min-h-[40px] text-xs font-bold bg-[#FAF8F5] border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800 focus:ring-1 focus:ring-[#7A0C2E]"
                                  >
                                    <option value="INITIAL">INITIAL (حجز مبدئي)</option>
                                    <option value="PENDING_CONFIRMATION">PENDING_CONFIRMATION (قيد المراجعة)</option>
                                    <option value="CONFIRMED">CONFIRMED (مؤكد)</option>
                                    <option value="IN_PRODUCTION">IN_PRODUCTION (بالمصنع)</option>
                                    <option value="READY_FOR_DELIVERY">READY_FOR_DELIVERY (جاهز)</option>
                                    <option value="DELIVERED">DELIVERED (تم التسليم)</option>
                                    <option value="CANCELLED">CANCELLED (ملغي)</option>
                                  </select>
                                </div>

                                {/* Customer Confirmation PDF & Cancelled Delete Buttons */}
                                <div className="space-y-2 pt-1 border-t border-slate-100">
                                  {b.status !== 'CANCELLED' && (
                                    <button
                                      type="button"
                                      disabled={b.paidAmount <= 0 || b.status === 'INITIAL' || b.status === 'PENDING_CONFIRMATION'}
                                      onClick={() => setPreviewPdfBooking(b)}
                                      className={`w-full min-h-[40px] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 border transition-all ${
                                        b.paidAmount > 0 && b.status !== 'INITIAL' && b.status !== 'PENDING_CONFIRMATION'
                                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                                          : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                      }`}
                                      title={
                                        b.status === 'INITIAL' || b.status === 'PENDING_CONFIRMATION'
                                          ? 'متاح فقط للحجوزات المؤكدة'
                                          : b.paidAmount <= 0
                                          ? 'يلزم تسجيل دفعة مالية واحدة على الأقل لإصدار إيصال العميل'
                                          : 'عرض وطباعة إيصال العميل الرسمي PDF'
                                      }
                                    >
                                      <FileText className="w-4 h-4 text-[#7A0C2E]" />
                                      <span>إيصال العميل الرسمي (PDF A4)</span>
                                    </button>
                                  )}

                                  {b.status === 'CANCELLED' && (
                                    <button
                                      type="button"
                                      onClick={() => setDeletingCancelledBooking(b)}
                                      className="w-full min-h-[40px] bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 flex items-center justify-center gap-1.5 transition-all shadow-2xs"
                                    >
                                      <Trash2 className="w-4 h-4 text-rose-600" />
                                      <span>حذف هذا الحجز الملغي نهائياً</span>
                                    </button>
                                  )}
                                </div>

                                {/* Test Booking Controls on Mobile */}
                                {b.isTest && (
                                  <div className="grid grid-cols-2 gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingTestBooking(b)}
                                      className="min-h-[40px] bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl border border-blue-200 flex items-center justify-center gap-1"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                      <span>تعديل تجريبي</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingTestBooking(b)}
                                      className="min-h-[40px] bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 flex items-center justify-center gap-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>حذف تجريبي</span>
                                    </button>
                                  </div>
                                )}

                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* 2. Desktop Table (Hidden on Mobile) */}
                      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-[#FAF8F5] text-slate-700 font-bold border-b border-slate-200">
                            <tr>
                              <th className="p-3 w-8 text-center">
                                {filtered.some(b => b.status === 'CANCELLED') && (
                                  <input
                                    type="checkbox"
                                    checked={
                                      filtered.filter(b => b.status === 'CANCELLED').length > 0 &&
                                      filtered.filter(b => b.status === 'CANCELLED').every(b => selectedCancelledBookingIds.includes(b.id))
                                    }
                                    onChange={() => toggleSelectAllCancelled(filtered.filter(b => b.status === 'CANCELLED'))}
                                    className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                                    title="تحديد كل الحجوزات الملغية في الصفحة"
                                  />
                                )}
                              </th>
                              <th className="p-3">رقم الحجز</th>
                              <th className="p-3">العميل والموبايل</th>
                              <th className="p-3">المناسبة والموعد</th>
                              <th className="p-3">المكان</th>
                              <th className="p-3">الوجبات</th>
                              <th className="p-3">المبلغ / المدفوع</th>
                              <th className="p-3">الحالة</th>
                              <th className="p-3 text-center">إجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filtered.map(b => (
                              <tr key={b.id} className={`hover:bg-slate-50 ${b.isTest ? 'bg-purple-50/30' : ''}`}>
                                <td className="p-3 text-center">
                                  {b.status === 'CANCELLED' && (
                                    <input
                                      type="checkbox"
                                      checked={selectedCancelledBookingIds.includes(b.id)}
                                      onChange={() => toggleSelectCancelledBooking(b.id)}
                                      className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                                      title="تحديد لحذف الحجز الملغي"
                                    />
                                  )}
                                </td>
                                <td className="p-3">
                                  <div className="flex items-center gap-1">
                                    <span className="font-mono font-bold text-[#7A0C2E] block">{b.bookingCode}</span>
                                    <button
                                      onClick={() => copyBookingCode(b.bookingCode)}
                                      className="p-1 text-slate-400 hover:text-slate-600 rounded"
                                      title="نسخ رقم الحجز"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-mono">v{b.version}</span>
                                  {b.source && (
                                    <span
                                      className={`inline-block mr-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                                        b.source === 'Facebook Messenger'
                                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                                          : b.source === 'الموقع الإلكتروني'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-slate-100 text-slate-600 border-slate-200'
                                      }`}
                                    >
                                      {b.source}
                                    </span>
                                  )}
                                  {b.isTest && (
                                    <span className="inline-block mr-1 bg-purple-100 text-purple-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-purple-200">
                                      حجز تجريبي
                                    </span>
                                  )}
                                </td>
                                <td className="p-3">
                                  <strong className="text-slate-900 block">{b.customerName}</strong>
                                  <span className="text-slate-500 font-mono text-[11px]" dir="ltr">{b.customerPhone}</span>
                                </td>
                                <td className="p-3">
                                  <span className="block font-medium">{b.eventName}</span>
                                  <span className="text-slate-500 text-[11px]">{b.eventDate} ({b.deliveryTime})</span>
                                </td>
                                <td className="p-3 text-slate-600">
                                  {b.deliveryGovernorate} - {b.deliveryAddress.substring(0, 25)}...
                                </td>
                                <td className="p-3 font-bold text-slate-800">
                                  {b.totalMealsCount} بوكس
                                </td>
                                <td className="p-3">
                                  <strong className="text-[#7A0C2E] block">{b.totalDistributorPrice.toLocaleString()} ج</strong>
                                  <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                                    <span className="text-emerald-700">مدفوع: {b.paidAmount} ج</span>
                                    <span className="text-slate-300">|</span>
                                    <span className="text-rose-700">متبقي: {b.remainingAmount} ج</span>
                                  </div>
                                  <div className="mt-1">
                                    {(() => {
                                      const pInfo = getBookingPaymentStatusInfo(b);
                                      return (
                                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${pInfo.bg}`}>
                                          <span className={`w-1 h-1 rounded-full ${pInfo.dot}`} />
                                          <span>{pInfo.label}</span>
                                        </span>
                                      );
                                    })()}
                                  </div>
                                </td>
                                <td className="p-3">
                                  <select
                                    value={b.status}
                                    onChange={(e) => handlePromptStatusChange(b, e.target.value as BookingStatus)}
                                    className="text-[11px] font-bold bg-[#FAF8F5] border border-slate-300 rounded-md px-1.5 py-1 text-slate-800 focus:ring-1 focus:ring-[#7A0C2E]"
                                  >
                                    <option value="INITIAL">INITIAL (حجز مبدئي)</option>
                                    <option value="PENDING_CONFIRMATION">PENDING_CONFIRMATION (قيد المراجعة)</option>
                                    <option value="CONFIRMED">CONFIRMED (مؤكد)</option>
                                    <option value="IN_PRODUCTION">IN_PRODUCTION (بالمصنع)</option>
                                    <option value="READY_FOR_DELIVERY">READY_FOR_DELIVERY (جاهز)</option>
                                    <option value="DELIVERED">DELIVERED (تم التسليم)</option>
                                    <option value="CANCELLED">CANCELLED (ملغي)</option>
                                  </select>
                                </td>
                                <td className="p-3 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    {(b.status === 'INITIAL' || b.status === 'PENDING_CONFIRMATION') && (
                                      <button
                                        onClick={() => handleConfirmBooking(b.id)}
                                        disabled={isConfirmingBookingId === b.id}
                                        className="px-2 py-1 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold rounded-lg text-[11px] flex items-center gap-1 shadow-2xs"
                                        title="تأكيد الحجز واعتماده رسمياً"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[#DFC066]" />
                                        <span>تأكيد</span>
                                      </button>
                                    )}

                                    {b.status === 'CONFIRMED' && (
                                      <button
                                        onClick={() => handleOpenFactoryWhatsapp(b.id)}
                                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] flex items-center gap-1 shadow-2xs"
                                        title="إرسال أمر تشغيل المصنع عبر واتساب"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                        <span>واتساب المصنع</span>
                                      </button>
                                    )}

                                    {/* Client PDF Receipt Button */}
                                    {b.status !== 'CANCELLED' && (
                                      <button
                                        onClick={() => setPreviewPdfBooking(b)}
                                        disabled={b.paidAmount <= 0 || b.status === 'INITIAL' || b.status === 'PENDING_CONFIRMATION'}
                                        className={`p-1.5 rounded-lg border transition-all ${
                                          b.paidAmount > 0 && b.status !== 'INITIAL' && b.status !== 'PENDING_CONFIRMATION'
                                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                                            : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                                        }`}
                                        title={
                                          b.status === 'INITIAL' || b.status === 'PENDING_CONFIRMATION'
                                            ? 'إيصال PDF متاح فقط للحجوزات المؤكدة'
                                            : b.paidAmount <= 0
                                            ? 'يلزم تسجيل دفعة مالية لإصدار الإيصال'
                                            : 'عرض وطباعة إيصال العميل PDF'
                                        }
                                      >
                                        <FileText className="w-4 h-4 text-[#7A0C2E]" />
                                      </button>
                                    )}

                                    {/* Cancelled Booking Deletion Button */}
                                    {b.status === 'CANCELLED' && (
                                      <button
                                        onClick={() => setDeletingCancelledBooking(b)}
                                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg transition-all"
                                        title="حذف الحجز الملغي نهائياً"
                                      >
                                        <Trash2 className="w-4 h-4 text-rose-600" />
                                      </button>
                                    )}

                                    <button
                                      onClick={() => handleOpenEditBooking(b)}
                                      className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg"
                                      title="تعديل بيانات الحجز"
                                    >
                                      <Edit className="w-4 h-4 text-[#C59B27]" />
                                    </button>

                                    <button
                                      onClick={() => setSelectedBooking(b)}
                                      className="p-1.5 bg-[#7A0C2E]/10 hover:bg-[#7A0C2E]/20 text-[#7A0C2E] rounded-lg"
                                      title="عرض تفاصيل الحجز وتسجيل المدفوعات"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>

                                    {b.isTest && (
                                      <>
                                        <button
                                          onClick={() => setEditingTestBooking(b)}
                                          className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg"
                                          title="تعديل الحجز التجريبي"
                                        >
                                          <Edit className="w-4 h-4" />
                                        </button>
                                        <button
                                          onClick={() => setDeletingTestBooking(b)}
                                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg"
                                          title="حذف الحجز التجريبي"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  );
                })()}

              </div>
            )}

            {/* Tab: CANCELLED BOOKINGS */}
            {activeTab === 'cancelled_bookings' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-rose-100 shadow-2xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-rose-50 text-rose-700 rounded-xl">
                        <XCircle className="w-5 h-5" />
                      </div>
                      <h4 className="font-black text-base text-slate-900">
                        الحجوزات الملغاة (Cancelled Bookings)
                      </h4>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-rose-100 text-rose-800">
                        {bookings.filter(b => b.status === 'CANCELLED').length} حجز ملغي
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      إدارة ومراجعة الحجوزات الملغاة، مع إمكانية الحذف الفردي أو الجماعي الآمن للحجوزات الخالية من أي التزامات مالية.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedCancelledBookingIds.length > 0 && (
                      <button
                        onClick={() => setBulkDeleteCancelledModalOpen(true)}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف الحجوزات الملغاة المحددة ({selectedCancelledBookingIds.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Search & Selection Filter Bar */}
                {(() => {
                  const allCancelled = bookings.filter(b => b.status === 'CANCELLED');
                  const filteredCancelled = allCancelled.filter(b => {
                    if (!cancelledSearchQuery.trim()) return true;
                    const q = cancelledSearchQuery.trim().toLowerCase();
                    return (
                      b.bookingCode.toLowerCase().includes(q) ||
                      b.customerName.toLowerCase().includes(q) ||
                      b.customerPhone.includes(q)
                    );
                  });

                  const allFilteredSelected = filteredCancelled.length > 0 && filteredCancelled.every(b => selectedCancelledBookingIds.includes(b.id));

                  return (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="بحث برقم الحجز، اسم العميل، أو الهاتف..."
                            value={cancelledSearchQuery}
                            onChange={e => setCancelledSearchQuery(e.target.value)}
                            className="w-full pr-9 pl-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]"
                          />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => toggleSelectAllCancelled(filteredCancelled)}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{allFilteredSelected ? 'إلغاء تحديد الكل' : 'تحديد الكل'}</span>
                          </button>

                          {selectedCancelledBookingIds.length > 0 && (
                            <button
                              onClick={() => setSelectedCancelledBookingIds([])}
                              className="px-3 py-2 text-slate-500 hover:text-slate-700 text-xs font-semibold"
                            >
                              إلغاء التحديد
                            </button>
                          )}
                        </div>
                      </div>

                      {filteredCancelled.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                            <XCircle className="w-6 h-6" />
                          </div>
                          <h5 className="font-bold text-slate-700 text-sm">لا توجد حجوزات ملغاة</h5>
                          <p className="text-xs text-slate-400">
                            {cancelledSearchQuery ? 'لا توجد نتائج تطابق معايير البحث الحالية.' : 'قائمة الحجوزات الملغاة فارغة حالياً.'}
                          </p>
                        </div>
                      ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-right text-xs">
                              <thead className="bg-[#FAF8F5] text-slate-700 border-b border-slate-200 font-bold select-none">
                                <tr>
                                  <th className="p-3.5 text-center w-10">
                                    <input
                                      type="checkbox"
                                      checked={allFilteredSelected}
                                      onChange={() => toggleSelectAllCancelled(filteredCancelled)}
                                      className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                                    />
                                  </th>
                                  <th className="p-3.5">كود الحجز</th>
                                  <th className="p-3.5">العميل</th>
                                  <th className="p-3.5">رقم الهاتف</th>
                                  <th className="p-3.5">تاريخ المناسبة</th>
                                  <th className="p-3.5">إجمالي المبلغ</th>
                                  <th className="p-3.5">حالة السداد</th>
                                  <th className="p-3.5 text-center">عدد الدفعات</th>
                                  <th className="p-3.5 text-center">إجراءات</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {filteredCancelled.map(b => {
                                  const payInfo = getBookingPaymentStatusInfo(b);
                                  const paymentsCount = (b.payments || []).length;
                                  return (
                                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                                      <td className="p-3.5 text-center">
                                        <input
                                          type="checkbox"
                                          checked={selectedCancelledBookingIds.includes(b.id)}
                                          onChange={() => toggleSelectCancelledBooking(b.id)}
                                          className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                                        />
                                      </td>
                                      <td className="p-3.5 font-mono font-bold text-[#7A0C2E]">
                                        {b.bookingCode}
                                      </td>
                                      <td className="p-3.5 font-bold text-slate-800">
                                        {b.customerName}
                                      </td>
                                      <td className="p-3.5 font-mono text-slate-600" dir="ltr">
                                        {b.customerPhone}
                                      </td>
                                      <td className="p-3.5 text-slate-600">
                                        {b.eventDate}
                                      </td>
                                      <td className="p-3.5 font-mono font-bold text-slate-900">
                                        {b.totalDistributorPrice?.toLocaleString()} ج.م
                                      </td>
                                      <td className="p-3.5">
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${payInfo.bg}`}>
                                          <span className={`w-1.5 h-1.5 rounded-full ${payInfo.dot}`}></span>
                                          <span>{payInfo.label}</span>
                                        </span>
                                      </td>
                                      <td className="p-3.5 text-center font-mono">
                                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-bold">
                                          {paymentsCount}
                                        </span>
                                      </td>
                                      <td className="p-3.5 text-center">
                                        <button
                                          onClick={() => setDeletingCancelledBooking(b)}
                                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg transition-colors"
                                          title="حذف الحجز الملغي نهائياً"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Tab: DATABASE CLEANUP & TEST BOOKINGS MANAGEMENT */}
            {activeTab === 'db_cleanup' && (
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                {/* Top Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-amber-200 shadow-2xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-amber-50 text-amber-700 rounded-xl">
                        <Database className="w-5 h-5" />
                      </div>
                      <h4 className="font-black text-base text-slate-900">
                        إدارة الحجوزات التجريبية وتنظيف قاعدة البيانات (Production Database Cleanup)
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      فحص مسبق وتنظيف جذري لكافة الحجوزات التجريبية والتوضيحية من PostgreSQL وتخزين JSON مع حماية قاطعة للحجز الحقيقي الوحيد.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={loadDbInventory}
                      disabled={isLoadingInventory}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInventory ? 'animate-spin' : ''}`} />
                      <span>إعادة الفحص المسبق</span>
                    </button>

                    {selectedCleanupIds.length > 0 && (
                      <button
                        onClick={() => setCleanupModalOpen(true)}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف المحدد نهائياً ({selectedCleanupIds.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Success / Error Alerts */}
                {cleanupSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span className="font-bold">{cleanupSuccess}</span>
                    </div>
                    <button onClick={() => setCleanupSuccess(null)} className="text-emerald-600 hover:text-emerald-800">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {cleanupError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <span className="font-bold">{cleanupError}</span>
                    </div>
                    <button onClick={() => setCleanupError(null)} className="text-rose-600 hover:text-rose-800">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Sacred Real Booking Permanent Protection Card */}
                <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 p-4 sm:p-5 rounded-2xl border-2 border-emerald-300 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs shrink-0">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h5 className="font-black text-sm text-emerald-950">
                          الحجز الحقيقي المؤكد والوحيد المحمي تماماً:
                        </h5>
                        <span className="font-mono font-black text-sm px-2.5 py-0.5 rounded-lg bg-emerald-700 text-white shadow-2xs">
                          CLB-2026-5131
                        </span>
                      </div>
                      <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                        العميل: <strong>أحمد عصام الدين حسين</strong> • الهاتف: <strong dir="ltr">01158855911</strong> • المناسبة: <strong>حفل زفاف</strong> • الصنف: <strong>Sale-05 (200 وجبة)</strong> • الإجمالي: <strong>18,000 ج.م</strong>
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 text-[11px] text-emerald-900 font-bold">
                        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>مستثنى ومحمي برمجياً وفي قاعدة البيانات ضد أي تعديل أو حذف تلقائي أو جماعي.</span>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-900 rounded-xl text-xs font-black border border-emerald-300">
                      <Lock className="w-3.5 h-3.5 text-emerald-700" />
                      <span>محمي نهائياً</span>
                    </span>
                  </div>
                </div>

                {/* Statistics Cards */}
                {dbInventory && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                      <div className="text-slate-400 text-xs font-bold mb-1">إجمالي الحجوزات</div>
                      <div className="text-2xl font-black text-slate-800 font-mono">{dbInventory.summary.total}</div>
                      <div className="text-[10px] text-slate-400 mt-1">كافة السجلات المسجلة</div>
                    </div>

                    <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200">
                      <div className="text-emerald-700 text-xs font-bold mb-1">حجز حقيقي معتمد</div>
                      <div className="text-2xl font-black text-emerald-700 font-mono">{dbInventory.summary.protectedReal}</div>
                      <div className="text-[10px] text-emerald-600 mt-1">CLB-2026-5131 محمي</div>
                    </div>

                    <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-200">
                      <div className="text-rose-700 text-xs font-bold mb-1">حجوزات تجريبية مؤكدة</div>
                      <div className="text-2xl font-black text-rose-700 font-mono">{dbInventory.summary.confirmedTest}</div>
                      <div className="text-[10px] text-rose-600 mt-1">اختبارات ومحاكاة</div>
                    </div>

                    <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200">
                      <div className="text-amber-700 text-xs font-bold mb-1">بيانات تجريبية وتوضيحية</div>
                      <div className="text-2xl font-black text-amber-700 font-mono">{dbInventory.summary.legacyDemo}</div>
                      <div className="text-[10px] text-amber-600 mt-1">حجوزات ديمو سابقة</div>
                    </div>
                  </div>
                )}

                {/* Selection Tools & Filter Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={selectAllConfirmedTestBookings}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition-colors"
                    >
                      تحديد الحجوزات التجريبية المؤكدة ({dbInventory?.summary.confirmedTest || 0})
                    </button>

                    <button
                      onClick={selectAllTestAndDemoBookings}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs rounded-xl border border-amber-200 transition-colors"
                    >
                      تحديد كافة البيانات التجريبية والتوضيحية ({((dbInventory?.summary.confirmedTest || 0) + (dbInventory?.summary.legacyDemo || 0))})
                    </button>

                    {selectedCleanupIds.length > 0 && (
                      <button
                        onClick={() => setSelectedCleanupIds([])}
                        className="px-3 py-1.5 text-slate-500 hover:text-slate-700 text-xs font-bold"
                      >
                        إلغاء التحديد ({selectedCleanupIds.length})
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={cleanupFilterType}
                      onChange={e => setCleanupFilterType(e.target.value as any)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]"
                    >
                      <option value="all">كافة السجلات</option>
                      <option value="confirmed_test">حجوزات تجريبية مؤكدة</option>
                      <option value="legacy_demo">بيانات تجريبية وتوضيحية</option>
                    </select>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="بحث بالكود أو الاسم..."
                        value={cleanupSearchQuery}
                        onChange={e => setCleanupSearchQuery(e.target.value)}
                        className="pr-8 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A0C2E] w-40"
                      />
                    </div>
                  </div>
                </div>

                {/* Inventory Table */}
                {(() => {
                  const all = dbInventory?.allBookings || [];
                  const filtered = all.filter(b => {
                    if (cleanupFilterType === 'confirmed_test' && b.classification !== 'CONFIRMED_TEST') return false;
                    if (cleanupFilterType === 'legacy_demo' && b.classification !== 'LEGACY_DEMO') return false;
                    if (cleanupSearchQuery.trim()) {
                      const q = cleanupSearchQuery.trim().toLowerCase();
                      return (
                        b.bookingCode.toLowerCase().includes(q) ||
                        b.customerName.toLowerCase().includes(q) ||
                        b.customerPhone.includes(q)
                      );
                    }
                    return true;
                  });

                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead className="bg-[#FAF8F5] text-slate-700 border-b border-slate-200 font-bold select-none">
                            <tr>
                              <th className="p-3 text-center w-10">تحديد</th>
                              <th className="p-3">كود الحجز</th>
                              <th className="p-3">العميل</th>
                              <th className="p-3">رقم الهاتف</th>
                              <th className="p-3">تاريخ الإنشاء</th>
                              <th className="p-3">حالة الحجز</th>
                              <th className="p-3">التصنيف</th>
                              <th className="p-3 text-center">إجراء فردي</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filtered.map(b => {
                              const isProtected = b.classification === 'PROTECTED_REAL';
                              return (
                                <tr
                                  key={b.id}
                                  className={`hover:bg-slate-50 transition-colors ${
                                    isProtected ? 'bg-emerald-50/40 font-bold' : ''
                                  }`}
                                >
                                  <td className="p-3 text-center">
                                    {isProtected ? (
                                      <span title="محمي تماماً من الحذف">
                                        <Lock className="w-4 h-4 text-emerald-600 mx-auto" />
                                      </span>
                                    ) : (
                                      <input
                                        type="checkbox"
                                        checked={selectedCleanupIds.includes(b.id)}
                                        onChange={() => toggleSelectCleanupBooking(b.id)}
                                        className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                                      />
                                    )}
                                  </td>
                                  <td className="p-3 font-mono font-bold text-[#7A0C2E]">
                                    {b.bookingCode}
                                  </td>
                                  <td className="p-3 text-slate-800">
                                    {b.customerName}
                                  </td>
                                  <td className="p-3 font-mono text-slate-600" dir="ltr">
                                    {b.customerPhone}
                                  </td>
                                  <td className="p-3 text-slate-500 text-[11px]">
                                    {b.createdAt ? new Date(b.createdAt).toLocaleDateString('ar-EG') : '-'}
                                  </td>
                                  <td className="p-3">
                                    <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold bg-slate-100 text-slate-700">
                                      {b.status}
                                    </span>
                                  </td>
                                  <td className="p-3">
                                    {isProtected ? (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                        <ShieldCheck className="w-3 h-3 text-emerald-700" />
                                        <span>حجز حقيقي محمي من الحذف</span>
                                      </span>
                                    ) : b.classification === 'CONFIRMED_TEST' ? (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                        <span>حجز تجريبي مؤكد</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                        <span>بيانات تجريبية وتوضيحية</span>
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 text-center">
                                    {isProtected ? (
                                      <span className="text-[11px] text-emerald-700 font-bold">محمي</span>
                                    ) : (
                                      <button
                                        onClick={() => setSingleDeletingTestBooking(b)}
                                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg transition-colors"
                                        title="حذف هذا الحجز نهائياً"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Tab 3: FACTORY ORDERS */}
            {activeTab === 'factory_orders' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">
                      أوامر تشغيل المصنع والمطبخ المركزي (Kitchen Work Orders)
                    </h4>
                    <p className="text-xs text-slate-500">
                      معلومات التشغيل والتعبئة الصافية (الكميات، المكونات، المواعيد) - خالية تماماً من أسعار وهوامش ربح الموزع.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {factoryOrders.map(fo => {
                    const linkedBooking = bookings.find(b => b.id === fo.bookingId || b.bookingCode === fo.bookingCode);
                    const legacyBoilerplate = 'العلبة البيضاء الرسمية المعتمدة لـ Celebre Catering. وضع شوكة ومنديل معطر مع كل وجبة. فحص الجودة وتاريخ التعبئة.';
                    const customOrderNote = (fo.packagingNotes || '').replace(legacyBoilerplate, '').trim();

                    return (
                    <div key={fo.id} className="p-4 bg-white rounded-2xl border-2 border-[#EBDDC3] shadow-xs space-y-3">
                      
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div>
                          <span className="font-mono font-black text-sm text-[#7A0C2E]">{fo.orderNumber}</span>
                          <span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded mr-2 font-bold text-slate-600">
                            v{fo.version} (حجز: {fo.bookingCode})
                          </span>
                        </div>
                        <select
                          value={fo.status}
                          onChange={(e) => handleUpdateFactoryOrderStatus(fo.id, e.target.value as any)}
                          className="text-xs font-bold bg-[#FAF8F5] border border-slate-300 rounded-lg px-2 py-1"
                        >
                          <option value="PENDING">PENDING (قيد الانتظار)</option>
                          <option value="PREPARING">PREPARING (جاري التجهيز)</option>
                          <option value="COMPLETED">COMPLETED (اكتمل وجاهز)</option>
                        </select>
                      </div>

                      <div className="text-xs space-y-1 text-slate-700 bg-[#FAF8F5] p-3 rounded-xl border border-slate-200/70">
                        {linkedBooking && (
                          <div>
                            بيانات العميل: <strong className="text-slate-900">{linkedBooking.customerName}</strong>
                            <span className="text-slate-600 mr-1" dir="ltr">({linkedBooking.customerPhone})</span>
                          </div>
                        )}
                        {linkedBooking?.eventName && (
                          <div>المناسبة: <strong className="text-slate-900">{linkedBooking.eventName}</strong></div>
                        )}
                        <div>التاريخ: <strong className="text-slate-900">{fo.eventDate}</strong> <span className="mx-1">•</span> الوقت: <strong className="text-slate-900">{fo.deliveryTime}</strong></div>
                        <div>مكان التسليم: <strong className="text-slate-900">{fo.deliveryLocation}</strong></div>
                      </div>

                      {/* Items checklist */}
                      <div className="bg-[#FAF8F5] p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                        <span className="font-bold text-slate-700 block text-[11px]">
                          تفاصيل الطلب ({fo.items.length} {fo.items.length > 1 ? 'أصناف' : 'صنف'}):
                        </span>
                        {fo.items.map((it, idx) => {
                          const norm = (s?: string) => (s || '').replace(/\s+/g, ' ').trim();
                          const matchedMeal = meals.find(m => m.code === it.mealCode);
                          const isExactMatch = matchedMeal && (!it.ingredients || norm(it.ingredients) === norm(matchedMeal.ingredients));
                          const imgSrc = isExactMatch && matchedMeal?.image?.trim() ? matchedMeal.image : '';
                          return (
                            <div key={idx} className="border-b border-slate-200/60 pb-2 last:border-none flex items-start gap-2.5">
                              <div className="w-16 sm:w-20 aspect-4/3 rounded-lg overflow-hidden bg-white border border-[#E5D7B7] shrink-0">
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={`وجبة ${it.mealCode}`}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center bg-amber-50 text-amber-900">
                                    <span className="font-mono font-black text-[9px] text-[#7A0C2E]">{it.mealCode}</span>
                                    <span className="text-[8px] font-bold leading-tight mt-0.5">
                                      {matchedMeal && !isExactMatch ? 'عرض تاريخي' : 'بدون صورة'}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap justify-between gap-1 font-bold text-slate-900">
                                  <span>• {!it.mealName || it.mealName === it.mealCode ? it.mealCode : `${it.mealName} (${it.mealCode})`} - {it.quantity} وجبة</span>
                                  <span className="text-[#7A0C2E]">{it.specialInstructions}</span>
                                </div>
                                {currentUser?.role !== 'factory' && (() => {
                                  const unitFact = it.unitFactoryPrice ?? (it.quantity ? Math.round((it.totalFactoryPrice || 0) / it.quantity) : 0);
                                  const totalFact = it.totalFactoryPrice ?? unitFact * (it.quantity || 0);
                                  return (
                                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-bold">
                                      <span className="text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200 font-mono">
                                        سعر المصنع للوجبة: {unitFact.toLocaleString('ar-EG')} ج.م
                                      </span>
                                      <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-mono">
                                        الإجمالي: {totalFact.toLocaleString('ar-EG')} ج.م
                                      </span>
                                    </div>
                                  );
                                })()}
                                <p className="text-[11px] text-slate-600 mt-0.5">{it.ingredients}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {customOrderNote && (
                        <div className="text-[11px] text-slate-700 bg-amber-50/60 p-2 rounded-lg border border-amber-200">
                          <strong>ملاحظات الطلب: </strong> {customOrderNote}
                        </div>
                      )}

                      {/* Factory Financial Account & Status (admin only) */}
                      {currentUser?.role !== 'factory' && (
                        <div className="bg-[#FCFBF9] p-3 rounded-xl border border-[#EBDDC3] space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                              <DollarSign className="w-3.5 h-3.5 text-[#7A0C2E]" />
                              <span>حساب تشغيل المصنع المالي</span>
                            </span>
                            {(() => {
                              const pInfo = getFactoryPaymentStatusInfo(fo);
                              return (
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${pInfo.bg} ${pInfo.border}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${pInfo.dot}`} />
                                  <span>{pInfo.label}</span>
                                </span>
                              );
                            })()}
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                              <span className="text-[10px] text-slate-500 block">إجمالي المصنع</span>
                              <strong className="text-slate-900 font-bold font-mono">
                                {(fo.factoryCostTotal || 0).toLocaleString('ar-EG')} ج
                              </strong>
                            </div>
                            <div className="bg-white p-2 rounded-lg border border-emerald-200 shadow-2xs">
                              <span className="text-[10px] text-emerald-700 block">المسدد للمصنع</span>
                              <strong className="text-emerald-800 font-bold font-mono">
                                {(fo.paidToFactoryAmount || 0).toLocaleString('ar-EG')} ج
                              </strong>
                            </div>
                            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                              <span className="text-[10px] text-slate-500 block">
                                {(fo.remainingToFactoryAmount ?? 0) < 0 ? 'سداد بالزيادة' : 'المتبقي للمصنع'}
                              </span>
                              <strong className={`font-bold font-mono ${(fo.remainingToFactoryAmount ?? 0) < 0 ? 'text-purple-700' : (fo.remainingToFactoryAmount ?? 0) === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {(fo.remainingToFactoryAmount ?? 0) < 0 
                                  ? `+${Math.abs(fo.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج` 
                                  : `${(fo.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج`}
                              </strong>
                            </div>
                          </div>
                          {fo.payments && fo.payments.filter(p => p.status === 'VALID').length > 0 && (
                            <div className="pt-1.5 border-t border-[#EBDDC3]/70 space-y-1">
                              {fo.payments.filter(p => p.status === 'VALID').slice(0, 3).map((p) => (
                                <div key={p.id} className="flex items-center justify-between text-[11px] text-slate-600">
                                  <span className="flex items-center gap-1.5">
                                    <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                      p.paymentType === 'DEPOSIT' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                                    }`}>
                                      {getFactoryPaymentTypeLabel(p.paymentType)}
                                    </span>
                                    <span>{getFactoryPaymentMethodLabel(p.method)}</span>
                                    <span className="font-mono text-slate-400">{p.date}</span>
                                  </span>
                                  <strong className="font-mono text-emerald-800">{p.amount.toLocaleString('ar-EG')} ج</strong>
                                </div>
                              ))}
                              {fo.payments.filter(p => p.status === 'VALID').length > 3 && (
                                <div className="text-[10px] text-slate-400">
                                  + {fo.payments.filter(p => p.status === 'VALID').length - 3} دفعات أخرى...
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                        {currentUser?.role !== 'factory' && (
                          <button
                            type="button"
                            onClick={() => handleOpenFactoryPaymentsModal(fo)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#7A0C2E] hover:bg-[#5E0923] text-white font-bold text-xs rounded-lg transition-colors shadow-2xs"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>إدارة دفعات المصنع ({fo.payments?.length || 0})</span>
                          </button>
                        )}
                        {currentUser?.role !== 'factory' && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditFactoryOrder(fo)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs rounded-lg border border-blue-300 transition-colors shadow-2xs"
                            title="تعديل أصناف وبيانات أمر المصنع والدفعات (العربون والدفعات)"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-700" />
                            <span>تعديل الأمر والدفعات (v{fo.version})</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintingFactoryOrder(fo)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F5] hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg border border-slate-300 mr-auto"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>معاينة وطباعة أمر المصنع</span>
                        </button>
                      </div>

                    </div>
                    );
                  })}

                  {factoryOrders.length === 0 && (
                    <div className="col-span-2 text-center py-12 text-slate-400 text-xs">
                      لا توجد أوامر تشغيل صادرة للمصنع حتى الآن.
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* Tab 4: MENU MANAGEMENT */}
            {activeTab === 'menu' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">
                      القائمة المركزية للوجبات الـ{meals.length} (Central Meals Catalog)
                    </h4>
                    <p className="text-xs text-slate-500">
                      تحديث أسعار الموزع وسعر المصنع السري وحالة التفعيل. لا تتأثر الحجوزات السابقة بالتحديث وتظل محتفظة بالأسعار التاريخية وقت إنشائها.
                    </p>
                  </div>
                </div>

                {meals.some((m) => m.isActive && (!m.image || !m.image.trim())) && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">
                    تنبيه للإدارة: توجد وجبات مفعلة ينقصها ربط صورة معتمدة ({meals.filter((m) => m.isActive && (!m.image || !m.image.trim())).map((m) => m.code).join('، ')}). لن يتم استبدالها بصور غير مطابقة في الموقع أو ملف PDF.
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {meals.map(m => (
                    <div key={m.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
                      <div className="aspect-4/3 w-full rounded-xl overflow-hidden bg-[#FAF8F5] border border-[#E5D7B7]">
                        {m.image && m.image.trim() ? (
                          <img
                            src={m.image}
                            alt={`صورة ${m.code}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-amber-50 text-amber-900">
                            <span className="font-mono font-black text-xs text-[#7A0C2E]">{m.code}</span>
                            <span className="text-[11px] font-bold mt-1">تنبيه: ينقص هذا العرض صورة</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="font-mono font-bold text-sm text-[#7A0C2E] bg-[#FAF8F5] px-2 py-0.5 rounded border border-[#EBDDC3]">
                          {m.code}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${m.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {m.isActive ? 'مفعلة بالمنيو' : 'معطلة'}
                        </span>
                      </div>

                      {m.name && m.name !== m.code && (
                        <h5 className="font-bold text-xs text-slate-800">{m.name}</h5>
                      )}
                      <p className="text-[11px] text-slate-600 line-clamp-3 leading-relaxed bg-[#FAF8F5] p-2 rounded-lg">
                        {m.ingredients}
                      </p>

                      <div className="pt-2 border-t flex items-center justify-between text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">سعر الموزع:</span>
                          <strong className="text-[#7A0C2E] text-base">{m.distributorPrice} ج</strong>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-400 block">سعر المصنع (سري):</span>
                          <strong className="text-slate-800 text-base">{m.factoryPrice} ج</strong>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-400 block">الربح للوجبة:</span>
                          <strong className="text-emerald-700 text-base">
                            {(m.distributorPrice - (m.factoryPrice || 0))} ج
                          </strong>
                        </div>
                      </div>

                      <button
                        onClick={() => setEditingMeal(m)}
                        className="w-full py-1.5 bg-[#FAF8F5] hover:bg-[#7A0C2E] text-[#7A0C2E] hover:text-white font-bold text-xs rounded-xl border border-[#C59B27] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>تعديل الأسعار والمكونات</span>
                      </button>
                    </div>
                  ))}
                </div>

              </div>
            )}

            {/* Tab 5: AUDIT LOGS */}
            {activeTab === 'audit' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-3">
                <h4 className="font-bold text-slate-800 text-sm mb-2">سجل العمليات والتدقيق (Changelog Audit Trail)</h4>
                <div className="space-y-2">
                  {auditLogs.map(log => (
                    <div key={log.id} className="p-3 bg-white rounded-xl border border-slate-200 text-xs flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-[#7A0C2E]">{log.action}</strong>
                          <span className="text-slate-500">• {log.performedBy}</span>
                        </div>
                        <p className="text-slate-700 mt-1">{log.details}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap font-mono">
                        {new Date(log.timestamp).toLocaleString('ar-EG')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 6: SYSTEM & SUPABASE / VERCEL SETTINGS */}
            {activeTab === 'system' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs sm:text-sm">
                
                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-600" />
                    <h4 className="font-bold text-base text-slate-900">حالة قاعدة البيانات (PostgreSQL / Supabase)</h4>
                  </div>

                  <p className="text-slate-600 leading-relaxed">
                    نظام Celebre Catering مهيأ للربط المباشر مع قاعدة بيانات <strong>Supabase / PostgreSQL</strong> عبر متغير البيئة <code>DATABASE_URL</code>.
                  </p>

                  <div className="bg-[#FAF8F5] p-3.5 rounded-xl border border-[#E8DCC0] space-y-2 font-mono text-xs">
                    <div><strong>الحالة الحالية:</strong> <span className="text-emerald-700 font-bold">نشط ومتصل بقاعدة البيانات</span></div>
                    <div><strong>الدومين المستهدف للإنتاج:</strong> <span className="text-[#7A0C2E]">https://celebre-eg.com</span></div>
                    <div><strong>طريقة النشر:</strong> جاهز للنشر على منصة Vercel كـ Serverless / Edge Function أو Node Full-Stack.</div>
                  </div>
                </div>

                <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-base text-slate-900">متغيرات البيئة للإنتاج على Vercel:</h4>
                  <pre className="p-3 bg-slate-900 text-emerald-400 rounded-xl overflow-x-auto text-xs font-mono" dir="ltr">
{`# Database (Supabase PostgreSQL Connection Pooler)
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"

# Admin initial credentials
ADMIN_PASSWORD="YourSecurePassword2026"
JWT_SECRET="celebre-catering-jwt-super-secret-key-2026"

# Domain
APP_URL="https://celebre-eg.com"`}
                  </pre>
                </div>

              </div>
            )}

            {/* Tab 7: CHANGE ADMIN PASSWORD */}
            {activeTab === 'password' && (
              <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-xl mx-auto w-full">
                <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-[#E8DCC0] shadow-sm space-y-6">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-2xl bg-[#7A0C2E]/10 text-[#7A0C2E] flex items-center justify-center border border-[#7A0C2E]/20">
                      <Key className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-[#560820]">تغيير كلمة مرور الإداري</h4>
                      <p className="text-xs text-slate-500">
                        قم بتعيين كلمة مرور جديدة قوية لحساب المشرف الحالي ({currentUser?.username})
                      </p>
                    </div>
                  </div>

                  {passwordSuccess && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>{passwordSuccess}</span>
                    </div>
                  )}

                  {passwordError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{passwordError}</span>
                    </div>
                  )}

                  <form onSubmit={handleChangePassword} className="space-y-4 text-right">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        كلمة المرور الحالية
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="أدخل كلمة المرور الحالية..."
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        كلمة المرور الجديدة
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="كلمة مرور جديدة (8 أحرف على الأقل)..."
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block mt-1">
                        يجب أن تتكون من 8 خانات على الأقل وتجمع بين الحروف والأرقام.
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        تأكيد كلمة المرور الجديدة
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="أعد إدخال كلمة المرور الجديدة..."
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isChangingPassword}
                        className="w-full py-3 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Shield className="w-4 h-4 text-[#DFC066]" />
                        <span>{isChangingPassword ? 'جاري الحفظ والتشفير...' : 'حفظ كلمة المرور الجديدة وإلغاء الجلسات القديمة'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 space-y-1">
                    <strong>ملاحظة أمنية:</strong>
                    <p>
                      عند تغيير كلمة المرور، سيتم تشفيرها فوراً بخوارزمية bcrypt، وحفظها في قاعدة بيانات Supabase PostgreSQL، وإلغاء جميع الجلسات النشطة على الخادم، مما يفرض إعادة تسجيل الدخول بكلمة المرور الجديدة.
                    </p>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Selected Booking Modal */}
        {selectedBooking && (
          <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-3xl rounded-3xl p-5 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5 text-right" dir="rtl">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2.5 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-2xl">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-[#7A0C2E] text-xl tracking-tight">{selectedBooking.bookingCode}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">v{selectedBooking.version}</span>
                      {selectedBooking.source && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${
                            selectedBooking.source === 'Facebook Messenger'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : selectedBooking.source === 'الموقع الإلكتروني'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {selectedBooking.source}
                        </span>
                      )}
                      {selectedBooking.isTest && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold border border-amber-300">
                          حجز تجريبي
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">تفاصيل الحجز وإدارة الحالة والتحصيلات المالية</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Status Dropdown inside modal header */}
                  <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-600 px-1">الحالة:</span>
                    <select
                      value={selectedBooking.status}
                      onChange={(e) => handlePromptStatusChange(selectedBooking, e.target.value as BookingStatus)}
                      className={`text-xs font-black rounded-xl px-2.5 py-1.5 border focus:outline-none transition-colors cursor-pointer ${
                        getStatusInfo(selectedBooking.status).bg
                      }`}
                    >
                      <option value="INITIAL">حجز مبدئي</option>
                      <option value="PENDING_CONFIRMATION">قيد المراجعة</option>
                      <option value="CONFIRMED">مؤكد ومعتمد</option>
                      <option value="IN_PRODUCTION">بالمصنع قيد التجهيز</option>
                      <option value="READY_FOR_DELIVERY">جاهز للتسليم</option>
                      <option value="DELIVERED">تم التسليم النهائي</option>
                      <option value="CANCELLED">ملغي</option>
                    </select>
                  </div>

                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Customer & Event Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs bg-[#FAF8F5] p-4 rounded-2xl border border-slate-200">
                <div className="space-y-0.5">
                  <span className="text-slate-500 block">اسم العميل:</span>
                  <strong className="text-slate-900 text-sm font-black">{selectedBooking.customerName}</strong>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 block">رقم الهاتف:</span>
                  <strong className="text-slate-900 font-mono text-sm" dir="ltr">{selectedBooking.customerPhone}</strong>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 block">المناسبة وموعد التسليم:</span>
                  <strong className="text-slate-900">{selectedBooking.eventName}</strong>
                  <p className="text-[11px] text-slate-600 font-semibold">{selectedBooking.eventDate} ({selectedBooking.deliveryTime})</p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-500 block">عنوان التوصيل:</span>
                  <span className="text-slate-800 font-semibold">{selectedBooking.deliveryGovernorate} - {selectedBooking.deliveryAddress}</span>
                </div>
              </div>

              {/* SECTION: Financials and Payments (المدفوعات والتحصيلات) */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl border-2 border-[#7A0C2E]/15 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-slate-900 text-sm sm:text-base">المدفوعات والتحصيلات المالية</span>
                    {(() => {
                      const payInfo = getBookingPaymentStatusInfo(selectedBooking);
                      return (
                        <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${payInfo.bg}`}>
                          {payInfo.label}
                        </span>
                      );
                    })()}
                  </div>

                  <button
                    onClick={() => {
                      setPaymentAmount('');
                      setPaymentNotes('');
                      setPaymentReceiptNumber('');
                      setAllowOverpayment(false);
                      setPaymentError(null);
                      setIsPaymentModalOpen(true);
                    }}
                    className="min-h-[44px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>تسجيل دفعة مالية جديدة</span>
                  </button>
                </div>

                {/* 4 Financial Metric Cards */}
                {(() => {
                  const total = selectedBooking.totalDistributorPrice || 0;
                  const paid = selectedBooking.paidAmount || 0;
                  const remaining = selectedBooking.remainingAmount ?? (total - paid);
                  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                          <span className="text-[11px] font-semibold text-slate-500 block mb-1">إجمالي الحجز (الموزع)</span>
                          <span className="text-sm sm:text-base font-black text-[#7A0C2E] font-mono">
                            {total.toLocaleString('ar-EG')} ج
                          </span>
                        </div>

                        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                          <span className="text-[11px] font-semibold text-emerald-800 block mb-1">المسدّد فعلياً</span>
                          <span className="text-sm sm:text-base font-black text-emerald-700 font-mono">
                            {paid.toLocaleString('ar-EG')} ج
                          </span>
                        </div>

                        <div className={`p-3 rounded-xl border ${remaining > 0 ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'}`}>
                          <span className={`text-[11px] font-semibold block mb-1 ${remaining > 0 ? 'text-rose-800' : 'text-slate-500'}`}>
                            المتبقي على العميل
                          </span>
                          <span className={`text-sm sm:text-base font-black font-mono ${remaining > 0 ? 'text-rose-700' : 'text-slate-600'}`}>
                            {remaining.toLocaleString('ar-EG')} ج
                          </span>
                        </div>

                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-semibold text-amber-900">نسبة السداد</span>
                            <span className="text-xs font-black text-amber-900 font-mono">{pct}%</span>
                          </div>
                          <div className="w-full bg-amber-200/70 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-[#DFC066] h-full rounded-full transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Payments History List */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-700">سجل المدفوعات والعمليات:</span>
                    <span className="text-[11px] text-slate-400">
                      ({selectedBooking.payments?.filter(p => p.status !== 'CANCELLED').length || 0} دفعة معتمدة)
                    </span>
                  </div>

                  {(!selectedBooking.payments || selectedBooking.payments.length === 0) ? (
                    <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                      لم يتم تسجيل أي دفعات مالية لهذا الحجز حتى الآن. يمكنك تسجيل دفعة مبدئية أو تحصيل جزئي بالضغط على «تسجيل دفعة مالية جديدة».
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {selectedBooking.payments.map((p) => {
                        const isCancelled = p.status === 'CANCELLED';
                        const methodArabic: Record<string, string> = {
                          instapay: 'إنستاباي (InstaPay)',
                          vodafone_cash: 'فودافون كاش (Vodafone Cash)',
                          cash: 'نقداً (كاش)',
                          bank_transfer: 'تحويل بنكي',
                          other: 'طريقة دفع أخرى'
                        };

                        return (
                          <div
                            key={p.id}
                            className={`p-3 rounded-xl border text-xs transition-all ${
                              isCancelled
                                ? 'bg-slate-100/70 border-slate-300 opacity-60'
                                : 'bg-emerald-50/40 border-emerald-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className={`font-mono font-black text-sm ${isCancelled ? 'line-through text-slate-500' : 'text-emerald-800'}`}>
                                  {p.amount.toLocaleString('ar-EG')} ج
                                </span>
                                <span className="text-slate-600 font-semibold">
                                  ({methodArabic[p.method] || p.method})
                                </span>
                                {isCancelled ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                    ملغاة / مستردة
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    معتمدة
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-slate-500 font-mono">{p.date}</span>
                                {!isCancelled && (
                                  <button
                                    onClick={() => {
                                      setCancellingPayment({ payment: p, booking: selectedBooking });
                                      setCancelPaymentReason('');
                                      setCancelPaymentError(null);
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                                    title="إلغاء وعكس الدفعة"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>إلغاء وعكس</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                              {p.receiptNumber && (
                                <span>رقم الإيصال/المرجع: <strong className="font-mono text-slate-800">{p.receiptNumber}</strong></span>
                              )}
                              {p.recordedBy && (
                                <span>المسؤول: <strong className="text-slate-800">{p.recordedBy}</strong></span>
                              )}
                              {p.notes && !isCancelled && (
                                <span className="text-slate-500">ملاحظات: {p.notes}</span>
                              )}
                            </div>

                            {isCancelled && (
                              <div className="mt-1.5 pt-1.5 border-t border-slate-200 text-[11px] text-rose-700 bg-rose-50/50 p-1.5 rounded">
                                <strong>سبب الإلغاء:</strong> {p.cancelReason || p.notes || 'إلغاء إداري'}
                                {p.cancelledBy && <span className="mr-2 text-slate-500">| بواسطة: {p.cancelledBy}</span>}
                                {p.cancelledAt && <span className="mr-2 text-slate-500">| في: {new Date(p.cancelledAt).toLocaleString('ar-EG')}</span>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Linked Factory Orders & Factory Payments Management (Directly inside Booking Details) */}
              {currentUser?.role !== 'factory' && (() => {
                const linkedOrdersMap = new Map<string, FactoryOrder>();
                for (const fo of selectedBooking.factoryOrders || []) {
                  linkedOrdersMap.set(fo.id || fo.orderNumber, fo);
                }
                for (const fo of factoryOrders) {
                  if (fo.bookingId === selectedBooking.id || fo.bookingCode === selectedBooking.bookingCode) {
                    linkedOrdersMap.set(fo.id || fo.orderNumber, fo);
                  }
                }
                const linkedFactoryOrders = Array.from(linkedOrdersMap.values());

                return (
                  <div className="bg-[#FCFBF9] p-4 rounded-2xl border border-[#EBDDC3] space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#7A0C2E] flex items-center gap-1.5 text-sm">
                        <Package className="w-4 h-4 text-[#C59B27]" />
                        <span>أوامر وحسابات تشغيل المصنع (المدفوعات والعربون)</span>
                      </span>
                      <span className="text-[11px] text-slate-500 font-bold">
                        ({linkedFactoryOrders.length} {linkedFactoryOrders.length === 1 ? 'أمر مصنع' : 'أوامر مصنع'})
                      </span>
                    </div>

                    {linkedFactoryOrders.length === 0 ? (
                      <div className="p-3.5 bg-white rounded-xl border border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-600 text-[11px]">
                          لم يُصدر أمر تشغيل مصنع لهذا الحجز بعد. يمكنك إصدار أمر المصنع أولاً لتسجيل العربون ودفعات المصنع عليه.
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenFactoryReview(selectedBooking.id)}
                          disabled={isLoadingFactoryPreview}
                          className="px-3.5 py-2 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <Package className="w-3.5 h-3.5 text-[#DFC066]" />
                          <span>إصدار أمر تشغيل المصنع</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {linkedFactoryOrders.map((fo) => {
                          const pInfo = getFactoryPaymentStatusInfo(fo);
                          const validPays = (fo.payments || []).filter(p => p.status === 'VALID');
                          return (
                            <div key={fo.id || fo.orderNumber} className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5 shadow-2xs">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-sm text-[#7A0C2E]">{fo.orderNumber}</span>
                                  <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-bold text-slate-600">v{fo.version}</span>
                                </div>
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${pInfo.bg} ${pInfo.border}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${pInfo.dot}`} />
                                  <span>{pInfo.label}</span>
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="bg-[#FAF8F5] p-2 rounded-lg border border-slate-200">
                                  <span className="text-[10px] text-slate-500 block">إجمالي المصنع</span>
                                  <strong className="font-mono font-black text-slate-900">
                                    {(fo.factoryCostTotal || 0).toLocaleString('ar-EG')} ج
                                  </strong>
                                </div>
                                <div className="bg-emerald-50/70 p-2 rounded-lg border border-emerald-200">
                                  <span className="text-[10px] text-emerald-700 block">المسدد للمصنع</span>
                                  <strong className="font-mono font-black text-emerald-800">
                                    {(fo.paidToFactoryAmount || 0).toLocaleString('ar-EG')} ج
                                  </strong>
                                </div>
                                <div className="bg-[#FAF8F5] p-2 rounded-lg border border-slate-200">
                                  <span className="text-[10px] text-slate-500 block">
                                    {(fo.remainingToFactoryAmount ?? 0) < 0 ? 'سداد بالزيادة' : 'المتبقي للمصنع'}
                                  </span>
                                  <strong className={`font-mono font-black ${(fo.remainingToFactoryAmount ?? 0) < 0 ? 'text-purple-700' : (fo.remainingToFactoryAmount ?? 0) === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    {(fo.remainingToFactoryAmount ?? 0) < 0
                                      ? `+${Math.abs(fo.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج`
                                      : `${(fo.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج`}
                                  </strong>
                                </div>
                              </div>

                              {validPays.length > 0 && (
                                <div className="space-y-1 pt-1 border-t border-slate-100">
                                  {validPays.map((p) => (
                                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 bg-[#FAF8F5] px-2.5 py-1.5 rounded-lg">
                                      <span className="flex items-center gap-1.5">
                                        <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                          p.paymentType === 'DEPOSIT' ? 'bg-amber-100 text-amber-900' : 'bg-slate-200/70 text-slate-700'
                                        }`}>
                                          {getFactoryPaymentTypeLabel(p.paymentType)}
                                        </span>
                                        <span>{getFactoryPaymentMethodLabel(p.method)}</span>
                                        <span className="font-mono text-slate-400">{p.date}</span>
                                        {p.receiptNumber && <span className="font-mono text-slate-500">({p.receiptNumber})</span>}
                                      </span>
                                      <strong className="font-mono text-emerald-800">{p.amount.toLocaleString('ar-EG')} ج.م</strong>
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenFactoryPaymentsModal(fo)}
                                  className="px-3.5 py-2 bg-[#7A0C2E] hover:bg-[#5E0923] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-2xs transition-colors"
                                >
                                  <CreditCard className="w-3.5 h-3.5" />
                                  <span>إدارة دفعات المصنع ({fo.payments?.length || 0})</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditFactoryOrder(fo)}
                                  className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                                >
                                  <Edit className="w-3.5 h-3.5 text-blue-700" />
                                  <span>تعديل أمر المصنع والدفعات (v{fo.version})</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Items List */}
              <div className="space-y-2 text-xs">
                <span className="font-bold text-slate-700">الوجبات المطلوبة ({selectedBooking.items.reduce((s, it) => s + it.quantity, 0)} وجبة):</span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {selectedBooking.items.map((it, idx) => (
                    <div key={idx} className="p-2.5 bg-[#FAF8F5] rounded-xl border border-slate-200 flex justify-between items-center">
                      <div>
                        <strong className="text-[#7A0C2E] text-sm">{it.mealCode}</strong> ({it.quantity} وجبة) - {it.drinkOption}
                        <p className="text-[11px] text-slate-600 mt-0.5">{it.ingredients}</p>
                      </div>
                      <div className="text-left font-bold">
                        <div className="text-slate-900 font-mono">{it.totalDistributorPrice?.toLocaleString('ar-EG')} ج</div>
                        <div className="text-slate-400 text-[10px] font-mono">مصنع: {it.totalFactoryPrice?.toLocaleString('ar-EG') || 0} ج</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  {selectedBooking.isTest && (
                    <>
                      <button
                        onClick={() => {
                          const target = selectedBooking;
                          setSelectedBooking(null);
                          setEditingTestBooking(target);
                        }}
                        className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-blue-200"
                        title="تعديل الحجز التجريبي"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>تعديل الحجز التجريبي</span>
                      </button>

                      <button
                        onClick={() => {
                          const target = selectedBooking;
                          setSelectedBooking(null);
                          setDeletingTestBooking(target);
                        }}
                        className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-rose-200"
                        title="حذف الحجز التجريبي"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف الحجز التجريبي</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(selectedBooking.status === 'INITIAL' || selectedBooking.status === 'PENDING_CONFIRMATION') && (
                    <button
                      onClick={() => handleConfirmBooking(selectedBooking.id)}
                      disabled={isConfirmingBookingId === selectedBooking.id}
                      className="min-h-[44px] px-5 py-2 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all disabled:opacity-50"
                      title="تأكيد واعتماد الحجز رسمياً"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#DFC066]" />
                      <span>{isConfirmingBookingId === selectedBooking.id ? 'جاري الاعتماد...' : 'تأكيد الحجز (اعتماد رسمي)'}</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleOpenFactoryWhatsapp(selectedBooking.id)}
                    disabled={isGeneratingWhatsapp}
                    className="min-h-[44px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 disabled:opacity-50 transition-colors"
                    title="أمر تشغيل المصنع عبر واتساب"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-100" />
                    <span>أمر تشغيل المصنع (واتساب)</span>
                  </button>

                  <button
                    onClick={() => handleOpenEditBooking(selectedBooking)}
                    className="min-h-[44px] px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-2xs"
                  >
                    <Edit className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>تعديل بيانات الحجز</span>
                  </button>

                  <button
                    onClick={() => handleOpenFactoryReview(selectedBooking.id)}
                    disabled={isLoadingFactoryPreview}
                    className="min-h-[44px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Package className="w-4 h-4 text-slate-600" />
                    <span>{isLoadingFactoryPreview ? 'جاري التحضير...' : 'معاينة تذكرة المصنع'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Payment Modal */}
        {isPaymentModalOpen && selectedBooking && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right" dir="rtl">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                    <Plus className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-[#7A0C2E]">تسجيل دفعة مالية جديدة</h4>
                    <p className="text-[11px] text-slate-500 font-mono">الحجز: {selectedBooking.bookingCode}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Financial Quick Glance */}
              {(() => {
                const total = selectedBooking.totalDistributorPrice || 0;
                const paid = selectedBooking.paidAmount || 0;
                const rem = selectedBooking.remainingAmount ?? (total - paid);
                return (
                  <div className="p-3 bg-[#FAF8F5] rounded-xl border border-slate-200 text-xs flex justify-between items-center">
                    <div>
                      <span className="text-slate-500 block">إجمالي الحجز:</span>
                      <strong className="text-slate-800 font-mono">{total.toLocaleString('ar-EG')} ج</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">المسدد سابقاً:</span>
                      <strong className="text-emerald-700 font-mono">{paid.toLocaleString('ar-EG')} ج</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">المتبقي حالياً:</span>
                      <strong className="text-rose-700 font-mono">{rem.toLocaleString('ar-EG')} ج</strong>
                    </div>
                  </div>
                );
              })()}

              {paymentError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{paymentError}</span>
                </div>
              )}

              <form onSubmit={handleAddPayment} className="space-y-3.5 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-bold">المبلغ المحصّل (جنيه مصري) *</label>
                    {selectedBooking.remainingAmount > 0 && (
                      <button
                        type="button"
                        onClick={() => setPaymentAmount(String(selectedBooking.remainingAmount))}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        سداد المتبقي بالكامل ({selectedBooking.remainingAmount} ج)
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    required
                    min={1}
                    step="any"
                    value={paymentAmount}
                    onChange={(e) => {
                      setPaymentAmount(e.target.value);
                      setPaymentError(null);
                    }}
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    placeholder="مثال: 5000"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">طريقة السداد *</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="instapay">إنستاباي (InstaPay)</option>
                      <option value="vodafone_cash">فودافون كاش (Vodafone Cash)</option>
                      <option value="cash">نقداً (كاش)</option>
                      <option value="bank_transfer">تحويل بنكي</option>
                      <option value="other">طريقة أخرى</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">تاريخ التحصيل *</label>
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">رقم الإيصال أو المرجع البنكي / المحفظة</label>
                  <input
                    type="text"
                    value={paymentReceiptNumber}
                    onChange={(e) => setPaymentReceiptNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs"
                    placeholder="رقم مرجع التحويل أو إيصال السداد..."
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">ملاحظات التحصيل (اختياري)</label>
                  <input
                    type="text"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs"
                    placeholder="عربون مبدئي، دفعة ثانية، تسوية ختامية..."
                  />
                </div>

                {/* Overpayment override alert & checkbox */}
                {(() => {
                  const rem = selectedBooking.remainingAmount ?? 0;
                  const entered = parseFloat(paymentAmount) || 0;
                  if (entered > rem && rem >= 0) {
                    return (
                      <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 space-y-2">
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>تنبيه: المبلغ المدخل ({entered} ج) يتجاوز المتبقي ({rem} ج)</span>
                        </div>
                        <label className="flex items-start gap-2 text-xs cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allowOverpayment}
                            onChange={(e) => setAllowOverpayment(e.target.checked)}
                            className="mt-0.5 rounded text-amber-600 focus:ring-amber-500"
                          />
                          <span>أؤكد بصفتي مسؤول الإدارة الموافقة على تسجيل دفعة أكبر من المتبقي الإجمالي كاستثناء إداري.</span>
                        </label>
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-500">
                  <strong>ملاحظة هامة:</strong> تسجيل الدفعة سيحدّث المبالغ المسددة والمتبقية فوراً ويوثق العملية في سجل التدقيق (Audit Log)، ولن يقوم بتغيير حالة الحجز التشغيلية تلقائياً.
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="min-h-[44px] px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingPayment}
                    className="min-h-[44px] px-6 py-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-black rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmittingPayment ? (
                      <span>جاري التسجيل...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تأكيد تسجيل الدفعة</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Status Change Confirmation Modal */}
        {statusConfirmModal && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right" dir="rtl">
              <div className="flex items-center gap-3 border-b pb-3">
                <div className="p-2.5 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-2xl">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-black text-base text-slate-900">تأكيد تغيير حالة الحجز</h4>
                  <p className="text-xs text-slate-500 font-mono">الحجز: {statusConfirmModal.booking.bookingCode}</p>
                </div>
              </div>

              {statusChangeError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{statusChangeError}</span>
                </div>
              )}

              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">الحالة السابقة:</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold border ${getStatusInfo(statusConfirmModal.booking.status).bg}`}>
                    {getStatusInfo(statusConfirmModal.booking.status).label}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-900 font-bold">الحالة الجديدة المطلوبة:</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-black border ${getStatusInfo(statusConfirmModal.newStatus).bg}`}>
                    {getStatusInfo(statusConfirmModal.newStatus).label}
                  </span>
                </div>
              </div>

              {statusConfirmModal.newStatus === 'DELIVERED' && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 space-y-1">
                  <strong>تأكيد التسليم النهائي:</strong>
                  <p>تأكيد أن الطلب تم تسليمه للعميل بالكامل في موقعه واستلامه بنجاح.</p>
                </div>
              )}

              {statusConfirmModal.newStatus === 'CANCELLED' && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-900 space-y-1">
                  <strong>تنبيه إلغاء الحجز:</strong>
                  <p>سيتم تعليم الحجز كملغي وإيقاف أي إجراءات تشغيل مصنع مرتبطة به.</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">سبب أو ملاحظة تغيير الحالة (توثق في سجل الرقابة):</label>
                <input
                  type="text"
                  value={statusChangeNote}
                  onChange={(e) => setStatusChangeNote(e.target.value)}
                  placeholder="ملاحظات إدارية اختيارية..."
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#7A0C2E] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setStatusConfirmModal(null);
                    setStatusChangeError(null);
                  }}
                  className="min-h-[44px] px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold text-xs"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isUpdatingBookingStatus}
                  onClick={handleConfirmStatusChange}
                  className="min-h-[44px] px-6 py-2 bg-[#7A0C2E] hover:bg-[#560820] active:bg-[#400618] text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isUpdatingBookingStatus ? (
                    <span>جاري التحديث والحفظ...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#DFC066]" />
                      <span>تأكيد تغيير الحالة وحفظها</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment Cancellation Modal */}
        {cancellingPayment && selectedBooking && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right" dir="rtl">
              <div className="flex items-center gap-3 border-b pb-3">
                <div className="p-2.5 bg-rose-100 text-rose-700 rounded-2xl">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-black text-base text-slate-900">إلغاء وعكس دفعة مالية</h4>
                  <p className="text-xs text-slate-500 font-mono">الحجز: {selectedBooking.bookingCode}</p>
                </div>
              </div>

              <div className="p-3.5 bg-rose-50/60 rounded-2xl border border-rose-200 text-xs space-y-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-600">مبلغ الدفعة:</span>
                  <span className="text-rose-700 font-mono text-sm font-black">{cancellingPayment.payment.amount.toLocaleString('ar-EG')} ج</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">تاريخ التحصيل:</span>
                  <span className="font-mono text-slate-800">{cancellingPayment.payment.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">طريقة السداد:</span>
                  <span className="text-slate-800">{cancellingPayment.payment.method}</span>
                </div>
                {cancellingPayment.payment.receiptNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">رقم الإيصال/المرجع:</span>
                    <span className="font-mono text-slate-800">{cancellingPayment.payment.receiptNumber}</span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-1">
                <strong>أثر الإلغاء المالي والرقابي:</strong>
                <p>
                  سيتم إلغاء هذه الدفعة وإعادة إضافة المبلغ ({cancellingPayment.payment.amount} ج) فوراً إلى رصيد المتبقي على العميل. لن يتم حذف السجل نهائياً بل تعليمه كدفعة ملغاة لحفظ الشفافية في سجل الرقابة (Audit Log).
                </p>
              </div>

              {cancelPaymentError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{cancelPaymentError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">سبب إلغاء وعكس الدفعة (إلزامي) *:</label>
                <input
                  type="text"
                  required
                  value={cancelPaymentReason}
                  onChange={(e) => {
                    setCancelPaymentReason(e.target.value);
                    setCancelPaymentError(null);
                  }}
                  placeholder="مثال: خطأ في إدخال المبلغ، تحويل مسترد للعميل..."
                  className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setCancellingPayment(null);
                    setCancelPaymentError(null);
                  }}
                  className="min-h-[44px] px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold text-xs"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  disabled={isCancellingPayment}
                  onClick={handleConfirmCancelPayment}
                  className="min-h-[44px] px-6 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isCancellingPayment ? (
                    <span>جاري عكس الدفعة...</span>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>تأكيد إلغاء وعكس الدفعة</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Comprehensive Edit Booking Modal (Customer, Logistics, Meals, and Quantities) */}
        {isEditBookingModalOpen && selectedBooking && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-2xl rounded-3xl p-6 shadow-2xl space-y-4 text-xs max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-xl">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#7A0C2E]">
                      تعديل ومراجعة الحجز الكامل: {selectedBooking.bookingCode}
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      يتم إعادة حساب الإجماليات وأسعار المصنع والموزع طبقاً لقاعدة البيانات حصراً
                    </span>
                  </div>
                </div>
                <button onClick={() => setIsEditBookingModalOpen(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {editBookingError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{editBookingError}</span>
                </div>
              )}

              <form onSubmit={handleSaveBookingEdits} className="space-y-4">
                
                {/* Section 1: Customer Details */}
                <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#E8DCC0] space-y-3">
                  <span className="font-bold text-slate-800 block text-xs border-b pb-1">
                    أولاً: بيانات العميل والتواصل
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">اسم العميل *</label>
                      <input
                        type="text"
                        required
                        value={editCustomerName}
                        onChange={(e) => setEditCustomerName(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">رقم الموبايل *</label>
                      <input
                        type="tel"
                        required
                        value={editCustomerPhone}
                        onChange={(e) => setEditCustomerPhone(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white font-mono"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">رقم واتساب</label>
                      <input
                        type="tel"
                        value={editCustomerWhatsapp}
                        onChange={(e) => setEditCustomerWhatsapp(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white font-mono"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">طريقة التواصل المفضلة</label>
                      <select
                        value={editPreferredContact}
                        onChange={(e) => setEditPreferredContact(e.target.value as any)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      >
                        <option value="whatsapp">واتساب (WhatsApp)</option>
                        <option value="phone">اتصال هاتفي (Phone Call)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Logistics & Schedule */}
                <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#E8DCC0] space-y-3">
                  <span className="font-bold text-slate-800 block text-xs border-b pb-1">
                    ثانياً: المناسبة ومكان وموعد التسليم
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">اسم المناسبة *</label>
                      <input
                        type="text"
                        required
                        value={editEventName}
                        onChange={(e) => setEditEventName(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">تاريخ التسليم *</label>
                      <input
                        type="date"
                        required
                        value={editEventDate}
                        onChange={(e) => setEditEventDate(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">وقت التسليم *</label>
                      <input
                        type="time"
                        required
                        value={editDeliveryTime}
                        onChange={(e) => setEditDeliveryTime(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">المحافظة</label>
                      <input
                        type="text"
                        value={editDeliveryGovernorate}
                        onChange={(e) => setEditDeliveryGovernorate(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 font-bold mb-1">عنوان التسليم بالتفصيل *</label>
                      <input
                        type="text"
                        required
                        value={editDeliveryAddress}
                        onChange={(e) => setEditDeliveryAddress(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 3: Meals, Quantities, and Drink Options */}
                <div className="bg-[#FAF8F5] p-3.5 rounded-2xl border border-[#E8DCC0] space-y-3">
                  <div className="flex items-center justify-between border-b pb-1">
                    <span className="font-bold text-slate-800 text-xs">
                      ثالثاً: الوجبات والكميات والمشروبات
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (meals.length > 0) {
                          setEditItems([...editItems, { mealCode: meals[0].code, quantity: 10, drinkOption: 'standard', orientalSweetOption: 'none' }]);
                        }
                      }}
                      className="px-2.5 py-1 bg-[#7A0C2E] hover:bg-[#560820] text-white text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة وجبة</span>
                    </button>
                  </div>

                  {/* Items List */}
                  <div className="space-y-2">
                    {editItems.map((item, idx) => (
                      <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex-1 min-w-[180px]">
                          <select
                            value={item.mealCode}
                            onChange={(e) => {
                              const updated = [...editItems];
                              updated[idx].mealCode = e.target.value;
                              setEditItems(updated);
                            }}
                            className="w-full px-2 py-1.5 border rounded-lg text-xs font-bold text-[#7A0C2E]"
                          >
                            {meals.map((m) => (
                              <option key={m.code} value={m.code}>
                                {!m.name || m.name === m.code ? m.code : `${m.code} - ${m.name}`} ({m.distributorPrice} ج)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...editItems];
                              updated[idx].quantity = Math.max(1, updated[idx].quantity - 5);
                              setEditItems(updated);
                            }}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 transition-colors"
                            aria-label="إنقاص الكمية 5"
                          >
                            <Minus className="w-4 h-4 text-slate-700" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => {
                              const updated = [...editItems];
                              updated[idx].quantity = Math.max(1, parseInt(e.target.value) || 1);
                              setEditItems(updated);
                            }}
                            className="w-16 h-10 text-center font-bold border rounded-xl px-1 text-sm bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...editItems];
                              updated[idx].quantity += 5;
                              setEditItems(updated);
                            }}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 transition-colors"
                            aria-label="زيادة الكمية 5"
                          >
                            <Plus className="w-4 h-4 text-slate-700" />
                          </button>
                          <span className="text-[11px] font-bold text-slate-500">بوكس</span>
                        </div>

                        <div>
                          <select
                            value={item.orientalSweetOption || 'none'}
                            onChange={(e) => {
                              const updated = [...editItems];
                              const val = e.target.value as OrientalSweetOption;
                              updated[idx].orientalSweetOption = val;
                              if (val === 'replace_juice') {
                                updated[idx].drinkOption = 'standard';
                              }
                              setEditItems(updated);
                            }}
                            className="px-2.5 py-2 border rounded-xl text-xs bg-amber-50/60 border-amber-300 font-semibold text-slate-800"
                            title="خيار قطعة شرقي"
                          >
                            <option value="none">بدون قطعة شرقي</option>
                            <option value="add_with_juice">إضافة شرقي مع العصير (+20 ج)</option>
                            <option value="replace_juice">استبدال العصير بشرقي (+15 ج)</option>
                          </select>
                        </div>

                        <div>
                          {item.orientalSweetOption === 'replace_juice' ? (
                            <span className="px-2.5 py-2 inline-block border rounded-xl text-xs bg-slate-100 text-slate-500 font-medium">
                              العصير مستبدل بقطعة شرقي
                            </span>
                          ) : (
                            <select
                              value={item.drinkOption}
                              onChange={(e) => {
                                const updated = [...editItems];
                                updated[idx].drinkOption = e.target.value as DrinkModification;
                                setEditItems(updated);
                              }}
                              className="px-2.5 py-2 border rounded-xl text-xs bg-slate-50 font-semibold"
                            >
                              <option value="standard">عصير جهينة القياسي</option>
                              <option value="no_juice">بدون عصير (-5 ج)</option>
                              <option value="pepsi">استبدال بكانز (+12 ج)</option>
                            </select>
                          )}
                        </div>

                        {editItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditItems(editItems.filter((_, i) => i !== idx));
                            }}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-xl"
                            title="حذف هذا الصنف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Minimum 50 Validation Banner */}
                  {(() => {
                    const totalCount = editItems.reduce((acc, it) => acc + Math.max(1, Number(it.quantity) || 0), 0);
                    return (
                      <div className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                        totalCount >= 50
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}>
                        <div className="flex items-center gap-2">
                          {totalCount >= 50 ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                          )}
                          <span className="font-bold">
                            {totalCount >= 50
                              ? `مجموع الوجبات: ${totalCount} وجبة (مستوفٍ للحد الأدنى 50 وجبة).`
                              : `مجموع الوجبات: ${totalCount} وجبة. تنبيه: الحد الأدنى 50 وجبة (متبقي ${50 - totalCount} وجبة).`}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-xs bg-white/80 px-2 py-1 rounded-lg">
                          {totalCount} / 50
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {/* Section 4: Status and Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">حالة الحجز</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as BookingStatus)}
                      className="w-full px-3 py-2 border rounded-xl font-bold bg-[#FAF8F5]"
                    >
                      <option value="INITIAL">INITIAL (حجز مبدئي)</option>
                      <option value="PENDING_CONFIRMATION">PENDING_CONFIRMATION (قيد المراجعة)</option>
                      <option value="CONFIRMED">CONFIRMED (مؤكد)</option>
                      <option value="IN_PRODUCTION">IN_PRODUCTION (جاري التجهيز بالمصنع)</option>
                      <option value="READY_FOR_DELIVERY">READY_FOR_DELIVERY (جاهز للتسليم)</option>
                      <option value="DELIVERED">DELIVERED (تم التسليم)</option>
                      <option value="CANCELLED">CANCELLED (ملغي)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">ملاحظات الحجز</label>
                    <input
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl"
                      placeholder="أي ملاحظات خاصة بالتسليم أو العميل..."
                    />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 pt-3 border-t">
                  {/* Delete Button on Left (RTL layout) */}
                  <div>
                    {selectedBooking && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteAnyBookingModal(selectedBooking);
                          setDeleteAnyBookingReason('');
                          setDeleteAnyBookingError(null);
                        }}
                        disabled={isSavingBookingEdits}
                        className="min-h-[44px] px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                        title="حذف هذا الحجز نهائياً من قاعدة البيانات مع أرشفة سجلاته"
                      >
                        <Trash2 className="w-4 h-4 text-rose-600" />
                        <span>حذف الحجز نهائياً</span>
                      </button>
                    )}
                  </div>

                  {/* Actions on Right */}
                  <div className="flex flex-wrap items-center justify-end gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setIsEditBookingModalOpen(false)}
                      className="min-h-[44px] px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingBookingEdits}
                      className="min-h-[44px] px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl shadow transition-colors disabled:opacity-50"
                    >
                      {isSavingBookingEdits ? 'جاري الحفظ...' : 'حفظ التعديلات فقط'}
                    </button>
                    {(selectedBooking?.status === 'INITIAL' || selectedBooking?.status === 'PENDING_CONFIRMATION') && (
                      <button
                        type="button"
                        onClick={(e) => handleSaveBookingEdits(e, true)}
                        disabled={isSavingBookingEdits}
                        className="min-h-[44px] px-6 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>حفظ واعتماد الحجز (تأكيد)</span>
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Any Booking Confirmation Modal with Strict Safety & Financial Archiving */}
        {deleteAnyBookingModal && (
          <div className="fixed inset-0 z-80 bg-black/70 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl space-y-4 text-right" dir="rtl">
              <div className="flex items-center gap-3 border-b pb-3">
                <div className="p-3 bg-rose-100 text-rose-700 rounded-2xl">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-black text-lg text-rose-950">تأكيد حذف الحجز نهائياً وأرشفته</h4>
                  <p className="text-xs text-slate-500 font-mono">رقم الحجز: {deleteAnyBookingModal.bookingCode}</p>
                </div>
              </div>

              {deleteAnyBookingError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{deleteAnyBookingError}</span>
                </div>
              )}

              {/* Booking Details Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-slate-500">اسم العميل:</span>
                  <strong className="text-slate-900 font-bold">{deleteAnyBookingModal.customerName}</strong>
                </div>
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-slate-500">رقم الهاتف:</span>
                  <span className="font-mono font-bold text-slate-800" dir="ltr">{deleteAnyBookingModal.customerPhone}</span>
                </div>
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-slate-500">حالة الحجز الحالية:</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold border ${getStatusInfo(deleteAnyBookingModal.status).bg}`}>
                    {getStatusInfo(deleteAnyBookingModal.status).label}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-slate-500">إجمالي الحجز:</span>
                  <strong className="text-[#7A0C2E] font-black text-sm">{deleteAnyBookingModal.totalDistributorPrice.toLocaleString('ar-EG')} ج.م</strong>
                </div>
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-slate-500">المسدد / الدفعات:</span>
                  <span className="font-bold text-slate-800">{deleteAnyBookingModal.paidAmount.toLocaleString('ar-EG')} ج.م ({deleteAnyBookingModal.payments?.length || 0} دفعات)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">أوامر المصنع المرتبطة:</span>
                  <span className="font-bold text-slate-800">{deleteAnyBookingModal.factoryOrders?.length || 0} أوامر تشغيل</span>
                </div>
              </div>

              {/* Archiving & Audit Guarantee Notice */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                <strong>ضمان الأرشفة الرقابية:</strong>
                <p>
                  سيتم حذف الحجز من القوائم النشطة وإزالة ارتباطاته في قاعدة البيانات، مع الاحتفاظ بلقطة أرشيفية كاملة لبيانات الحجز والمعاملات المالية في سجل التدقيق (Audit Log) للمراجعة المحاسبية.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">سبب الحذف النهائي (يوثق في سجل المراجعة):</label>
                <input
                  type="text"
                  value={deleteAnyBookingReason}
                  onChange={(e) => setDeleteAnyBookingReason(e.target.value)}
                  placeholder="مثال: إلغاء بطلب من العميل، خطأ في الإدخال، حجز مكرر..."
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setDeleteAnyBookingModal(null)}
                  disabled={isDeletingAnyBooking}
                  className="min-h-[44px] px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl transition-colors"
                >
                  تراجع
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAnyBooking}
                  disabled={isDeletingAnyBooking}
                  className="min-h-[44px] px-6 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isDeletingAnyBooking ? (
                    <span>جاري الحذف والأرشفة...</span>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>تأكيد الحذف النهائي</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Factory WhatsApp Order Dispatch Modal */}
        {isFactoryWhatsappModalOpen && factoryWhatsappData && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-2xl rounded-3xl p-6 shadow-2xl space-y-4 text-xs max-h-[92vh] overflow-y-auto">
              
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-emerald-950">
                      تجهيز طلب تشغيل المصنع عبر واتساب الرسمي
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      أمر التشغيل: <strong className="font-mono text-[#7A0C2E]">{factoryWhatsappData.factoryOrder.orderNumber} (الإصدار v{factoryWhatsappData.factoryOrder.version})</strong>
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setIsFactoryWhatsappModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {whatsappModalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{whatsappModalError}</span>
                </div>
              )}

              {/* Status and Warning */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 border rounded-2xl">
                <div>
                  <span className="text-slate-500 text-[11px] block">حالة طلب المصنع الحالية:</span>
                  <span className={`inline-flex items-center gap-1 font-bold text-xs mt-0.5 px-2.5 py-0.5 rounded-full ${
                    factoryWhatsappData.factoryOrder.status === 'MANUALLY_CONFIRMED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {factoryWhatsappData.factoryOrder.status === 'MANUALLY_CONFIRMED'
                      ? 'تم التأكيد يدويًا (التواصل معتمد)'
                      : 'جاهز للإرسال (قيد المراجعة اليدوية)'}
                  </span>
                </div>

                <div className="text-left">
                  <span className="text-slate-500 text-[11px] block">رقم واتساب المصنع:</span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <input
                      type="text"
                      value={customFactoryPhone}
                      onChange={(e) => setCustomFactoryPhone(e.target.value)}
                      className="px-2 py-1 border rounded-lg font-mono text-xs text-right w-36"
                      placeholder="201284484868"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => handleOpenFactoryWhatsapp(factoryWhatsappData.factoryOrder.bookingId)}
                      className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[10px] rounded-lg"
                      title="تحديث الرابط بالرقم الجديد"
                    >
                      تحديث
                    </button>
                  </div>
                </div>
              </div>

              {/* WhatsApp Message Preview */}
              <div className="space-y-1.5">
                <span className="font-bold text-slate-800 block text-xs">
                  معاينة نص الرسالة الرسمية المجهزة للمصنع (تتضمن تكلفة المصنع فقط دون هوامش ربح الموزع):
                </span>
                <div className="p-3 bg-[#FAF8F5] border border-[#E8DCC0] rounded-2xl font-mono text-[11px] whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto text-slate-800 select-all" dir="rtl">
                  {factoryWhatsappData.messageText}
                </div>
              </div>

              {/* Instructions Banner */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-900 space-y-1">
                <strong>تعليمات التشغيل الإداري:</strong>
                <p>
                  1. الضغط على زر «فتح واتساب» يقوم بتجهيز الرسالة على رقم المصنع دون اعتبارها مرسلة تلقائياً.<br />
                  2. بعد مراجعة الرسالة والتواصل الفعلي مع مسؤولي المصنع، اضغط زر «تأكيد الإرسال للمصنع يدويًا» لتسجيل الوقت والمشرف في سجل التدقيق.
                </p>
              </div>

              {/* Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsFactoryWhatsappModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إغلاق
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href={factoryWhatsappData.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-100" />
                    <span>فتح واتساب لإرسال الرسالة</span>
                  </a>

                  <button
                    type="button"
                    disabled={isConfirmingSent}
                    onClick={() => handleConfirmSentToFactory(factoryWhatsappData.factoryOrder.id)}
                    className="px-5 py-2 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#DFC066]" />
                    <span>{isConfirmingSent ? 'جاري التأكيد...' : 'تأكيد الإرسال للمصنع يدويًا'}</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Edit Meal Modal */}
        {editingMeal && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4 text-xs">
              <h4 className="font-bold text-sm text-[#7A0C2E]">تعديل الوجبة {editingMeal.code}</h4>
              <form onSubmit={handleSaveMeal} className="space-y-3">
                <div>
                  <label className="block text-slate-700 mb-1">اسم الوجبة</label>
                  <input
                    type="text"
                    value={editingMeal.name}
                    onChange={(e) => setEditingMeal({ ...editingMeal, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 mb-1">سعر الموزع (معلن للعميل)</label>
                    <input
                      type="number"
                      value={editingMeal.distributorPrice}
                      onChange={(e) => setEditingMeal({ ...editingMeal, distributorPrice: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border rounded-lg font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1">سعر المصنع (سري)</label>
                    <input
                      type="number"
                      value={editingMeal.factoryPrice}
                      onChange={(e) => setEditingMeal({ ...editingMeal, factoryPrice: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border rounded-lg font-bold"
                    />
                  </div>
                </div>

                {typeof editingMeal.factoryPrice === 'number' && editingMeal.factoryPrice > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#FAF8F5] border border-[#E8DCC0] rounded-lg px-3 py-2 text-slate-700">
                    <span>
                      قاعدة التسعير: أقل من 50 (+15 ج) • 50 إلى 59 (+20 ج) • 60 فأكثر (+25 ج) — المقترح: <strong className="text-[#7A0C2E]">{calculateDistributorPriceFromFactory(editingMeal.factoryPrice)} ج (+{getDistributorMarkup(editingMeal.factoryPrice)})</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingMeal({
                          ...editingMeal,
                          distributorPrice: calculateDistributorPriceFromFactory(editingMeal.factoryPrice ?? 0),
                        })
                      }
                      className="text-[#7A0C2E] font-bold hover:underline cursor-pointer"
                    >
                      تطبيق السعر
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-slate-700 mb-1">المكونات المعتمدة</label>
                  <textarea
                    rows={3}
                    value={editingMeal.ingredients}
                    onChange={(e) => setEditingMeal({ ...editingMeal, ingredients: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={editingMeal.isActive}
                    onChange={(e) => setEditingMeal({ ...editingMeal, isActive: e.target.checked })}
                  />
                  <label htmlFor="isActive" className="font-bold text-slate-800">تفعيل هذه الوجبة في المنيو العام</label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingMeal(null)}
                    className="px-3 py-1.5 text-slate-600"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#7A0C2E] text-white font-bold rounded-lg"
                  >
                    حفظ التغييرات
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Printable Factory Order Ticket Modal */}
        {printingFactoryOrder && (() => {
          const linkedBooking = bookings.find(
            b => b.id === printingFactoryOrder.bookingId || b.bookingCode === printingFactoryOrder.bookingCode
          );
          const legacyBoilerplate = 'العلبة البيضاء الرسمية المعتمدة لـ Celebre Catering. وضع شوكة ومنديل معطر مع كل وجبة. فحص الجودة وتاريخ التعبئة.';
          const customOrderNote = (printingFactoryOrder.packagingNotes || '').replace(legacyBoilerplate, '').trim();
          const totalBoxes = printingFactoryOrder.items.reduce((sum, it) => sum + (it.quantity || 0), 0);

          return (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3 print:static print:p-0 print:bg-white">
            <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4 text-slate-900 print:shadow-none print:border-none print:p-0 printable-factory-ticket">
              <div className="text-center border-b pb-3">
                <span className="font-mono font-black text-xl text-[#7A0C2E]">
                  أمر تشغيل مطبخ ومصنع Celebre Catering
                </span>
                <p className="text-xs text-slate-500 mt-1">
                  رقم الأمر: {printingFactoryOrder.orderNumber} (الإصدار {printingFactoryOrder.version}) • رقم الحجز: <span className="font-mono font-bold">{printingFactoryOrder.bookingCode}</span>
                </p>
              </div>

              <div className="text-xs space-y-1.5 bg-[#FAF8F5] p-3.5 rounded-xl border">
                {linkedBooking && (
                  <div>
                    بيانات العميل: <strong>{linkedBooking.customerName}</strong>
                    <span className="mr-1 text-slate-600" dir="ltr">({linkedBooking.customerPhone})</span>
                  </div>
                )}
                {linkedBooking?.eventName && (
                  <div>المناسبة: <strong>{linkedBooking.eventName}</strong></div>
                )}
                <div>التاريخ: <strong>{printingFactoryOrder.eventDate}</strong> <span className="mx-1">•</span> الوقت: <strong>{printingFactoryOrder.deliveryTime}</strong></div>
                <div>مكان التسليم: <strong>{printingFactoryOrder.deliveryLocation}</strong></div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">تفاصيل الطلب ({printingFactoryOrder.items.length} {printingFactoryOrder.items.length > 1 ? 'أصناف' : 'صنف'}):</span>
                  <span className="font-bold text-[#7A0C2E]">الإجمالي: {totalBoxes} بوكس</span>
                </div>
                {printingFactoryOrder.items.map((it, idx) => {
                  const norm = (s?: string) => (s || '').replace(/\s+/g, ' ').trim();
                  const matchedMeal = meals.find(m => m.code === it.mealCode);
                  const isExactMatch = matchedMeal && (!it.ingredients || norm(it.ingredients) === norm(matchedMeal.ingredients));
                  const imgSrc = isExactMatch && matchedMeal?.image?.trim() ? matchedMeal.image : '';
                  return (
                    <div key={idx} className="p-2.5 bg-slate-50 rounded-lg border flex items-start gap-2.5">
                      <div className="w-20 aspect-4/3 rounded-lg overflow-hidden bg-white border border-[#E5D7B7] shrink-0">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={`وجبة ${it.mealCode}`}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center bg-amber-50 text-amber-900">
                            <span className="font-mono font-black text-[9px] text-[#7A0C2E]">{it.mealCode}</span>
                            <span className="text-[8px] font-bold leading-tight mt-0.5">
                              {matchedMeal && !isExactMatch ? 'عرض تاريخي' : 'بدون صورة'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap justify-between gap-1 font-bold">
                          <span>• {!it.mealName || it.mealName === it.mealCode ? it.mealCode : `${it.mealName} (${it.mealCode})`} — {it.quantity} بوكس</span>
                          <span className="text-[#7A0C2E]">{it.specialInstructions}</span>
                        </div>
                        {currentUser?.role !== 'factory' && (() => {
                          const unitFact = it.unitFactoryPrice ?? (it.quantity ? Math.round((it.totalFactoryPrice || 0) / it.quantity) : 0);
                          const totalFact = it.totalFactoryPrice ?? unitFact * (it.quantity || 0);
                          return (
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-bold">
                              <span className="text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200 font-mono">
                                سعر المصنع للوجبة: {unitFact.toLocaleString('ar-EG')} ج.م
                              </span>
                              <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-mono">
                                الإجمالي: {totalFact.toLocaleString('ar-EG')} ج.م
                              </span>
                            </div>
                          );
                        })()}
                        <p className="text-[11px] text-slate-700 mt-1">{it.ingredients}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {customOrderNote && (
                <div className="text-[11px] bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  <strong>ملاحظات الطلب: </strong> {customOrderNote}
                </div>
              )}

              {currentUser?.role !== 'factory' && (
                <div className="bg-[#FAF8F5] p-3 rounded-xl border border-[#EBDDC3] space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2 rounded-lg border">
                      <span className="text-[10px] text-slate-500 block">إجمالي تكلفة المصنع</span>
                      <strong className="font-mono font-bold text-slate-900">
                        {(printingFactoryOrder.factoryCostTotal || 0).toLocaleString('ar-EG')} ج.م
                      </strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-emerald-200">
                      <span className="text-[10px] text-emerald-700 block">المدفوع للمصنع (العربون)</span>
                      <strong className="font-mono font-bold text-emerald-800">
                        {(printingFactoryOrder.paidToFactoryAmount || 0).toLocaleString('ar-EG')} ج.م
                      </strong>
                    </div>
                    <div className="bg-white p-2 rounded-lg border">
                      <span className="text-[10px] text-slate-500 block">
                        {(printingFactoryOrder.remainingToFactoryAmount ?? 0) < 0 ? 'رصيد دائن' : 'المتبقي للمصنع'}
                      </span>
                      <strong className={`font-mono font-bold ${(printingFactoryOrder.remainingToFactoryAmount ?? 0) < 0 ? 'text-purple-700' : (printingFactoryOrder.remainingToFactoryAmount ?? 0) === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {(printingFactoryOrder.remainingToFactoryAmount ?? 0) < 0
                          ? `+${Math.abs(printingFactoryOrder.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج.م`
                          : `${(printingFactoryOrder.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج.م`}
                      </strong>
                    </div>
                  </div>
                  {printingFactoryOrder.payments && printingFactoryOrder.payments.filter(p => p.status === 'VALID').length > 0 && (
                    <div className="pt-1.5 border-t border-slate-200/70 space-y-1 text-[11px]">
                      <div className="font-bold text-slate-700">تفاصيل دفعات المصنع المسددة:</div>
                      {printingFactoryOrder.payments.filter(p => p.status === 'VALID').map((p, idx) => (
                        <div key={p.id} className="flex justify-between text-slate-600">
                          <span>
                            {idx + 1}. {getFactoryPaymentTypeLabel(p.paymentType)} ({getFactoryPaymentMethodLabel(p.method)}) — {p.date}
                            {p.receiptNumber ? ` • مرجع: ${p.receiptNumber}` : ''}
                          </span>
                          <strong className="font-mono text-emerald-800">{p.amount.toLocaleString('ar-EG')} ج.م</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end items-center pt-2 border-t no-print">
                <div className="flex gap-2">
                  <button
                    onClick={() => setPrintingFactoryOrder(null)}
                    className="px-3 py-1.5 text-xs text-slate-600"
                  >
                    إغلاق
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-1.5 bg-[#7A0C2E] text-white font-bold text-xs rounded-lg"
                  >
                    طباعة التذكرة
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}

        {/* Factory Order Review Modal (Strictly factory costs, server-calculated, duplicate prevention) */}
        {isFactoryReviewOpen && factoryPreviewData && (
          <div className="fixed inset-0 z-70 bg-black/60 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-2xl rounded-3xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-4 text-xs">
              
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-xl">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-[#560820]">
                      مراجعة واعتماد أمر تشغيل المصنع (CÉLÈBRE Kitchen Order)
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      رقم الحجز: <strong className="font-mono text-[#7A0C2E]">{factoryPreviewData.bookingCode}</strong>
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setIsFactoryReviewOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {factoryOrderError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{factoryOrderError}</span>
                </div>
              )}

              {/* Event & Logistics Details */}
              <div className="grid grid-cols-2 gap-3 bg-[#FAF8F5] p-3 rounded-xl border border-[#E8DCC0]">
                <div>المناسبة: <strong className="text-slate-900">{factoryPreviewData.eventName}</strong></div>
                <div>موعد التسليم: <strong className="text-slate-900">{factoryPreviewData.eventDate} ({factoryPreviewData.deliveryTime})</strong></div>
                <div className="col-span-2">مكان التسليم: <span>{factoryPreviewData.deliveryLocation}</span></div>
                <div>إجمالي الوجبات: <strong className="text-[#7A0C2E]">{factoryPreviewData.totalMealsCount} بوكس</strong></div>
                <div>إجمالي تكلفة المصنع: <strong className="text-emerald-700 text-sm">{factoryPreviewData.totalFactoryCost.toLocaleString()} ج.م</strong></div>
              </div>

              {/* Duplicate Prevention Alert & Versioning */}
              {factoryPreviewData.existingOrdersCount > 0 && (
                <div className="p-3.5 bg-amber-50 border-2 border-amber-300 rounded-2xl space-y-2">
                  <div className="flex items-start gap-2 text-amber-900">
                    <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">تنبيه أمني لمنع التكرار:</strong>
                      <span>
                        يوجد بالفعل أمر تشغيل مصنع صادر لهذا الحجز ({factoryPreviewData.existingOrders[0]?.orderNumber} - الإصدار v{factoryPreviewData.existingOrders[0]?.version}).
                      </span>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1 font-bold text-amber-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={forceNewVersion}
                      onChange={(e) => setForceNewVersion(e.target.checked)}
                      className="w-4 h-4 rounded text-[#7A0C2E] focus:ring-[#7A0C2E]"
                    />
                    <span>تأكيد إصدار نسخة تشغيل جديدة محدثة للمصنع (الإصدار v{factoryPreviewData.existingOrdersCount + 1})</span>
                  </label>
                </div>
              )}

              {/* Confidential Factory Items Breakdown */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800 block">تفاصيل الوجبات وتكلفة المصنع (مسترجعة من قاعدة البيانات):</span>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#FAF8F5] text-slate-700 font-bold border-b">
                      <tr>
                        <th className="p-2.5">كود الوجبة</th>
                        <th className="p-2.5">الكمية والمشروب</th>
                        <th className="p-2.5">سعر المصنع للوحدة</th>
                        <th className="p-2.5">إجمالي تكلفة المصنع</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {factoryPreviewData.items.map((it: any, idx: number) => {
                        const norm = (s?: string) => (s || '').replace(/\s+/g, ' ').trim();
                        const matchedMeal = meals.find(m => m.code === it.mealCode);
                        const isExactMatch = matchedMeal && (!it.ingredients || norm(it.ingredients) === norm(matchedMeal.ingredients));
                        const imgSrc = isExactMatch && matchedMeal?.image?.trim() ? matchedMeal.image : '';
                        return (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-14 aspect-4/3 rounded-lg overflow-hidden bg-[#F4EFE4] border border-[#E5D7B7] shrink-0">
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={`وجبة ${it.mealCode}`}
                                    loading="lazy"
                                    decoding="async"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-amber-50 text-[8px] font-bold text-[#7A0C2E] text-center p-0.5">
                                    {matchedMeal && !isExactMatch ? 'تاريخي' : it.mealCode}
                                  </div>
                                )}
                              </div>
                              <div>
                                <span className="font-mono font-bold text-[#7A0C2E]">{it.mealCode}</span>
                                {it.mealName && it.mealName !== it.mealCode && (
                                  <span className="block text-[11px] text-slate-500">{it.mealName}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-2.5">
                            <strong className="text-slate-800">{it.quantity} بوكس</strong>
                            <span className="block text-[11px] text-[#7A0C2E]">{it.specialInstructions}</span>
                          </td>
                          <td className="p-2.5 font-mono font-bold text-slate-700">
                            {it.unitFactoryPrice} ج
                          </td>
                          <td className="p-2.5 font-mono font-bold text-emerald-700">
                            {it.totalFactoryPrice} ج
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Server Authority & Privacy Note */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  الأسعار والتكاليف محسوبة على الخادم حصراً وفق جدول المصنع المعتمد. أسعار البيع وهوامش الربح محجوبة تماماً عن المصنع.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsFactoryReviewOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFactoryOrder}
                  disabled={isSubmittingFactoryOrder || (factoryPreviewData.existingOrdersCount > 0 && !forceNewVersion)}
                  className="px-5 py-2 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold rounded-xl shadow-md flex items-center gap-2 disabled:opacity-50 transition-all"
                >
                  <Package className="w-4 h-4 text-[#DFC066]" />
                  <span>
                    {isSubmittingFactoryOrder 
                      ? 'جاري الإصدار والربط...' 
                      : (factoryPreviewData.existingOrdersCount > 0 
                          ? `تأكيد إصدار النسخة v${factoryPreviewData.existingOrdersCount + 1}` 
                          : 'تأكيد وإصدار أمر المصنع')}
                  </span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Delete Test Booking Warning Modal */}
        {deletingTestBooking && (
          <div className="fixed inset-0 z-80 bg-black/70 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-lg font-black text-slate-900">تأكيد حذف الحجز التجريبي</h4>
                <p className="text-xs text-slate-500">
                  أنت على وشك حذف الحجز التجريبي رقم <strong className="font-mono text-[#7A0C2E]">{deletingTestBooking.bookingCode}</strong>
                </p>
              </div>

              {deleteError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="bg-[#FAF8F5] p-3 rounded-xl border text-xs space-y-1 text-slate-700">
                <div>العميل: <strong className="text-slate-900">{deletingTestBooking.customerName}</strong></div>
                <div>المناسبة: <strong className="text-slate-900">{deletingTestBooking.eventName}</strong></div>
                <div>الوجبات: <strong>{deletingTestBooking.totalMealsCount} وجبة</strong> بقيمة <strong>{deletingTestBooking.totalDistributorPrice} ج</strong></div>
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800 space-y-1">
                <strong>تحذير أمني:</strong>
                <p>
                  سيتم حذف بيانات الحجز التجريبي وبنوده ومدفوعاته التجريبية نهائياً من قاعدة بيانات PostgreSQL. الحجوزات الحقيقية للعملاء محمية بالكامل ولا تقبل الحذف.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isDeletingBooking}
                  onClick={() => setDeletingTestBooking(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isDeletingBooking}
                  onClick={handleConfirmDeleteTestBooking}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeletingBooking ? 'جاري الحذف...' : 'تأكيد الحذف نهائياً'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Test Booking Modal */}
        {editingTestBooking && (
          <div className="fixed inset-0 z-80 bg-black/70 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4 text-xs">
              
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">تعديل بيانات الحجز التجريبي</h4>
                    <span className="text-[11px] font-mono text-[#7A0C2E] font-bold">{editingTestBooking.bookingCode}</span>
                  </div>
                </div>
                <button
                  onClick={() => setEditingTestBooking(null)}
                  className="p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {testEditError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{testEditError}</span>
                </div>
              )}

              <form onSubmit={handleSaveTestBookingEdits} className="space-y-3 text-right">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">اسم العميل (تجريبي)</label>
                  <input
                    type="text"
                    required
                    value={editingTestBooking.customerName}
                    onChange={(e) => setEditingTestBooking({ ...editingTestBooking, customerName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">رقم الهاتف</label>
                    <input
                      type="text"
                      required
                      value={editingTestBooking.customerPhone}
                      onChange={(e) => setEditingTestBooking({ ...editingTestBooking, customerPhone: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl font-mono"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">اسم المناسبة</label>
                    <input
                      type="text"
                      required
                      value={editingTestBooking.eventName}
                      onChange={(e) => setEditingTestBooking({ ...editingTestBooking, eventName: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">تاريخ المناسبة</label>
                    <input
                      type="date"
                      required
                      value={editingTestBooking.eventDate}
                      onChange={(e) => setEditingTestBooking({ ...editingTestBooking, eventDate: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">وقت التسليم</label>
                    <input
                      type="time"
                      required
                      value={editingTestBooking.deliveryTime}
                      onChange={(e) => setEditingTestBooking({ ...editingTestBooking, deliveryTime: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">المحافظة</label>
                    <input
                      type="text"
                      required
                      value={editingTestBooking.deliveryGovernorate}
                      onChange={(e) => setEditingTestBooking({ ...editingTestBooking, deliveryGovernorate: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">حالة الحجز</label>
                    <select
                      value={editingTestBooking.status}
                      onChange={(e) => setEditingTestBooking({ ...editingTestBooking, status: e.target.value as any })}
                      className="w-full px-3 py-2 border rounded-xl font-bold"
                    >
                      <option value="INITIAL">INITIAL</option>
                      <option value="PENDING_CONFIRMATION">PENDING_CONFIRMATION</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="IN_PRODUCTION">IN_PRODUCTION</option>
                      <option value="READY_FOR_DELIVERY">READY_FOR_DELIVERY</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">عنوان التسليم بالتفصيل</label>
                  <input
                    type="text"
                    required
                    value={editingTestBooking.deliveryAddress}
                    onChange={(e) => setEditingTestBooking({ ...editingTestBooking, deliveryAddress: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">ملاحظات الحجز</label>
                  <textarea
                    rows={2}
                    value={editingTestBooking.notes || ''}
                    onChange={(e) => setEditingTestBooking({ ...editingTestBooking, notes: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setEditingTestBooking(null)}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingTestBooking}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md disabled:opacity-50"
                  >
                    {isSavingTestBooking ? 'جاري الحفظ...' : 'حفظ تعديلات الحجز التجريبي'}
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

        {/* Factory Order Payments Management Modal */}
        {selectedFactoryOrderForPayments && (
          <div className="fixed inset-0 z-80 bg-black/70 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-2xl rounded-3xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5 text-right text-xs">
              
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-2xl">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-slate-900">
                      إدارة دفعات المصنع المالية
                    </h4>
                    <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>أمر التشغيل: <strong className="font-mono text-[#7A0C2E]">{selectedFactoryOrderForPayments.orderNumber} (v{selectedFactoryOrderForPayments.version})</strong></span>
                      <span>•</span>
                      <span>الحجز: <strong className="font-mono text-slate-700">{selectedFactoryOrderForPayments.bookingCode}</strong></span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFactoryOrderForPayments(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Financial Independence Badge */}
              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-[11px] text-amber-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-700 flex-shrink-0" />
                <span>
                  <strong>فصل الحسابات:</strong> هذه الحسابات تخص تكاليف ودفعات المصنع والمطبخ المركزي فقط، ومفصولة تماماً عن مدفوعات العميل أو حسابات الموزع.
                </span>
              </div>

              {/* Financial KPI Dashboard */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-[#FAF8F5] rounded-2xl border border-slate-200 text-center">
                  <span className="text-[11px] text-slate-500 block">إجمالي أمر المصنع</span>
                  <strong className="text-sm font-black text-slate-900 font-mono mt-0.5 block">
                    {(selectedFactoryOrderForPayments.factoryCostTotal || 0).toLocaleString('ar-EG')} ج.م
                  </strong>
                </div>

                <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-200 text-center">
                  <span className="text-[11px] text-emerald-700 block">المسدد للمصنع</span>
                  <strong className="text-sm font-black text-emerald-800 font-mono mt-0.5 block">
                    {(selectedFactoryOrderForPayments.paidToFactoryAmount || 0).toLocaleString('ar-EG')} ج.م
                  </strong>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                  <span className="text-[11px] text-slate-500 block">
                    {(selectedFactoryOrderForPayments.remainingToFactoryAmount ?? 0) < 0 ? 'سداد بالزيادة' : 'المتبقي للمصنع'}
                  </span>
                  <strong className={`text-sm font-black font-mono mt-0.5 block ${(selectedFactoryOrderForPayments.remainingToFactoryAmount ?? 0) < 0 ? 'text-purple-700' : (selectedFactoryOrderForPayments.remainingToFactoryAmount ?? 0) === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {(selectedFactoryOrderForPayments.remainingToFactoryAmount ?? 0) < 0 
                      ? `+${Math.abs(selectedFactoryOrderForPayments.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج.م` 
                      : `${(selectedFactoryOrderForPayments.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج.م`}
                  </strong>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-center flex flex-col justify-center items-center">
                  <span className="text-[11px] text-slate-500 block mb-1">حالة السداد</span>
                  {(() => {
                    const pInfo = getFactoryPaymentStatusInfo(selectedFactoryOrderForPayments);
                    return (
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${pInfo.bg} ${pInfo.border}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${pInfo.dot}`} />
                        <span>{pInfo.label}</span>
                      </span>
                    );
                  })()}
                </div>
              </div>

              {/* Add / Edit Payment Form */}
              <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#EBDDC3] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                    {editingFactoryPayment ? (
                      <>
                        <Edit className="w-4 h-4 text-blue-600" />
                        <span>تعديل دفعة مسجلة للمصنع (معرف: {editingFactoryPayment.id})</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-[#7A0C2E]" />
                        <span>تسجيل دفعة مالية جديدة للمصنع</span>
                      </>
                    )}
                  </span>
                  {editingFactoryPayment && (
                    <button
                      type="button"
                      onClick={handleCancelEditFactoryPayment}
                      className="text-[11px] text-slate-500 hover:text-slate-700 underline font-bold"
                    >
                      إلغاء التعديل والعودة للإضافة
                    </button>
                  )}
                </div>

                {factoryPaymentError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{factoryPaymentError}</span>
                  </div>
                )}

                <form onSubmit={handleSaveFactoryPayment} className="space-y-3">
                  {/* Quick deposit / settlement percentage helpers */}
                  {!editingFactoryPayment && (selectedFactoryOrderForPayments.factoryCostTotal || 0) > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-500 font-bold ml-1">تعبئة سريعة:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.round(((selectedFactoryOrderForPayments.factoryCostTotal || 0) * 0.25) * 100) / 100;
                          setFactoryPaymentType('DEPOSIT');
                          setFactoryPaymentAmount(String(amt));
                          if (!factoryPaymentNotes) setFactoryPaymentNotes('عربون تشغيل 25%');
                        }}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg font-bold"
                      >
                        عربون 25% ({Math.round((selectedFactoryOrderForPayments.factoryCostTotal || 0) * 0.25).toLocaleString('ar-EG')} ج)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.round(((selectedFactoryOrderForPayments.factoryCostTotal || 0) * 0.5) * 100) / 100;
                          setFactoryPaymentType('DEPOSIT');
                          setFactoryPaymentAmount(String(amt));
                          if (!factoryPaymentNotes) setFactoryPaymentNotes('عربون تشغيل 50%');
                        }}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg font-bold"
                      >
                        عربون 50% ({Math.round((selectedFactoryOrderForPayments.factoryCostTotal || 0) * 0.5).toLocaleString('ar-EG')} ج)
                      </button>
                      {(selectedFactoryOrderForPayments.remainingToFactoryAmount ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setFactoryPaymentType('FINAL_SETTLEMENT');
                            setFactoryPaymentAmount(String(selectedFactoryOrderForPayments.remainingToFactoryAmount));
                            if (!factoryPaymentNotes) setFactoryPaymentNotes('سداد المتبقي للمصنع');
                          }}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg font-bold"
                        >
                          المتبقي بالكامل ({(selectedFactoryOrderForPayments.remainingToFactoryAmount || 0).toLocaleString('ar-EG')} ج)
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        تصنيف الدفعة <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={factoryPaymentType}
                        onChange={(e) => setFactoryPaymentType(e.target.value as FactoryPaymentType)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-[#7A0C2E]"
                      >
                        <option value="DEPOSIT">عربون تشغيل (DEPOSIT)</option>
                        <option value="INSTALLMENT">دفعة مالية (INSTALLMENT)</option>
                        <option value="FINAL_SETTLEMENT">تسوية ختامية</option>
                        <option value="GENERAL">دفعة عامة</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        المبلغ المدفوع (بالجنيه) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        required
                        placeholder="مثال: 5000"
                        value={factoryPaymentAmount}
                        onChange={(e) => setFactoryPaymentAmount(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#7A0C2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        تاريخ السداد <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={factoryPaymentDate}
                        onChange={(e) => setFactoryPaymentDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-[#7A0C2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        طريقة السداد <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={factoryPaymentMethod}
                        onChange={(e) => setFactoryPaymentMethod(e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-[#7A0C2E]"
                      >
                        <option value="instapay">إنستاباي (InstaPay)</option>
                        <option value="bank_transfer">تحويل بنكي</option>
                        <option value="cash">نقدي (كاش)</option>
                        <option value="vodafone_cash">فودافون كاش</option>
                        <option value="other">أخرى</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        رقم مرجع التحويل أو الإيصال (إن وجد)
                      </label>
                      <input
                        type="text"
                        placeholder="مثال: INSTA-883719"
                        value={factoryPaymentReceipt}
                        onChange={(e) => setFactoryPaymentReceipt(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:border-[#7A0C2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        ملاحظات الإدارة
                      </label>
                      <input
                        type="text"
                        placeholder="مثال: عربون تشغيل 50% أو تسوية ختامية"
                        value={factoryPaymentNotes}
                        onChange={(e) => setFactoryPaymentNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#7A0C2E]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    {editingFactoryPayment && (
                      <button
                        type="button"
                        onClick={handleCancelEditFactoryPayment}
                        className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl text-xs"
                      >
                        إلغاء
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmittingFactoryPayment}
                      className="px-5 py-2 bg-[#7A0C2E] hover:bg-[#5E0923] text-white font-bold rounded-xl text-xs shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {editingFactoryPayment ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSubmittingFactoryPayment ? 'جاري الحفظ...' : 'حفظ تعديلات الدفعة'}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isSubmittingFactoryPayment ? 'جاري التسجيل...' : 'تسجيل دفعة للمصنع'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Chronological Payment History */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>السجل الزمني لدفعات أمر المصنع ({selectedFactoryOrderForPayments.payments?.length || 0})</span>
                  </h5>
                </div>

                {(!selectedFactoryOrderForPayments.payments || selectedFactoryOrderForPayments.payments.length === 0) ? (
                  <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    لم يتم تسجيل أي دفعات مالية لهذا الأمر حتى الآن.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-2xs">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FAF8F5] border-b border-slate-200 text-slate-600 text-[11px] font-bold">
                          <th className="p-3">تاريخ السداد</th>
                          <th className="p-3">التصنيف</th>
                          <th className="p-3">المبلغ المدفوع</th>
                          <th className="p-3">طريقة السداد</th>
                          <th className="p-3">رقم الإيصال / المرجع</th>
                          <th className="p-3">المسؤول والملاحظات</th>
                          <th className="p-3 text-center">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedFactoryOrderForPayments.payments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="p-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                              {p.date}
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                                p.paymentType === 'DEPOSIT'
                                  ? 'bg-amber-100 text-amber-900'
                                  : p.paymentType === 'FINAL_SETTLEMENT'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}>
                                {getFactoryPaymentTypeLabel(p.paymentType)}
                              </span>
                            </td>
                            <td className="p-3 font-mono font-black text-emerald-800 text-sm whitespace-nowrap">
                              {p.amount.toLocaleString('ar-EG')} ج.م
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">
                                {getFactoryPaymentMethodLabel(p.method)}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-600 text-[11px]">
                              {p.receiptNumber || '—'}
                            </td>
                            <td className="p-3 text-slate-600 text-[11px]">
                              <div>بواسطة: <strong className="text-slate-800">{p.recordedBy}</strong></div>
                              {p.notes && <div className="text-slate-500 text-[10px] mt-0.5">{p.notes}</div>}
                            </td>
                            <td className="p-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleEditFactoryPaymentClick(p)}
                                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                  title="تعديل الدفعة"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingFactoryPayment({ payment: p, order: selectedFactoryOrderForPayments })}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="حذف الدفعة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedFactoryOrderForPayments(null)}
                  className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                >
                  إغلاق
                </button>
              </div>

            </div>
          </div>
        )}

        {/* Delete Factory Payment Confirmation Modal */}
        {deletingFactoryPayment && (
          <div className="fixed inset-0 z-90 bg-black/75 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right text-xs">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  تأكيد حذف دفعة المصنع المالية
                </h4>
                <p className="text-slate-500 text-[11px]">
                  سيتم حذف الدفعة المسجلة بالخطأ وإعادة احتساب الرصيد المتبقي للمصنع تلقائياً.
                </p>
              </div>

              {deleteFactoryPaymentError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{deleteFactoryPaymentError}</span>
                </div>
              )}

              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1.5 text-slate-700 text-[11px]">
                <div>أمر التشغيل: <strong className="font-mono text-[#7A0C2E]">{deletingFactoryPayment.order.orderNumber}</strong></div>
                <div>قيمة الدفعة: <strong className="font-mono text-emerald-800 font-bold">{deletingFactoryPayment.payment.amount.toLocaleString('ar-EG')} ج.م</strong></div>
                <div>طريقة السداد: <strong>{deletingFactoryPayment.payment.method}</strong></div>
                {deletingFactoryPayment.payment.receiptNumber && (
                  <div>رقم الإيصال: <strong className="font-mono">{deletingFactoryPayment.payment.receiptNumber}</strong></div>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  سبب الحذف لتوثيقه في سجل التدقيق (Audit Logs):
                </label>
                <input
                  type="text"
                  required
                  value={deleteFactoryPaymentReason}
                  onChange={(e) => setDeleteFactoryPaymentReason(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#7A0C2E]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  disabled={isDeletingFactoryPayment}
                  onClick={() => setDeletingFactoryPayment(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isDeletingFactoryPayment}
                  onClick={handleConfirmDeleteFactoryPayment}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeletingFactoryPayment ? 'جاري الحذف...' : 'تأكيد حذف الدفعة'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Client Confirmation PDF Preview & Print Modal */}
        {previewPdfBooking && (
          <div className="fixed inset-0 z-90 bg-black/80 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-4xl rounded-3xl p-5 shadow-2xl flex flex-col max-h-[95vh] space-y-4 text-right">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-[#7A0C2E]/10 text-[#7A0C2E] rounded-xl">
                    <FileText className="w-5 h-5 text-[#7A0C2E]" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-slate-900">
                      إيصال تأكيد الحجز الرسمي للعميل (نسخة A4 رسمية)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      رقم الحجز: <strong className="font-mono text-[#7A0C2E]">{previewPdfBooking.bookingCode}</strong> • العميل: {previewPdfBooking.customerName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/admin/bookings/${previewPdfBooking.id}/pdf?download=true`}
                    download={`Celebre-Confirmation-${previewPdfBooking.bookingCode}.html`}
                    className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <span>تحميل الإيصال</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const iframe = document.getElementById('client-pdf-iframe') as HTMLIFrameElement;
                      if (iframe && iframe.contentWindow) {
                        iframe.contentWindow.print();
                      }
                    }}
                    className="px-4 py-1.5 bg-[#7A0C2E] hover:bg-[#5E0923] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#DFC066]" />
                    <span>طباعة مباشرة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewPdfBooking(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* PDF Preview Frame */}
              <div className="flex-1 bg-slate-100 rounded-2xl p-2 border border-slate-200 overflow-hidden min-h-[65vh]">
                <iframe
                  id="client-pdf-iframe"
                  src={`/api/admin/bookings/${previewPdfBooking.id}/pdf`}
                  className="w-full h-full min-h-[65vh] rounded-xl border border-slate-300 bg-white shadow-xs"
                  title="إيصال العميل"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>• تصميم قياسي صفحة واحدة A4 بالهوية المعتمدة لشركة سيليبري كاترينج وخالٍ تماماً من أي أسعار أو حسابات تخص المصنع.</span>
                <button
                  type="button"
                  onClick={() => setPreviewPdfBooking(null)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Single Cancelled Booking Deletion Modal */}
        {deletingCancelledBooking && (
          <div className="fixed inset-0 z-90 bg-black/75 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right text-xs">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  تأكيد حذف الحجز الملغي نهائياً
                </h4>
                <p className="text-slate-500 text-[11px]">
                  هذا الإجراء مخصص حصرياً للحجوزات الملغاة (CANCELLED) الخالية من أي التزامات أو مدفوعات مالية.
                </p>
              </div>

              {deleteCancelledError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{deleteCancelledError}</span>
                </div>
              )}

              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1.5 text-slate-700 text-[11px]">
                <div>رقم الحجز: <strong className="font-mono text-[#7A0C2E]">{deletingCancelledBooking.bookingCode}</strong></div>
                <div>المعرف الأساسي: <strong className="font-mono text-slate-600 text-[10px]">{deletingCancelledBooking.id}</strong></div>
                <div>العميل: <strong className="text-slate-900">{deletingCancelledBooking.customerName}</strong></div>
                <div>المناسبة والموعد: <span>{deletingCancelledBooking.eventName} ({deletingCancelledBooking.eventDate})</span></div>
                <div>حالة الحجز: <span className="font-bold text-rose-600">{deletingCancelledBooking.status}</span></div>
                <div>المدفوعات المسجلة: <strong className="text-emerald-700">{deletingCancelledBooking.paidAmount || 0} ج.م</strong></div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  disabled={isDeletingCancelledBooking}
                  onClick={() => setDeletingCancelledBooking(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isDeletingCancelledBooking}
                  onClick={handleConfirmDeleteCancelledBooking}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeletingCancelledBooking ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Cancelled Bookings Deletion Modal */}
        {bulkDeleteCancelledModalOpen && (
          <div className="fixed inset-0 z-90 bg-black/75 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right text-xs">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  تأكيد الحذف الجماعي للحجوزات الملغاة
                </h4>
                <p className="text-slate-500 text-[11px]">
                  سيتم فحص كل حجز والتأكد من حالته الملغاة (CANCELLED) وخلوه التام من أي مدفوعات قبل حذفه نهائياً.
                </p>
              </div>

              {bulkDeleteError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{bulkDeleteError}</span>
                </div>
              )}

              <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-200 text-rose-900 text-center font-bold">
                عدد الحجوزات الملغاة المحددة للحذف: ({selectedCancelledBookingIds.length}) حجز
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  disabled={isBulkDeletingCancelled}
                  onClick={() => setBulkDeleteCancelledModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isBulkDeletingCancelled}
                  onClick={handleConfirmBulkDeleteCancelled}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isBulkDeletingCancelled ? 'جاري الحذف الجماعي...' : `حذف ${selectedCancelledBookingIds.length} حجز نهائياً`}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Database Cleanup Confirmation Modal */}
        {cleanupModalOpen && (
          <div className="fixed inset-0 z-90 bg-black/75 flex items-center justify-center p-3 animate-in fade-in duration-150">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right text-xs">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  تأكيد تنظيف قاعدة البيانات وحذف السجلات التجريبية
                </h4>
                <p className="text-slate-500 text-[11px]">
                  سيتم حذف السجلات المحددة نهائياً وبشكل قاطع من PostgreSQL وتخزين JSON مع كافة البنود والدفعات وسجلات التشغيل المرتبطة بها.
                </p>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-[11px] font-bold">
                  تأكيد الحماية: الحجز الحقيقي CLB-2026-5131 مستثنى ومحمي تماماً ولن يتأثر بهذا الإجراء.
                </span>
              </div>

              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900 text-center font-bold">
                عدد السجلات التجريبية المطلوب حذفها نهائياً: ({selectedCleanupIds.length}) سجل
              </div>

              {cleanupError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{cleanupError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  disabled={isCleaningDb}
                  onClick={() => setCleanupModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isCleaningDb}
                  onClick={handleExecuteCleanup}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isCleaningDb ? 'جاري التنظيف النهائي...' : `تأكيد حذف ${selectedCleanupIds.length} سجل نهائياً`}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Single Test Booking Permanent Deletion Modal */}
        {singleDeletingTestBooking && (
          <div className="fixed inset-0 z-90 bg-black/75 flex items-center justify-center p-3 animate-in fade-in duration-150">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-4 text-right text-xs">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h4 className="text-base font-black text-slate-900">
                  تأكيد حذف الحجز التجريبي نهائياً
                </h4>
                <p className="text-slate-500 text-[11px]">
                  سيتم حذف هذا الحجز التجريبي نهائياً من قاعدة البيانات والتخزين الداخلي.
                </p>
              </div>

              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-1.5 text-slate-700 text-[11px]">
                <div>كود الحجز: <strong className="font-mono text-[#7A0C2E]">{singleDeletingTestBooking.bookingCode}</strong></div>
                <div>العميل: <strong className="text-slate-900">{singleDeletingTestBooking.customerName}</strong></div>
                <div>رقم الهاتف: <span className="font-mono">{singleDeletingTestBooking.customerPhone}</span></div>
                <div>الحالة: <span className="font-bold">{singleDeletingTestBooking.status}</span></div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  disabled={isSingleDeletingTestBooking}
                  onClick={() => setSingleDeletingTestBooking(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isSingleDeletingTestBooking}
                  onClick={() => handleSingleDeleteTestBooking(singleDeletingTestBooking)}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isSingleDeletingTestBooking ? 'جاري الحذف...' : 'حذف نهائي الآن'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Factory Order Revision & Payments Modal */}
        {editingFactoryOrder && (() => {
          const linkedBooking = bookings.find(
            b => b.id === editingFactoryOrder.bookingId || b.bookingCode === editingFactoryOrder.bookingCode
          );

          let calcCost = 0;
          let totalBoxes = 0;
          editFactoryOrderItems.forEach(it => {
            let drinkDelta = 0;
            if (it.orientalSweetOption === 'replace_juice') {
              drinkDelta = 0;
            } else if (it.hasJuice) {
              if (it.drinkOption === 'pepsi') drinkDelta = 6;
              else if (it.drinkOption === 'no_juice') drinkDelta = -6;
            }

            let sweetDelta = 0;
            if (it.orientalSweetOption === 'add_with_juice') sweetDelta = 10;
            else if (it.orientalSweetOption === 'replace_juice') sweetDelta = 5;

            const unitFact = Math.max(0, it.baseFactoryPrice + drinkDelta + sweetDelta);
            calcCost += unitFact * it.quantity;
            totalBoxes += it.quantity;
          });

          const activeDraftPayments = editFactoryPaymentsDraft.filter(p => !p.isDeleted && p.status === 'VALID');
          const pendingInlineAmount = draftPayAmount.trim() !== '' && !isNaN(parseFloat(draftPayAmount)) && parseFloat(draftPayAmount) > 0
            ? parseFloat(draftPayAmount)
            : 0;

          const paidFromDraft = activeDraftPayments.reduce((sum, p) => {
            if (draftPayEditingKey && p.tempKey === draftPayEditingKey && pendingInlineAmount > 0) {
              return sum + pendingInlineAmount;
            }
            return sum + p.amount;
          }, 0) + (!draftPayEditingKey && pendingInlineAmount > 0 ? pendingInlineAmount : 0);

          const prevCost = editingFactoryOrder.factoryCostTotal || 0;
          const newRemaining = calcCost - paidFromDraft;
          const isOverpaid = paidFromDraft > calcCost;

          return (
          <div className="fixed inset-0 z-80 bg-black/70 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-4xl rounded-3xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-4 text-right text-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-blue-50 text-blue-700 rounded-xl">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-slate-900">
                      تعديل أمر تشغيل المصنع بالدفعات ({editingFactoryOrder.orderNumber} - v{editingFactoryOrder.version})
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      حجز مرجعي: <strong className="font-mono text-[#7A0C2E]">{editingFactoryOrder.bookingCode}</strong> • ستتم ترقية رقم الإصدار إلى v{(editingFactoryOrder.version || 1) + 1}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingFactoryOrder(null)}
                  className="p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>

              {saveFactoryOrderError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{saveFactoryOrderError}</span>
                </div>
              )}

              {/* Customer Reference Banner (Admin-only financial context) */}
              {linkedBooking && (
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>مرجع حجز العميل ({linkedBooking.customerName}):</strong> إجمالي الحجز للعميل{' '}
                      <strong className="font-mono">{(linkedBooking.totalDistributorPrice || 0).toLocaleString('ar-EG')} ج</strong>{' '}
                      • العربون والمدفوع من العميل حتى الآن:{' '}
                      <strong className="font-mono text-emerald-800">{(linkedBooking.paidAmount || 0).toLocaleString('ar-EG')} ج</strong>
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-700">
                    (مرجع داخلي للإدارة ولا يظهر في تذكرة المصنع)
                  </span>
                </div>
              )}

              {/* Section 1: Logistics & Delivery Schedule */}
              <div className="p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#E8DCC0] space-y-2.5">
                <span className="font-bold text-slate-800 text-xs block border-b border-slate-200 pb-1">
                  أولاً: موعد ومكان التسليم للمصنع
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">تاريخ المناسبة / التسليم</label>
                    <input
                      type="date"
                      value={editFactoryOrderEventDate}
                      onChange={(e) => setEditFactoryOrderEventDate(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">وقت التسليم</label>
                    <input
                      type="text"
                      value={editFactoryOrderDeliveryTime}
                      onChange={(e) => setEditFactoryOrderDeliveryTime(e.target.value)}
                      placeholder="مثال: 15:00"
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">مكان التسليم</label>
                    <input
                      type="text"
                      value={editFactoryOrderDeliveryLocation}
                      onChange={(e) => setEditFactoryOrderDeliveryLocation(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Items editing list (Add / Remove / Change Meal / Qty / Options) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 text-xs block">
                    ثانياً: أصناف ووجبات أمر التشغيل وخيارات المشروبات والقطعة الشرقي:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (meals.length > 0) {
                        const m = meals[0];
                        setEditFactoryOrderItems([
                          ...editFactoryOrderItems,
                          {
                            mealCode: m.code,
                            mealName: m.name,
                            quantity: 10,
                            drinkOption: 'standard',
                            orientalSweetOption: 'none',
                            baseFactoryPrice: m.factoryPrice || 0,
                            hasJuice: m.hasJuice,
                          },
                        ]);
                      }
                    }}
                    className="px-2.5 py-1 bg-[#7A0C2E] hover:bg-[#560820] text-white text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة وجبة لأمر المصنع</span>
                  </button>
                </div>

                {editFactoryOrderItems.map((it, idx) => {
                  let drinkDelta = 0;
                  if (it.orientalSweetOption === 'replace_juice') {
                    drinkDelta = 0;
                  } else if (it.hasJuice) {
                    if (it.drinkOption === 'pepsi') drinkDelta = 6;
                    else if (it.drinkOption === 'no_juice') drinkDelta = -6;
                  }

                  let sweetDelta = 0;
                  if (it.orientalSweetOption === 'add_with_juice') sweetDelta = 10;
                  else if (it.orientalSweetOption === 'replace_juice') sweetDelta = 5;

                  const unitFact = Math.max(0, it.baseFactoryPrice + drinkDelta + sweetDelta);
                  const totalFact = unitFact * it.quantity;

                  return (
                    <div key={idx} className="p-3 bg-[#FAF8F5] rounded-xl border border-slate-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                          {(() => {
                            const selectedMealObj = meals.find(m => m.code === it.mealCode);
                            return (
                              <div className="w-14 aspect-4/3 rounded-lg overflow-hidden bg-white border border-[#E5D7B7] shrink-0">
                                {selectedMealObj?.image?.trim() ? (
                                  <img
                                    src={selectedMealObj.image}
                                    alt={`وجبة ${it.mealCode}`}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-amber-50 text-[9px] font-bold text-[#7A0C2E]">
                                    {it.mealCode}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                          <select
                            value={it.mealCode}
                            onChange={(e) => {
                              const nextMeal = meals.find(m => m.code === e.target.value);
                              if (!nextMeal) return;
                              const updated = [...editFactoryOrderItems];
                              updated[idx] = {
                                ...updated[idx],
                                mealCode: nextMeal.code,
                                mealName: nextMeal.name,
                                baseFactoryPrice: nextMeal.factoryPrice || 0,
                                hasJuice: nextMeal.hasJuice,
                              };
                              setEditFactoryOrderItems(updated);
                            }}
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs font-bold text-[#7A0C2E]"
                          >
                            {meals.map(m => (
                              <option key={m.code} value={m.code}>
                                {!m.name || m.name === m.code ? m.code : `${m.code} - ${m.name}`} (سعر المصنع: {m.factoryPrice ?? 0} ج)
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="font-bold font-mono text-slate-900">
                            {unitFact} ج × {it.quantity} = <span className="text-[#7A0C2E] font-black">{totalFact.toLocaleString('ar-EG')} ج</span>
                          </div>
                          {editFactoryOrderItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setEditFactoryOrderItems(editFactoryOrderItems.filter((_, i) => i !== idx))}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                              title="حذف هذا الصنف من أمر المصنع"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-200/60">
                        {/* Quantity */}
                        <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border">
                          <span className="text-[11px] font-semibold text-slate-600">الكمية:</span>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...editFactoryOrderItems];
                              updated[idx].quantity = Math.max(1, updated[idx].quantity - 5);
                              setEditFactoryOrderItems(updated);
                            }}
                            className="p-1 hover:bg-slate-100 rounded text-slate-700"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={it.quantity}
                            onChange={(e) => {
                              const updated = [...editFactoryOrderItems];
                              updated[idx].quantity = Math.max(1, parseInt(e.target.value) || 1);
                              setEditFactoryOrderItems(updated);
                            }}
                            className="w-14 text-center font-bold text-slate-800 border-none focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...editFactoryOrderItems];
                              updated[idx].quantity += 5;
                              setEditFactoryOrderItems(updated);
                            }}
                            className="p-1 hover:bg-slate-100 rounded text-slate-700"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[10px] text-slate-400">بوكس</span>
                        </div>

                        {/* Oriental Sweet */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-600">شرقي:</span>
                          <select
                            value={it.orientalSweetOption || 'none'}
                            onChange={(e) => {
                              const updated = [...editFactoryOrderItems];
                              const newSweet = e.target.value as OrientalSweetOption;
                              updated[idx].orientalSweetOption = newSweet;
                              if (newSweet === 'replace_juice') {
                                updated[idx].drinkOption = 'standard';
                              }
                              setEditFactoryOrderItems(updated);
                            }}
                            className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 font-medium text-slate-700 focus:ring-1 focus:ring-[#7A0C2E]"
                          >
                            <option value="none">بدون قطعة شرقي (0 ج)</option>
                            <option value="add_with_juice">إضافة مع العصير (+10 ج)</option>
                            {it.hasJuice && (
                              <option value="replace_juice">استبدال العصير (+5 ج)</option>
                            )}
                          </select>
                        </div>

                        {/* Drink */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-600">المشروب:</span>
                          {it.orientalSweetOption === 'replace_juice' ? (
                            <span className="flex-1 text-[11px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 rounded-lg font-bold truncate">
                              مستبدل بالشرقي
                            </span>
                          ) : (
                            <select
                              value={it.drinkOption}
                              onChange={(e) => {
                                const updated = [...editFactoryOrderItems];
                                updated[idx].drinkOption = e.target.value as DrinkModification;
                                setEditFactoryOrderItems(updated);
                              }}
                              className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 font-medium text-slate-700 focus:ring-1 focus:ring-[#7A0C2E]"
                            >
                              <option value="standard">عصير قياسي (0 ج)</option>
                              <option value="no_juice">بدون عصير (-6 ج: -5 عصير -1 عبوة)</option>
                              <option value="pepsi">كانز (+6 ج صافي: -5 عصير -1 عبوة +12 كانز)</option>
                            </select>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Section 3: Factory Order Notes */}
              <div>
                <label className="font-bold text-slate-800 text-xs block mb-1">
                  ملاحظات التشغيل للمصنع:
                </label>
                <textarea
                  rows={2}
                  value={editFactoryOrderPackagingNotes}
                  onChange={(e) => setEditFactoryOrderPackagingNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-[#FAF8F5] focus:outline-none focus:border-[#7A0C2E]"
                  placeholder="ملاحظات خاصة بالطلب..."
                />
              </div>

              {/* Section 4: Factory Payments & Deposits Management (العربون والدفعات للمصنع) */}
              <div className="p-4 bg-[#FCFBF9] rounded-2xl border-2 border-[#EBDDC3] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EBDDC3] pb-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#7A0C2E]" />
                    <span className="font-black text-slate-900 text-xs">
                      ثالثاً: مدفوعات المصنع (العربون والدفعات المسددة للمصنع)
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    يمكنك إضافة عربون أو تعديل أو حذف أي دفعة وسيتم حفظها مع الأمر في خطوة واحدة
                  </span>
                </div>

                {/* Inline Add / Edit Deposit or Payment Sub-form */}
                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[11px] text-[#7A0C2E] flex items-center gap-1">
                      {draftPayEditingKey ? (
                        <>
                          <Edit className="w-3.5 h-3.5 text-blue-600" />
                          <span>تعديل الدفعة المحددة</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة عربون أو دفعة جديدة للمصنع</span>
                        </>
                      )}
                    </span>

                    {!draftPayEditingKey && calcCost > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="text-slate-400">تعبئة سريعة:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftPayType('DEPOSIT');
                            setDraftPayAmount(String(Math.round(calcCost * 0.25)));
                            if (!draftPayNotes) setDraftPayNotes('عربون تشغيل 25%');
                          }}
                          className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded font-bold"
                        >
                          عربون 25% ({Math.round(calcCost * 0.25).toLocaleString('ar-EG')} ج)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftPayType('DEPOSIT');
                            setDraftPayAmount(String(Math.round(calcCost * 0.5)));
                            if (!draftPayNotes) setDraftPayNotes('عربون تشغيل 50%');
                          }}
                          className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded font-bold"
                        >
                          عربون 50% ({Math.round(calcCost * 0.5).toLocaleString('ar-EG')} ج)
                        </button>
                        {calcCost - activeDraftPayments.reduce((s, p) => s + p.amount, 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const rem = calcCost - activeDraftPayments.reduce((s, p) => s + p.amount, 0);
                              setDraftPayType('FINAL_SETTLEMENT');
                              setDraftPayAmount(String(rem));
                              if (!draftPayNotes) setDraftPayNotes('سداد المتبقي للمصنع');
                            }}
                            className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded font-bold"
                          >
                            المتبقي ({(calcCost - activeDraftPayments.reduce((s, p) => s + p.amount, 0)).toLocaleString('ar-EG')} ج)
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {draftPayError && (
                    <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-700 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{draftPayError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">نوع الدفعة</label>
                      <select
                        value={draftPayType}
                        onChange={(e) => setDraftPayType(e.target.value as FactoryPaymentType)}
                        className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-slate-300 rounded-lg text-xs font-bold"
                      >
                        <option value="DEPOSIT">عربون تشغيل (DEPOSIT)</option>
                        <option value="INSTALLMENT">دفعة مالية / قسط</option>
                        <option value="FINAL_SETTLEMENT">تسوية ختامية</option>
                        <option value="GENERAL">دفعة عامة</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">المبلغ (ج.م)</label>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        placeholder="مثال: 6000"
                        value={draftPayAmount}
                        onChange={(e) => setDraftPayAmount(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">طريقة السداد</label>
                      <select
                        value={draftPayMethod}
                        onChange={(e) => setDraftPayMethod(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-slate-300 rounded-lg text-xs font-bold"
                      >
                        <option value="instapay">إنستاباي (InstaPay)</option>
                        <option value="bank_transfer">تحويل بنكي</option>
                        <option value="cash">نقدي (كاش)</option>
                        <option value="vodafone_cash">فودافون كاش</option>
                        <option value="other">أخرى</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">تاريخ السداد</label>
                      <input
                        type="date"
                        value={draftPayDate}
                        onChange={(e) => setDraftPayDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">رقم الإيصال / المرجع</label>
                      <input
                        type="text"
                        placeholder="اختياري: INSTA-1234"
                        value={draftPayReceipt}
                        onChange={(e) => setDraftPayReceipt(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">ملاحظات الدفعة</label>
                      <input
                        type="text"
                        placeholder="مثال: عربون تشغيل متفق عليه"
                        value={draftPayNotes}
                        onChange={(e) => setDraftPayNotes(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div className="flex gap-1.5 justify-end">
                      {draftPayEditingKey && (
                        <button
                          type="button"
                          onClick={() => resetDraftPaymentForm(activeDraftPayments.length > 0)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                        >
                          إلغاء
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleApplyDraftPayment}
                        className="px-3.5 py-1.5 bg-[#7A0C2E] hover:bg-[#5E0923] text-white font-bold rounded-lg text-[11px] flex items-center gap-1"
                      >
                        {draftPayEditingKey ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        <span>{draftPayEditingKey ? 'تطبيق تعديل الدفعة' : 'إضافة الدفعة للقائمة'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Staged & Existing Payments List */}
                {editFactoryPaymentsDraft.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 bg-white rounded-xl border border-dashed border-slate-200 text-[11px]">
                    لا توجد دفعات أو عربون مسجل لأمر المصنع هذا بعد. أضف العربون أو الدفعة أعلاه ثم احفظ.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {editFactoryPaymentsDraft.map((p) => (
                      <div
                        key={p.tempKey}
                        className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                          p.isDeleted
                            ? 'bg-rose-50/70 border-rose-200 opacity-60 line-through'
                            : p.isNew
                              ? 'bg-emerald-50/60 border-emerald-300'
                              : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            p.paymentType === 'DEPOSIT'
                              ? 'bg-amber-100 text-amber-900'
                              : p.paymentType === 'FINAL_SETTLEMENT'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                          }`}>
                            {getFactoryPaymentTypeLabel(p.paymentType)}
                          </span>
                          <strong className="font-mono text-sm text-emerald-800">{p.amount.toLocaleString('ar-EG')} ج.م</strong>
                          <span className="text-slate-600">{getFactoryPaymentMethodLabel(p.method)}</span>
                          <span className="font-mono text-slate-500">{p.date}</span>
                          {p.receiptNumber && (
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                              مرجع: {p.receiptNumber}
                            </span>
                          )}
                          {p.notes && <span className="text-slate-500">({p.notes})</span>}
                          {p.isNew && !p.isDeleted && (
                            <span className="px-1.5 py-0.5 bg-emerald-600 text-white rounded text-[9px] font-bold">جديدة</span>
                          )}
                          {p.isDeleted && (
                            <span className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[9px] font-bold">سيتم حذفها</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {!p.isDeleted && (
                            <button
                              type="button"
                              onClick={() => {
                                setDraftPayEditingKey(p.tempKey);
                                setDraftPayType(p.paymentType);
                                setDraftPayAmount(String(p.amount));
                                setDraftPayMethod(p.method);
                                setDraftPayDate(p.date);
                                setDraftPayReceipt(p.receiptNumber);
                                setDraftPayNotes(p.notes);
                                setDraftPayError(null);
                              }}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="تعديل هذه الدفعة"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (p.isNew) {
                                setEditFactoryPaymentsDraft(prev => prev.filter(item => item.tempKey !== p.tempKey));
                              } else {
                                setEditFactoryPaymentsDraft(prev =>
                                  prev.map(item =>
                                    item.tempKey === p.tempKey ? { ...item, isDeleted: !item.isDeleted } : item
                                  )
                                );
                              }
                            }}
                            className={`px-2 py-1 rounded-lg font-bold text-[10px] ${
                              p.isDeleted
                                ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                : 'text-rose-600 hover:bg-rose-50'
                            }`}
                            title={p.isDeleted ? 'تراجع عن الحذف' : 'حذف هذه الدفعة'}
                          >
                            {p.isDeleted ? 'تراجع' : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Accounting Calculation & Balance Review */}
              <div className="space-y-2 pt-2 border-t">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-[#FAF8F5] p-2.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">إجمالي البوكسات</span>
                    <strong className="font-black text-slate-900 text-sm">{totalBoxes} بوكس</strong>
                  </div>
                  <div className="bg-[#FAF8F5] p-2.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">التكلفة الجديدة للمصنع</span>
                    <strong className="font-black text-[#7A0C2E] text-sm">{calcCost.toLocaleString('ar-EG')} ج</strong>
                    <span className="text-[10px] text-slate-400 block mt-0.5">كانت {prevCost.toLocaleString('ar-EG')} ج</span>
                  </div>
                  <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                    <span className="text-[10px] text-emerald-800 block">المسدد للمصنع (بعد التعديل)</span>
                    <strong className="font-black text-emerald-800 text-sm">{paidFromDraft.toLocaleString('ar-EG')} ج</strong>
                    <span className="text-[10px] text-emerald-600 block mt-0.5">
                      {activeDraftPayments.length + (!draftPayEditingKey && pendingInlineAmount > 0 ? 1 : 0)} دفعة نشطة
                    </span>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${isOverpaid ? 'bg-purple-50 border-purple-300 text-purple-900' : newRemaining === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                    <span className="text-[10px] block opacity-80">
                      {isOverpaid ? 'سداد بالزيادة (دائن)' : 'الرصيد المتبقي للمصنع'}
                    </span>
                    <strong className={`font-black text-sm ${isOverpaid ? 'text-purple-800' : newRemaining === 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                      {isOverpaid
                        ? `+${Math.abs(newRemaining).toLocaleString('ar-EG')} ج`
                        : `${newRemaining.toLocaleString('ar-EG')} ج`}
                    </strong>
                    <span className="text-[10px] block mt-0.5 font-bold">
                      {isOverpaid ? 'OVERPAID' : newRemaining === 0 ? 'FULLY_PAID' : paidFromDraft > 0 ? 'PARTIALLY_PAID' : 'UNPAID'}
                    </span>
                  </div>
                </div>

                {isOverpaid && (
                  <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-purple-900 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-purple-700 flex-shrink-0" />
                    <div>
                      <strong>تنبيه محاسبي (OVERPAID): </strong>
                      المبلغ المسدد للمصنع ({paidFromDraft.toLocaleString('ar-EG')} ج) أكبر من تكلفة التشغيل المعدلة ({calcCost.toLocaleString('ar-EG')} ج). تظل سجلات الدفعات التاريخية محفوظة بالكامل دون حذف، ويظهر رصيد دائن للمصنع بقيمة (+{(paidFromDraft - calcCost).toLocaleString('ar-EG')} ج) لأغراض التسوية المحاسبية.
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  disabled={isSavingFactoryOrder}
                  onClick={() => setEditingFactoryOrder(null)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold rounded-xl"
                >
                  إلغاء التراجع
                </button>
                <button
                  type="button"
                  disabled={isSavingFactoryOrder}
                  onClick={handleSaveFactoryOrder}
                  className="px-6 py-2 bg-[#7A0C2E] hover:bg-[#5E0923] text-white font-bold rounded-xl shadow-md transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-4 h-4 text-[#DFC066]" />
                  <span>{isSavingFactoryOrder ? 'جاري حفظ وترقية الإصدار...' : `حفظ وتحديث أمر المصنع والدفعات (v${(editingFactoryOrder.version || 1) + 1})`}</span>
                </button>
              </div>
            </div>
          </div>
          );
        })()}

      </div>
    </div>
  );
};
