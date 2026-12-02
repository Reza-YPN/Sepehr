import React, { useEffect, useMemo, useState } from 'react';
import {
  CarFront,
  Bike,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  Lock,
} from 'lucide-react';
import { SmartVehicleLookupResult } from '../types/sepehr';
import {
  isPlateInputComplete,
  lookupVehicleByPlate,
  USER_REGISTERED_VEHICLES,
} from '../utils/smartSystems';
import {
  CAR_PLATE_LETTERS,
  toEnglishDigits,
  toPersianDigits,
  validatePersianDateInput,
} from '../utils/validators';

interface LicensePlateInputProps {
  mode: 'car' | 'moto' | 'any';
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  showRahvarPreview?: boolean;
  forOther?: boolean;
  onSmartLookup?: (result: SmartVehicleLookupResult | null) => void;
}

export const LicensePlateInput: React.FC<LicensePlateInputProps> = ({
  mode,
  value,
  onChange,
  showRahvarPreview = true,
  forOther = false,
  onSmartLookup,
}) => {
  const [vehicleCategory, setVehicleCategory] = useState<'car' | 'moto'>(
    mode === 'moto' ? 'moto' : (value.vehicleCategory as 'car' | 'moto') || 'car'
  );
  const [carKind, setCarKind] = useState<'national' | 'free_zone' | 'temporary'>(
    (value.carKind as 'national' | 'free_zone' | 'temporary') || 'national'
  );

  const activeCategory = mode === 'any' ? vehicleCategory : mode;

  // [API_INTEGRATION_POINT: RAHVAR_MY_VEHICLES]
  // در نسخه عملیاتی به جای USER_REGISTERED_VEHICLES، لیست پلاک‌های ثبت‌شده به نام کاربر
  // از طریق fetchMyRegisteredVehiclesApi() (GET /api/v1/rahvar/vehicles/me) دریافت می‌شود.
  const compatibleVehicles = useMemo(
    () =>
      USER_REGISTERED_VEHICLES.filter((v) =>
        mode === 'any' ? true : v.vehicleCategory === mode
      ),
    [mode]
  );

  // Sync category if value already holds a selected registered vehicle
  useEffect(() => {
    if (value.vehicleCategory === 'car' || value.vehicleCategory === 'moto') {
      setVehicleCategory(value.vehicleCategory);
    }
  }, [value.vehicleCategory]);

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

  const handleSelectRegisteredVehicle = (presetId: string) => {
    const found = USER_REGISTERED_VEHICLES.find((v) => v.id === presetId);
    if (!found) return;
    setVehicleCategory(found.vehicleCategory);
    if (found.vehicleCategory === 'car') {
      setCarKind('national');
    }
    onChange({ ...found.plateValue });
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

  const isValid = isPlateInputComplete(value, activeCategory, carKind);

  // [API_INTEGRATION_POINT: RAHVAR_PLATE_INQUIRY + SANHAB_INSURANCE_INQUIRY]
  // استعلام آنلاین مشخصات خودرو از پلیس راهور + وضعیت بیمه‌نامه شخص ثالث/بدنه از بیمه مرکزی (سنهاب).
  // برای اتصال واقعی، این بخش با useEffect و فراخوانی fetchVehicleAndInsuranceByPlateApi() جایگزین می‌شود.
  // مرجع: src/services/apiIntegrations.ts
  const smartResult = useMemo(() => {
    if (!isValid) return null;
    return lookupVehicleByPlate(value, activeCategory, forOther);
  }, [isValid, value, activeCategory, forOther]);

  const smartKey = smartResult ? `${smartResult.plateText}|${smartResult.vin}` : '';

  useEffect(() => {
    if (onSmartLookup) {
      onSmartLookup(smartResult);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [smartKey]);

  const selectedRegisteredVehicle = useMemo(() => {
    return compatibleVehicles.find((veh) =>
      veh.vehicleCategory === 'moto'
        ? value.motoTop === veh.plateValue.motoTop &&
          value.motoBottom === veh.plateValue.motoBottom
        : value.part1 === veh.plateValue.part1 &&
          value.letter === veh.plateValue.letter &&
          value.part2 === veh.plateValue.part2 &&
          value.iranCode === veh.plateValue.iranCode
    );
  }, [compatibleVehicles, value]);

  return (
    <div className="space-y-3">
      {/* ======================== SELF MODE: REGISTERED VEHICLES ONLY (NO MANUAL ENTRY) ======================== */}
      {!forOther ? (
        <div className="space-y-3">
          <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/75 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-extrabold text-blue-950">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>انتخاب پلاک از وسایل نقلیه ثبت‌شده به نام شما در سامانه راهور:</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-blue-800 ring-1 ring-blue-200">
                <Lock className="h-3 w-3 text-blue-600" />
                <span>استعلام خودکار راهور</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {compatibleVehicles.map((veh) => {
                const selected = selectedRegisteredVehicle?.id === veh.id;
                return (
                  <button
                    key={veh.id}
                    type="button"
                    onClick={() => handleSelectRegisteredVehicle(veh.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right text-xs font-bold transition ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                        : 'border-blue-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {veh.vehicleCategory === 'moto' ? (
                        <Bike className={`h-4 w-4 shrink-0 ${selected ? 'text-white' : 'text-blue-600'}`} />
                      ) : (
                        <CarFront className={`h-4 w-4 shrink-0 ${selected ? 'text-white' : 'text-blue-600'}`} />
                      )}
                      <span>{veh.label}</span>
                    </span>
                    {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />}
                  </button>
                );
              })}
            </div>

            <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-blue-900/90">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
              <span>
                در حالت ثبت برای خودتان، پلاک صرفاً از فهرست وسایل نقلیه ثبت‌شده به نام شما در سامانه راهور انتخاب می‌شود و ورود دستی پلاک غیرفعال است (ورود دستی پلاک تنها در حالت «ثبت برای فرد دیگر» مجاز است).
              </span>
            </p>
          </div>

          {/* Read-Only Plate Visual Graphic for Selected Registered Vehicle */}
          {selectedRegisteredVehicle && (
            selectedRegisteredVehicle.vehicleCategory === 'car' ? (
              <div
                dir="ltr"
                className="flex items-stretch overflow-hidden rounded-xl border-2 border-slate-800 bg-white shadow-2xs"
              >
                <div className="flex w-8 shrink-0 flex-col items-center justify-between bg-[#1D4ED8] py-1.5 text-white sm:w-9">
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
                <div className="tabular-nums flex flex-1 items-center justify-center gap-2 px-2 py-2.5 text-base font-extrabold text-slate-900 sm:gap-3 sm:px-3 sm:text-lg">
                  <span>{toPersianDigits(selectedRegisteredVehicle.plateValue.part1)}</span>
                  <span className="text-blue-900">{selectedRegisteredVehicle.plateValue.letter}</span>
                  <span>{toPersianDigits(selectedRegisteredVehicle.plateValue.part2)}</span>
                </div>
                <div className="flex w-14 shrink-0 flex-col items-center justify-center border-l-2 border-slate-800 bg-slate-50 px-1 py-1 sm:w-16 sm:px-1.5">
                  <span className="text-[10px] font-bold text-slate-700">ایران</span>
                  <span className="tabular-nums text-sm font-extrabold text-slate-900 sm:text-base">
                    {toPersianDigits(selectedRegisteredVehicle.plateValue.iranCode)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-[220px]">
                <div
                  dir="ltr"
                  className="flex overflow-hidden rounded-xl border-2 border-slate-800 bg-white shadow-2xs"
                >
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
                  <div className="tabular-nums flex flex-1 flex-col items-center justify-center gap-1 px-3 py-2 text-base font-extrabold tracking-widest text-slate-900">
                    <span>{toPersianDigits(selectedRegisteredVehicle.plateValue.motoTop)}</span>
                    <div className="h-px w-full bg-slate-200" />
                    <span>{toPersianDigits(selectedRegisteredVehicle.plateValue.motoBottom)}</span>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      ) : (
        /* ======================== FOR OTHER PERSON MODE: MANUAL PLATE ENTRY ALLOWED ======================== */
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-medium text-amber-950">
            چون ثبت برای فرد دیگری انجام می‌شود، می‌توانید شماره پلاک خودرو یا موتورسیکلت ایشان را به‌صورت دستی وارد کنید تا مشخصات و بیمه‌نامه از راهور استعلام شود.
          </div>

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
                    onClick={() =>
                      handleCarKindChange(item.id as 'national' | 'free_zone' | 'temporary')
                    }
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
                  <div className="flex w-8 shrink-0 flex-col items-center justify-between bg-[#1D4ED8] py-1.5 text-white sm:w-9">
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
                  <div className="flex min-w-0 flex-1 items-center justify-center gap-1 px-1.5 py-2 sm:gap-1.5 sm:px-2 sm:py-2.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      placeholder="۱۲"
                      value={toPersianDigits(value.part1 || '')}
                      onChange={(e) => setPart('part1', e.target.value, 2)}
                      aria-label="دو رقم اول پلاک خودرو"
                      className="tabular-nums h-10 w-10 rounded-lg border border-slate-300 bg-slate-50 text-center text-sm font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none sm:w-12 sm:text-base"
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
                      className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-1.5 text-center text-sm font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none sm:px-2 sm:text-base"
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
                      className="tabular-nums h-10 w-14 rounded-lg border border-slate-300 bg-slate-50 text-center text-sm font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none sm:w-16 sm:text-base"
                    />
                  </div>

                  {/* Iran province 2-digit box */}
                  <div className="flex w-14 shrink-0 flex-col items-center justify-center border-l-2 border-slate-800 bg-slate-50 px-1 py-1 sm:w-16 sm:px-1.5">
                    <span className="text-[10px] font-bold text-slate-700">ایران</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      placeholder="۱۱"
                      value={toPersianDigits(value.iranCode || '')}
                      onChange={(e) => setPart('iranCode', e.target.value, 2)}
                      aria-label="کد استان پلاک خودرو"
                      className="tabular-nums mt-0.5 h-7 w-10 rounded border border-slate-300 bg-white text-center text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none sm:w-11"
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
                <span className="font-medium text-slate-700">
                  قالب اختصاصی پلاک موتورسیکلت (۳ رقم بالا + ۵ رقم پایین)
                </span>
              </div>
              <div className="mx-auto max-w-[240px]">
                <div
                  dir="ltr"
                  className="flex overflow-hidden rounded-xl border-2 border-slate-800 bg-white shadow-sm"
                >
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
        </div>
      )}

      {/* Smart Auto-Lookup from Rahvar + Central Insurance (Sanhab) */}
      {showRahvarPreview && smartResult && (
        <div className="space-y-2.5">
          {/* Rahvar Vehicle Details */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-3 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>مشخصات خودرو و مالکیت به صورت خودکار از راهور دریافت شد</span>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-x-3 gap-y-1.5 text-[11px] text-emerald-900 sm:grid-cols-2">
              <div>
                <span className="text-emerald-700">نوع و مدل: </span>
                <span className="font-bold">{smartResult.brandModel}</span>
              </div>
              <div>
                <span className="text-emerald-700">رنگ و سال ساخت: </span>
                <span className="font-bold">
                  {smartResult.color} · {smartResult.year}
                </span>
              </div>
              <div>
                <span className="text-emerald-700">شماره شاسی (VIN): </span>
                <span className="tabular-nums font-bold">{smartResult.vin}</span>
              </div>
              <div>
                <span className="text-emerald-700">شماره موتور: </span>
                <span className="tabular-nums font-bold">{smartResult.engineNo}</span>
              </div>
              <div className="flex items-center gap-1 sm:col-span-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="font-semibold">
                  مالک ثبت‌شده در راهور: {smartResult.ownerName}
                  {smartResult.ownerMatch ? ' (تطبیق با هویت شما)' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Automatic Central Insurance Inquiry */}
          {smartResult.insurance.hasInsurance ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3 text-xs text-blue-950">
              <div className="flex items-center gap-2 font-bold text-blue-800">
                <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
                <span>بیمه‌نامه به صورت خودکار از سامانه بیمه مرکزی دریافت شد</span>
              </div>
              <div className="mt-1.5 grid grid-cols-1 gap-1 text-[11px] text-blue-900 sm:grid-cols-2">
                <div>
                  شرکت بیمه: <strong>{smartResult.insurance.companyName}</strong>
                </div>
                <div>
                  شماره بیمه‌نامه:{' '}
                  <strong className="tabular-nums">{smartResult.insurance.policyNumber}</strong>
                </div>
                <div>
                  تاریخ اعتبار:{' '}
                  <strong className="tabular-nums">{smartResult.insurance.expiryDate}</strong>
                </div>
                <div>
                  پوشش: <strong>{smartResult.insurance.coverageType}</strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600" />
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold text-rose-800">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>فاقد بیمه‌نامه معتبر / منقضی‌شده</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-rose-900">
                    {smartResult.insurance.alertMessage}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-rose-200 bg-white p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-extrabold text-slate-900">
                    تاریخ انقضای بیمه‌نامه قبلی
                  </label>
                  <span className="text-[10px] font-bold text-rose-600">اجباری</span>
                </div>
                <input
                  type="text"
                  value={toPersianDigits(value.prevInsuranceExpiry || '')}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      prevInsuranceExpiry: toEnglishDigits(e.target.value),
                    })
                  }
                  placeholder="مثلاً ۱۴۰۴/۱۱/۲۰"
                  className="tabular-nums h-9 w-full rounded-lg border border-rose-300 bg-white px-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                {value.prevInsuranceExpiry?.trim() ? (
                  !validatePersianDateInput(value.prevInsuranceExpiry).valid ? (
                    <p className="text-[10px] font-semibold text-rose-600">
                      {validatePersianDateInput(value.prevInsuranceExpiry).message}
                    </p>
                  ) : (
                    <p className="text-[10px] font-semibold text-emerald-700">
                      تاریخ انقضای بیمه‌نامه قبلی ثبت شد.
                    </p>
                  )
                ) : (
                  <p className="text-[10px] text-slate-500">
                    با توجه به منقضی یا نامعتبر بودن بیمه در استعلام سامانه سنهاب، لطفاً تاریخ دقیق انقضای بیمه‌نامه قبلی را به صورت شمسی وارد کنید.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
