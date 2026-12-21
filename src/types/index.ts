export interface Meal {
  id: string;
  code: string; // e.g. "Sale-01"
  name: string;
  category: 'standard' | 'mix_box' | 'sandwich_box' | string;
  ingredients: string; // Exact Arabic text
  distributorPrice: number; // Public price
  factoryPrice?: number; // Secret factory cost (only sent to admin)
  hasJuice: boolean; // whether drink modifications apply
  isActive: boolean;
  version: number;
  image?: string;
  updatedAt: string;
}

export type DrinkModification = 'standard' | 'no_juice' | 'pepsi';

export type OrientalSweetOption = 'none' | 'add_with_juice' | 'replace_juice';

export interface BookingMealItem {
  mealId: string;
  mealCode: string;
  mealName: string;
  ingredients: string;
  category: 'standard' | 'mix_box' | 'sandwich_box' | string;
  quantity: number;
  drinkOption: DrinkModification;
  orientalSweetOption?: OrientalSweetOption;
  orientalSweetLabel?: string;
  orientalSweetDistributorAdjustment?: number;
  baseDistributorPrice: number;
  unitDistributorPrice: number; // final price after drink and oriental sweet modification
  totalDistributorPrice: number;
  baseFactoryPrice?: number;
  factoryDrinkAdjustment?: number;
  factoryOrientalSweetAdjustment?: number;
  unitFactoryPrice?: number;
  totalFactoryPrice?: number;
}

export type BookingStatus = 
  | 'INITIAL' // حجز مبدئي
  | 'PENDING_CONFIRMATION' // قيد المراجعة والتأكيد
  | 'CONFIRMED' // مؤكد
  | 'IN_PRODUCTION' // جاري التجهيز بالمصنع
  | 'READY_FOR_DELIVERY' // جاهز للتسليم
  | 'DELIVERED' // تم التسليم
  | 'CANCELLED'; // ملغي

export type BookingPaymentStatus = 
  | 'UNPAID' // غير مدفوع
  | 'PARTIALLY_PAID' // مدفوع جزئياً
  | 'FULLY_PAID' // مدفوع بالكامل
  | 'REFUNDED_OR_SETTLED'; // تسوية / مسترد

export type PaymentStatus = 'VALID' | 'CANCELLED';

export interface PaymentRecord {
  id: string;
  bookingId: string;
  amount: number;
  method: 'cash' | 'vodafone_cash' | 'instapay' | 'bank_transfer' | 'other';
  date: string;
  notes?: string;
  receiptNumber?: string;
  recordedBy?: string;
  status?: PaymentStatus;
  cancelledBy?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
}

export type FactoryOrderStatus = 
  | 'PENDING' 
  | 'ACCEPTED' 
  | 'PREPARING' 
  | 'COMPLETED' 
  | 'READY_TO_SEND' 
  | 'MANUALLY_CONFIRMED';

export type FactoryPaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'FULLY_PAID' | 'OVERPAID';

export type FactoryPaymentType = 'DEPOSIT' | 'INSTALLMENT' | 'FINAL_SETTLEMENT' | 'GENERAL';

export interface FactoryPayment {
  id: string;
  factoryOrderId: string;
  factoryOrderNumber: string;
  bookingId: string;
  bookingCode: string;
  amount: number;
  method: 'instapay' | 'bank_transfer' | 'cash' | 'vodafone_cash' | 'other' | string;
  paymentType?: FactoryPaymentType;
  date: string;
  notes?: string;
  receiptNumber?: string;
  recordedBy: string;
  status: 'VALID' | 'CANCELLED';
  cancelledBy?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FactoryOrder {
  id: string;
  orderNumber: string; // e.g. "FO-2026-001"
  bookingId: string;
  bookingCode: string;
  version: number; // revisions support
  status: FactoryOrderStatus | string;
  eventDate: string;
  deliveryTime: string;
  deliveryLocation: string;
  factoryCostTotal?: number; // total at factory prices
  paidToFactoryAmount?: number; // total paid to factory
  remainingToFactoryAmount?: number; // remaining owed to factory
  paymentStatus?: FactoryPaymentStatus;
  payments?: FactoryPayment[];
  items: {
    mealCode: string;
    mealName: string;
    quantity: number;
    drinkOption: DrinkModification;
    drinkLabel?: string;
    orientalSweetOption?: OrientalSweetOption;
    orientalSweetLabel?: string;
    orientalSweetFactoryAdjustment?: number;
    ingredients: string;
    baseFactoryPrice?: number;
    factoryDrinkAdjustment?: number;
    unitFactoryPrice?: number;
    totalFactoryPrice?: number;
    specialInstructions?: string;
  }[];
  packagingNotes: string;
  sentBy?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  bookingId: string;
  bookingCode: string;
  action: string;
  performedBy: string;
  details: string;
  timestamp: string;
}

export interface Booking {
  id: string;
  bookingCode: string; // e.g. "CLB-2026-8492"
  securityCode: string; // 4-digit pin or last 4 digits of phone for safe verification
  customerName: string;
  customerPhone: string;
  customerWhatsapp?: string;
  preferredContact: 'whatsapp' | 'phone';
  eventName: string; // e.g. "حفل زفاف", "مؤتمر سنوي", "عيد ميلاد"
  eventDate: string; // YYYY-MM-DD
  deliveryTime: string; // HH:MM
  deliveryGovernorate: string; // e.g. "القاهرة", "الجيزة", "الإسكندرية"
  deliveryAddress: string;
  notes?: string;
  
  items: BookingMealItem[];
  totalMealsCount: number;
  
  // Financials
  totalDistributorPrice: number;
  totalFactoryPrice?: number;
  profitMargin?: number;
  paidAmount: number;
  remainingAmount: number;
  
  status: BookingStatus;
  statusNotes?: string;
  source?: 'الموقع الإلكتروني' | 'Facebook Messenger' | 'غير محدد';
  idempotencyKey?: string;
  isTest?: boolean; // علامة تمييز الحجز التجريبي
  
  // Versioning
  version: number;
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  
  // Relations
  payments?: PaymentRecord[];
  factoryOrders?: FactoryOrder[];
  auditLogs?: AuditLog[];
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: 'super_admin' | 'admin' | 'factory';
  name: string;
}
