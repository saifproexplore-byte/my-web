import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { FIREBASE_CONSOLE_DB_URL, isQuotaExceededError } from '../firebase';
import {
  ADMIN_EMAIL,
  AffiliateProduct,
  formatUsd,
  getDiscountPercent,
  STORE_META,
  StorePlatform,
  STORES,
} from '../types/product';
import { downloadProductsJson, isValidProduct } from '../utils/storage';
import { AdminProductForm, ProductFormValues } from './AdminProductForm';
import { ProductArtwork } from './ProductArtwork';

type AdminTab = 'overview' | 'products' | 'form' | 'guide';

interface AdminPanelProps {
  isDesktop: boolean;
  user: User | null;
  authReady: boolean;
  authError: string | null;
  authErrorCode: string | null;
  loginLoading: boolean;
  isAuthorizedAdmin: boolean;
  onGoogleLogin: () => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<string | null>;
  onSendVerification: () => Promise<string | null>;
  onReloadVerification: () => Promise<boolean>;
  onLogout: () => Promise<void>;
  onBackToStore: () => void;
  products: AffiliateProduct[];
  loadingProducts: boolean;
  isSeeded: boolean;
  seeding: boolean;
  onSeedSampleData: () => Promise<void>;
  onCreateProduct: (values: ProductFormValues) => Promise<void>;
  onUpdateProduct: (id: string, values: ProductFormValues) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onImportProducts: (items: AffiliateProduct[]) => Promise<number>;
  localClickMap: Record<string, number>;
}

const FIRESTORE_SNIPPET = `function isAdmin() {
  return request.auth != null
    && request.auth.token.email_verified == true
    && request.auth.token.email == '${ADMIN_EMAIL}';
}`;

