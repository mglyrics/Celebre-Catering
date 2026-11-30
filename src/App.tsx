import React, { useState, useEffect, useMemo } from 'react';
import { Meal, DrinkModification, Booking } from './types';
import { INITIAL_MEALS } from './data/defaultMeals';
import {
  findCatalogMealBySlug,
  getMealSeoMetadata,
  getPublicPageSeoMetadata,
  normalizePathname,
} from './data/seoCatalog';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { MenuSection } from './components/MenuSection';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';
import { BookingWizard } from './components/BookingWizard';
import { OrderSuccessModal } from './components/OrderSuccessModal';
import { TrackingModal } from './components/TrackingModal';
import { MenuPdfView } from './components/MenuPdfView';
import { AdminDashboard } from './components/AdminDashboard';
import { MealDetailView } from './components/MealDetailView';
import {
  MenuPageView,
  AboutPageView,
  ContactPageView,
  PoliciesPageView,
} from './components/PublicSeoPages';

export default function App() {
  const [meals, setMeals] = useState<Meal[]>(() =>
    INITIAL_MEALS.map((m, idx) => ({
      ...m,
      id: `meal-${idx + 1}`,
      version: 1,
      updatedAt: new Date().toISOString(),
    }))
  );

  // Path Routing State (supports /, /menu/, /about/, /contact/, /policies/, /meals/:slug/)
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );

  // Cart & Wizard State
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [initialBookingItems, setInitialBookingItems] = useState<{
    meal: Meal;
    quantity: number;
    drinkOption: DrinkModification;
  }[]>([]);

  // Tracking Modal State
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingParams, setTrackingParams] = useState({ code: '', verify: '' });

  // PDF Menu Modal State
  const [isPdfMenuOpen, setIsPdfMenuOpen] = useState(false);

  // Admin Portal State
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Order Success State
  const [successBooking, setSuccessBooking] = useState<Booking | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  // Fetch meals on mount
  const fetchMeals = async () => {
    try {
      const res = await fetch('/api/meals');
      if (res.ok) {
        const data = await res.json();
        setMeals(data);
      }
    } catch (err) {
      console.warn('API fetch meals fallback to initial meals:', err);
    }
  };

  useEffect(() => {
    fetchMeals();

    const handlePopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);

    // Check URL parameters for tracking or direct actions
    const searchParams = new URLSearchParams(window.location.search);
    const trackCode = searchParams.get('track') || searchParams.get('code');
    const verifyCode = searchParams.get('verify') || searchParams.get('pin');
    const adminParam = searchParams.get('admin');
    const bookCode = searchParams.get('book');

    if (trackCode) {
      setTrackingParams({ code: trackCode, verify: verifyCode || '' });
      setIsTrackingOpen(true);
    }

    if (adminParam === 'true' || window.location.pathname === '/admin') {
      setIsAdminOpen(true);
    }

    if (bookCode) {
      const found = INITIAL_MEALS.find(
        (m) => m.code.toLowerCase() === bookCode.toLowerCase()
      );
      if (found) {
        setInitialBookingItems([
          {
            meal: {
              ...found,
              id: `meal-${found.code}`,
              version: 1,
              updatedAt: new Date().toISOString(),
            },
            quantity: 50,
            drinkOption: 'standard',
          },
        ]);
        setIsBookingOpen(true);
      }
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    const [rawPath, hashPart] = path.split('#');
    const targetPath = normalizePathname(rawPath || '/');
    const nextUrl = hashPart ? `${targetPath}#${hashPart}` : targetPath;
    if (window.location.pathname !== targetPath || window.location.hash !== (hashPart ? `#${hashPart}` : '')) {
      window.history.pushState({}, '', nextUrl);
    }
    setCurrentPath(targetPath);
    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Resolve active meal for /meals/:slug/ routes
  const activeMealMatch = useMemo(() => {
    if (!currentPath.startsWith('/meals/')) return null;
    const catalogEntry = findCatalogMealBySlug(currentPath);
    if (!catalogEntry) return { notFound: true as const };
    const runtimeMeal =
      meals.find((m) => m.code.toLowerCase() === catalogEntry.code.toLowerCase()) || {
        code: catalogEntry.code,
        name: catalogEntry.name,
        category: catalogEntry.category,
        ingredients: catalogEntry.ingredients,
        distributorPrice: catalogEntry.distributorPrice,
        factoryPrice: 0,
        hasJuice: catalogEntry.hasJuice,
        isActive: true,
        image: catalogEntry.image,
        id: `meal-${catalogEntry.code}`,
        version: 1,
        updatedAt: new Date().toISOString(),
      };
    return { notFound: false as const, catalogEntry, meal: runtimeMeal };
  }, [currentPath, meals]);

  // Keep client-side <title>, <meta description>, and <link rel="canonical"> in sync during SPA navigation
  useEffect(() => {
    let meta;
    if (currentPath === '/menu/') {
      meta = getPublicPageSeoMetadata('menu');
    } else if (currentPath === '/about/') {
      meta = getPublicPageSeoMetadata('about');
    } else if (currentPath === '/contact/') {
      meta = getPublicPageSeoMetadata('contact');
    } else if (currentPath === '/policies/') {
      meta = getPublicPageSeoMetadata('policies');
    } else if (activeMealMatch && !activeMealMatch.notFound) {
      meta = getMealSeoMetadata(activeMealMatch.catalogEntry);
    } else {
      meta = getPublicPageSeoMetadata('home');
    }

    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', meta.description);
    const canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) canonicalTag.setAttribute('href', meta.canonicalUrl);
  }, [currentPath, activeMealMatch]);

  const handleAddMealToOrder = (meal: Meal, quantity = 1, drinkOption: DrinkModification = 'standard') => {
    setInitialBookingItems(prev => {
      const existing = prev.find(i => i.meal.code === meal.code);
      if (existing) {
        return prev.map(i => i.meal.code === meal.code ? { ...i, quantity: i.quantity + quantity } : i);
      }
      return [...prev, { meal, quantity: Math.max(10, quantity), drinkOption }];
    });
    setIsBookingOpen(true);
  };

  const handleOrderSuccess = (booking: Booking, waUrl: string) => {
    setIsBookingOpen(false);
    setSuccessBooking(booking);
    setWhatsappUrl(waUrl);
    setInitialBookingItems([]);
  };

  const handleTrackFromSuccess = (code: string, verify: string) => {
    setSuccessBooking(null);
    setTrackingParams({ code, verify });
    setIsTrackingOpen(true);
  };

  const renderMainContent = () => {
    if (currentPath === '/menu/') {
      return (
        <MenuPageView
          meals={meals}
          onAddMealToOrder={handleAddMealToOrder}
          onOpenBooking={() => setIsBookingOpen(true)}
          onNavigate={navigateTo}
        />
      );
    }

    if (currentPath === '/about/') {
      return <AboutPageView onNavigate={navigateTo} />;
    }

    if (currentPath === '/contact/') {
      return (
        <ContactPageView
          onOpenBooking={() => setIsBookingOpen(true)}
          onNavigate={navigateTo}
        />
      );
    }

    if (currentPath === '/policies/') {
      return (
        <PoliciesPageView
          onOpenBooking={() => setIsBookingOpen(true)}
          onNavigate={navigateTo}
        />
      );
    }

    if (activeMealMatch) {
      if (activeMealMatch.notFound) {
        return (
          <section className="py-16 px-4 text-center max-w-2xl mx-auto space-y-4">
            <h1 className="text-2xl sm:text-3xl font-black text-[#560820]">
              الوجبة المطلوبة غير متوفرة
            </h1>
            <p className="text-sm text-slate-600">
              يرجى تصفح القائمة الرسمية الكاملة التي تضم الوجبات الـ 18 المعتمدة من سيليبري كاترينج.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <a
                href="/menu/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/menu/');
                }}
                className="px-6 py-3 bg-[#7A0C2E] text-white font-bold rounded-xl"
              >
                عرض المنيو الرسمي (18 وجبة)
              </a>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/');
                }}
                className="px-6 py-3 bg-white text-[#7A0C2E] border border-[#C59B27] font-bold rounded-xl"
              >
                العودة للرئيسية
              </a>
            </div>
          </section>
        );
      }

      return (
        <MealDetailView
          meal={activeMealMatch.meal}
          catalogEntry={activeMealMatch.catalogEntry}
          allMeals={meals}
          onAddMealToOrder={handleAddMealToOrder}
          onOpenPdfMenu={() => setIsPdfMenuOpen(true)}
          onNavigate={navigateTo}
        />
      );
    }

    return (
      <>
        <Hero
          onOpenBooking={() => setIsBookingOpen(true)}
          onOpenPdfMenu={() => setIsPdfMenuOpen(true)}
        />

        <MenuSection
          meals={meals}
          onAddMealToOrder={handleAddMealToOrder}
          onOpenBooking={() => setIsBookingOpen(true)}
          onNavigate={navigateTo}
        />

        <AboutSection />
      </>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-slate-800 antialiased selection:bg-[#7A0C2E] selection:text-white">
      
      {/* Navigation, Main Sections, & Footer - Hidden completely during modal printing */}
      <div className="no-print flex-1 flex flex-col">
        <Navbar
          onOpenBooking={() => setIsBookingOpen(true)}
          onOpenTracking={() => {
            setTrackingParams({ code: '', verify: '' });
            setIsTrackingOpen(true);
          }}
          onOpenPdfMenu={() => setIsPdfMenuOpen(true)}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onNavigate={navigateTo}
          cartCount={initialBookingItems.reduce((acc, curr) => acc + curr.quantity, 0)}
        />

        <main className="flex-1">
          {renderMainContent()}
        </main>

        <Footer
          onOpenPdfMenu={() => setIsPdfMenuOpen(true)}
          onOpenTracking={() => {
            setTrackingParams({ code: '', verify: '' });
            setIsTrackingOpen(true);
          }}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onNavigate={navigateTo}
        />
      </div>

      {/* Modals */}
      <BookingWizard
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        meals={meals}
        initialItems={initialBookingItems}
        onOrderSuccess={handleOrderSuccess}
      />

      <OrderSuccessModal
        booking={successBooking}
        whatsappUrl={whatsappUrl}
        onClose={() => setSuccessBooking(null)}
        onTrackOrder={handleTrackFromSuccess}
      />

      <TrackingModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
        initialCode={trackingParams.code}
        initialVerify={trackingParams.verify}
      />

      <MenuPdfView
        isOpen={isPdfMenuOpen}
        onClose={() => setIsPdfMenuOpen(false)}
        meals={meals}
      />

      <AdminDashboard
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        onMenuUpdated={fetchMeals}
      />

    </div>
  );
}
