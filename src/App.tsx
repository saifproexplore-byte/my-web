import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { ArrowDown, ArrowUpRight, Loader2, Search, ShieldCheck } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { ProductFormValues } from './components/AdminProductForm';
import { Header } from './components/Header';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SavedDrawer } from './components/SavedDrawer';
import { HERO_IMAGE_PATH, SEED_PRODUCTS } from './data/seedProducts';
import { auth, googleProvider } from './firebase';
import { useIsDesktop } from './hooks/useIsDesktop';
import {
  checkIsSeeded,
  createProductDoc,
  deleteProductDoc,
  fetchActiveProducts,
  fetchAllProductsAdmin,
  seedInitialProductsOnce,
  syncBootstrappedAdminRecord,
  updateProductDoc,
} from './services/firestoreService';
import {
  ADMIN_EMAIL,
  AffiliateProduct,
  CATEGORIES,
  ProductCategory,
  SortOption,
  StorePlatform,
} from './types/product';
import { loadSavedIds, saveSavedIds } from './utils/storage';
import { resolveAssetUrl } from './utils/assetUrl';

const CLICK_MAP_KEY = 'globalpick_local_clicks_v1';

function loadLocalClickMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(CLICK_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalClickMap(map: Record<string, number>): void {
  try {
    localStorage.setItem(CLICK_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const isDesktop = useIsDesktop();
  const [view, setView] = useState<'store' | 'admin'>(() =>
    window.location.hash === '#admin' && window.innerWidth >= 1024
      ? 'admin'
      : 'store',
  );

  // Firebase auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Catalog state (Firestore-backed with rich initial storefront display)
  const [publicProducts, setPublicProducts] = useState<AffiliateProduct[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [adminProducts, setAdminProducts] = useState<AffiliateProduct[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [isSeeded, setIsSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Storefront UI filters
  const [selectedStore, setSelectedStore] = useState<'ALL' | StorePlatform>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ProductCategory>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<AffiliateProduct | null>(null);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedIds());
  const [localClickMap, setLocalClickMap] = useState<Record<string, number>>(() =>
    loadLocalClickMap(),
  );

  const isAuthorizedAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL,
  );

  // Strict desktop-only guard: strip #admin on mobile/tablet
  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#admin') {
        if (window.innerWidth >= 1024) {
          setView('admin');
        } else {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          setView('store');
        }
      } else {
        setView('store');
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  useEffect(() => {
    if (!isDesktop && view === 'admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setView('store');
    }
  }, [isDesktop, view]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load public catalog once on mount (quota-efficient one-time getDocs)
  const refreshPublicCatalog = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const items = await fetchActiveProducts();
      setPublicProducts(items);
    } catch {
      // If rules/connection hiccup on initial boot, show curated showcase items gracefully
      setPublicProducts(SEED_PRODUCTS);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  // Load admin catalog & seed sentinel when authorized admin enters admin view
  const refreshAdminCatalog = useCallback(async () => {
    if (!isAuthorizedAdmin) return;
    setLoadingAdmin(true);
    try {
      await syncBootstrappedAdminRecord();
      const [items, seeded] = await Promise.all([
        fetchAllProductsAdmin(),
        checkIsSeeded(),
      ]);
      setAdminProducts(items);
      setIsSeeded(seeded);
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAuthorizedAdmin]);

  useEffect(() => {
    if (view === 'admin' && isDesktop && authReady && isAuthorizedAdmin) {
      void refreshAdminCatalog();
    }
  }, [view, isDesktop, authReady, isAuthorizedAdmin, refreshAdminCatalog]);

  const handleOpenAdmin = () => {
    if (!isDesktop) return;
    window.location.hash = 'admin';
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToStore = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setView('store');
    void refreshPublicCatalog();
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const email = cred.user.email?.toLowerCase() ?? '';
      if (!cred.user.emailVerified || email !== ADMIN_EMAIL) {
        await signOut(auth);
        setAuthError(
          `দুঃখিত, শুধুমাত্র ${ADMIN_EMAIL} দিয়ে এই অ্যাডমিন প্যানেলে প্রবেশ করা যাবে।`,
        );
      }
    } catch {
      setAuthError('Google লগইন সম্পন্ন হয়নি। পপ-আপ ব্লকার বন্ধ রেখে আবার চেষ্টা করুন।');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setAdminProducts([]);
    setAuthError(null);
  };

  const handleSeedSampleData = async () => {
    setSeeding(true);
    try {
      await seedInitialProductsOnce();
      await Promise.all([refreshAdminCatalog(), refreshPublicCatalog()]);
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateProduct = async (values: ProductFormValues) => {
    await createProductDoc({
      title: values.title,
      store: values.store,
      category: values.category,
      price: values.price,
      originalPrice: values.originalPrice,
      rating: values.rating,
      reviewCount: values.reviewCount,
      imageUrl: values.imageUrl,
      artworkKey: values.artworkKey,
      affiliateUrl: values.affiliateUrl,
      description: values.description,
      highlights: values.highlights,
      featured: values.featured,
      isActive: values.isActive,
    });
    await Promise.all([refreshAdminCatalog(), refreshPublicCatalog()]);
  };

  const handleUpdateProduct = async (id: string, values: ProductFormValues) => {
    await updateProductDoc(id, {
      title: values.title,
      store: values.store,
      category: values.category,
      price: values.price,
      originalPrice: values.originalPrice,
      rating: values.rating,
      reviewCount: values.reviewCount,
      imageUrl: values.imageUrl,
      artworkKey: values.artworkKey,
      affiliateUrl: values.affiliateUrl,
      description: values.description,
      highlights: values.highlights,
      featured: values.featured,
      isActive: values.isActive,
      clicks: values.clicks,
    });
    await Promise.all([refreshAdminCatalog(), refreshPublicCatalog()]);
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteProductDoc(id);
    await Promise.all([refreshAdminCatalog(), refreshPublicCatalog()]);
  };

  const handleImportProducts = async (items: AffiliateProduct[]): Promise<number> => {
    let added = 0;
    for (const item of items.slice(0, 40)) {
      await createProductDoc({
        title: item.title,
        store: item.store,
        category: item.category,
        price: item.price,
        originalPrice: item.originalPrice,
        rating: item.rating ?? 4.7,
        reviewCount: item.reviewCount ?? 0,
        imageUrl: item.imageUrl,
        artworkKey: item.artworkKey,
        affiliateUrl: item.affiliateUrl,
        description: item.description,
        highlights: item.highlights ?? [],
        featured: Boolean(item.featured),
        isActive: item.isActive !== false,
      });
      added += 1;
    }
    await Promise.all([refreshAdminCatalog(), refreshPublicCatalog()]);
    return added;
  };

  // Display Firestore active items, or curated seed catalog while DB is not yet seeded
  const catalogSource = useMemo(() => {
    if (publicProducts.length > 0) return publicProducts;
    if (!loadingPublic) return SEED_PRODUCTS;
    return [];
  }, [publicProducts, loadingPublic]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalogSource.filter((item) => {
      const storeOk = selectedStore === 'ALL' || item.store === selectedStore;
      const catOk =
        selectedCategory === 'ALL' || item.category === selectedCategory;
      const searchOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.store.toLowerCase().includes(q);
      return storeOk && catOk && searchOk;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'discount':
        sorted.sort((a, b) => {
          const da = a.originalPrice ? (a.originalPrice - a.price) / a.originalPrice : 0;
          const db = b.originalPrice ? (b.originalPrice - b.price) / b.originalPrice : 0;
          return db - da;
        });
        break;
      case 'popular':
        sorted.sort(
          (a, b) =>
            (b.clicks || 0) +
            (localClickMap[b.id] || 0) -
            ((a.clicks || 0) + (localClickMap[a.id] || 0)),
        );
        break;
      default:
        sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [catalogSource, selectedStore, selectedCategory, searchQuery, sortBy, localClickMap]);

  const savedProducts = useMemo(
    () => catalogSource.filter((p) => savedIds.includes(p.id)),
    [catalogSource, savedIds],
  );

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      saveSavedIds(next);
      return next;
    });
  };

  const handleAffiliateClick = (product: AffiliateProduct) => {
    setLocalClickMap((prev) => {
      const next = { ...prev, [product.id]: (prev[product.id] || 0) + 1 };
      saveLocalClickMap(next);
      return next;
    });
  };

  // Render strictly desktop-only Admin route
  if (view === 'admin') {
    return (
      <AdminPanel
        isDesktop={isDesktop}
        user={user}
        authReady={authReady}
        authError={authError}
        isAuthorizedAdmin={isAuthorizedAdmin}
        onGoogleLogin={handleGoogleLogin}
        onLogout={handleLogout}
        onBackToStore={handleBackToStore}
        products={adminProducts}
        loadingProducts={loadingAdmin}
        isSeeded={isSeeded}
        seeding={seeding}
        onSeedSampleData={handleSeedSampleData}
        onCreateProduct={handleCreateProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onImportProducts={handleImportProducts}
        localClickMap={localClickMap}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827]">
      <Header
        selectedStore={selectedStore}
        onSelectStore={setSelectedStore}
        savedCount={savedProducts.length}
        onOpenSaved={() => setSavedOpen(true)}
        isDesktop={isDesktop}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* Section 1: Storefront Hero */}
      <section className="border-b border-gray-200/80 bg-white">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#C2410C]">
              Amazon · eBay · AliExpress — বাছাইকৃত সংগ্রহ
            </p>
            <h1 className="mt-3 text-[clamp(2rem,4vw,3.35rem)] font-bold leading-[1.15] tracking-tight text-[#111827]">
              বিশ্বসেরা স্টোরের যাচাইকৃত পণ্য এখন এক ঠিকানায়
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#4B5563]">
              গুণগত মান, ক্রেতাদের রিভিউ ও মূল্য যাচাই করে সেরা গ্যাজেট, ইলেকট্রনিক্স এবং লাইফস্টাইল পণ্যগুলো আমরা সরাসরি মূল স্টোরের লিংকসহ সাজিয়েছি।
            </p>

            {/* Live Hero Search Bar */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      document
                        .getElementById('catalog')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  placeholder="হেডফোন, স্মার্টওয়াচ, কিবোর্ড খুঁজুন..."
                  className="h-12 w-full rounded-lg border border-gray-300 bg-[#F8F9FA] pr-4 pl-11 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
                />
              </div>
              <a
                href="#catalog"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#EA580C] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C]"
              >
                <span>পণ্যগুলো দেখুন</span>
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#F3F4F6] lg:h-full lg:aspect-auto lg:min-h-[380px]">
              <img
                src={resolveAssetUrl(HERO_IMAGE_PATH)}
                alt="বাছাইকৃত আধুনিক টেক গ্যাজেট, হেডফোন, স্মার্টওয়াচ ও এক্সেসরিজ"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Filter Toolbar & Product Grid */}
      <main
        id="catalog"
        className="mx-auto max-w-[1280px] scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="flex flex-col gap-5 border-b border-gray-200 pb-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-2xl font-bold text-[#111827] sm:text-3xl">
                নির্বাচিত পণ্যসমূহ
              </h2>
              <p className="mt-1 text-sm text-[#6B7280] tabular-nums">
                {loadingPublic
                  ? 'পণ্য লোড হচ্ছে...'
                  : `${filteredCatalog.length}টি পণ্য প্রদর্শিত হচ্ছে`}
              </p>
            </div>

            {/* Store Segmented Control + Sort */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="tablist"
                aria-label="স্টোর ফিল্টার"
                className="flex items-center gap-1 rounded-lg bg-gray-200/70 p-1"
              >
                {(
                  [
                    { key: 'ALL', label: 'সব স্টোর' },
                    { key: 'Amazon', label: 'Amazon' },
                    { key: 'eBay', label: 'eBay' },
                    { key: 'AliExpress', label: 'AliExpress' },
                  ] as const
                ).map((tab) => {
                  const active = selectedStore === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedStore(tab.key)}
                      className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                        active
                          ? 'bg-white text-[#111827] shadow-sm'
                          : 'text-[#4B5563] hover:text-[#111827]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="সাজানোর ধরন"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 cursor-pointer rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-[#374151] focus:border-[#EA580C] focus:outline-none sm:text-sm"
              >
                <option value="newest">সর্বশেষ ও ফিচার্ড</option>
                <option value="discount">সর্বোচ্চ ছাড়</option>
                <option value="price-asc">দাম: কম থেকে বেশি</option>
                <option value="price-desc">দাম: বেশি থেকে কম</option>
                <option value="popular">জনপ্রিয়তা</option>
              </select>
            </div>
          </div>

          {/* Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-[#111827] text-white'
                  : 'bg-white text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]'
              }`}
            >
              সব ক্যাটাগরি
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#111827] text-white'
                    : 'bg-white text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {loadingPublic ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-[#EA580C]" />
          </div>
        ) : filteredCatalog.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-20 text-center">
            <p className="text-lg font-bold text-[#111827]">
              আপনার অনুসন্ধানে কোনো পণ্য পাওয়া যায়নি
            </p>
            <p className="mt-1 text-sm text-[#6B7280]">
              ভিন্ন কিওয়ার্ড অথবা অন্য ক্যাটাগরি নির্বাচন করে দেখুন।
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedStore('ALL');
                setSelectedCategory('ALL');
                setSearchQuery('');
              }}
              className="mt-5 cursor-pointer rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#EA580C]"
            >
              সব ফিল্টার রিসেট করুন
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {filteredCatalog.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isSaved={savedIds.includes(product.id)}
                onToggleSave={handleToggleSave}
                onViewDetails={setActiveProduct}
                onAffiliateClick={handleAffiliateClick}
              />
            ))}
          </div>
        )}
      </main>

      {/* Section 3: How GlobalPick Works */}
      <section className="border-y border-gray-200/80 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-12">
            <div>
              <p className="font-mono text-sm font-semibold text-[#C2410C]">01.</p>
              <h3 className="mt-2 text-lg font-bold text-[#111827]">
                যাচাইকৃত পণ্য নির্বাচন
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                Amazon, eBay এবং AliExpress-এর উচ্চ রেটিংপ্রাপ্ত ও জনপ্রিয় পণ্যগুলো রিভিউ যাচাই করে এখানে যুক্ত করা হয়।
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold text-[#C2410C]">02.</p>
              <h3 className="mt-2 text-lg font-bold text-[#111827]">
                সরাসরি মূল স্টোরে কেনাকাটা
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                প্রতিটি পণ্যের বাটনে ক্লিক করলে সরাসরি অফিসিয়াল মার্কেটপ্লেস পেজে চলে যাবেন এবং তাদের নিরাপদ পেমেন্ট সিস্টেমে অর্ডার করবেন।
              </p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold text-[#C2410C]">03.</p>
              <h3 className="mt-2 text-lg font-bold text-[#111827]">
                কোনো অতিরিক্ত খরচ নেই
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                আমাদের অ্যাফিলিয়েট লিংক ব্যবহার করলেও পণ্যের মূল দামে আপনার কোনো বাড়তি চার্জ যুক্ত হয় না।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Clean Footer */}
      <footer className="bg-[#111827] text-gray-300">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="text-xl font-bold tracking-tight text-white">
                GlobalPick
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-gray-400">
                অ্যাফিলিয়েট ডিসক্লোজার: এই ওয়েবসাইটে Amazon, eBay এবং AliExpress-এর অ্যাফিলিয়েট লিংক রয়েছে। এসব লিংকের মাধ্যমে কেনাকাটা করলে আপনার কোনো অতিরিক্ত খরচ ছাড়াই আমরা সামান্য কমিশন পেতে পারি।
              </p>
            </div>

            <div className="md:col-span-3">
              <h4 className="text-sm font-semibold text-white">স্টোরসমূহ</h4>
              <ul className="mt-3 space-y-2 text-sm text-gray-400">
                {(['Amazon', 'eBay', 'AliExpress'] as const).map((st) => (
                  <li key={st}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStore(st);
                        document
                          .getElementById('catalog')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-white"
                    >
                      <span>{st}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h4 className="text-sm font-semibold text-white">দ্রুত লিংক</h4>
              <ul className="mt-3 space-y-2 text-sm text-gray-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setSavedOpen(true)}
                    className="cursor-pointer hover:text-white"
                  >
                    পছন্দের তালিকা ({savedProducts.length})
                  </button>
                </li>
                {isDesktop && (
                  <li className="hidden lg:block">
                    <button
                      type="button"
                      onClick={handleOpenAdmin}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-white"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#EA580C]" />
                      <span>অ্যাডমিন প্যানেল</span>
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-xs text-gray-500">
            © {new Date().getFullYear()} GlobalPick। সর্বস্বত্ব সংরক্ষিত।
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={activeProduct}
        isSaved={activeProduct ? savedIds.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleSave={handleToggleSave}
        onAffiliateClick={handleAffiliateClick}
      />

      {/* Saved Wishlist Drawer */}
      <SavedDrawer
        open={savedOpen}
        products={savedProducts}
        onClose={() => setSavedOpen(false)}
        onRemove={handleToggleSave}
        onAffiliateClick={handleAffiliateClick}
      />
    </div>
  );
}
