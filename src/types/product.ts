export type StorePlatform = 'Amazon' | 'eBay' | 'AliExpress';

export type ProductCategory =
  | 'ইলেকট্রনিক্স'
  | 'গ্যাজেট ও অডিও'
  | 'স্মার্ট হোম'
  | 'ফ্যাশন ও এক্সেসরিজ'
  | 'লাইফস্টাইল';

export type StudioArtworkKey =
  | 'desk-lamp'
  | 'gan-charger'
  | 'bluetooth-speaker'
  | 'travel-tumbler'
  | 'generic';

export interface AffiliateProduct {
  id: string;
  title: string;
  store: StorePlatform;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  imageUrl?: string;
  artworkKey?: StudioArtworkKey;
  affiliateUrl: string;
  description: string;
  highlights: string[];
  featured: boolean;
  isActive?: boolean;
  ownerUid?: string;
  clicks: number;
  createdAt: string;
}

export interface ClickLogEntry {
  id: string;
  productId: string;
  productTitle: string;
  store: StorePlatform;
  timestamp: string;
}

export type SortOption =
  | 'newest'
  | 'price-asc'
  | 'price-desc'
  | 'discount'
  | 'popular';

export const ADMIN_EMAIL = 'saifproexplore@gmail.com';

export const STORES: StorePlatform[] = ['Amazon', 'eBay', 'AliExpress'];

export const CATEGORIES: ProductCategory[] = [
  'ইলেকট্রনিক্স',
  'গ্যাজেট ও অডিও',
  'স্মার্ট হোম',
  'ফ্যাশন ও এক্সেসরিজ',
  'লাইফস্টাইল',
];

export const STORE_META: Record<
  StorePlatform,
  {
    label: StorePlatform;
    ctaBn: string;
    accentText: string;
    barColor: string;
    hintBn: string;
  }
> = {
  Amazon: {
    label: 'Amazon',
    ctaBn: 'Amazon-এ কিনুন',
    accentText: 'text-[#B45309]',
    barColor: 'bg-[#D97706]',
    hintBn: 'Amazon Associates লিংক যুক্ত করুন',
  },
  eBay: {
    label: 'eBay',
    ctaBn: 'eBay-এ কিনুন',
    accentText: 'text-[#1D4ED8]',
    barColor: 'bg-[#2563EB]',
    hintBn: 'eBay Partner Network লিংক যুক্ত করুন',
  },
  AliExpress: {
    label: 'AliExpress',
    ctaBn: 'AliExpress-এ কিনুন',
    accentText: 'text-[#C2410C]',
    barColor: 'bg-[#EA580C]',
    hintBn: 'AliExpress Portals লিংক যুক্ত করুন',
  },
};

export function getDiscountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price || originalPrice <= 0) {
    return 0;
  }
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
