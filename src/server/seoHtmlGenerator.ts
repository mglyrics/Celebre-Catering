import { CELEBRE_CONFIG } from '../data/defaultMeals';
import {
  PUBLIC_MEAL_CATALOG,
  PublicMealCatalogEntry,
  SeoMetadata,
  SITE_URL,
  findCatalogMealBySlug,
  getMealSeoMetadata,
  getPublicPageSeoMetadata,
  normalizePathname,
} from '../data/seoCatalog';

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function renderSharedHeaderHtml(): string {
  return `
    <header style="background:#ffffff;border-bottom:1px solid #EADFC7;padding:12px 16px;">
      <div style="background:#7A0C2E;color:#F3E5AB;font-size:12px;padding:6px 12px;text-align:center;border-radius:8px;margin-bottom:10px;">
        «كل مناسبة.. أحلى مع سيليبري» | الخط الساخن: <a href="tel:${CELEBRE_CONFIG.hotline}" style="color:#DFC066;font-weight:bold;">${CELEBRE_CONFIG.phoneFormatted}</a>
      </div>
      <div style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
        <a href="/" style="display:flex;align-items:center;gap:10px;text-decoration:none;color:#7A0C2E;font-weight:900;font-size:20px;">
          <img src="${CELEBRE_CONFIG.logoUrl}" alt="شعار سيليبري كاترينج" width="48" height="48" style="object-fit:contain;" />
          <span>CÉLÈBRE CATERING</span>
        </a>
        <nav aria-label="التنقل الرئيسي" style="display:flex;flex-wrap:wrap;gap:16px;font-size:14px;font-weight:700;">
          <a href="/" style="color:#334155;text-decoration:none;">الرئيسية</a>
          <a href="/menu/" style="color:#7A0C2E;text-decoration:none;">قائمة الوجبات (18 وجبة)</a>
          <a href="/about/" style="color:#334155;text-decoration:none;">عن سيليبري</a>
          <a href="/policies/" style="color:#334155;text-decoration:none;">سياسات الحجز</a>
          <a href="/contact/" style="color:#334155;text-decoration:none;">تواصل معنا</a>
        </nav>
      </div>
    </header>
  `;
}

function renderSharedFooterHtml(): string {
  return `
    <footer style="background:#1E1E24;color:#cbd5e1;padding:32px 16px;margin-top:40px;border-top:4px solid #C59B27;">
      <div style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;gap:24px;font-size:13px;">
        <div>
          <strong style="color:#ffffff;font-size:16px;">CÉLÈBRE CATERING</strong>
          <p style="margin-top:6px;max-width:420px;">منصة سيليبري لإدارة كاترينج المناسبات والأفراح والمؤتمرات في مصر بالعلبة البيضاء الرسمية المعتمدة.</p>
        </div>
        <div>
          <strong style="color:#C59B27;">روابط الموقع</strong>
          <ul style="list-style:none;padding:0;margin:8px 0 0 0;line-height:1.9;">
            <li><a href="/" style="color:#e2e8f0;text-decoration:none;">الرئيسية</a></li>
            <li><a href="/menu/" style="color:#e2e8f0;text-decoration:none;">المنيو الرسمي (18 وجبة)</a></li>
            <li><a href="/about/" style="color:#e2e8f0;text-decoration:none;">من نحن والعلبة الرسمية</a></li>
            <li><a href="/policies/" style="color:#e2e8f0;text-decoration:none;">سياسات الحجز والاستلام</a></li>
            <li><a href="/contact/" style="color:#e2e8f0;text-decoration:none;">تواصل وحجز وجبات</a></li>
          </ul>
        </div>
        <div>
          <strong style="color:#C59B27;">الاتصال والحجوزات</strong>
          <p style="margin-top:8px;">الخط الساخن: <a href="tel:${CELEBRE_CONFIG.hotline}" style="color:#ffffff;font-weight:bold;">${CELEBRE_CONFIG.phoneFormatted}</a></p>
          <p style="margin-top:4px;">الموقع الرسمي: ${SITE_URL}</p>
        </div>
      </div>
    </footer>
  `;
}

