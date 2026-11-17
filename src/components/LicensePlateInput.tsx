import React, { useState } from 'react';
import { CarFront, Bike, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CAR_PLATE_LETTERS, toEnglishDigits, toPersianDigits } from '../utils/validators';

interface LicensePlateInputProps {
  mode: 'car' | 'moto' | 'any';
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  showRahvarPreview?: boolean;
}

export const LicensePlateInput: React.FC<LicensePlateInputProps> = ({
  mode,
  value,
  onChange,
  showRahvarPreview = false,
}) => {
  const [vehicleCategory, setVehicleCategory] = useState<'car' | 'moto'>(
    mode === 'moto' ? 'moto' : (value.vehicleCategory as 'car' | 'moto') || 'car'
  );
  const [carKind, setCarKind] = useState<'national' | 'free_zone' | 'temporary'>(
    (value.carKind as 'national' | 'free_zone' | 'temporary') || 'national'
  );

  const activeCategory = mode === 'any' ? vehicleCategory : mode;

  const handleCategorySwitch = (cat: 'car' | 'moto') => {
    setVehicleCategory(cat);
    onChange({
      ...value,
      vehicleCategory: cat,
    });
  };

  const handleCarKindChange = (kind: 'national' | 'free_zone' | 'temporary') => {
    setCarKind(kind);
    onChange({
      ...value,
      carKind: kind,
    });
  };

  const setPart = (key: string, raw: string, maxLen: number) => {
    const clean = toEnglishDigits(raw).replace(/\D/g, '').slice(0, maxLen);
    onChange({
      ...value,
      vehicleCategory: activeCategory,
      carKind,
      [key]: clean,
    });
  };

  const isCarValid =
    activeCategory === 'car' &&
    (carKind === 'national'
      ? (value.part1?.length || 0) === 2 &&
        Boolean(value.letter) &&
        (value.part2?.length || 0) === 3 &&
        (value.iranCode?.length || 0) === 2
      : (value.freeZoneText?.trim().length || 0) >= 4);

  const isMotoValid =
    activeCategory === 'moto' &&
    (value.motoTop?.length || 0) === 3 &&
    (value.motoBottom?.length || 0) === 5;

  const isValid = isCarValid || isMotoValid;

  return (
    <div className="space-y-3">
      {mode === 'any' && (
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => handleCategorySwitch('car')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activeCategory === 'car'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CarFront className="h-4 w-4" />
            <span>پلاک خودرو (ماشین)</span>
          </button>
          <button
            type="button"
            onClick={() => handleCategorySwitch('moto')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activeCategory === 'moto'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bike className="h-4 w-4" />
            <span>پلاک موتورسیکلت</span>
          </button>
        </div>
      )}

      {activeCategory === 'car' ? (
        <div className="space-y-2.5">
          {/* Car plate type selector */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'national', label: 'پلاک ملی خودرو' },
              { id: 'free_zone', label: 'منطقه آزاد' },
              { id: 'temporary', label: 'گذر موقت' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleCarKindChange(item.id as 'national' | 'free_zone' | 'temporary')}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  carKind === item.id
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {carKind === 'national' ? (
            <div
              dir="ltr"
              className="flex items-stretch overflow-hidden rounded-xl border-2 border-slate-800 bg-white shadow-sm"
            >
              {/* I.R. IRAN blue strip */}
              <div className="flex w-9 shrink-0 flex-col items-center justify-between bg-[#1D4ED8] py-1.5 text-white">
                <div className="flex h-3.5 w-5 flex-col overflow-hidden rounded-[2px] border border-white/40">
                  <span className="h-1/3 bg-[#229954]" />
                  <span className="h-1/3 bg-white" />
                  <span className="h-1/3 bg-[#DC2626]" />
                </div>
                <div className="text-center text-[7px] font-bold leading-tight tracking-tighter">
                  I.R.
                  <br />
                  IRAN
                </div>
              </div>

              {/* 2 digits + letter + 3 digits */}
              <div className="flex flex-1 items-center justify-center gap-1.5 px-2 py-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="۱۲"
                  value={toPersianDigits(value.part1 || '')}
                  onChange={(e) => setPart('part1', e.target.value, 2)}
                  aria-label="دو رقم اول پلاک خودرو"
                  className="tabular-nums h-10 w-12 rounded-lg border border-slate-300 bg-slate-50 text-center text-base font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
                <select
                  value={value.letter || 'ب'}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      vehicleCategory: 'car',
                      carKind: 'national',
                      letter: e.target.value,
                    })
                  }
                  aria-label="حرف پلاک خودرو"
                  className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-2 text-center text-base font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  {CAR_PLATE_LETTERS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="۳۴۵"
                  value={toPersianDigits(value.part2 || '')}
                  onChange={(e) => setPart('part2', e.target.value, 3)}
                  aria-label="سه رقم میانی پلاک خودرو"
                  className="tabular-nums h-10 w-16 rounded-lg border border-slate-300 bg-slate-50 text-center text-base font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Iran province 2-digit box */}
              <div className="flex w-16 shrink-0 flex-col items-center justify-center border-l-2 border-slate-800 bg-slate-50 px-1.5 py-1">
                <span className="text-[10px] font-bold text-slate-700">ایران</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="۱۱"
                  value={toPersianDigits(value.iranCode || '')}
                  onChange={(e) => setPart('iranCode', e.target.value, 2)}
                  aria-label="کد استان پلاک خودرو"
                  className="tabular-nums mt-0.5 h-7 w-11 rounded border border-slate-300 bg-white text-center text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <input
              type="text"
              value={value.freeZoneText || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  vehicleCategory: 'car',
                  carKind,
                  freeZoneText: e.target.value,
                })
              }
              placeholder={
                carKind === 'free_zone'
                  ? 'مثلاً منطقه آزاد انزلی — ۱۲۳۴۵ / کد ۲۲'
                  : 'شماره پلاک گذر موقت و تاریخ اعتبار را بنویسید'
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          )}
        </div>
      ) : (
        /* DISTINCT TWO-ROW IRANIAN MOTORCYCLE PLATE */
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-medium text-slate-700">قالب اختصاصی پلاک موتورسیکلت (۳ رقم بالا + ۵ رقم پایین)</span>
          </div>
          <div className="mx-auto max-w-[240px]">
            <div
              dir="ltr"
              className="flex overflow-hidden rounded-xl border-2 border-slate-800 bg-white shadow-sm"
            >
              {/* Blue IRAN strip on the left */}
              <div className="flex w-9 shrink-0 flex-col items-center justify-between bg-[#1D4ED8] py-2 text-white">
                <div className="flex h-3.5 w-5 flex-col overflow-hidden rounded-[2px] border border-white/40">
                  <span className="h-1/3 bg-[#229954]" />
                  <span className="h-1/3 bg-white" />
                  <span className="h-1/3 bg-[#DC2626]" />
                </div>
                <div className="text-center text-[7px] font-bold leading-tight">
                  I.R.
                  <br />
                  IRAN
                </div>
              </div>

              {/* 2 stacked rows: 3 digits top, 5 digits bottom */}
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 py-2.5">
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-500">ردیف بالا</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    placeholder="۱۲۳"
                    value={toPersianDigits(value.motoTop || '')}
                    onChange={(e) => setPart('motoTop', e.target.value, 3)}
                    aria-label="سه رقم بالای پلاک موتورسیکلت"
                    className="tabular-nums h-9 w-24 rounded-lg border border-slate-300 bg-slate-50 text-center text-base font-extrabold tracking-widest text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="h-px w-full bg-slate-200" />
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-500">ردیف پایین</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="۴۵۶۷۸"
                    value={toPersianDigits(value.motoBottom || '')}
                    onChange={(e) => setPart('motoBottom', e.target.value, 5)}
                    aria-label="پنج رقم پایین پلاک موتورسیکلت"
                    className="tabular-nums h-9 w-28 rounded-lg border border-slate-300 bg-slate-50 text-center text-base font-extrabold tracking-widest text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Simulated Rahvar Auto-Lookup when plate is complete */}
      {showRahvarPreview && isValid && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
          <div className="flex items-center gap-2 font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>مشخصات به صورت خودکار از پلیس راهور دریافت شد</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-emerald-900">
            <div>
              <span className="text-emerald-700">نوع و مدل: </span>
              <span className="font-semibold">
                {activeCategory === 'moto' ? 'موتورسیکلت هوندا ۱۲۵ سی‌سی' : 'پژو ۲۰۶ تیپ ۵'}
              </span>
            </div>
            <div>
              <span className="text-emerald-700">رنگ و سال: </span>
              <span className="font-semibold">
                {activeCategory === 'moto' ? 'مشکی · ۱۴۰۱' : 'سفید · ۱۴۰۰'}
              </span>
            </div>
            <div>
              <span className="text-emerald-700">شماره شاسی (VIN): </span>
              <span className="tabular-nums font-semibold">IRNA92•••8412</span>
            </div>
            <div className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span className="font-semibold">مالک پلاک با هویت شما تطبیق دارد</span>
            </div>
          </div>
          <p className="mt-2 border-t border-emerald-200/80 pt-1.5 text-[11px] text-emerald-800">
            نیازی به بارگذاری کارت خودرو یا قولنامه نیست؛ مالکیت بر اساس ثبت رسمی راهور لحاظ می‌شود.
          </p>
        </div>
      )}
    </div>
  );
};
