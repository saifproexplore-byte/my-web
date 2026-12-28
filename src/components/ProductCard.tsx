import { ArrowUpRight, Bookmark, Star } from 'lucide-react';
import {
  AffiliateProduct,
  formatUsd,
  getDiscountPercent,
  STORE_META,
} from '../types/product';
import { ProductArtwork } from './ProductArtwork';

interface ProductCardProps {
  product: AffiliateProduct;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onViewDetails: (product: AffiliateProduct) => void;
  onAffiliateClick: (product: AffiliateProduct) => void;
}

export function ProductCard({
  product,
  isSaved,
  onToggleSave,
  onViewDetails,
  onAffiliateClick,
}: ProductCardProps) {
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const storeInfo = STORE_META[product.store];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-gray-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(17,24,39,0.14)]">
      {/* Studio Image Stage (4:3 uniform aspect ratio) */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onViewDetails(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onViewDetails(product);
          }
        }}
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#F3F4F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#EA580C]/50"
      >
        <ProductArtwork
          title={product.title}
          imageUrl={product.imageUrl}
          artworkKey={product.artworkKey}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          aria-label={isSaved ? 'পছন্দ থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(product.id);
          }}
          className={`absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 backdrop-blur-sm transition-colors ${
            isSaved
              ? 'text-[#EA580C]'
              : 'text-[#4B5563] hover:text-[#111827]'
          }`}
        >
          <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Uniform Body Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center gap-1.5 text-[13px] text-[#6B7280]">
          <span className={`font-semibold ${storeInfo.accentText}`}>
            {product.store}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.category}</span>
          {discount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-[#C2410C]">
                {discount}% ছাড়
              </span>
            </>
          )}
        </div>

        {/* Product Title */}
        <button
          type="button"
          onClick={() => onViewDetails(product)}
          className="mt-2 line-clamp-2 cursor-pointer text-left text-[17px] font-semibold leading-snug text-[#111827] transition-colors hover:text-[#EA580C]"
        >
          {product.title}
        </button>

        {/* Rating line */}
        <div className="mt-2 flex items-center gap-1.5 text-[13px] text-[#6B7280] tabular-nums">
          <Star className="h-3.5 w-3.5 text-[#D97706]" fill="currentColor" />
          <span className="font-medium text-[#374151]">
            {product.rating.toFixed(1)}
          </span>
          <span>({product.reviewCount.toLocaleString('en-US')})</span>
        </div>

        {/* Price + Action Row pinned to baseline */}
        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2 border-t border-gray-100 pt-4">
            <span className="tabular-nums text-xl font-bold text-[#111827]">
              {formatUsd(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="tabular-nums text-sm text-[#9CA3AF] line-through">
                {formatUsd(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="min-h-[40px] flex-1 cursor-pointer rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-[#374151] transition-colors hover:bg-gray-50 hover:text-[#111827] whitespace-nowrap"
            >
              বিস্তারিত
            </button>
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => onAffiliateClick(product)}
              className="inline-flex min-h-[40px] flex-[1.35] items-center justify-center gap-1 rounded-lg bg-[#111827] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#EA580C] whitespace-nowrap"
            >
              <span>{storeInfo.ctaBn}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
