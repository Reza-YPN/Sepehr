import React from 'react';
import {
  CarFront,
  Star,
  BookOpen,
  Shield,
  Home,
  Megaphone,
  LayoutGrid,
  Search,
  Wallet,
  RotateCw,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { useLiveSystemDateTime } from '../utils/dateTime';

interface PoliceManHomeProps {
  onOpenSepehr: () => void;
  onOpenLogin: () => void;
  onOpenOfficerPortal: () => void;
}

interface DummyServiceItem {
  id: string;
  label: string;
  bgClass: string;
  blobClass: string;
  renderIcon: () => React.ReactNode;
}

export const PoliceManHome: React.FC<PoliceManHomeProps> = ({
  onOpenSepehr,
  onOpenLogin,
  onOpenOfficerPortal,
}) => {
  const { date, timeShort } = useLiveSystemDateTime();
  // Exact 8 display-only icons matching the screenshot (Row 1 and Row 2 RTL)
  const dummyServices: DummyServiceItem[] = [
    {
      id: 'vehicles',
      label: 'وسایل نقلیه',
      bgClass: 'bg-gradient-to-br from-[#A855F7] to-[#8B5CF6]',
      blobClass: 'bg-purple-100',
      renderIcon: () => <CarFront className="h-6 w-6 text-white" strokeWidth={2.2} />,
    },
    {
      id: 'entezami',
      label: 'انتظامی',
      bgClass: 'bg-gradient-to-br from-[#FF9F1C] to-[#F97316]',
      blobClass: 'bg-orange-100',
      renderIcon: () => <Star className="h-6 w-6 fill-white text-white" />,
    },
    {
      id: 'theft',
      label: 'سرقت',
      bgClass: 'bg-gradient-to-br from-[#FB7185] to-[#EF4444]',
      blobClass: 'bg-rose-100',
      renderIcon: () => (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-white" aria-hidden="true">
          <path d="M12 3a7 7 0 0 0-7 7v2.5c0 3.87 3.13 7 7 7s7-3.13 7-7V10a7 7 0 0 0-7-7zm-4.5 7.5c.83 0 1.5.45 2 .98.5-.53 1.17-.98 2-.98h1c.83 0 1.5.45 2 .98.5-.53 1.17-.98 2-.98.55 0 1 .45 1 1v1c0 .83-.67 1.5-1.5 1.5h-1.2c-.64 0-1.2-.4-1.42-1h-2.76c-.22.6-.78 1-1.42 1H8c-.83 0-1.5-.67-1.5-1.5v-1c0-.55.45-1 1-1z" />
        </svg>
      ),
    },
    {
      id: 'exit_permit',
      label: 'خروج از کشور',
      bgClass: 'bg-gradient-to-br from-[#60A5FA] to-[#3B82F6]',
      blobClass: 'bg-blue-100',
      renderIcon: () => <BookOpen className="h-6 w-6 text-white" strokeWidth={2.2} />,
    },
    {
      id: 'military_service',
      label: 'وظیفه عمومی',
      bgClass: 'bg-gradient-to-br from-[#34D399] to-[#059669]',
      blobClass: 'bg-emerald-100',
      renderIcon: () => <Shield className="h-6 w-6 fill-white/25 text-white" strokeWidth={2.2} />,
    },
    {
      id: 'amaken',
      label: 'اماکن',
      bgClass: 'bg-gradient-to-br from-[#FACC15] to-[#EAB308]',
      blobClass: 'bg-amber-100',
      renderIcon: () => <Home className="h-6 w-6 fill-white text-white" />,
    },
    {
      id: 'report',
      label: 'اعلام گزارش',
      bgClass: 'bg-gradient-to-br from-[#38BDF8] to-[#06B6D4]',
      blobClass: 'bg-cyan-100',
      renderIcon: () => <Megaphone className="h-6 w-6 text-white" strokeWidth={2.2} />,
    },
    {
      id: 'other',
      label: 'سایر',
      bgClass: 'bg-gradient-to-br from-[#FDA4AF] to-[#FB7185]',
      blobClass: 'bg-pink-100',
      renderIcon: () => <LayoutGrid className="h-6 w-6 fill-white text-white" />,
    },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F7FA]">
      {/* Full-width Top Blue Gradient Header matching screenshot 2 */}
      <header className="relative overflow-hidden bg-gradient-to-l from-[#2A5EE3] via-[#346CEB] to-[#4178F6] px-4 pt-5 pb-12 text-white sm:px-8 sm:pt-6 sm:pb-14">
        {/* Subtle decorative background waves */}
        <div className="pointer-events-none absolute -top-12 -left-10 h-44 w-44 rounded-full border-[22px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-10 right-1/3 h-32 w-32 rounded-full border-[14px] border-white/5" />

        <div className="relative mx-auto mb-3.5 flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-blue-100">سامانه جامع خدمات پلیس من</span>
          <div className="flex items-center gap-2">
            <SystemDateTimeBadge variant="darkHeader" compact />
            <button
              type="button"
              onClick={onOpenOfficerPortal}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-white/25 bg-slate-900/45 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-slate-900/70 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>کارتابل مأمور</span>
            </button>
          </div>
        </div>

        <div className="relative mx-auto flex max-w-5xl items-center justify-between gap-2.5 sm:gap-3">
          {/* Right side (RTL): User avatar + Name + Phone */}
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenLogin}
              title="مشاهده صفحه ورود"
              className="group relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/75 bg-blue-900/40 shadow-sm transition hover:border-white"
            >
              <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
                <rect width="48" height="48" fill="#DBEAFE" />
                <circle cx="24" cy="18" r="8" fill="#1E3A8A" />
                <path d="M10 42c0-7.73 6.27-12 14-12s14 4.27 14 12" fill="#1E40AF" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/45 opacity-0 transition group-hover:opacity-100">
                <LogOut className="h-4 w-4 text-white" />
              </span>
            </button>
            <div className="min-w-0 text-right">
              <div className="truncate text-sm font-bold text-white sm:text-base">
                محمدرضا یزدان پناه نامقی
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="tabular-nums text-xs font-medium text-white/90">
                  ۰۹۹۳۴۸۳۰۳۱۷
                </span>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded px-1.5 py-0.5 text-[11px] text-white/75 transition hover:bg-white/15 hover:text-white"
                >
                  خروج
                </button>
              </div>
            </div>
          </div>

          {/* Left side (RTL): Search & Wallet icons (purely display-only) */}
          <div className="flex items-center gap-2.5" aria-hidden="true">
            <div className="flex h-10 w-10 cursor-default items-center justify-center rounded-full border border-white/25 bg-white/10 text-white/95">
              <Search className="h-4.5 w-4.5" />
            </div>
            <div className="flex h-10 w-10 cursor-default items-center justify-center rounded-full border border-white/25 bg-white/10 text-white/95">
              <Wallet className="h-4.5 w-4.5" />
            </div>
          </div>
        </div>
      </header>

      {/* Main White Rounded Sheet spanning full screen width */}
      <main className="-mt-7 flex-1 rounded-t-[28px] bg-white px-3.5 pt-7 pb-10 shadow-[0_-4px_20px_rgba(15,23,42,0.05)] sm:px-8 sm:pt-8">
        <div className="mx-auto max-w-5xl">
          {/* Services Grid */}
          <div className="grid grid-cols-3 gap-x-2.5 gap-y-6 min-[400px]:grid-cols-4 sm:grid-cols-5 sm:gap-x-3 sm:gap-y-7 lg:grid-cols-9">
            {dummyServices.map((item) => (
              <div
                key={item.id}
                className="flex cursor-default select-none flex-col items-center text-center"
              >
                <div className="relative flex h-14 w-14 items-center justify-center">
                  <span
                    className={`absolute -top-1 -right-1 h-12 w-12 -rotate-12 rounded-2xl ${item.blobClass}`}
                  />
                  <div
                    className={`relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm ${item.bgClass}`}
                  >
                    {item.renderIcon()}
                  </div>
                </div>
                <span className="mt-2.5 text-xs font-medium leading-tight text-slate-700">
                  {item.label}
                </span>
              </div>
            ))}

            {/* NEW ACTIVE SEPEHR ICON (ONLY clickable service!) */}
            <button
              type="button"
              onClick={onOpenSepehr}
              className="group flex flex-col items-center text-center focus:outline-none"
            >
              <div className="relative flex h-14 w-14 items-center justify-center transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                <span className="absolute -top-1 -right-1 h-12 w-12 -rotate-12 rounded-2xl bg-indigo-100 ring-1 ring-indigo-200" />
                <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-[#0046D5] shadow-md shadow-blue-600/25 ring-2 ring-blue-500/20">
                  <img
                    src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                    alt="لوگوی سامانه سپهر"
                    className="h-full w-full scale-[1.13] object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              <span className="mt-2.5 text-[11px] font-bold leading-tight text-blue-700 group-hover:text-blue-800 sm:text-xs">
                کلانتری مجازی (سپهر)
              </span>
            </button>
          </div>

          <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-800">
            برای ورود به سامانه خدمات کلانتری، روی آیکون <strong className="font-bold">کلانتری مجازی (سپهر)</strong> بزنید. (سایر دکمه‌های این صفحه فعلاً نمایشی هستند.)
          </div>

          {/* Display-only "خلافی" section matching screenshot 2 */}
          <section className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">خلافی</h2>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="tabular-nums">{date}-{timeShort}</span>
                <RotateCw className="h-3.5 w-3.5 text-blue-600" />
              </div>
            </div>

            <div className="mt-3 flex w-full max-w-md cursor-default items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3.5">
              <span className="text-xs font-bold text-slate-800">پژو سواری</span>

              {/* Display-only Iranian car plate 40 | 163 م 84 */}
              <div
                dir="ltr"
                className="flex h-8 items-stretch overflow-hidden rounded-md border border-slate-300 bg-white text-xs font-bold text-slate-900"
              >
                <div className="flex w-4 flex-col items-center justify-between bg-[#1D4ED8] py-0.5 text-[5px] text-white">
                  <div className="flex h-1.5 w-2.5 flex-col overflow-hidden">
                    <span className="h-1/3 bg-[#229954]" />
                    <span className="h-1/3 bg-white" />
                    <span className="h-1/3 bg-[#DC2626]" />
                  </div>
                  <span className="leading-none">IR</span>
                </div>
                <div className="tabular-nums flex items-center gap-1.5 px-2">
                  <span>۸۴</span>
                  <span>م</span>
                  <span>۱۶۳</span>
                </div>
                <div className="tabular-nums flex items-center border-l border-slate-300 px-2 text-slate-800">
                  ۴۰
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