export function AdminPanel({
  isDesktop,
  user,
  authReady,
  authError,
  authErrorCode,
  loginLoading,
  isAuthorizedAdmin,
  onGoogleLogin,
  onEmailLogin,
  onPasswordReset,
  onSendVerification,
  onReloadVerification,
  onLogout,
  onBackToStore,
  products,
  loadingProducts,
  isSeeded,
  seeding,
  onSeedSampleData,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onImportProducts,
  localClickMap,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [editingProduct, setEditingProduct] = useState<AffiliateProduct | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [storeFilter, setStoreFilter] = useState<'ALL' | StorePlatform>('ALL');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [helperMsg, setHelperMsg] = useState<string | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const stats = useMemo(() => {
    const counts: Record<StorePlatform, number> = {
      Amazon: 0,
      eBay: 0,
      AliExpress: 0,
    };
    let activeCount = 0;
    let totalClicks = 0;
    for (const p of products) {
      counts[p.store] += 1;
      if (p.isActive !== false) activeCount += 1;
      totalClicks += (p.clicks || 0) + (localClickMap[p.id] || 0);
    }
    return {
      total: products.length,
      activeCount,
      counts,
      totalClicks,
    };
  }, [products, localClickMap]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchStore = storeFilter === 'ALL' || p.store === storeFilter;
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.store.toLowerCase().includes(q);
      return matchStore && matchQuery;
    });
  }, [products, searchTerm, storeFilter]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Hard guard: never render admin interface on mobile/tablet (< 1024px)
  if (!isDesktop) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] p-6">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <Monitor className="mx-auto h-10 w-10 text-[#6B7280]" />
          <h1 className="mt-4 text-xl font-bold text-[#111827]">
            অ্যাডমিন প্যানেল শুধুমাত্র ডেস্কটপে ব্যবহারযোগ্য
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
            নিরাপত্তার কারণে মোবাইল বা ট্যাবলেট ডিভাইস থেকে অ্যাডমিন প্যানেল অ্যাক্সেস করা বন্ধ রাখা হয়েছে। অনুগ্রহ করে কম্পিউটার বা ল্যাপটপ থেকে প্রবেশ করুন।
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#EA580C]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>স্টোরে ফিরে যান</span>
          </button>
        </div>
      </div>
    );
  }

  // Waiting for Firebase auth state
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA]">
        <Loader2 className="h-8 w-8 animate-spin text-[#EA580C]" />
      </div>
    );
  }

  // Signed in as owner email via Email/Password, awaiting email verification
  if (
    user &&
    user.email?.toLowerCase() === ADMIN_EMAIL &&
    !user.emailVerified
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] p-8">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-10 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Mail className="h-7 w-7 text-[#EA580C]" />
            <span className="text-xl font-bold tracking-tight text-[#111827]">
              ইমেইল যাচাইকরণ
            </span>
          </div>
          <h1 className="mt-5 text-xl font-bold text-[#111827]">
            আপনার ইমেইল ভেরিফাই করুন
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
            ডাটাবেস নিরাপত্তার জন্য অ্যাডমিন প্যানেলে প্রবেশের আগে আপনার ইমেইল ঠিকানাটি ভেরিফাই করা প্রয়োজন। নিচের বাটনে ক্লিক করে ভেরিফিকেশন লিংক পাঠান, Gmail থেকে লিংকটি ওপেন করুন, তারপর পুনরায় যাচাই করুন।
          </p>

          {helperMsg && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              {helperMsg}
            </div>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => {
                void onSendVerification().then((msg) => setHelperMsg(msg));
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#C2410C]"
            >
              <Mail className="h-4 w-4" />
              <span>ভেরিফিকেশন ইমেইল পাঠান</span>
            </button>
            <button
              type="button"
              disabled={checkingVerify}
              onClick={() => {
                setCheckingVerify(true);
                void onReloadVerification()
                  .then((ok) => {
                    if (!ok) {
                      setHelperMsg(
                        'এখনো ভেরিফাই হয়নি। Gmail-এর Inbox/Spam থেকে লিংকে ক্লিক করে আবার চেষ্টা করুন।',
                      );
                    }
                  })
                  .finally(() => setCheckingVerify(false));
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-gray-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${checkingVerify ? 'animate-spin' : ''}`}
              />
              <span>পুনরায় যাচাই করুন</span>
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-5 text-sm">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[#4B5563] hover:text-[#111827]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>স্টোরে ফিরে যান</span>
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="cursor-pointer text-red-600 hover:underline"
            >
              লগআউট
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Not signed in OR unauthorized account (never reveal owner email publicly)
  if (!user || !isAuthorizedAdmin) {
    const handleEmailSubmit = (e: FormEvent) => {
      e.preventDefault();
      setHelperMsg(null);
      void onEmailLogin(loginEmail, loginPassword);
    };

    const handleReset = () => {
      setHelperMsg(null);
      void onPasswordReset(loginEmail).then((msg) => setHelperMsg(msg));
    };

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] p-8">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-9 shadow-sm">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-7 w-7 text-[#EA580C]" />
            <span className="text-xl font-bold tracking-tight text-[#111827]">
              GlobalPick অ্যাডমিন
            </span>
          </div>
          <h1 className="mt-5 text-2xl font-bold text-[#111827]">
            অ্যাডমিন লগইন
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
            শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে ইমেইল অথবা Google-এর মাধ্যমে প্রবেশ করুন।
          </p>

          {(authError || (user && !isAuthorizedAdmin)) && (
            <div className="mt-4 space-y-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {authError || 'এই অ্যাকাউন্টটি অ্যাডমিন প্যানেলে প্রবেশের জন্য অনুমোদিত নয়।'}
                </span>
              </div>

              {authErrorCode === 'auth/unauthorized-domain' && (
                <div className="border-t border-red-200/70 pt-2.5 text-xs text-red-800">
                  <p className="mb-1.5 font-medium">
                    Authorized Domains-এ এই ডোমেইনটি যোগ করুন:
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded border border-red-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#111827]">
                    <span className="truncate">{window.location.hostname}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy('host', window.location.hostname)}
                      className="shrink-0 cursor-pointer text-[#EA580C] hover:underline"
                    >
                      {copiedKey === 'host' ? 'কপি হয়েছে' : 'কপি'}
                    </button>
                  </div>
                  <a
                    href="https://console.firebase.google.com/project/seventh-fragment-78f9p/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-red-800 underline"
                  >
                    <span>Firebase Auth Settings খুলুন</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              {authErrorCode === 'auth/operation-not-allowed' && (
                <div className="border-t border-red-200/70 pt-2 text-xs text-red-800">
                  <a
                    href="https://console.firebase.google.com/project/seventh-fragment-78f9p/authentication/providers"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    <span>Firebase Sign-in Methods চালু করুন</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {helperMsg && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              {helperMsg}
            </div>
          )}

          {/* Email & Password Login Form */}
          <form onSubmit={handleEmailSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-sm font-medium text-[#374151]"
              >
                অ্যাডমিন ইমেইল
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="text-sm font-medium text-[#374151]"
                >
                  পাসওয়ার্ড
                </label>
                <button
                  type="button"
                  onClick={handleReset}
                  className="cursor-pointer text-xs font-medium text-[#EA580C] hover:underline"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </button>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-gray-300 py-2.5 pr-10 pl-3.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>যাচাই করা হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>ইমেইল দিয়ে লগইন করুন</span>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3 text-xs text-[#9CA3AF]">
            <span className="h-px flex-1 bg-gray-200" />
            <span>অথবা</span>
            <span className="h-px flex-1 bg-gray-200" />
          </div>

          {/* Google Sign-In Fallback */}
          <button
            type="button"
            disabled={loginLoading}
            onClick={() => {
              setHelperMsg(null);
              void onGoogleLogin();
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg bg-[#111827] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-65"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.28-.96 2.36-2.04 3.09v2.57h3.3c1.93-1.78 3.04-4.4 3.04-7.5 0-.62-.06-1.21-.18-1.79z"
              />
              <path
                fill="currentColor"
                opacity="0.85"
                d="M12.17 21c2.76 0 5.07-.91 6.76-2.47l-3.3-2.57c-.92.62-2.09.98-3.46.98-2.66 0-4.91-1.8-5.72-4.21H3.04v2.65C4.72 18.72 8.17 21 12.17 21z"
              />
              <path
                fill="currentColor"
                opacity="0.7"
                d="M6.45 12.73a5.98 5.98 0 010-3.46V6.62H3.04a9 9 0 000 8.76l3.41-2.65z"
              />
              <path
                fill="currentColor"
                opacity="0.9"
                d="M12.17 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.23 2.99 14.93 2 12.17 2 8.17 2 4.72 4.28 3.04 7.62l3.41 2.65c.81-2.41 3.06-4.21 5.72-4.21z"
              />
            </svg>
            <span>Google দিয়ে লগইন করুন</span>
          </button>

          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-3.5 text-xs leading-relaxed text-[#4B5563]">
            <p className="font-semibold text-[#111827]">
              লগইন করতে সমস্যা হলে:
            </p>
            <p className="mt-1">
              প্রিভিউ ফ্রেমে পপ-আপ ব্লক হতে পারে—পেজটি{' '}
              <a
                href={`${window.location.origin}${window.location.pathname}#admin`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-[#EA580C] underline"
              >
                <span>নতুন ট্যাবে খুলুন</span>
                <ExternalLink className="h-3 w-3" />
              </a>{' '}
              অথবা{' '}
              <a
                href="https://console.firebase.google.com/project/seventh-fragment-78f9p/authentication/providers"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#111827] underline"
              >
                Firebase Console
              </a>{' '}
              থেকে Email/Password ও ডোমেইন যাচাই করুন।
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[#4B5563] hover:text-[#111827]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>স্টোরে ফিরে যান</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void onLogout()}
                className="cursor-pointer text-red-600 hover:underline"
              >
                লগআউট
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleSaveForm = async (values: ProductFormValues) => {
    setSaving(true);
    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, values);
        showNotice('ok', 'পণ্যটির তথ্য সফলভাবে আপডেট হয়েছে।');
      } else {
        await onCreateProduct(values);
        showNotice('ok', 'নতুন পণ্যটি সফলভাবে Firestore-এ যোগ হয়েছে।');
      }
      setEditingProduct(null);
      setActiveTab('products');
    } catch (err) {
      if (isQuotaExceededError(err)) {
        showNotice(
          'err',
          'আজকের ফায়ারবেস ফ্রি কোটা শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।',
        );
      } else {
        showNotice('err', 'পণ্য সংরক্ষণ করা যায়নি। তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteProduct(id);
      setConfirmDeleteId(null);
      showNotice('ok', 'পণ্যটি মুছে ফেলা হয়েছে।');
    } catch {
      showNotice('err', 'পণ্যটি মুছে ফেলা যায়নি।');
    } finally {
      setDeletingId(null);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        showNotice('err', 'JSON ফাইলটিতে একটি পণ্য তালিকা (Array) থাকতে হবে।');
        return;
      }
      const valid = parsed.filter(isValidProduct);
      if (valid.length === 0) {
        showNotice('err', 'ফাইলটিতে কোনো বৈধ পণ্য পাওয়া যায়নি।');
        return;
      }
      const added = await onImportProducts(valid);
      showNotice('ok', `${added}টি পণ্য সফলভাবে Firestore-এ ইমপোর্ট হয়েছে।`);
    } catch {
      showNotice('err', 'ফাইলটি পড়া বা ইমপোর্ট করা যায়নি। সঠিক JSON ফাইল ব্যবহার করুন।');
    } finally {
      setImporting(false);
    }
  };

  const handleSeed = async () => {
    try {
      await onSeedSampleData();
      showNotice('ok', 'নমুনা পণ্যগুলো সফলভাবে Firestore-এ যুক্ত হয়েছে।');
    } catch {
      showNotice('err', 'নমুনা পণ্য লোড করতে সমস্যা হয়েছে।');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
    { id: 'products', label: 'পণ্য তালিকা', icon: Package },
    { id: 'form', label: 'নতুন পণ্য যোগ', icon: Plus },
    { id: 'guide', label: 'ব্যাকআপ ও গিটহাব গাইড', icon: BookOpen },
  ];

  return (
    <div className="flex min-h-screen bg-[#F8F9FA]">
      {/* Fixed 256px Admin Sidebar */}
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white">
        <div className="flex h-16 items-center gap-2 border-b border-gray-100 px-6">
          <ShieldCheck className="h-5 w-5 text-[#EA580C]" />
          <span className="text-lg font-bold tracking-tight text-[#111827]">
            GlobalPick
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="অ্যাডমিন মেনু">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'form') setEditingProduct(null);
                  setActiveTab(item.id);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#111827] text-white'
                    : 'text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 p-4">
          <p className="truncate text-xs font-medium text-[#111827]">
            {user.displayName || 'অ্যাডমিন'}
          </p>
          <p className="truncate font-mono text-[11px] text-[#6B7280]">
            {user.email}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-[#374151] hover:bg-gray-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>স্টোর</span>
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white/95 px-8 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm text-[#6B7280]">
            <span>অ্যাডমিন প্যানেল</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#111827]">
              {activeTab === 'overview' && 'ওভারভিউ'}
              {activeTab === 'products' && 'পণ্য তালিকা'}
              {activeTab === 'form' && (editingProduct ? 'পণ্য সম্পাদনা' : 'নতুন পণ্য যোগ')}
              {activeTab === 'guide' && 'ব্যাকআপ ও গিটহাব গাইড'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {activeTab !== 'form' && (
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setActiveTab('form');
                }}
                className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C]"
              >
                <Plus className="h-4 w-4" />
                <span>নতুন পণ্য যোগ করুন</span>
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-8">
          {notice && (
            <div
              className={`mb-6 rounded-lg border px-4 py-3 text-sm font-medium ${
                notice.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex items-end justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-[#111827]">
                    স্বাগতম, অ্যাডমিন ড্যাশবোর্ড
                  </h1>
                  <p className="mt-1 text-sm text-[#6B7280]">
                    আপনার Amazon, eBay এবং AliExpress অ্যাফিলিয়েট পণ্যের সারসংক্ষেপ।
                  </p>
                </div>
                {!isSeeded && products.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeed()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#EA580C] disabled:opacity-60"
                  >
                    {seeding ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Database className="h-4 w-4" />
                    )}
                    <span>৯টি নমুনা পণ্য লোড করুন</span>
                  </button>
                )}
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-4 gap-5">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                  <p className="text-xs font-medium text-[#6B7280]">মোট পণ্য</p>
                  <p className="mt-2 tabular-nums text-3xl font-bold text-[#111827]">
                    {stats.total}
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    প্রকাশিত: {stats.activeCount}
                  </p>
                </div>
                {STORES.map((s) => (
                  <div key={s} className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className={`text-xs font-semibold ${STORE_META[s].accentText}`}>
                      {s}
                    </p>
                    <p className="mt-2 tabular-nums text-3xl font-bold text-[#111827]">
                      {stats.counts[s]}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280]">তালিকাভুক্ত পণ্য</p>
                  </div>
                ))}
              </div>

              {/* Store Distribution & Quick Actions */}
              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="text-base font-bold text-[#111827]">
                    স্টোর অনুযায়ী পণ্যের বণ্টন
                  </h2>
                  <div className="mt-5 space-y-4">
                    {STORES.map((s) => {
                      const pct =
                        stats.total > 0
                          ? Math.round((stats.counts[s] / stats.total) * 100)
                          : 0;
                      return (
                        <div key={s}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-[#374151]">{s}</span>
                            <span className="tabular-nums text-[#6B7280]">
                              {stats.counts[s]}টি ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                            <div
                              className={`h-full rounded-full ${STORE_META[s].barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="text-base font-bold text-[#111827]">
                    ডাটাবেস ও ক্লিক সারসংক্ষেপ
                  </h2>
                  <p className="mt-4 text-xs text-[#6B7280]">মোট ট্র্যাকড ক্লিক</p>
                  <p className="mt-1 tabular-nums text-3xl font-bold text-[#111827]">
                    {stats.totalClicks}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[#6B7280]">
                    সকল পণ্য Firestore ডাটাবেসে সংরক্ষিত এবং সিকিউরিটি রুলস দ্বারা শুধুমাত্র আপনার জিমেইলে সুরক্ষিত।
                  </p>
                  <a
                    href={FIREBASE_CONSOLE_DB_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#EA580C] hover:underline"
                  >
                    <span>Firebase Console খুলুন</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRODUCTS TABLE */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative w-80">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="পণ্য বা ক্যাটাগরি খুঁজুন..."
                    className="w-full rounded-lg border border-gray-300 bg-white py-2 pr-4 pl-10 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1">
                  {(['ALL', 'Amazon', 'eBay', 'AliExpress'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStoreFilter(st)}
                      className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        storeFilter === st
                          ? 'bg-white text-[#111827] shadow-sm'
                          : 'text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      {st === 'ALL' ? 'সব স্টোর' : st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                {loadingProducts ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-6 w-6 animate-spin text-[#EA580C]" />
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="py-16 text-center">
                    <Package className="mx-auto h-10 w-10 text-gray-300" />
                    <p className="mt-3 text-base font-semibold text-[#111827]">
                      কোনো পণ্য পাওয়া যায়নি
                    </p>
                    <p className="mt-1 text-sm text-[#6B7280]">
                      নতুন পণ্য যোগ করুন অথবা নমুনা পণ্য লোড করুন।
                    </p>
                    <div className="mt-5 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null);
                          setActiveTab('form');
                        }}
                        className="cursor-pointer rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C]"
                      >
                        নতুন পণ্য যোগ করুন
                      </button>
                      {!isSeeded && products.length === 0 && (
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={() => void handleSeed()}
                          className="cursor-pointer rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-[#374151] hover:bg-gray-50"
                        >
                          নমুনা পণ্য লোড করুন
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-[#4B5563]">
                        <tr>
                          <th className="px-5 py-3">পণ্য</th>
                          <th className="px-4 py-3">স্টোর</th>
                          <th className="px-4 py-3">ক্যাটাগরি</th>
                          <th className="px-4 py-3 text-right">মূল্য</th>
                          <th className="px-4 py-3 text-right">ক্লিক</th>
                          <th className="px-4 py-3">অবস্থা</th>
                          <th className="px-5 py-3 text-right">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredProducts.map((p) => {
                          const disc = getDiscountPercent(p.price, p.originalPrice);
                          const clicks = (p.clicks || 0) + (localClickMap[p.id] || 0);
                          return (
                            <tr key={p.id} className="hover:bg-gray-50/70">
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-11 w-14 shrink-0 overflow-hidden rounded-md bg-[#F3F4F6]">
                                    <ProductArtwork
                                      title={p.title}
                                      imageUrl={p.imageUrl}
                                      artworkKey={p.artworkKey}
                                    />
                                  </div>
                                  <div className="max-w-xs min-w-0">
                                    <p className="truncate font-semibold text-[#111827]">
                                      {p.title}
                                    </p>
                                    {p.featured && (
                                      <span className="text-xs text-[#C2410C]">
                                        ফিচার্ড
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className={`px-4 py-3 font-semibold ${STORE_META[p.store].accentText}`}>
                                {p.store}
                              </td>
                              <td className="px-4 py-3 text-[#4B5563]">{p.category}</td>
                              <td className="px-4 py-3 text-right tabular-nums">
                                <span className="font-semibold text-[#111827]">
                                  {formatUsd(p.price)}
                                </span>
                                {disc > 0 && (
                                  <span className="ml-1.5 text-xs text-[#C2410C]">
                                    -{disc}%
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right tabular-nums text-[#4B5563]">
                                {clicks}
                              </td>
                              <td className="px-4 py-3 text-xs font-medium">
                                {p.isActive !== false ? (
                                  <span className="text-emerald-700">প্রকাশিত</span>
                                ) : (
                                  <span className="text-[#6B7280]">খসড়া</span>
                                )}
                              </td>
                              <td className="px-5 py-3 text-right">
                                {confirmDeleteId === p.id ? (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={deletingId === p.id}
                                      onClick={() => void handleDelete(p.id)}
                                      className="cursor-pointer rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                                    >
                                      {deletingId === p.id ? '...' : 'নিশ্চিত মুছুন'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="cursor-pointer rounded px-2 py-1 text-xs text-[#6B7280] hover:bg-gray-100"
                                    >
                                      না
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      aria-label="সম্পাদনা"
                                      onClick={() => {
                                        setEditingProduct(p);
                                        setActiveTab('form');
                                      }}
                                      className="cursor-pointer rounded-md p-2 text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="মুছুন"
                                      onClick={() => setConfirmDeleteId(p.id)}
                                      className="cursor-pointer rounded-md p-2 text-[#4B5563] hover:bg-red-50 hover:text-red-600"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: ADD / EDIT FORM */}
          {activeTab === 'form' && (
            <AdminProductForm
              key={editingProduct?.id ?? 'new'}
              editingProduct={editingProduct}
              saving={saving}
              onSave={handleSaveForm}
              onCancel={() => {
                setEditingProduct(null);
                setActiveTab('products');
              }}
            />
          )}

          {/* TAB: BACKUP & GITHUB HOSTING GUIDE */}
          {activeTab === 'guide' && (
            <div className="space-y-6">
              {/* Backup & Import */}
              <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h2 className="text-lg font-bold text-[#111827]">
                  পণ্যের ব্যাকআপ ও ইমপোর্ট (JSON)
                </h2>
                <p className="mt-1 text-sm text-[#6B7280]">
                  আপনার বর্তমান Firestore পণ্য তালিকা ব্যাকআপ রাখুন অথবা নতুন JSON ফাইল থেকে একসাথে ইমপোর্ট করুন।
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => downloadProductsJson(products)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#EA580C]"
                  >
                    <Download className="h-4 w-4" />
                    <span>JSON ডাউনলোড করুন</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleImportFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-[#374151] hover:bg-gray-50 disabled:opacity-60"
                  >
                    {importing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>JSON ইমপোর্ট করুন</span>
                  </button>
                </div>
              </div>

              {/* GitHub Pages Guide */}
              <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h2 className="text-lg font-bold text-[#111827]">
                  GitHub Pages-এ ওয়েবসাইট হোস্ট করার নির্দেশিকা
                </h2>
                <p className="mt-1 text-sm text-[#6B7280]">
                  এই অ্যাপটি বিল্ড করলে সাধারণ HTML, CSS এবং JavaScript ফাইল হিসেবে{' '}
                  <span className="font-mono text-xs text-[#111827]">dist/</span> ফোল্ডারে তৈরি হয়—যা সম্পূর্ণ ফ্রিতে GitHub Pages-এ হোস্ট করা যাবে।
                </p>

                <ol className="mt-5 space-y-4 text-sm text-[#374151]">
                  <li>
                    <span className="font-bold text-[#111827]">১. GitHub-এ কোড পুশ করুন:</span>{' '}
                    চ্যাটের <strong>GitHub</strong> বাটন ব্যবহার করে আপনার রিপোজিটরিতে প্রজেক্টটি পুশ করুন। এতে অটো-ডিপ্লয় ফাইল <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">.github/workflows/deploy.yml</span> আগে থেকেই যুক্ত আছে।
                  </li>
                  <li>
                    <span className="font-bold text-[#111827]">২. GitHub Pages চালু করুন:</span>{' '}
                    আপনার GitHub রিপোজিটরি খুলে <strong>Settings → Pages</strong>-এ যান এবং <strong>Build and deployment → Source</strong> থেকে <strong>GitHub Actions</strong> সিলেক্ট করুন।
                  </li>
                  <li>
                    <span className="font-bold text-[#111827]">৩. লাইভ লিংক সংগ্রহ করুন:</span>{' '}
                    <strong>Actions</strong> ট্যাবে <span className="font-mono text-xs">Deploy to GitHub Pages</span> সম্পন্ন হলে (১–২ মিনিট) ওই পেজেই আপনার লাইভ লিংক{' '}
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">
                      https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/
                    </span>{' '}
                    দেখাবে।
                  </li>
                  <li>
                    <span className="font-bold text-[#111827]">৪. Firebase Authorized Domain যোগ করুন:</span>{' '}
                    লাইভ সাইটে Google লগইন চালু রাখতে Firebase Console → Authentication → Settings → Authorized domains-এ আপনার <span className="font-mono text-xs">YOUR-USERNAME.github.io</span> ডোমেইনটি যোগ করুন।
                  </li>
                </ol>

                <div className="mt-6 overflow-hidden rounded-lg border border-gray-200 bg-[#0F172A] p-4 text-gray-100">
                  <div className="flex items-center justify-between pb-2 text-xs text-gray-400">
                    <span className="font-mono">firestore.rules (Admin Role Check)</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy('rules', FIRESTORE_SNIPPET)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs text-gray-300 hover:bg-white/10"
                    >
                      {copiedKey === 'rules' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>কপি হয়েছে</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>কপি</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-300">
                    {FIRESTORE_SNIPPET}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
