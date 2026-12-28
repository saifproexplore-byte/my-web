import { ArrowUpRight, Bookmark, Trash2, X } from 'lucide-react';
import { AffiliateProduct, formatUsd, STORE_META } from '../types/product';
import { ProductArtwork } from './ProductArtwork';

interface SavedDrawerProps {
  open: boolean;
  products: AffiliateProduct[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onAffiliateClick: (product: AffiliateProduct) => void;
}

export function SavedDrawer({
  open,
  products,
  onClose,
  onRemove,
  onAffiliateClick,
}: SavedDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="পছন্দের তালিকা"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#EA580C]" />
            <h2 className="text-lg font-bold text-[#111827]">
              পছন্দের তালিকা ({products.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#4B5563] hover:bg-gray-100 hover:text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {products.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <Bookmark className="h-10 w-10 text-gray-300" />
              <p className="mt-4 text-base font-semibold text-[#111827]">
                এখনো কোনো পণ্য সংরক্ষণ করা হয়নি
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#6B7280]">
                আপনার পছন্দের পণ্যগুলোতে বুকমার্ক আইকনে ক্লিক করলে সেগুলো এখানে জমা থাকবে।
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {products.map((product) => {
                const storeInfo = STORE_META[product.store];
                return (
                  <li key={product.id} className="flex gap-4 py-4">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F3F4F6]">
                      <ProductArtwork
                        title={product.title}
                        imageUrl={product.imageUrl}
                        artworkKey={product.artworkKey}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-semibold ${storeInfo.accentText}`}>
                        {product.store}
                      </p>
                      <h3 className="line-clamp-2 text-sm font-semibold text-[#111827]">
                        {product.title}
                      </h3>
                      <p className="mt-1 tabular-nums text-sm font-bold text-[#111827]">
                        {formatUsd(product.price)}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <a
                          href={product.affiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          onClick={() => onAffiliateClick(product)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
                        >
                          <span>{storeInfo.ctaBn}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs text-[#6B7280] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>সরান</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
