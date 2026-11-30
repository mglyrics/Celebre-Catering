import React from 'react';
import { Meal, DrinkModification } from '../types';
import { CELEBRE_CONFIG } from '../data/defaultMeals';
import { MenuSection } from './MenuSection';
import { AboutSection } from './AboutSection';
import {
  Phone,
  MessageCircle,
  AlertCircle,
  Clock,
  Coffee,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface PublicPageProps {
  meals: Meal[];
  onAddMealToOrder: (meal: Meal, quantity: number, drinkOption: DrinkModification) => void;
  onOpenBooking: () => void;
  onNavigate?: (path: string) => void;
}

export const MenuPageView: React.FC<PublicPageProps> = ({
  meals,
  onAddMealToOrder,
  onOpenBooking,
  onNavigate,
}) => {
  return (
    <div className="bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 mb-4">
          <a
            href="/"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/');
              }
            }}
            className="text-[#7A0C2E] font-bold hover:underline"
          >
            الرئيسية
          </a>
          <span>/</span>
          <span className="font-semibold text-slate-700">المنيو الرسمي (18 وجبة)</span>
        </nav>
        <h1 className="text-2xl sm:text-4xl font-black text-[#560820]">
          المنيو الرسمي لـ سيليبري كاترينج: ميكس بوكس وسندوتش بوكس (18 وجبة)
        </h1>
      </div>
      <MenuSection
        meals={meals}
        onAddMealToOrder={onAddMealToOrder}
        onOpenBooking={onOpenBooking}
        onNavigate={onNavigate}
      />
    </div>
  );
};

export const AboutPageView: React.FC<{ onNavigate?: (path: string) => void }> = ({ onNavigate }) => {
  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 mb-4">
          <a
            href="/"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/');
              }
            }}
            className="text-[#7A0C2E] font-bold hover:underline"
          >
            الرئيسية
          </a>
          <span>/</span>
          <span className="font-semibold text-slate-700">من نحن</span>
        </nav>
        <h1 className="text-2xl sm:text-4xl font-black text-[#560820]">
          عن سيليبري كاترينج | تجهيز وجبات المناسبات والأفراح في مصر
        </h1>
      </div>
      <AboutSection />
    </div>
  );
};

export const ContactPageView: React.FC<{
  onOpenBooking: () => void;
  onNavigate?: (path: string) => void;
}> = ({ onOpenBooking, onNavigate }) => {
  return (
    <section className="py-12 sm:py-16 bg-[#FAF8F5]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
          <a
            href="/"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/');
              }
            }}
            className="text-[#7A0C2E] font-bold hover:underline"
          >
            الرئيسية
          </a>
          <span>/</span>
          <span className="font-semibold text-slate-700">تواصل معنا</span>
        </nav>

        <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 sm:p-10 shadow-sm space-y-6">
          <h1 className="text-2xl sm:text-3xl font-black text-[#560820]">
            التواصل وحجز وجبات المناسبات - سيليبري كاترينج
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            فريق سيليبري كاترينج جاهز لاستقبال طلبات كاترينج الأفراح والمؤتمرات والفعاليات في القاهرة والجيزة وجميع محافظات مصر.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <a
              href={`tel:${CELEBRE_CONFIG.hotline}`}
              className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8DCC0] hover:border-[#C59B27] transition-all space-y-1.5"
            >
              <div className="flex items-center gap-2 text-[#7A0C2E] font-bold text-sm">
                <Phone className="w-4 h-4 text-[#C59B27]" />
                <span>الخط الساخن والحجوزات</span>
              </div>
              <div className="font-mono font-black text-xl text-slate-900" dir="ltr">
                {CELEBRE_CONFIG.phoneFormatted}
              </div>
            </a>

            <a
              href={`https://wa.me/${CELEBRE_CONFIG.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 hover:border-emerald-400 transition-all space-y-1.5"
            >
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>المراسلة الفورية عبر WhatsApp</span>
              </div>
              <div className="font-bold text-base text-emerald-900">تواصل مباشر مع الإدارة</div>
            </a>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={onOpenBooking}
              className="flex items-center gap-2 px-6 py-3 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold rounded-xl shadow-xs transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-[#DFC066]" />
              <span>ابدأ حجز وجباتك الآن</span>
            </button>
            <a
              href="/menu/"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/menu/');
                }
              }}
              className="flex items-center gap-2 px-5 py-3 bg-white text-[#7A0C2E] border border-[#C59B27] font-bold rounded-xl hover:bg-[#FAF8F5]"
            >
              <ArrowRight className="w-4 h-4" />
              <span>استعرض المنيو الرسمي (18 وجبة)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PoliciesPageView: React.FC<{
  onOpenBooking: () => void;
  onNavigate?: (path: string) => void;
}> = ({ onOpenBooking, onNavigate }) => {
  return (
    <section className="py-12 sm:py-16 bg-[#FAF8F5]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-xs sm:text-sm text-slate-500">
          <a
            href="/"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/');
              }
            }}
            className="text-[#7A0C2E] font-bold hover:underline"
          >
            الرئيسية
          </a>
          <span>/</span>
          <span className="font-semibold text-slate-700">سياسات الحجز والاستلام</span>
        </nav>

        <div className="bg-white rounded-3xl border border-[#E5D7B7] p-6 sm:p-10 shadow-sm space-y-6">
          <h1 className="text-2xl sm:text-3xl font-black text-[#560820]">
            سياسات الحجز والاستلام وتعديل المشروبات - سيليبري كاترينج
          </h1>

          <div className="space-y-4 text-sm sm:text-base text-slate-700">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-amber-950">سياسة الاستلام والمنتجات</h2>
                <p className="text-sm text-amber-900 mt-0.5">
                  لا إرجاع للطلبات بعد الإستلام، مع الالتزام الكامل بمراجعة الكميات والجودة عند التسليم وفق المواصفات المعتمدة.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8DCC0] flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#7A0C2E] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-[#560820]">موعد الحجز والحد الأدنى للطلب</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  يجب تسجيل الحجز قبل موعد المناسبة بأسبوع على الأقل. الحد الأدنى للطلب 50 وجبة ويمكن توزيعها بحرية بين الأصناف الـ 18.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8DCC0] flex items-start gap-3">
              <Coffee className="w-5 h-5 text-[#C59B27] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-[#560820]">تعديل المشروبات والحلويات الشرقية</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  استبعاد عصير بخيرة يخصم 5 جنيه للوجبة، واستبداله بكانز بيبسي يضيف 10 جنيه. تتوفر أيضاً إضافات الحلويات الشرقية (+15ج أو +20ج).
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8DCC0] flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-[#560820]">الحجز المبدئي والدفع</h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  التسجيل عبر الموقع مبدئي ومباشر بدون خصم إلكتروني، ويتم تأكيد الطلب رسمياً عبر الإدارة بعد سداد العربون المتفق عليه.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={onOpenBooking}
              className="flex items-center gap-2 px-6 py-3 bg-[#7A0C2E] hover:bg-[#560820] text-white font-bold rounded-xl shadow-xs transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-[#DFC066]" />
              <span>احجز وجبتك الآن</span>
            </button>
            <a
              href="/menu/"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/menu/');
                }
              }}
              className="flex items-center gap-2 px-5 py-3 bg-white text-[#7A0C2E] border border-[#C59B27] font-bold rounded-xl hover:bg-[#FAF8F5]"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الانتقال إلى المنيو الرسمي (18 وجبة)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
