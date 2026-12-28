import { ArrowUpRight, Bookmark, Check, Star, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  AffiliateProduct,
  formatUsd,
  getDiscountPercent,
  STORE_META,
} from '../types/product';
import { ProductArtwork } from './ProductArtwork';

interface ProductDetailModalProps {
  product: AffiliateProduct | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onAffiliateClick: (product: AffiliateProduct) => void;
}

export function ProductDetailModal({
  product,
  isSaved,
  onClose,
  onToggleSave,
  onAffiliateClick,
}: ProductDetailModalProps) {
  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose]);

  if (!product) return null;

  const discount = getDiscountPercent(product.price, product.originalPrice);
  const storeInfo = STORE_META[product.store];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl bg-white shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#374151] shadow-sm transition-colors hover:bg-gray-100 hover:text-[#111827]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left: Product Image */}
        <div className="relative aspect-[4/3] w-full bg-[#F3F4F6] md:aspect-auto md:min-h-[420px]">
          <ProductArtwork
            title={product.title}
            imageUrl={product.imageUrl}
            artworkKey={product.artworkKey}
          />
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex items-center gap-2 text-sm text-[#6B7280]">
            <span className={`font-semibold ${storeInfo.accentText}`}>
              {product.store}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
          </div>

          <h2
            id="pdp-title"
            className="mt-2 text-2xl font-bold leading-snug text-[#111827]"
          >
            {product.title}
          </h2>

          <div className="mt-3 flex items-center gap-2 text-sm text-[#6B7280] tabular-nums">
            <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
              <Star className="h-4 w-4 text-[#D97706]" fill="currentColor" />
              {product.rating.toFixed(1)}
            </span>
            <span>·</span>
            <span>{product.reviewCount.toLocaleString('en-US')}টি রিভিউ</span>
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-gray-100 py-4">
            <span className="tabular-nums text-3xl font-bold text-[#111827]">
              {formatUsd(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="tabular-nums text-base text-[#9CA3AF] line-through">
                  {formatUsd(product.originalPrice)}
                </span>
                <span className="tabular-nums text-sm font-semibold text-[#C2410C]">
                  {discount}% সাশ্রয়
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-[#4B5563]">
            {product.description}
          </p>

          {product.highlights.length > 0 && (
            <ul className="mt-4 space-y-2">
              {product.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-[#374151]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto pt-6">
            <div className="flex items-center gap-3">
              <a
                href={product.affiliateUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() => onAffiliateClick(product)}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#C2410C]"
              >
                <span>{storeInfo.ctaBn}</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                aria-label={isSaved ? 'পছন্দ থেকে সরান' : 'পছন্দ করুন'}
                onClick={() => onToggleSave(product.id)}
                className={`flex min-h-[46px] w-[46px] shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                  isSaved
                    ? 'border-[#EA580C] bg-[#EA580C]/5 text-[#EA580C]'
                    : 'border-gray-200 text-[#4B5563] hover:bg-gray-50 hover:text-[#111827]'
                }`}
              >
                <Bookmark className="h-5 w-5" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <p className="mt-3 text-xs text-[#6B7280]">
              এই লিংকে ক্লিক করলে আপনি সরাসরি {product.store}-এর অফিসিয়াল পেজে চলে যাবেন। মূল্যে কোনো অতিরিক্ত চার্জ যুক্ত হয় না।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
