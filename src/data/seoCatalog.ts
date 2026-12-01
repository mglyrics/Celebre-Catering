import { INITIAL_MEALS, CELEBRE_CONFIG } from './defaultMeals';
import { Meal } from '../types';

export const SITE_URL = 'https://www.celebre-eg.com';
export const SEO_LASTMOD = '2026-11-30';
export const DEFAULT_OG_IMAGE = `${SITE_URL}${CELEBRE_CONFIG.boxImage}`;
export const DEFAULT_LOGO_URL = `${SITE_URL}${CELEBRE_CONFIG.logoUrl}`;

export const MEAL_SLUGS: Record<string, string> = {
  'Sale-01': 'sale-01-mix-box-gateau-roumi-luncheon',
  'Sale-02': 'sale-02-mix-box-gateau-chicken-pane',
  'Sale-03': 'sale-03-mix-box-gateau-roumi-smoked-turkey',
  'Sale-04': 'sale-04-mix-box-gateau-kofta-pane-petit-pain',
  'Sale-05': 'sale-05-mix-box-gateau-kofta-pane-french',
  'Sale-06': 'sale-06-mix-box-gateau-express',
  'Sale-07': 'sale-07-mix-box-gateau-oriental-sweets',
  'Sale-08': 'sale-08-mix-box-gateau-mini-pizza-baton-sale',
  'Sale-09': 'sale-09-mix-box-gateau-mini-pizza-oriental',
  'Sale-10': 'sale-10-mix-box-trio-kofta-roumi-turkey',
  'Sale-11': 'sale-11-mix-box-gateau-bakery-sandwich',
  'Sale-12': 'sale-12-mix-box-gateau-pate',
  'Sale-13': 'sale-13-sandwich-box-roumi-luncheon',
  'Sale-14': 'sale-14-sandwich-box-roumi-turkey-luncheon',
  'Sale-15': 'sale-15-sandwich-box-chicken-pane-roumi',
  'Sale-16': 'sale-16-sandwich-box-kofta-roumi',
  'Sale-17': 'sale-17-sandwich-box-kofta-chicken-pane',
  'Sale-18': 'sale-18-sandwich-box-deluxe-trio',
};

export interface PublicMealCatalogEntry {
  code: string;
  slug: string;
  name: string;
  category: 'mix_box' | 'sandwich_box';
  categoryLabel: string;
  ingredients: string;
  distributorPrice: number;
  hasJuice: boolean;
  image: string;
  absoluteImage: string;
  urlPath: string;
  canonicalUrl: string;
}

export const PUBLIC_MEAL_CATALOG: PublicMealCatalogEntry[] = INITIAL_MEALS.map((m) => {
  const slug = MEAL_SLUGS[m.code] || m.code.toLowerCase();
  const urlPath = `/meals/${slug}/`;
  const img = m.image || CELEBRE_CONFIG.boxImage;
  return {
    code: m.code,
    slug,
    name: m.name,
    category: m.category,
    categoryLabel: m.category === 'mix_box' ? 'ميكس بوكس' : 'سندوتش بوكس',
    ingredients: m.ingredients,
    distributorPrice: m.distributorPrice,
    hasJuice: m.hasJuice,
    image: img,
    absoluteImage: `${SITE_URL}${img}`,
    urlPath,
    canonicalUrl: `${SITE_URL}${urlPath}`,
  };
});

export function getMealSlug(code: string): string {
  return MEAL_SLUGS[code] || code.toLowerCase();
}

export function getMealUrlPath(code: string): string {
  return `/meals/${getMealSlug(code)}/`;
}

export function getMealCanonicalUrl(code: string): string {
  return `${SITE_URL}${getMealUrlPath(code)}`;
}

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const cleaned = pathname.split('?')[0].split('#')[0];
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

