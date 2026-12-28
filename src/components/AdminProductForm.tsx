import { FormEvent, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Loader2, X } from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../data/seedProducts';
import {
  AffiliateProduct,
  CATEGORIES,
  formatUsd,
  getDiscountPercent,
  ProductCategory,
  STORE_META,
  StorePlatform,
  STORES,
  StudioArtworkKey,
} from '../types/product';
import { isSafeHttpUrl } from '../utils/storage';
import { ProductArtwork } from './ProductArtwork';

export interface ProductFormValues {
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
  isActive: boolean;
  clicks: number;
}

interface AdminProductFormProps {
  editingProduct: AffiliateProduct | null;
  saving: boolean;
  onSave: (values: ProductFormValues) => Promise<void>;
  onCancel: () => void;
}

const ARTWORK_OPTIONS: { value: StudioArtworkKey; label: string }[] = [
  { value: 'generic', label: 'সাধারণ স্টুডিও কার্ড' },
  { value: 'gan-charger', label: 'GaN চার্জার ইলাস্ট্রেশন' },
  { value: 'desk-lamp', label: 'ডেস্ক ল্যাম্প ইলাস্ট্রেশন' },
  { value: 'bluetooth-speaker', label: 'Bluetooth স্পিকার ইলাস্ট্রেশন' },
  { value: 'travel-tumbler', label: 'ট্রাভেল টাম্বলার ইলাস্ট্রেশন' },
];

