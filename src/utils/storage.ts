import {
  ADMIN_EMAIL,
  AffiliateProduct,
  ClickLogEntry,
  ProductCategory,
  StorePlatform,
} from '../types/product';
import { SEED_PRODUCTS } from '../data/seedProducts';

const PRODUCTS_KEY = 'globalpick_products_v1';
const SAVED_KEY = 'globalpick_saved_v1';
const CLICKS_KEY = 'globalpick_clicks_v1';
const ADMIN_KEY = 'globalpick_admin_email_v1';

const VALID_STORES: StorePlatform[] = ['Amazon', 'eBay', 'AliExpress'];
const VALID_CATEGORIES: ProductCategory[] = [
  'ইলেকট্রনিক্স',
  'গ্যাজেট ও অডিও',
  'স্মার্ট হোম',
  'ফ্যাশন ও এক্সেসরিজ',
  'লাইফস্টাইল',
];

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadProducts(): AffiliateProduct[] {
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    if (!raw) return SEED_PRODUCTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_PRODUCTS;
    return parsed.filter(isValidProduct);
  } catch {
    return SEED_PRODUCTS;
  }
}

export function saveProducts(products: AffiliateProduct[]): void {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSavedIds(ids: string[]): void {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function loadClickLogs(): ClickLogEntry[] {
  try {
    const raw = localStorage.getItem(CLICKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveClickLogs(logs: ClickLogEntry[]): void {
  try {
    localStorage.setItem(CLICKS_KEY, JSON.stringify(logs.slice(0, 50)));
  } catch {
    // Ignore storage errors
  }
}

export function loadAdminSession(): string | null {
  try {
    const email = localStorage.getItem(ADMIN_KEY);
    if (email && email.trim().toLowerCase() === ADMIN_EMAIL) {
      return email.trim().toLowerCase();
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAdminSession(email: string | null): void {
  try {
    if (!email) {
      localStorage.removeItem(ADMIN_KEY);
    } else if (email.trim().toLowerCase() === ADMIN_EMAIL) {
      localStorage.setItem(ADMIN_KEY, email.trim().toLowerCase());
    }
  } catch {
    // Ignore storage errors
  }
}

export function isValidProduct(candidate: unknown): candidate is AffiliateProduct {
  if (!candidate || typeof candidate !== 'object') return false;
  const item = candidate as Partial<AffiliateProduct>;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    item.title.trim().length > 0 &&
    typeof item.store === 'string' &&
    VALID_STORES.includes(item.store as StorePlatform) &&
    typeof item.category === 'string' &&
    VALID_CATEGORIES.includes(item.category as ProductCategory) &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    item.price >= 0 &&
    typeof item.affiliateUrl === 'string' &&
    isSafeHttpUrl(item.affiliateUrl) &&
    typeof item.description === 'string' &&
    Array.isArray(item.highlights)
  );
}

export function downloadProductsJson(products: AffiliateProduct[]): void {
  const blob = new Blob([JSON.stringify(products, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `globalpick-products-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
