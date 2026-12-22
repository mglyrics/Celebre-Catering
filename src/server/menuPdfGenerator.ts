/**
 * Official Central Menu PDF / HTML Exporter for CÉLÈBRE CATERING
 * Generates a refined RTL, mobile-ready & print-ready A4 catalog from central database meals.
 *
 * Security & Fidelity Rules:
 * - Shows ONLY distributorPrice (in Egyptian Pounds). NEVER exposes factoryPrice or internal costs.
 * - Uses each meal's exact website image URL (never substitutes random or mismatched images).
 * - If any active meal lacks an image, renders a clear non-deceptive notice instead of a wrong photo.
 */

import { Meal } from '../types';
import { CELEBRE_CONFIG } from '../data/defaultMeals';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateMenuPdfHtml(meals: Meal[], autoPrint: boolean = false): string {
  const activeMeals = meals
    .filter((m) => m.isActive)
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

  const missingImageCodes = activeMeals
    .filter((m) => !m.image || !m.image.trim())
    .map((m) => m.code);

  const cardsHtml = activeMeals
    .map((m) => {
      const codeEsc = escapeHtml(m.code);
      const imageUrl = (m.image || '').trim();
      const ingredientsItems = m.ingredients
        .split('+')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => `<li>${escapeHtml(part)}</li>`)
        .join('');

      const mediaHtml = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" alt="وجبة ${codeEsc}" class="meal-img" loading="eager" decoding="async" referrerpolicy="no-referrer" />`
        : `<div class="meal-img-missing">
            <span class="missing-code">${codeEsc}</span>
            <span class="missing-text">تنبيه للإدارة: ينقص هذا العرض صورة معتمدة</span>
          </div>`;

      return `
        <article class="meal-card">
          <div class="meal-media">
            ${mediaHtml}
          </div>
          <div class="meal-body">
            <div class="meal-header-row">
              <span class="meal-code">${codeEsc}</span>
              <div class="meal-price-box">
                <span class="meal-price-label">سعر الموزع</span>
                <span class="meal-price">${Number(m.distributorPrice)} <small>جنيه مصري</small></span>
              </div>
            </div>
            <ul class="meal-ingredients">
              ${ingredientsItems}
            </ul>
            <div class="meal-meta">
              التعبئة: العلبة البيضاء الرسمية المعتمدة • الأسعار بالجنيه المصري
            </div>
          </div>
        </article>`;
    })
    .join('');

  const missingAlertHtml =
    missingImageCodes.length > 0
      ? `<div class="missing-alert" role="alert">
          <strong>تنبيه للإدارة:</strong> توجد عروض لا تحتوي على صورة مرتبطة في الموقع ولن يتم استبدالها بصور غير مطابقة:
          <span dir="ltr">${escapeHtml(missingImageCodes.join(', '))}</span>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CÉLÈBRE Catering – قائمة الوجبات والعروض</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Playfair+Display:wght@700;900&display=swap" rel="stylesheet">
  <style>
    :root {
      --burgundy: #7A0C2E;
      --burgundy-dark: #560820;
      --gold: #C59B27;
      --gold-dark: #9A7718;
      --gold-light: #DFC066;
      --cream: #FAF8F5;
      --cream-soft: #FDFBF7;
      --border: #E5D7B7;
      --text: #1E293B;
      --muted: #64748B;
    }

    @page {
      size: A4 portrait;
      margin: 12mm 10mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      font-family: 'Cairo', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--cream);
      color: var(--text);
      direction: rtl;
      text-align: right;
      line-height: 1.5;
      padding: 20px 14px 40px;
    }

    .no-print-toolbar {
      max-width: 860px;
      margin: 0 auto 18px;
      position: sticky;
      top: 10px;
      z-index: 100;
      background: linear-gradient(90deg, var(--burgundy-dark), var(--burgundy));
      color: #ffffff;
      padding: 12px 18px;
      border-radius: 14px;
      border: 1px solid rgba(223, 192, 102, 0.45);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 8px 20px rgba(86, 8, 32, 0.22);
    }

    .toolbar-title {
      font-size: 14px;
      font-weight: 800;
    }

    .print-btn {
      background: var(--gold);
      color: #1e293b;
      border: none;
      padding: 8px 18px;
      border-radius: 10px;
      font-weight: 900;
      font-size: 13px;
      cursor: pointer;
      font-family: inherit;
      transition: background 0.2s;
    }

    .print-btn:hover {
      background: var(--gold-light);
    }

    .catalog {
      max-width: 860px;
      margin: 0 auto;
      background: #ffffff;
      border: 1.5px solid var(--border);
      border-radius: 24px;
      padding: 30px 28px;
      box-shadow: 0 12px 32px rgba(86, 8, 32, 0.06);
    }

    .catalog-header {
      text-align: center;
      padding: 12px 16px 24px;
      margin-bottom: 24px;
      border-bottom: 2px solid var(--gold);
      background: radial-gradient(circle at top center, #FDFBF7 0%, #FFFFFF 70%);
      border-radius: 18px 18px 0 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .brand-plate-wrap {
      width: 148px;
      height: 148px;
      margin: 0 auto 14px;
      border-radius: 9999px;
      overflow: hidden;
      background: var(--cream);
      border: 2px solid var(--border);
      box-shadow: 0 6px 18px rgba(122, 12, 46, 0.09);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .brand-plate-logo {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }

    .catalog-title {
      font-size: 26px;
      font-weight: 900;
      color: var(--burgundy);
      letter-spacing: 0.2px;
      line-height: 1.3;
    }

    .catalog-slogan {
      font-size: 16px;
      font-weight: 800;
      color: var(--gold-dark);
      margin-top: 4px;
    }

    .catalog-subtitle {
      font-size: 13px;
      font-weight: 600;
      color: var(--muted);
      margin-top: 6px;
    }

    .contact-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px 22px;
      background: var(--cream);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 9px 14px;
      margin-top: 16px;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }

    .contact-bar strong {
      color: var(--burgundy);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12.5px;
    }

    .missing-alert {
      background: #FFFBEB;
      border: 1.5px solid #F59E0B;
      color: #92400E;
      border-radius: 12px;
      padding: 10px 14px;
      margin-bottom: 18px;
      font-size: 12px;
      line-height: 1.6;
      break-inside: avoid;
    }

    .section-bar {
      background: linear-gradient(90deg, var(--burgundy-dark), var(--burgundy));
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 12px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-bar h2 {
      font-size: 16px;
      font-weight: 800;
    }

    .section-badge {
      background: var(--gold);
      color: #1E293B;
      padding: 3px 12px;
      border-radius: 9999px;
      font-size: 11.5px;
      font-weight: 900;
      white-space: nowrap;
    }

    .meals-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .meal-card {
      display: grid;
      grid-template-columns: 204px minmax(0, 1fr);
      gap: 16px;
      align-items: center;
      background: var(--cream-soft);
      border: 1.25px solid var(--border);
      border-radius: 16px;
      padding: 12px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .meal-media {
      width: 204px;
      aspect-ratio: 4 / 3;
      border-radius: 12px;
      overflow: hidden;
      background: #F4EFE4;
      border: 1px solid #DFD2B5;
      flex-shrink: 0;
    }

    .meal-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    .meal-img-missing {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 10px;
      background: #FFFBEB;
      color: #92400E;
    }

    .missing-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 900;
      font-size: 14px;
      color: var(--burgundy);
      margin-bottom: 4px;
    }

    .missing-text {
      font-size: 10.5px;
      font-weight: 700;
      line-height: 1.4;
    }

    .meal-body {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .meal-header-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid #EBDDC3;
      padding-bottom: 7px;
    }

    .meal-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 900;
      font-size: 14px;
      color: var(--burgundy);
      background: #FFFFFF;
      border: 1.5px solid var(--gold);
      padding: 2px 12px;
      border-radius: 8px;
      letter-spacing: 0.3px;
    }

    .meal-price-box {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      background: #FFFFFF;
      border: 1px solid #E5D7B7;
      border-radius: 10px;
      padding: 3px 12px;
    }

    .meal-price-label {
      font-size: 10.5px;
      font-weight: 700;
      color: var(--muted);
    }

    .meal-price {
      font-size: 19px;
      font-weight: 900;
      color: var(--burgundy);
      white-space: nowrap;
    }

    .meal-price small {
      font-size: 11px;
      font-weight: 800;
      color: var(--gold-dark);
    }

    .meal-ingredients {
      list-style: none;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px 14px;
      font-size: 12px;
      font-weight: 700;
      color: var(--text);
      line-height: 1.55;
    }

    .meal-ingredients li {
      position: relative;
      padding-right: 12px;
      word-break: break-word;
    }

    .meal-ingredients li::before {
      content: '';
      position: absolute;
      right: 0;
      top: 0.58em;
      width: 5px;
      height: 5px;
      border-radius: 9999px;
      background: var(--gold);
    }

    .meal-meta {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--muted);
      padding-top: 4px;
      border-top: 1px dashed #DFD2B5;
    }

    .policy-box {
      margin-top: 22px;
      background: var(--cream);
      border: 1.5px solid var(--gold);
      border-radius: 16px;
      padding: 14px 18px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .policy-box h3 {
      font-size: 14px;
      font-weight: 900;
      color: var(--burgundy);
      margin-bottom: 6px;
    }

    .policy-box ul {
      padding-right: 18px;
      font-size: 11.5px;
      color: #334155;
      line-height: 1.75;
    }

    .catalog-footer {
      margin-top: 20px;
      padding-top: 14px;
      border-top: 1px solid #E5D7B7;
      text-align: center;
      font-size: 11.5px;
      color: var(--muted);
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .catalog-footer strong {
      color: var(--burgundy);
    }

    .social-row {
      margin-top: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--gold-dark);
      direction: ltr;
    }

    @media (max-width: 620px) {
      body {
        padding: 10px 8px 28px;
      }
      .catalog {
        padding: 18px 14px;
        border-radius: 16px;
      }
      .brand-plate-wrap {
        width: 120px;
        height: 120px;
      }
      .catalog-title {
        font-size: 20px;
      }
      .meal-card {
        grid-template-columns: 1fr;
        gap: 12px;
      }
      .meal-media {
        width: 100%;
      }
      .meal-ingredients {
        grid-template-columns: 1fr;
      }
    }

    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
      }
      .no-print-toolbar,
      .no-print {
        display: none !important;
      }
      .catalog {
        max-width: 100% !important;
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
      }
      .catalog-header {
        padding: 4px 0 14px;
        margin-bottom: 14px;
        background: #ffffff !important;
      }
      .brand-plate-wrap {
        width: 118px;
        height: 118px;
        margin-bottom: 8px;
        box-shadow: none;
      }
      .catalog-title {
        font-size: 22px;
      }
      .meals-list {
        gap: 9px;
      }
      .meal-card {
        grid-template-columns: 168px minmax(0, 1fr);
        gap: 12px;
        padding: 9px;
        border-radius: 12px;
        background: #FDFBF7 !important;
        border: 1px solid #D5C5A0 !important;
      }
      .meal-media {
        width: 168px;
      }
      .meal-ingredients {
        font-size: 11px;
        gap: 2px 10px;
      }
      .meal-price {
        font-size: 16px;
      }
    }
  </style>
</head>
<body>

  <div class="no-print-toolbar">
    <span class="toolbar-title">CÉLÈBRE Catering – كتالوج الوجبات الرسمي (PDF)</span>
    <button class="print-btn" onclick="window.print()">طباعة / حفظ بتنسيق PDF</button>
  </div>

  <main class="catalog">
    <header class="catalog-header">
      <div class="brand-plate-wrap">
        <img
          src="${escapeHtml(CELEBRE_CONFIG.logoUrl)}"
          alt="شعار CÉLÈBRE على الطبق الصيني الأبيض المعتمد"
          class="brand-plate-logo"
          referrerpolicy="no-referrer"
        />
      </div>
      <h1 class="catalog-title">CÉLÈBRE Catering – قائمة الوجبات والعروض</h1>
      <p class="catalog-slogan">«كل مناسبة.. أحلى مع سيليبري»</p>
      <p class="catalog-subtitle">الكتالوج الرسمي المعتمد لخدمات كاترينج المناسبات والأفراح — جميع الأسعار بالجنيه المصري</p>

      <div class="contact-bar">
        <div>الخط الساخن: <strong dir="ltr">${escapeHtml(CELEBRE_CONFIG.hotline)}</strong></div>
        <div>الموقع الرسمي: <strong dir="ltr">${escapeHtml(CELEBRE_CONFIG.domain)}</strong></div>
        <div>واتساب: <strong dir="ltr">+20 128 448 4868</strong></div>
      </div>
    </header>

    ${missingAlertHtml}

    <div class="section-bar">
      <h2>العروض الرسمية المعتمدة (${activeMeals[0]?.code || 'Sale-01'} إلى ${activeMeals[activeMeals.length - 1]?.code || 'Sale-20'})</h2>
      <span class="section-badge">${activeMeals.length} عرضًا • بالجنيه المصري</span>
    </div>

    <section class="meals-list" aria-label="قائمة الوجبات والعروض">
      ${cardsHtml}
    </section>

    <section class="policy-box">
      <h3>إرشادات الطلب والإشتراطات</h3>
      <ul>
        <li><strong>الأسعار المعلنة:</strong> جميع الأسعار الظاهرة هي <strong>أسعار الموزع الرسمية بالجنيه المصري</strong>.</li>
        <li><strong>تعديل المشروبات:</strong> حذف العصير دون بديل يخصم <strong>5 جنيه مصري</strong> من سعر الوجبة، واستبدال العصير بكانز يضيف <strong>12 جنيه مصري</strong> صافي لكل وجبة.</li>
        <li><strong>التعبئة والجودة:</strong> تُعبأ الوجبات في العلبة البيضاء الرسمية المعتمدة من CÉLÈBRE مع الالتزام الحرفي بالمكونات المذكورة لكل كود.</li>
        <li><strong style="color: #7A0C2E;">سياسة الإرجاع:</strong> <strong style="color: #7A0C2E;">لا إرجاع للمنتجات.</strong></li>
      </ul>
    </section>

    <footer class="catalog-footer">
      <p><strong>CÉLÈBRE CATERING</strong> — جميع الحقوق محفوظة</p>
      <p class="social-row">FB: celebre.catering • TT: @celebre.catering • IG: celebre.catering</p>
      <p style="font-size: 10px; margin-top: 4px;">
        تاريخ الإصدار: ${new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}
      </p>
    </footer>
  </main>

  ${autoPrint ? '<script>window.addEventListener("load", () => { setTimeout(() => window.print(), 350); });</script>' : ''}
</body>
</html>`;
}
