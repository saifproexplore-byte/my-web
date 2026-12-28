import { useEffect, useState } from 'react';
import { StudioArtworkKey } from '../types/product';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ProductArtworkProps {
  title: string;
  imageUrl?: string;
  artworkKey?: StudioArtworkKey;
  className?: string;
}

function StudioVector({ artworkKey }: { artworkKey: StudioArtworkKey }) {
  switch (artworkKey) {
    case 'gan-charger':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gc-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F3F4F6" />
              <stop offset="100%" stopColor="#E5E7EB" />
            </linearGradient>
            <linearGradient id="gc-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#27272A" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#gc-bg)" />
          <ellipse cx="205" cy="236" rx="108" ry="18" fill="#0F172A" opacity="0.1" />
          <rect x="132" y="76" width="136" height="156" rx="22" fill="url(#gc-body)" />
          <rect x="138" y="82" width="124" height="144" rx="18" fill="none" stroke="#52525B" strokeWidth="1.5" opacity="0.5" />
          <rect x="150" y="96" width="100" height="34" rx="8" fill="#18181B" />
          <rect x="166" y="109" width="24" height="8" rx="4" fill="#EA580C" />
          <rect x="206" y="109" width="28" height="8" rx="4" fill="#3F3F46" />
          <rect x="172" y="148" width="56" height="10" rx="5" fill="#18181B" />
          <rect x="172" y="168" width="56" height="10" rx="5" fill="#18181B" />
          <rect x="178" y="188" width="44" height="12" rx="4" fill="#18181B" />
          <rect x="108" y="128" width="24" height="12" rx="3" fill="#9CA3AF" />
          <rect x="108" y="156" width="24" height="12" rx="3" fill="#9CA3AF" />
          <circle cx="242" cy="204" r="3.5" fill="#F97316" />
        </svg>
      );

    case 'desk-lamp':
      return (
        <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="dl-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5F5F4" />
              <stop offset="100%" stopColor="#E7E5E4" />
            </linearGradient>
            <radialGradient id="dl-glow" cx="55%" cy="38%" r="48%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="300" fill="url(#dl-bg)" />
          <ellipse cx="222" cy="146" rx="125" ry="96" fill="url(#dl-glow)" />
          <ellipse cx="195" cy="240" rx="88" ry="14" fill="#1C1917" opacity="0.1" />
          <rect x="128" y="226" width="128" height="16" rx="8" fill="#1F2937" />
          <path
            d="M158 226 L132 142 L206 78 L272 96"
            fill="none"
            stroke="#1F2937"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="132" cy="142" r="9" fill="#EA580C" />
          <circle cx="206" cy="78" r="7" fill="#4B5563" />
          <rect
            x="232"
            y="84"
            width="86"
            height="18"
            rx="9"
            transform="rotate(14 275 93)"
            fill="#111827"
          />
          <rect
            x="238"
            y="99"
            width="72"
            height="5"
            rx="2.5"
            transform="rotate(14 274 101)"
            fill="#FEF3C7"
          />
        </svg>
      );

    case 'bluetooth-speaker':
      return (
        <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="bs-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id="bs-cyl" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="45%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bs-bg)" />
          <ellipse cx="200" cy="238" rx="92" ry="18" fill="#0F172A" opacity="0.12" />
          <rect x="134" y="68" width="132" height="168" rx="28" fill="url(#bs-cyl)" />
          <ellipse cx="200" cy="78" rx="64" ry="14" fill="#475569" />
          <ellipse cx="200" cy="78" rx="44" ry="9" fill="#1E293B" />
          {[108, 124, 140, 156, 172, 188, 204].map((y) => (
            <line
              key={y}
              x1="152"
              y1={y}
              x2="248"
              y2={y}
              stroke="#64748B"
              strokeWidth="2"
              strokeDasharray="3 6"
              opacity="0.55"
            />
          ))}
          <rect x="184" y="216" width="32" height="6" rx="3" fill="#EA580C" />
        </svg>
      );

    case 'travel-tumbler':
      return (
        <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="tt-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F5F4" />
              <stop offset="100%" stopColor="#E5E7EB" />
            </linearGradient>
            <linearGradient id="tt-body" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="35%" stopColor="#3F3F46" />
              <stop offset="100%" stopColor="#18181B" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#tt-bg)" />
          <ellipse cx="200" cy="242" rx="68" ry="13" fill="#0F172A" opacity="0.12" />
          <path d="M158 92 L242 92 L232 232 Q200 242 168 232 Z" fill="url(#tt-body)" />
          <rect x="152" y="64" width="96" height="30" rx="8" fill="#D1D5DB" />
          <rect x="154" y="54" width="92" height="16" rx="6" fill="#1F2937" />
          <rect x="184" y="48" width="32" height="10" rx="4" fill="#EA580C" />
          <line x1="168" y1="196" x2="232" y2="196" stroke="#9CA3AF" strokeWidth="1.5" opacity="0.4" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 400 300" className="h-full w-full" aria-hidden="true">
          <rect width="400" height="300" fill="#F3F4F6" />
          <rect x="130" y="88" width="140" height="124" rx="18" fill="#E5E7EB" />
          <path
            d="M168 158 L190 132 L212 152 L226 138 L244 166 H156 Z"
            fill="#9CA3AF"
            opacity="0.7"
          />
          <circle cx="176" cy="120" r="10" fill="#9CA3AF" opacity="0.6" />
        </svg>
      );
  }
}

export function ProductArtwork({
  title,
  imageUrl,
  artworkKey = 'generic',
  className = '',
}: ProductArtworkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const resolvedUrl = resolveAssetUrl(imageUrl);

  if (resolvedUrl && !failed) {
    return (
      <img
        src={resolvedUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <StudioVector artworkKey={artworkKey} />
    </div>
  );
}
