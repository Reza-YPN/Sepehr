import React from 'react';
import { CategoryId } from '../types/sepehr';

interface CategoryLogoProps {
  categoryId: CategoryId;
  size?: 'md' | 'lg';
}

export const SepehrCategoryLogo: React.FC<CategoryLogoProps> = ({ categoryId, size = 'lg' }) => {
  const boxSize = size === 'lg' ? 'h-14 w-14' : 'h-10 w-10';
  const iconSize = size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  const configs: Record<
    CategoryId,
    { bg: string; blob: string; svg: React.ReactNode }
  > = {
    // 1. Minimal custom emblem for Theft (سرقت) — clean geometric masked silhouette + shield arc
    theft: {
      bg: 'bg-gradient-to-br from-[#F43F5E] to-[#E11D48]',
      blob: 'bg-rose-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <path
            d="M16 4.5C10.5 4.5 6 8.8 6 14.2v2.1c0 5.6 4.4 10.2 10 11.2 5.6-1 10-5.6 10-11.2v-2.1C26 8.8 21.5 4.5 16 4.5Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M9.5 13.5c1.8-.9 3.8-.9 5.5 0 .6.3 1.4.3 2 0 1.7-.9 3.7-.9 5.5 0 .7.35 1 .95.85 1.7-.3 1.3-1.45 2.15-2.85 2.15-1.3 0-2.3-.75-2.75-1.85-.35-.8-1.4-.8-1.75 0-.45 1.1-1.45 1.85-2.75 1.85-1.4 0-2.55-.85-2.85-2.15-.15-.75.15-1.35.85-1.7Z"
            fill="currentColor"
          />
        </svg>
      ),
    },
    // 2. Assault & Battery (درگیری و آسیب بدنی) — minimal medical/justice cross & shield
    assault: {
      bg: 'bg-gradient-to-br from-[#FB923C] to-[#EA580C]',
      blob: 'bg-orange-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <rect x="6" y="6" width="20" height="20" rx="6" stroke="currentColor" strokeWidth="2" />
          <path d="M16 10.5v11M10.5 16h11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      ),
    },
    // 3. Fraud & Financial (کلاهبرداری و مالی) — minimal card with warning slit
    fraud: {
      bg: 'bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9]',
      blob: 'bg-violet-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <rect x="4.5" y="7.5" width="23" height="17" rx="3.5" stroke="currentColor" strokeWidth="2" />
          <path d="M4.5 13h23" stroke="currentColor" strokeWidth="2" />
          <circle cx="21.5" cy="19.5" r="2" fill="currentColor" />
        </svg>
      ),
    },
    // 4. Harassment & Threats (تهدید و مزاحمت) — minimal alert speech bubble
    harassment: {
      bg: 'bg-gradient-to-br from-[#FBBF24] to-[#D97706]',
      blob: 'bg-amber-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <path
            d="M6.5 8.5A3.5 3.5 0 0 1 10 5h12a3.5 3.5 0 0 1 3.5 3.5v9A3.5 3.5 0 0 1 22 21h-7l-5.5 4.5V21A3.5 3.5 0 0 1 6.5 17.5v-9Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M16 9.5v4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="17" r="1.2" fill="currentColor" />
        </svg>
      ),
    },
    // 5. Property & Damage (خسارت و مسائل ملکی) — minimal architectural house outline
    property: {
      bg: 'bg-gradient-to-br from-[#38BDF8] to-[#0284C7]',
      blob: 'bg-sky-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <path
            d="M5.5 14.5 16 6l10.5 8.5v10a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2v-10Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M13 26.5v-7h6v7" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      ),
    },
    // 6. Family & Children (خانواده و کودکان) — minimal dual guardian arcs
    family: {
      bg: 'bg-gradient-to-br from-[#34D399] to-[#059669]',
      blob: 'bg-emerald-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <circle cx="12" cy="10.5" r="3" stroke="currentColor" strokeWidth="2" />
          <circle cx="21" cy="12" r="2.3" stroke="currentColor" strokeWidth="2" />
          <path
            d="M5.5 24c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M19 18.5c2.6.2 5.5 2 5.5 5.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    // 7. Non-crime Police Services (خدمات انتظامی) — official document with shield emblem
    services: {
      bg: 'bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8]',
      blob: 'bg-blue-100',
      svg: (
        <svg viewBox="0 0 32 32" className={`${iconSize} text-white`} fill="none" aria-hidden="true">
          <rect x="6.5" y="4.5" width="19" height="23" rx="3.5" stroke="currentColor" strokeWidth="2" />
          <path d="M11 10.5h10M11 15h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M16 19.5c2 0 3.5.9 3.5 2.2v1.3c0 1.4-1.4 2.5-3.5 3-2.1-.5-3.5-1.6-3.5-3v-1.3c0-1.3 1.5-2.2 3.5-2.2Z"
            fill="currentColor"
          />
        </svg>
      ),
    },
  };

  const cfg = configs[categoryId];

  return (
    <div className={`relative flex ${boxSize} items-center justify-center`}>
      <span
        className={`absolute -top-1 -right-1 ${boxSize} -rotate-12 rounded-2xl ${cfg.blob} transition-transform duration-150 group-hover:-rotate-6`}
      />
      <div
        className={`relative flex ${
          size === 'lg' ? 'h-12 w-12' : 'h-9 w-9'
        } items-center justify-center rounded-2xl shadow-sm ${cfg.bg}`}
      >
        {cfg.svg}
      </div>
    </div>
  );
};