export function findCatalogMealBySlug(slugOrPath: string): PublicMealCatalogEntry | undefined {
  const clean = slugOrPath
    .replace(/^\/+/, '')
    .replace(/^meals\//, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  return PUBLIC_MEAL_CATALOG.find(
    (m) => m.slug.toLowerCase() === clean || m.code.toLowerCase() === clean
  );
}

export function findRuntimeMealBySlug(slugOrPath: string, meals: Meal[]): Meal | undefined {
  const entry = findCatalogMealBySlug(slugOrPath);
  if (!entry) return undefined;
  return meals.find((m) => m.code.toLowerCase() === entry.code.toLowerCase());
}

export interface SeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'product';
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogImageAlt: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  jsonLd: Record<string, unknown>[];
}

export function getOrganizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'FoodEstablishment'],
    '@id': `${SITE_URL}/#organization`,
    name: 'CÉLÈBRE Catering',
    alternateName: 'سيليبري كاترينج للمناسبات',
    url: `${SITE_URL}/`,
    logo: DEFAULT_LOGO_URL,
    image: DEFAULT_OG_IMAGE,
    description:
      'سيليبري كاترينج لتجهيز وجبات المناسبات والأفراح والمؤتمرات في مصر (ميكس بوكس وسندوتش بوكس) في العلبة البيضاء الرسمية المعتمدة.',
    telephone: `+2${CELEBRE_CONFIG.hotline}`,
    areaServed: {
      '@type': 'Country',
      name: 'Egypt',
    },
    servesCuisine: ['Catering', 'Egyptian Catering', 'Event Meal Boxes'],
    sameAs: [
      CELEBRE_CONFIG.socials.facebook,
      CELEBRE_CONFIG.socials.tiktok,
      CELEBRE_CONFIG.socials.instagram,
    ],
  };
}

export function getMenuJsonLd(catalog: PublicMealCatalogEntry[] = PUBLIC_MEAL_CATALOG): Record<string, unknown> {
  const mixItems = catalog.filter((m) => m.category === 'mix_box');
  const sandwichItems = catalog.filter((m) => m.category === 'sandwich_box');

  const toMenuItem = (m: PublicMealCatalogEntry) => ({
    '@type': 'MenuItem',
    '@id': `${m.canonicalUrl}#menuitem`,
    name: `${m.name} (${m.code})`,
    description: `${m.ingredients} — معبأة في العلبة البيضاء الرسمية المعتمدة لسيليبري كاترينج.`,
    image: m.absoluteImage,
    url: m.canonicalUrl,
    offers: {
      '@type': 'Offer',
      price: String(m.distributorPrice),
      priceCurrency: 'EGP',
      availability: 'https://schema.org/InStock',
      url: m.canonicalUrl,
    },
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    '@id': `${SITE_URL}/menu/#menu`,
    name: 'منيو وجبات سيليبري كاترينج الرسمي (18 وجبة)',
    url: `${SITE_URL}/menu/`,
    inLanguage: 'ar',
    hasMenuSection: [
      {
        '@type': 'MenuSection',
        name: 'أولاً: ميكس بوكس (Sale-01 إلى Sale-12)',
        hasMenuItem: mixItems.map(toMenuItem),
      },
      {
        '@type': 'MenuSection',
        name: 'ثانياً: سندوتش بوكس (Sale-13 إلى Sale-18)',
        hasMenuItem: sandwichItems.map(toMenuItem),
      },
    ],
  };
}

export function getMealSeoMetadata(entry: PublicMealCatalogEntry): SeoMetadata {
  const categoryAr = entry.category === 'mix_box' ? 'ميكس بوكس' : 'سندوتش بوكس';
  const title = `${entry.name} (${entry.code}) | ${categoryAr} - سيليبري كاترينج`;
  const description = `اطلب ${entry.name} (${entry.code}) بسعر ${entry.distributorPrice} جنيه مصري من سيليبري كاترينج. المكونات: ${entry.ingredients}. تجهيز وجبات المناسبات والأفراح والمؤتمرات في مصر.`;
  const ogImageAlt = `${entry.name} - ${entry.code} - بوكس وجبات سيليبري كاترينج بالعلبة البيضاء الرسمية`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'الرئيسية',
        item: `${SITE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'المنيو الرسمي',
        item: `${SITE_URL}/menu/`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `${entry.name} (${entry.code})`,
        item: entry.canonicalUrl,
      },
    ],
  };

  const menuItemJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MenuItem',
    '@id': `${entry.canonicalUrl}#menuitem`,
    name: `${entry.name} (${entry.code})`,
    description: `${entry.ingredients}. تعبئة في العلبة البيضاء الرسمية المعتمدة لـ CÉLÈBRE Catering لخدمات كاترينج المناسبات والحفلات والمؤتمرات.`,
    image: entry.absoluteImage,
    url: entry.canonicalUrl,
    inLanguage: 'ar',
    menuAddOn: [
      {
        '@type': 'MenuSection',
        name: 'خيارات تعديل المشروب والحلوى الشرقية',
      },
    ],
    offers: {
      '@type': 'Offer',
      price: String(entry.distributorPrice),
      priceCurrency: 'EGP',
      availability: 'https://schema.org/InStock',
      url: entry.canonicalUrl,
      seller: {
        '@type': 'Organization',
        name: 'CÉLÈBRE Catering',
        url: `${SITE_URL}/`,
      },
    },
  };

  return {
    title,
    description,
    canonicalUrl: entry.canonicalUrl,
    ogType: 'product',
    ogTitle: title,
    ogDescription: description,
    ogImage: entry.absoluteImage,
    ogImageAlt,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: entry.absoluteImage,
    jsonLd: [getOrganizationJsonLd(), menuItemJsonLd, breadcrumbJsonLd],
  };
}

