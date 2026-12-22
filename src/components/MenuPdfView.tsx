import React from 'react';
import { Meal } from '../types';
import { CELEBRE_CONFIG } from '../data/defaultMeals';
import {
  Printer,
  Download,
  X,
  Phone,
  Globe,
  AlertTriangle,
} from 'lucide-react';

interface MenuPdfViewProps {
  isOpen: boolean;
  onClose: () => void;
  meals: Meal[];
}

export const MenuPdfView: React.FC<MenuPdfViewProps> = ({ isOpen, onClose, meals }) => {
  if (!isOpen) return null;

  const activeMeals = meals
    .filter((m) => m.isActive)
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

  const missingImageCodes = activeMeals
    .filter((m) => !m.image || !m.image.trim())
    .map((m) => m.code);

  const handlePrint = () => {
    window.open('/api/menu/pdf?print=true', '_blank');
  };

  const handleDownload = () => {
    window.location.href = '/api/menu/pdf?download=true';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border-2 border-[#C59B27]/40 flex flex-col max-h-[96vh] overflow-hidden">

        {/* Floating Top Controls (No-Print) */}
        <div className="no-print bg-gradient-to-r from-[#560820] to-[#7A0C2E] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#C59B27]/40">
          <h3 className="font-extrabold text-sm sm:text-base">
            CÉLÈBRE Catering – قائمة الوجبات والعروض (PDF)
          </h3>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl transition-all border border-white/20"
              title="تحميل نسخة قابلة للفتح دون إنترنت"
            >
              <Download className="w-3.5 h-3.5 text-[#DFC066]" />
              <span>تحميل</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#C59B27] hover:bg-[#DFC066] text-slate-900 font-black text-xs sm:text-sm rounded-xl transition-all shadow-md"
            >
              <Printer className="w-4 h-4 text-slate-900" />
              <span>طباعة / حفظ PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Catalog Preview */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-[#FAF8F5] text-slate-900 font-sans">
          <div className="bg-white rounded-3xl border border-[#E5D7B7] shadow-sm p-5 sm:p-8">

            {/* Header with Approved Porcelain Plate Emblem */}
            <div className="border-b-2 border-[#C59B27] pb-6 mb-6 text-center">
              <div className="w-32 h-32 sm:w-36 sm:h-36 mx-auto mb-3 rounded-full overflow-hidden bg-[#FAF8F5] ring-2 ring-[#E5D7B7] shadow-md">
                <img
                  src={CELEBRE_CONFIG.logoUrl}
                  alt="شعار CÉLÈBRE على الطبق الصيني الأبيض المعتمد"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-[#7A0C2E] leading-snug">
                CÉLÈBRE Catering – قائمة الوجبات والعروض
              </h1>
              <p className="text-base font-bold text-[#9A7718] mt-1">
                «كل مناسبة.. أحلى مع سيليبري»
              </p>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto mt-1.5">
                الكتالوج الرسمي المعتمد — جميع الأسعار بالجنيه المصري
              </p>

              {/* Contact Bar */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-bold text-slate-700 bg-[#FAF8F5] py-2.5 px-4 rounded-xl border border-[#E8DCC0]">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#C59B27]" />
                  الخط الساخن: <strong className="font-mono text-[#7A0C2E]" dir="ltr">{CELEBRE_CONFIG.hotline}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#C59B27]" />
                  الموقع الرسمي: <strong className="font-mono text-[#7A0C2E]" dir="ltr">{CELEBRE_CONFIG.domain}</strong>
                </span>
              </div>
            </div>

            {/* Missing Images Warning (Never Substitute Wrong Photo) */}
            {missingImageCodes.length > 0 && (
              <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>تنبيه للإدارة:</strong> توجد وجبات لا تحتوي على صورة مرتبطة في الموقع ({missingImageCodes.join('، ')}).
                </div>
              </div>
            )}

            {/* Section Banner */}
            <div className="bg-gradient-to-l from-[#560820] to-[#7A0C2E] text-white px-4 py-2.5 rounded-xl mb-4 flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-sm sm:text-base">
                العروض الرسمية المعتمدة ({activeMeals[0]?.code || 'Sale-01'} إلى {activeMeals[activeMeals.length - 1]?.code || 'Sale-20'})
              </h2>
              <span className="text-[11px] bg-[#C59B27] text-slate-900 px-2.5 py-0.5 rounded-full font-black whitespace-nowrap">
                {activeMeals.length} عرضًا • بالجنيه المصري
              </span>
            </div>

            {/* Side-by-Side Catalog Rows */}
            <div className="space-y-3">
              {activeMeals.map((meal) => {
                const hasImage = Boolean(meal.image && meal.image.trim());
                return (
                  <article
                    key={meal.code}
                    className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] gap-4 items-center p-3 rounded-2xl border border-[#E5D7B7] bg-[#FDFBF7]"
                  >
                    <div className="w-full sm:w-[200px] aspect-4/3 rounded-xl overflow-hidden bg-[#F4EFE4] border border-[#DFD2B5]">
                      {hasImage ? (
                        <img
                          src={meal.image}
                          alt={`وجبة ${meal.code}`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-amber-50 text-amber-900">
                          <span className="font-mono font-black text-sm text-[#7A0C2E]">{meal.code}</span>
                          <span className="text-[11px] font-bold mt-1">تنبيه للإدارة: ينقصها صورة</span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EBDDC3] pb-2">
                        <span className="font-mono font-black text-sm text-[#7A0C2E] bg-white px-3 py-0.5 rounded-lg border border-[#C59B27]">
                          {meal.code}
                        </span>
                        <div className="inline-flex items-baseline gap-1.5 bg-white px-3 py-0.5 rounded-lg border border-[#E5D7B7]">
                          <span className="text-[11px] font-bold text-slate-500">سعر الموزع</span>
                          <span className="text-lg font-black text-[#7A0C2E]">
                            {meal.distributorPrice}
                          </span>
                          <span className="text-[11px] font-bold text-[#9A7718]">جنيه مصري</span>
                        </div>
                      </div>

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs font-semibold text-slate-800 leading-relaxed">
                        {meal.ingredients
                          .split('+')
                          .map((part) => part.trim())
                          .filter(Boolean)
                          .map((part, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27] mt-1.5 shrink-0" />
                              <span>{part}</span>
                            </li>
                          ))}
                      </ul>

                      <div className="text-[11px] text-slate-500 pt-1 border-t border-dashed border-[#DFD2B5]">
                        التعبئة: العلبة البيضاء الرسمية المعتمدة • الأسعار بالجنيه المصري
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Policy Notes */}
            <div className="mt-6 p-4 bg-[#FAF8F5] rounded-2xl border border-[#C59B27] space-y-1.5 text-xs">
              <h4 className="font-extrabold text-sm text-[#7A0C2E]">
                إرشادات الطلب والإشتراطات:
              </h4>
              <ul className="space-y-1 text-slate-700 leading-relaxed list-disc list-inside">
                <li>
                  <strong>الأسعار المعلنة:</strong> جميع الأسعار هي أسعار الموزع الرسمية بالجنيه المصري.
                </li>
                <li>
                  <strong>تعديل المشروبات:</strong> حذف العصير دون بديل يخصم <strong>5 جنيه مصري</strong>، واستبداله بكانز يضيف <strong>12 جنيه مصري</strong> صافي لكل وجبة.
                </li>
                <li>
                  <strong>المكونات المعتمدة:</strong> تجهيز محتويات كل وجبة حرفيًا طبقًا لكود العرض.
                </li>
                <li className="text-[#7A0C2E] font-bold">
                  <strong>سياسة الإرجاع:</strong> لا إرجاع للمنتجات.
                </li>
              </ul>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-[#E5D7B7] text-center text-xs text-slate-500 space-y-1">
              <p className="font-bold text-[#7A0C2E]">CÉLÈBRE CATERING — جميع الحقوق محفوظة</p>
              <p className="font-mono text-[11px] text-[#9A7718]" dir="ltr">
                FB: celebre.catering • TT: @celebre.catering • IG: celebre.catering
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