export function AdminProductForm({
  editingProduct,
  saving,
  onSave,
  onCancel,
}: AdminProductFormProps) {
  const [title, setTitle] = useState(editingProduct?.title ?? '');
  const [store, setStore] = useState<StorePlatform>(editingProduct?.store ?? 'Amazon');
  const [category, setCategory] = useState<ProductCategory>(
    editingProduct?.category ?? 'ইলেকট্রনিক্স',
  );
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : '',
  );
  const [originalPrice, setOriginalPrice] = useState(
    editingProduct?.originalPrice ? String(editingProduct.originalPrice) : '',
  );
  const [rating, setRating] = useState(
    editingProduct ? String(editingProduct.rating) : '4.8',
  );
  const [reviewCount, setReviewCount] = useState(
    editingProduct ? String(editingProduct.reviewCount) : '120',
  );
  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl ?? '');
  const [artworkKey, setArtworkKey] = useState<StudioArtworkKey>(
    editingProduct?.artworkKey ?? 'generic',
  );
  const [affiliateUrl, setAffiliateUrl] = useState(
    editingProduct?.affiliateUrl ?? '',
  );
  const [description, setDescription] = useState(
    editingProduct?.description ?? '',
  );
  const [highlightsText, setHighlightsText] = useState(
    editingProduct ? editingProduct.highlights.join('\n') : '',
  );
  const [featured, setFeatured] = useState(editingProduct?.featured ?? false);
  const [isActive, setIsActive] = useState(editingProduct?.isActive !== false);
  const [formError, setFormError] = useState<string | null>(null);

  const parsedPrice = Number(price) || 0;
  const parsedOrig = originalPrice.trim() ? Number(originalPrice) : undefined;
  const previewDiscount = getDiscountPercent(parsedPrice, parsedOrig);
  const previewStore = STORE_META[store];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanTitle = title.trim();
    if (cleanTitle.length < 2 || cleanTitle.length > 140) {
      setFormError('পণ্যের নাম ২ থেকে ১৪০ অক্ষরের মধ্যে হতে হবে।');
      return;
    }

    const cleanPrice = Number(price);
    if (!Number.isFinite(cleanPrice) || cleanPrice < 0 || cleanPrice > 1000000) {
      setFormError('সঠিক মূল্য (ডলারে) লিখুন।');
      return;
    }

    let cleanOriginal: number | undefined;
    if (originalPrice.trim()) {
      const val = Number(originalPrice);
      if (!Number.isFinite(val) || val < 0 || val > 1000000) {
        setFormError('পূর্বের মূল্য সঠিক নয়।');
        return;
      }
      cleanOriginal = val;
    }

    const cleanRating = Number(rating);
    if (!Number.isFinite(cleanRating) || cleanRating < 0 || cleanRating > 5) {
      setFormError('রেটিং ০ থেকে ৫-এর মধ্যে হতে হবে।');
      return;
    }

    const cleanReviews = Math.max(0, Math.round(Number(reviewCount) || 0));

    const cleanAffiliateUrl = affiliateUrl.trim();
    if (!/^https?:\/\/.+/i.test(cleanAffiliateUrl) || cleanAffiliateUrl.length > 600) {
      setFormError('সঠিক অ্যাফিলিয়েট লিংক দিন (https:// দিয়ে শুরু হতে হবে)।');
      return;
    }

    const cleanImageUrl = imageUrl.trim();
    if (cleanImageUrl && (!isSafeHttpUrl(cleanImageUrl) || cleanImageUrl.length > 500)) {
      setFormError('ছবির লিংকটি সঠিক নয়। https:// অথবা প্রিসেট ছবি ব্যবহার করুন।');
      return;
    }

    const cleanDesc = description.trim();
    if (cleanDesc.length < 5 || cleanDesc.length > 1200) {
      setFormError('পণ্যের বিবরণ ৫ থেকে ১২০০ অক্ষরের মধ্যে লিখুন।');
      return;
    }

    const highlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10);

    await onSave({
      title: cleanTitle,
      store,
      category,
      price: cleanPrice,
      originalPrice: cleanOriginal,
      rating: cleanRating,
      reviewCount: cleanReviews,
      imageUrl: cleanImageUrl || undefined,
      artworkKey,
      affiliateUrl: cleanAffiliateUrl,
      description: cleanDesc,
      highlights,
      featured,
      isActive,
      clicks: editingProduct?.clicks ?? 0,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      {/* Left: Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 xl:col-span-8"
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-[#111827]">
              {editingProduct ? 'পণ্য সম্পাদনা করুন' : 'নতুন অ্যাফিলিয়েট পণ্য যোগ করুন'}
            </h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              তথ্য সংরক্ষণ করলে তা সরাসরি Firebase Firestore-এ আপলোড হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-sm text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
            <span>বাতিল</span>
          </button>
        </div>

        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              পণ্যের নাম <span className="text-[#EA580C]">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: Sony WH-1000XM5 Wireless Headphones"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              স্টোর / প্ল্যাটফর্ম <span className="text-[#EA580C]">*</span>
            </label>
            <select
              value={store}
              onChange={(e) => setStore(e.target.value as StorePlatform)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            >
              {STORES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[#6B7280]">{previewStore.hintBn}</p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              ক্যাটাগরি <span className="text-[#EA580C]">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              বর্তমান মূল্য (USD $) <span className="text-[#EA580C]">*</span>
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="99.99"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm tabular-nums text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              পূর্বের মূল্য (USD $, ঐচ্ছিক)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="129.99"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm tabular-nums text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              রেটিং (0.0 – 5.0)
            </label>
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm tabular-nums text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              মোট রিভিউ সংখ্যা
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={reviewCount}
              onChange={(e) => setReviewCount(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm tabular-nums text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              অ্যাফিলিয়েট লিংক (https://) <span className="text-[#EA580C]">*</span>
            </label>
            <input
              type="url"
              required
              maxLength={600}
              value={affiliateUrl}
              onChange={(e) => setAffiliateUrl(e.target.value)}
              placeholder="https://amzn.to/xxxxxxx বা eBay/AliExpress অ্যাফিলিয়েট লিংক"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              পণ্যের ছবির লিংক (ঐচ্ছিক)
            </label>
            <input
              type="text"
              maxLength={500}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... অথবা নিচের প্রিসেট ছবি বেছে নিন"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {STUDIO_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    imageUrl === preset.url
                      ? 'border-[#EA580C] bg-[#EA580C]/10 text-[#C2410C]'
                      : 'border-gray-200 bg-gray-50 text-[#4B5563] hover:bg-gray-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="cursor-pointer rounded-md px-2 py-1 text-xs text-[#6B7280] hover:text-red-600"
                >
                  ছবি মুছুন
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              বিকল্প স্টুডিও ইলাস্ট্রেশন (ছবি না থাকলে দেখাবে)
            </label>
            <select
              value={artworkKey}
              onChange={(e) => setArtworkKey(e.target.value as StudioArtworkKey)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            >
              {ARTWORK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              পণ্যের বিবরণ <span className="text-[#EA580C]">*</span>
            </label>
            <textarea
              required
              rows={3}
              maxLength={1200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="পণ্যটি কেন ভালো, কার জন্য উপযোগী তা সংক্ষেপে লিখুন..."
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              মূল বৈশিষ্ট্যসমূহ (প্রতি লাইনে ১টি, সর্বোচ্চ ১০টি)
            </label>
            <textarea
              rows={4}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              placeholder={'অ্যাক্টিভ নয়েজ ক্যান্সেলেশন\n৩০ ঘণ্টা ব্যাটারি ব্যাকআপ\nফাস্ট চার্জিং সাপোর্ট'}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div className="flex items-center gap-6 md:col-span-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#374151]">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 accent-[#EA580C]"
              />
              <span>ফিচার্ড পণ্য হিসেবে দেখান</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#374151]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 accent-[#EA580C]"
              />
              <span>স্টোরে প্রকাশ করুন (Active)</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-5">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-[#374151] hover:bg-gray-50"
          >
            বাতিল করুন
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#EA580C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{editingProduct ? 'পরিবর্তন সংরক্ষণ করুন' : 'পণ্য প্রকাশ করুন'}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Right: Live Storefront Card Preview */}
      <div className="xl:col-span-4">
        <div className="sticky top-24 space-y-3">
          <h3 className="text-sm font-semibold text-[#374151]">
            লাইভ কার্ড প্রিভিউ
          </h3>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3F4F6]">
              <ProductArtwork
                title={title || 'পণ্যের নাম'}
                imageUrl={imageUrl || undefined}
                artworkKey={artworkKey}
              />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-1.5 text-[13px] text-[#6B7280]">
                <span className={`font-semibold ${previewStore.accentText}`}>
                  {store}
                </span>
                <span aria-hidden="true">·</span>
                <span>{category}</span>
                {previewDiscount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-medium text-[#C2410C]">
                      {previewDiscount}% ছাড়
                    </span>
                  </>
                )}
              </div>
              <p className="mt-2 line-clamp-2 text-[17px] font-semibold text-[#111827]">
                {title.trim() || 'আপনার পণ্যের শিরোনাম এখানে দেখাবে'}
              </p>
              <div className="mt-4 flex items-baseline gap-2 border-t border-gray-100 pt-3">
                <span className="tabular-nums text-xl font-bold text-[#111827]">
                  {formatUsd(parsedPrice)}
                </span>
                {parsedOrig && parsedOrig > parsedPrice && (
                  <span className="tabular-nums text-sm text-[#9CA3AF] line-through">
                    {formatUsd(parsedOrig)}
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center justify-center gap-1 rounded-lg bg-[#111827] px-3 py-2 text-sm font-medium text-white">
                <span>{previewStore.ctaBn}</span>
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
          </div>
          {!isActive && (
            <p className="text-xs text-[#6B7280]">
              দ্রষ্টব্য: এটি এখন খসড়া (Draft) হিসেবে থাকবে—শুধুমাত্র অ্যাডমিন প্যানেলে দেখা যাবে।
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
