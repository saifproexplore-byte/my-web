import { Bookmark, ShieldCheck } from 'lucide-react';
import { StorePlatform } from '../types/product';

interface HeaderProps {
  selectedStore: 'ALL' | StorePlatform;
  onSelectStore: (store: 'ALL' | StorePlatform) => void;
  savedCount: number;
  onOpenSaved: () => void;
  showAdminButton: boolean;
  onOpenAdmin: () => void;
}

export function Header({
  selectedStore,
  onSelectStore,
  savedCount,
  onOpenSaved,
  showAdminButton,
  onOpenAdmin,
}: HeaderProps) {
  const handleNavClick = (store: 'ALL' | StorePlatform) => {
    onSelectStore(store);
    const catalog = document.getElementById('catalog');
    if (catalog) {
      catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-[#FFFFFF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('ALL')}
          className="whitespace-nowrap shrink-0 cursor-pointer text-xl font-bold tracking-tight text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/40"
        >
          GlobalPick
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden items-center gap-6 text-[15px] font-medium text-[#4B5563] md:flex lg:gap-8"
        >
          {(
            [
              { key: 'ALL', label: 'সকল পণ্য' },
              { key: 'Amazon', label: 'Amazon' },
              { key: 'eBay', label: 'eBay' },
              { key: 'AliExpress', label: 'AliExpress' },
            ] as const
          ).map((item) => {
            const active = selectedStore === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavClick(item.key)}
                className={`whitespace-nowrap shrink-0 cursor-pointer border-b-2 py-1 transition-colors duration-150 ${
                  active
                    ? 'border-[#EA580C] text-[#111827]'
                    : 'border-transparent text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action group (Admin completely hidden unless owner signed in) */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {showAdminButton && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-[#4B5563] transition-colors hover:bg-gray-100 hover:text-[#111827] md:inline-flex"
            >
              <ShieldCheck className="h-4 w-4 text-[#EA580C]" />
              <span>অ্যাডমিন প্যানেল</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSaved}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/50"
          >
            <Bookmark className="h-4 w-4" />
            <span>পছন্দসমূহ</span>
            <span className="tabular-nums text-gray-300">({savedCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
