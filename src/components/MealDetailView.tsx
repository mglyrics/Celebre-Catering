import React from 'react';
import { Meal, DrinkModification } from '../types';
import { CELEBRE_CONFIG } from '../data/defaultMeals';
import { getMealUrlPath, PublicMealCatalogEntry } from '../data/seoCatalog';
import {
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Coffee,
  Phone,
  Sparkles,
  FileText,
} from 'lucide-react';

interface MealDetailViewProps {
  meal: Meal;
  catalogEntry: PublicMealCatalogEntry;
  allMeals: Meal[];
  onAddMealToOrder: (meal: Meal, quantity: number, drinkOption: DrinkModification) => void;
  onOpenPdfMenu: () => void;
  onNavigate?: (path: string) => void;
}

export const MealDetailView: React.FC<MealDetailViewProps> = ({
  meal,
  catalogEntry,
  allMeals,
  onAddMealToOrder,
  onOpenPdfMenu,
  onNavigate,
}) => {
  const relatedMeals = allMeals
    .filter((m) => m.isActive && m.code !== meal.code)
    .slice(0, 4);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <section className="py-10 sm:py-16 bg-[#FAF8F5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumbs */}
        <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
          <a
            href="/"
            onClick={(e) => handleNavClick(e, '/')}
            className="text-[#7A0C2E] font-bold hover:underline"
          >
            الرئيسية
          </a>
          <span>/</span>
          <a
            href="/menu/"
            onClick={(e) => handleNavClick(e, '/menu/')}
            className="text-[#7A0C2E] font-bold hover:underline"
          >
            المنيو الرسمي (20 عرضًا)
          </a>
          <span>/</span>
          <span className="text-slate-700 font-semibold">{catalogEntry.categoryLabel}</span>
          <span>/</span>
          <span className="font-mono font-bold text-[#7A0C2E]">{meal.code}</span>
        </nav>

        {/* Main Meal Showcase Card */}
        <article className="bg-white rounded-3xl border border-[#E5D7B7] shadow-md overflow-hidden p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Meal Image */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-[#F6F1E7] border border-[#E8DCC0] aspect-4/3">
                {meal.image ? (
                  <img
                    src={meal.image}
                    alt={`وجبة ${meal.code} على طبق صيني أبيض بشعار Celebre`}
                    width={1200}
                    height={900}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#FCFBF8] to-[#F3ECDF]">
                    <img
                      src={CELEBRE_CONFIG.logoUrl}
                      alt="شعار Celebrè"
                      referrerPolicy="no-referrer"
                      className="w-32 h-32 object-contain opacity-90 mb-3"
                    />
                    <span className="font-mono text-base font-black text-[#7A0C2E]">
                      {meal.code}
                    </span>
                    <span className="text-xs font-semibold text-[#9A7718] mt-1">
                      صورة الطبق الخاصة بهذا العرض قيد التجهيز
                    </span>
                  </div>
                )}
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <span className="font-mono font-black text-xs sm:text-sm text-[#7A0C2E] bg-white/95 px-3 py-1 rounded-lg border border-[#EBDDC3] shadow-xs">
                    {meal.code}
                  </span>
                </div>
              </div>

              <div className="bg-[#FAF8F5] rounded-xl p-3.5 border border-[#E8DCC0] flex items-center gap-2.5 text-xs text-slate-700">
                <Sparkles className="w-4 h-4 text-[#C59B27] shrink-0" />
                <span>تعبئة حصرية في <strong>العلبة البيضاء الرسمية المعتمدة</strong> لـ Celebre Catering</span>
              </div>
            </div>

            {/* Meal Info & CTA */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2.5">
                <span className="inline-block text-xs font-bold text-[#9A7718] bg-[#C59B27]/15 px-3 py-1 rounded-full border border-[#C59B27]/30">
                  {catalogEntry.categoryLabel} • وجبة معتمدة
                </span>
                <h1 className="font-mono text-2xl sm:text-3xl lg:text-4xl font-black text-[#560820] leading-snug">
                  {meal.code}
                </h1>
              </div>

              {/* Price & No-return Banner */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FAF8F5] p-4 rounded-2xl border border-[#E8DCC0]">
                <div>
                  <span className="text-xs font-semibold text-slate-500 block">
                    سعر البوكس المعتمد للعميل (سعر الموزع)
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-3xl sm:text-4xl font-black text-[#7A0C2E]">
                      {meal.distributorPrice}
                    </span>
                    <span className="text-sm font-bold text-slate-700">جنيه مصري</span>
                  </div>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>الحد الأدنى للطلب: <strong className="text-[#7A0C2E]">50 وجبة</strong></div>
                  <div>الحجز المسبق: <strong className="text-[#7A0C2E]">قبل المناسبة بأسبوع</strong></div>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-950">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>تنبيه هام: لا إرجاع للطلبات بعد الإستلام.</span>
              </div>

              {/* Verbatim Ingredients */}
              <div className="space-y-3">
                <h2 className="text-lg font-extrabold text-[#560820]">
                  المكونات الرسمية المعتمدة للوجبة
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-[#FDFCFA] p-4 rounded-2xl border border-slate-200 text-sm text-slate-800">
                  {meal.ingredients.split('+').map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#C59B27] shrink-0" />
                      <span>{item.trim()}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Catering Options & SEO Text */}
              <div className="space-y-2.5">
                <h2 className="text-lg font-extrabold text-[#560820]">
                  تفاصيل التجهيز وخيارات التعديل للمناسبات
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  تُعد وجبة <strong>{meal.code}</strong> خياراً عملياً وأنيقاً في خدمات كاترينج المناسبات، وجبات حفلات الزفاف، وكاترينج المؤتمرات والفعاليات في مصر. تتضمن التعبئة العلبة البيضاء الرسمية مع شوكة ومنديل وعصير جهينة.
                </p>
                <div className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <Coffee className="w-4 h-4 text-[#C59B27] shrink-0 mt-0.5" />
                  <span>
                    يمكن عند الطلب تعديل المشروب (حذف العصير دون بديل بخصم 5ج أو استبداله بكانز +12ج) أو إضافة قطعة حلويات شرقية (+15ج أو +20ج).
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row flex-wrap gap-3">
                <button
                  onClick={() => onAddMealToOrder(meal, 50, 'standard')}
                  className="flex-1 min-w-[220px] flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-[#7A0C2E] to-[#94133A] hover:from-[#560820] hover:to-[#7A0C2E] text-white font-bold text-sm sm:text-base rounded-2xl shadow-md hover:shadow-lg transition-all"
                >
                  <ShoppingBag className="w-5 h-5 text-[#DFC066]" />
                  <span>اطلب / احجز هذه الوجبة الآن</span>
                </button>

                <a
                  href="/menu/"
                  onClick={(e) => handleNavClick(e, '/menu/')}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#FAF8F5] hover:bg-[#F3EFEA] text-[#7A0C2E] font-bold text-sm rounded-2xl border border-[#C59B27] transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>العودة للمنيو الكامل</span>
                </a>

                <button
                  onClick={onOpenPdfMenu}
                  className="flex items-center justify-center gap-2 px-4 py-3.5 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-2xl border border-slate-300 transition-colors"
                >
                  <FileText className="w-4 h-4 text-[#C59B27]" />
                  <span>المنيو PDF</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 flex items-center gap-2 pt-1">
                <Phone className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>للحجز والاستفسار المباشر:</span>
                <a href={`tel:${CELEBRE_CONFIG.hotline}`} className="font-bold text-[#7A0C2E] underline" dir="ltr">
                  {CELEBRE_CONFIG.hotline}
                </a>
              </div>
            </div>
          </div>
        </article>

        {/* Related Meals for Internal Linking */}
        {relatedMeals.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#560820]">
                عروض أخرى قد تناسب مناسبتك
              </h2>
              <a
                href="/menu/"
                onClick={(e) => handleNavClick(e, '/menu/')}
                className="text-xs sm:text-sm font-bold text-[#7A0C2E] hover:underline"
              >
                عرض جميع العروض (20) ←
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedMeals.map((rel) => {
                const relPath = getMealUrlPath(rel.code);
                return (
                  <a
                    key={rel.code}
                    href={relPath}
                    onClick={(e) => handleNavClick(e, relPath)}
                    className="bg-white rounded-2xl border border-[#E8DCC0] hover:border-[#C59B27] p-4 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="font-mono text-xs font-black text-[#7A0C2E] bg-[#FAF8F5] px-2 py-0.5 rounded border border-[#EBDDC3]">
                        {rel.code}
                      </span>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                        {rel.ingredients}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="font-black text-[#7A0C2E] text-base">
                        {rel.distributorPrice} جنيه
                      </span>
                      <span className="text-xs font-bold text-[#9A7718]">عرض الوجبة ←</span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