function renderMealCardHtml(m: PublicMealCatalogEntry): string {
  return `
    <article style="background:#ffffff;border:1px solid #E8DCC0;border-radius:16px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-family:monospace;font-weight:800;color:#7A0C2E;">${escapeHtml(m.code)}</span>
          <span style="font-size:12px;color:#9A7718;font-weight:700;">${escapeHtml(m.categoryLabel)}</span>
        </div>
        <h3 style="margin:0 0 8px 0;font-size:17px;color:#560820;">
          <a href="${escapeHtml(m.urlPath)}" style="color:#560820;text-decoration:none;">${escapeHtml(m.name)}</a>
        </h3>
        <p style="font-size:13px;color:#475569;line-height:1.6;margin:0;">${escapeHtml(m.ingredients)}</p>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #F0E6D2;padding-top:10px;">
        <strong style="color:#7A0C2E;font-size:18px;">${m.distributorPrice} جنيه</strong>
        <a href="${escapeHtml(m.urlPath)}" style="color:#7A0C2E;font-weight:700;font-size:13px;text-decoration:none;">عرض التفاصيل والطلب ←</a>
      </div>
    </article>
  `;
}

function renderHomeBodyHtml(): string {
  const mixCards = PUBLIC_MEAL_CATALOG.filter((m) => m.category === 'mix_box').map(renderMealCardHtml).join('');
  const sandwichCards = PUBLIC_MEAL_CATALOG.filter((m) => m.category === 'sandwich_box').map(renderMealCardHtml).join('');
  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:1200px;margin:0 auto;padding:24px 16px;">
      <section>
        <h1 style="color:#560820;font-size:32px;margin-bottom:10px;">«كل مناسبة.. أحلى مع سيليبري» | كاترينج المناسبات والأفراح في مصر</h1>
        <p style="color:#334155;font-size:16px;line-height:1.7;">
          نقدم لكم قائمة متكاملة تضم 18 وجبة معتمدة (ميكس بوكس وسندوتش بوكس) بأسعار الموزع الرسمية، معبأة في العلبة البيضاء الرسمية المعتمدة المرفقة بشوكة ومنديل معطر وعصير بخيرة. تنبيه هام: لا إرجاع للطلبات بعد الإستلام.
        </p>
        <p style="margin-top:12px;">
          <a href="/menu/" style="display:inline-block;background:#7A0C2E;color:#ffffff;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:700;">استعراض المنيو الرسمي (18 وجبة)</a>
        </p>
      </section>
      <section style="margin-top:32px;">
        <h2 style="color:#560820;font-size:24px;margin-bottom:12px;">أولاً: وجبات ميكس بوكس (Sale-01 إلى Sale-12)</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;">${mixCards}</div>
      </section>
      <section style="margin-top:32px;">
        <h2 style="color:#560820;font-size:24px;margin-bottom:12px;">ثانياً: وجبات سندوتش بوكس (Sale-13 إلى Sale-18)</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;">${sandwichCards}</div>
      </section>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

function renderMenuBodyHtml(): string {
  const mixCards = PUBLIC_MEAL_CATALOG.filter((m) => m.category === 'mix_box').map(renderMealCardHtml).join('');
  const sandwichCards = PUBLIC_MEAL_CATALOG.filter((m) => m.category === 'sandwich_box').map(renderMealCardHtml).join('');
  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:1200px;margin:0 auto;padding:24px 16px;">
      <nav aria-label="مسار الصفحة" style="font-size:13px;color:#64748b;margin-bottom:14px;">
        <a href="/" style="color:#7A0C2E;text-decoration:none;">الرئيسية</a> / <span>المنيو الرسمي (18 وجبة)</span>
      </nav>
      <h1 style="color:#560820;font-size:30px;margin-bottom:10px;">المنيو الرسمي لـ سيليبري كاترينج (18 وجبة) - ميكس بوكس وسندوتش بوكس</h1>
      <p style="color:#334155;font-size:15px;line-height:1.7;">
        قائمة بوكسات وجبات المناسبات والأفراح والمؤتمرات في مصر. جميع الأسعار المعروضة هي أسعار الموزع المعتمدة للعملاء وتشمل التعبئة في العلبة البيضاء الرسمية لـ CÉLÈBRE Catering.
      </p>
      <section style="margin-top:28px;">
        <h2 style="color:#560820;font-size:22px;margin-bottom:12px;">أولاً: قسم ميكس بوكس (12 وجبة: Sale-01 إلى Sale-12)</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;">${mixCards}</div>
      </section>
      <section style="margin-top:28px;">
        <h2 style="color:#560820;font-size:22px;margin-bottom:12px;">ثانياً: قسم سندوتش بوكس (6 وجبات: Sale-13 إلى Sale-18)</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;">${sandwichCards}</div>
      </section>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

function renderMealBodyHtml(meal: PublicMealCatalogEntry): string {
  const related = PUBLIC_MEAL_CATALOG.filter((m) => m.category === meal.category && m.code !== meal.code).slice(0, 4);
  const ingredientsItems = meal.ingredients
    .split('+')
    .map((part) => `<li>${escapeHtml(part.trim())}</li>`)
    .join('');

  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:1100px;margin:0 auto;padding:24px 16px;">
      <nav aria-label="مسار الصفحة" style="font-size:13px;color:#64748b;margin-bottom:14px;">
        <a href="/" style="color:#7A0C2E;text-decoration:none;">الرئيسية</a> /
        <a href="/menu/" style="color:#7A0C2E;text-decoration:none;">المنيو الرسمي</a> /
        <span>${escapeHtml(meal.categoryLabel)}</span> /
        <span>${escapeHtml(meal.code)}</span>
      </nav>

      <article style="background:#ffffff;border:1px solid #E8DCC0;border-radius:20px;padding:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;align-items:start;">
        <div>
          <img
            src="${escapeHtml(meal.image)}"
            alt="${escapeHtml(meal.name)} - كود ${escapeHtml(meal.code)} - بوكس وجبات سيليبري كاترينج"
            width="900"
            height="1200"
            style="width:100%;max-width:440px;height:auto;border-radius:16px;object-fit:cover;border:1px solid #EBDDC3;"
          />
        </div>
        <div>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">
            <span style="font-family:monospace;font-weight:900;background:#FAF8F5;color:#7A0C2E;padding:4px 10px;border-radius:8px;border:1px solid #EBDDC3;">${escapeHtml(meal.code)}</span>
            <span style="background:#fef3c7;color:#92400e;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;">${escapeHtml(meal.categoryLabel)}</span>
          </div>
          <h1 style="color:#560820;font-size:28px;margin:0 0 12px 0;line-height:1.35;">${escapeHtml(meal.name)}</h1>
          <p style="font-size:22px;font-weight:900;color:#7A0C2E;margin:0 0 14px 0;">سعر البوكس: ${meal.distributorPrice} جنيه مصري</p>
          <p style="background:#fffbeb;border:1px solid #f59e0b;color:#78350f;padding:8px 12px;border-radius:10px;font-size:13px;font-weight:700;margin-bottom:16px;">
            تنبيه هام: لا إرجاع للطلبات بعد الإستلام • الحد الأدنى للطلب 50 وجبة والحجز قبل المناسبة بأسبوع على الأقل.
          </p>

          <h2 style="color:#560820;font-size:18px;margin:0 0 8px 0;">المكونات الرسمية المعتمدة للوجبة</h2>
          <ul style="color:#334155;font-size:15px;line-height:1.9;padding-right:20px;margin:0 0 16px 0;">
            ${ingredientsItems}
          </ul>

          <h2 style="color:#560820;font-size:18px;margin:0 0 8px 0;">مناسبة للتجهيز في كاترينج المناسبات والحفلات والمؤتمرات</h2>
          <p style="color:#475569;font-size:14px;line-height:1.7;margin:0 0 16px 0;">
            وجبة ${escapeHtml(meal.name)} (${escapeHtml(meal.code)}) ضمن قسم ${escapeHtml(meal.categoryLabel)} من سيليبري كاترينج تُعبأ في العلبة البيضاء الرسمية المعتمدة مع إمكانية تعديل المشروب (استبعاد العصير -5ج أو استبداله ببيبسي +10ج) أو إضافة قطعة حلويات شرقية (+15ج أو +20ج).
          </p>

          <div style="display:flex;flex-wrap:wrap;gap:12px;">
            <a href="/?book=${encodeURIComponent(meal.code)}#menu" style="background:#7A0C2E;color:#ffffff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:800;">احجز هذه الوجبة الآن</a>
            <a href="/menu/" style="background:#FAF8F5;color:#7A0C2E;border:1px solid #C59B27;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:700;">العودة إلى المنيو الكامل</a>
          </div>
        </div>
      </article>

      <section style="margin-top:32px;">
        <h2 style="color:#560820;font-size:20px;margin-bottom:14px;">وجبات أخرى في قسم ${escapeHtml(meal.categoryLabel)}</h2>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;">
          ${related.map(renderMealCardHtml).join('')}
        </div>
      </section>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

function renderAboutBodyHtml(): string {
  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:1000px;margin:0 auto;padding:24px 16px;">
      <nav aria-label="مسار الصفحة" style="font-size:13px;color:#64748b;margin-bottom:14px;">
        <a href="/" style="color:#7A0C2E;text-decoration:none;">الرئيسية</a> / <span>عن سيليبري كاترينج</span>
      </nav>
      <h1 style="color:#560820;font-size:30px;margin-bottom:12px;">عن سيليبري كاترينج (CÉLÈBRE Catering) - تجهيز وجبات المناسبات في مصر</h1>
      <p style="color:#334155;font-size:16px;line-height:1.8;">
        تتخصص سيليبري كاترينج في تجهيز وتوريد بوكسات الوجبات الفندقية لحفلات الزفاف والمؤتمرات والفعاليات الكبرى في القاهرة والجيزة والمحافظات، مع التعبئة الحصرية في العلبة البيضاء الرسمية المعتمدة المزودة بختم الجودة ورمز SCAN ME.
      </p>
      <h2 style="color:#560820;font-size:22px;margin-top:24px;">لماذا تختار بوكسات وجبات سيليبري؟</h2>
      <ul style="color:#334155;font-size:15px;line-height:1.9;padding-right:20px;">
        <li>العلبة البيضاء الرسمية المعتمدة لكل وجبة مع شوكة ومنديل معطر وعصير بخيرة.</li>
        <li>18 وجبة متنوعة بين ميكس بوكس (Sale-01 إلى Sale-12) وسندوتش بوكس (Sale-13 إلى Sale-18).</li>
        <li>التزام صارم بمواعيد التسليم للقاعات والمنازل ومقرات المؤتمرات.</li>
      </ul>
      <p style="margin-top:20px;"><a href="/menu/" style="color:#7A0C2E;font-weight:800;">استعرض جميع الوجبات الـ 18 في المنيو الرسمي ←</a></p>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

function renderContactBodyHtml(): string {
  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:1000px;margin:0 auto;padding:24px 16px;">
      <nav aria-label="مسار الصفحة" style="font-size:13px;color:#64748b;margin-bottom:14px;">
        <a href="/" style="color:#7A0C2E;text-decoration:none;">الرئيسية</a> / <span>تواصل وحجز وجبات</span>
      </nav>
      <h1 style="color:#560820;font-size:30px;margin-bottom:12px;">التواصل والحجز المباشر مع سيليبري كاترينج</h1>
      <p style="color:#334155;font-size:16px;line-height:1.8;">
        للاستفسارات أو حجز وجبات حفلات الزفاف والمؤتمرات والمناسبات الخاصة في مصر، تواصل مباشرة مع إدارة سيليبري:
      </p>
      <ul style="color:#334155;font-size:16px;line-height:2;padding-right:20px;">
        <li>الخط الساخن والحجوزات: <a href="tel:${CELEBRE_CONFIG.hotline}" style="color:#7A0C2E;font-weight:800;">${CELEBRE_CONFIG.phoneFormatted}</a></li>
        <li>واتساب الرسمي: <a href="https://wa.me/${CELEBRE_CONFIG.whatsappNumber}" style="color:#059669;font-weight:800;">مراسلة عبر WhatsApp</a></li>
        <li>الموقع الرسمي: <a href="${SITE_URL}/" style="color:#7A0C2E;">${SITE_URL}</a></li>
      </ul>
      <p style="margin-top:20px;"><a href="/menu/" style="color:#7A0C2E;font-weight:800;">تصفح المنيو الرسمي (18 وجبة) وابدأ الحجز ←</a></p>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

function renderPoliciesBodyHtml(): string {
  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:1000px;margin:0 auto;padding:24px 16px;">
      <nav aria-label="مسار الصفحة" style="font-size:13px;color:#64748b;margin-bottom:14px;">
        <a href="/" style="color:#7A0C2E;text-decoration:none;">الرئيسية</a> / <span>السياسات وإرشادات الحجز</span>
      </nav>
      <h1 style="color:#560820;font-size:30px;margin-bottom:12px;">سياسات الحجز والاستلام في سيليبري كاترينج</h1>
      <ul style="color:#334155;font-size:15px;line-height:2;padding-right:20px;">
        <li><strong>سياسة الاستلام:</strong> لا إرجاع للطلبات بعد الإستلام.</li>
        <li><strong>موعد الحجز المعتمد:</strong> يجب تسجيل الحجز قبل موعد المناسبة بأسبوع على الأقل لضمان جدولة الإنتاج والتوصيل.</li>
        <li><strong>الحد الأدنى للطلب:</strong> 50 وجبة ويمكن توزيعها بين الأصناف الـ 18 بحرية.</li>
        <li><strong>خيارات تعديل المشروب:</strong> استبعاد العصير يخصم 5 جنيه للوجبة، واستبداله ببيبسي يضيف 10 جنيه للوجبة.</li>
      </ul>
      <p style="margin-top:20px;"><a href="/menu/" style="color:#7A0C2E;font-weight:800;">الانتقال إلى المنيو الرسمي (18 وجبة) ←</a></p>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

function renderNotFoundBodyHtml(requestedPath: string): string {
  return `
    ${renderSharedHeaderHtml()}
    <main style="max-width:900px;margin:40px auto;padding:24px 16px;text-align:center;">
      <h1 style="color:#560820;font-size:28px;margin-bottom:12px;">الصفحة المطلوبة غير متوفرة</h1>
      <p style="color:#475569;font-size:15px;margin-bottom:20px;">
        المسار (${escapeHtml(requestedPath)}) غير موجود. يمكنك تصفح المنيو الرسمي الكامل أو العودة للصفحة الرئيسية.
      </p>
      <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
        <a href="/menu/" style="background:#7A0C2E;color:#ffffff;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:700;">تصفح المنيو الرسمي (18 وجبة)</a>
        <a href="/" style="background:#FAF8F5;color:#7A0C2E;border:1px solid #C59B27;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:700;">العودة للرئيسية</a>
      </div>
    </main>
    ${renderSharedFooterHtml()}
  `;
}

export interface RenderedSeoRoute {
  found: boolean;
  html: string;
  meta: SeoMetadata;
}

export function renderSeoHtmlForPath(baseHtml: string, rawPath: string): RenderedSeoRoute {
  const pathname = normalizePathname(rawPath);

  let found = true;
  let meta: SeoMetadata;
  let bodyHtml: string;
  let robotsContent = 'index, follow, max-image-preview:large';

  if (pathname === '/') {
    meta = getPublicPageSeoMetadata('home');
    bodyHtml = renderHomeBodyHtml();
  } else if (pathname === '/menu/') {
    meta = getPublicPageSeoMetadata('menu');
    bodyHtml = renderMenuBodyHtml();
  } else if (pathname === '/about/') {
    meta = getPublicPageSeoMetadata('about');
    bodyHtml = renderAboutBodyHtml();
  } else if (pathname === '/contact/') {
    meta = getPublicPageSeoMetadata('contact');
    bodyHtml = renderContactBodyHtml();
  } else if (pathname === '/policies/') {
    meta = getPublicPageSeoMetadata('policies');
    bodyHtml = renderPoliciesBodyHtml();
  } else if (pathname.startsWith('/meals/')) {
    const mealEntry = findCatalogMealBySlug(pathname);
    if (mealEntry) {
      meta = getMealSeoMetadata(mealEntry);
      bodyHtml = renderMealBodyHtml(mealEntry);
    } else {
      found = false;
      robotsContent = 'noindex, follow';
      meta = {
        ...getPublicPageSeoMetadata('menu'),
        title: 'الصفحة غير موجودة | سيليبري كاترينج',
        canonicalUrl: `${SITE_URL}/menu/`,
      };
      bodyHtml = renderNotFoundBodyHtml(pathname);
    }
  } else {
    found = false;
    robotsContent = 'noindex, nofollow';
    meta = getPublicPageSeoMetadata('home');
    bodyHtml = renderHomeBodyHtml();
  }

  const headTags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${robotsContent}" />`,
    `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`,
    `<meta property="og:locale" content="ar_EG" />`,
    `<meta property="og:site_name" content="CÉLÈBRE Catering" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.ogDescription)}" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.ogImageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.twitterTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.twitterDescription)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(meta.twitterImage)}" />`,
    ...meta.jsonLd.map(
      (ld) => `<script type="application/ld+json">${safeJsonLdString(ld)}</script>`
    ),
  ].join('\n    ');

  // Strip existing dynamic SEO tags in baseHtml head and inject route-specific SEO tags
  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<meta\s+name="robots"[^>]*>/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, '')
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');

  html = html.replace('</head>', `    ${headTags}\n  </head>`);
  html = html.replace(
    /<div\s+id="root"\s*>[\s\S]*?<\/div>/i,
    `<div id="root">${bodyHtml}</div>`
  );

  return { found, html, meta };
}