export type PublicStaticPageKey = 'home' | 'menu' | 'about' | 'contact' | 'policies';

export function getPublicPageSeoMetadata(page: PublicStaticPageKey): SeoMetadata {
  switch (page) {
    case 'menu': {
      const title = 'المنيو الرسمي (18 وجبة) | ميكس بوكس وسندوتش بوكس - سيليبري كاترينج';
      const description =
        'استعرض قائمة الوجبات الرسمية الـ 18 من سيليبري كاترينج (Sale-01 إلى Sale-18) في قسمي ميكس بوكس وسندوتش بوكس بأسعار الموزع المعتمدة لحفلات الزفاف والمؤتمرات في مصر.';
      const canonicalUrl = `${SITE_URL}/menu/`;
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'website',
        ogTitle: title,
        ogDescription: description,
        ogImage: DEFAULT_OG_IMAGE,
        ogImageAlt: 'منيو وجبات سيليبري كاترينج بالعلبة البيضاء الرسمية',
        twitterTitle: title,
        twitterDescription: description,
        twitterImage: DEFAULT_OG_IMAGE,
        jsonLd: [
          getOrganizationJsonLd(),
          getMenuJsonLd(),
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'المنيو الرسمي', item: canonicalUrl },
            ],
          },
        ],
      };
    }
    case 'about': {
      const title = 'عن سيليبري كاترينج | تجهيز وجبات المناسبات والأفراح في مصر';
      const description =
        'تعرف على CÉLÈBRE Catering المتخصصة في تجهيز وجبات المناسبات والحفلات والمؤتمرات في مصر بالعلبة البيضاء الرسمية المعتمدة والتوصيل الملتزم للمواعيد.';
      const canonicalUrl = `${SITE_URL}/about/`;
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'website',
        ogTitle: title,
        ogDescription: description,
        ogImage: DEFAULT_OG_IMAGE,
        ogImageAlt: 'عن سيليبري كاترينج والعلبة البيضاء الرسمية',
        twitterTitle: title,
        twitterDescription: description,
        twitterImage: DEFAULT_OG_IMAGE,
        jsonLd: [
          getOrganizationJsonLd(),
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'من نحن', item: canonicalUrl },
            ],
          },
        ],
      };
    }
    case 'contact': {
      const title = 'تواصل وحجز وجبات المناسبات | الخط الساخن سيليبري كاترينج';
      const description =
        'تواصل مع إدارة سيليبري كاترينج على الرقم 01284484868 أو عبر واتساب لحجز بوكسات الوجبات للأفراح والمؤتمرات والفعاليات في جميع محافظات مصر.';
      const canonicalUrl = `${SITE_URL}/contact/`;
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'website',
        ogTitle: title,
        ogDescription: description,
        ogImage: DEFAULT_OG_IMAGE,
        ogImageAlt: 'تواصل مع سيليبري كاترينج 01284484868',
        twitterTitle: title,
        twitterDescription: description,
        twitterImage: DEFAULT_OG_IMAGE,
        jsonLd: [
          getOrganizationJsonLd(),
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'تواصل معنا', item: canonicalUrl },
            ],
          },
        ],
      };
    }
    case 'policies': {
      const title = 'سياسات الحجز والاستلام وتعديل المشروبات | سيليبري كاترينج';
      const description =
        'تعرف على شروط وسياسات الحجز في سيليبري كاترينج: لا إرجاع للطلبات بعد الإستلام، الحجز قبل المناسبة بأسبوع على الأقل، الحد الأدنى 50 وجبة، وخيارات تعديل المشروب.';
      const canonicalUrl = `${SITE_URL}/policies/`;
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'website',
        ogTitle: title,
        ogDescription: description,
        ogImage: DEFAULT_OG_IMAGE,
        ogImageAlt: 'سياسات الحجز والاستلام في سيليبري كاترينج',
        twitterTitle: title,
        twitterDescription: description,
        twitterImage: DEFAULT_OG_IMAGE,
        jsonLd: [
          getOrganizationJsonLd(),
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'السياسات وإرشادات الحجز', item: canonicalUrl },
            ],
          },
        ],
      };
    }
    case 'home':
    default: {
      const title = 'CÉLÈBRE Catering | سيليبري كاترينج وجبات المناسبات والأفراح في مصر';
      const description =
        'سيليبري كاترينج لتجهيز وجبات المناسبات والحفلات والمؤتمرات في مصر. 18 وجبة معتمدة (ميكس بوكس وسندوتش بوكس) بالعلبة البيضاء الرسمية وبأسعار الموزع.';
      const canonicalUrl = `${SITE_URL}/`;
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'website',
        ogTitle: title,
        ogDescription: description,
        ogImage: DEFAULT_OG_IMAGE,
        ogImageAlt: 'سيليبري كاترينج - العلبة البيضاء الرسمية لوجبات المناسبات',
        twitterTitle: title,
        twitterDescription: description,
        twitterImage: DEFAULT_OG_IMAGE,
        jsonLd: [getOrganizationJsonLd(), getMenuJsonLd()],
      };
    }
  }
}

export function getAllSitemapUrls(): { loc: string; lastmod: string; changefreq: string; priority: string }[] {
  return [
    { loc: `${SITE_URL}/`, lastmod: SEO_LASTMOD, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/menu/`, lastmod: SEO_LASTMOD, changefreq: 'weekly', priority: '0.95' },
    ...PUBLIC_MEAL_CATALOG.map((m) => ({
      loc: m.canonicalUrl,
      lastmod: SEO_LASTMOD,
      changefreq: 'weekly',
      priority: '0.9',
    })),
    { loc: `${SITE_URL}/about/`, lastmod: SEO_LASTMOD, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/contact/`, lastmod: SEO_LASTMOD, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/policies/`, lastmod: SEO_LASTMOD, changefreq: 'monthly', priority: '0.7' },
  ];
}
