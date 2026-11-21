import React, { useState } from 'react';
import { CheckCircle2, Compass, Lock, LocateFixed, MapPin, ShieldCheck } from 'lucide-react';
import {
  TEHRAN_STATIONS,
  TehranStation,
  detectStationByAddress,
} from '../data/stations';

interface StationMapSelectorProps {
  selectedStation: TehranStation;
  onSelect: (station: TehranStation) => void;
  title?: string;
  compactPreview?: boolean;
  /** Integrated address-first input (recommended so address & location come before jurisdiction resolution) */
  addressValue?: string;
  onAddressChange?: (val: string) => void;
  addressLabel?: string;
  addressPlaceholder?: string;
  addressRequired?: boolean;
  /** Optional custom label for the assigned unit (e.g., کلانتری حوزه استحفاظی vs دایره مددکاری حوزه استحفاظی) */
  assignedUnitLabel?: string;
  useSocialUnitName?: boolean;
}

export const StationMapSelector: React.FC<StationMapSelectorProps> = ({
  selectedStation,
  onSelect,
  title,
  compactPreview = false,
  addressValue,
  onAddressChange,
  addressLabel = 'نشانی دقیق محل و لوکیشن (خیابان، کوچه، پلاک یا نشانه نزدیک)',
  addressPlaceholder = 'مثلاً تهرانپارس، خیابان باقری، نبش کوچه ۱۶۴، پلاک ۱۲',
  addressRequired = true,
  assignedUnitLabel = 'کلانتری حوزه استحفاظی (تعیین خودکار سامانه)',
  useSocialUnitName = false,
}) => {
  const [autoDetectedHint, setAutoDetectedHint] = useState<string | null>(null);
  const [pinPos, setPinPos] = useState<{ x: number; y: number } | null>(null);
  const [gpsPinned, setGpsPinned] = useState(false);

  const handleAddressInput = (val: string) => {
    onAddressChange?.(val);
    const detected = detectStationByAddress(val);
    if (detected) {
      if (detected.id !== selectedStation.id) {
        onSelect(detected);
      }
      setAutoDetectedHint(`محدوده «${detected.zoneTitle}» از روی نشانی شما تشخیص داده شد.`);
    } else {
      setAutoDetectedHint(null);
    }
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(12, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    setPinPos({ x, y });
    setGpsPinned(true);
  };

  const handleQuickLocate = () => {
    setPinPos({ x: 50, y: 46 });
    setGpsPinned(true);
  };

  const assignedName = useSocialUnitName ? selectedStation.socialUnit : selectedStation.station;

  return (
    <div className="space-y-3.5">
      {title && (
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
          <Compass className="h-4 w-4 text-blue-600" />
          <span>{title}</span>
        </div>
      )}

      {/* STEP 1: Address & Location Input FIRST */}
      {onAddressChange && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{addressLabel}</label>
            <span
              className={`text-[10px] font-semibold ${
                addressRequired ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {addressRequired ? 'اجباری' : 'اختیاری'}
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={addressValue || ''}
              onChange={(e) => handleAddressInput(e.target.value)}
              placeholder={addressPlaceholder}
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleQuickLocate}
              className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition ${
                gpsPinned
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              <LocateFixed className="h-4 w-4" />
              <span>{gpsPinned ? 'لوکیشن ثبت شد' : 'ثبت لوکیشن من'}</span>
            </button>
          </div>
          {autoDetectedHint && (
            <p className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{autoDetectedHint}</span>
            </p>
          )}
        </div>
      )}

      {/* STEP 2: Geographic Area Selection ONLY (North / South / East / West / Center — NO station picking) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
          <span className="font-bold text-slate-800">
            محدوده جغرافیایی محل (شمال، جنوب، شرق، غرب یا مرکز تهران):
          </span>
          <span className="text-[10px] font-semibold text-slate-500">
            کلانتری حوزه استحفاظی بر اساس محدوده شما خودکار تعیین می‌شود
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {TEHRAN_STATIONS.map((zone) => {
            const active = zone.id === selectedStation.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  onSelect(zone);
                  setAutoDetectedHint(null);
                }}
                className={`group flex flex-col items-start justify-between rounded-xl border p-2.5 text-right transition ${
                  active
                    ? 'border-blue-600 bg-blue-50/90 ring-2 ring-blue-100'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                      active ? 'text-blue-900' : 'text-slate-900'
                    }`}
                  >
                    <MapPin
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{zone.zoneTitle}</span>
                  </span>
                  {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                </div>
                <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                  {zone.areaHint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 3: Auto-Assigned Read-Only Jurisdiction Box + Interactive Location Pin Map */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {/* Locked Jurisdiction Assignment Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                <Lock className="h-3 w-3 text-slate-400" />
                <span>{assignedUnitLabel}</span>
              </div>
              <div className="text-xs font-extrabold text-slate-900 sm:text-[13px]">
                {assignedName}
              </div>
            </div>
          </div>

          <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-800">
            حوزه استحفاظی {selectedStation.zoneTitle}
          </span>
        </div>

        {/* Interactive Map View for Confirming Location Pin */}
        <div
          onClick={handleMapClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleQuickLocate();
          }}
          title="برای تنظیم دقیق موقعیت مکانی خود روی نقشه کلیک کنید"
          className={`relative w-full cursor-crosshair overflow-hidden bg-slate-100 ${
            compactPreview ? 'h-36 sm:h-40' : 'h-44 sm:h-52'
          }`}
        >
          <img
            src={selectedStation.mapImage}
            alt={`نقشه حوزه استحفاظی ${selectedStation.zoneTitle}`}
            className="h-full w-full object-cover object-center"
          />

          {/* User Placed Location Pin */}
          {pinPos && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full transition-all duration-150"
              style={{ left: `${pinPos.x}%`, top: `${pinPos.y}%` }}
            >
              <div className="flex flex-col items-center">
                <span className="rounded-md bg-blue-700 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
                  موقعیت شما
                </span>
                <MapPin className="h-6 w-6 fill-blue-600 text-white drop-shadow" />
              </div>
            </div>
          )}

          {/* Top-Left Tap Hint */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 rounded-lg bg-slate-900/70 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
            {pinPos ? 'موقعیت مکانی روی نقشه ثبت شد' : 'برای ثبت نقطه دقیق، روی نقشه بزنید'}
          </div>

          {/* Bottom Jurisdiction Bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/85 via-slate-900/40 to-transparent p-2.5 text-white sm:p-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-extrabold">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>{assignedName}</span>
              </span>
              <span className="hidden rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold backdrop-blur-xs sm:inline-block">
                {selectedStation.areaHint}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
