import React, { useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { toPersianDigits } from '../utils/validators';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';

interface PoliceManLoginProps {
  onLogin: (payload?: { nationalId: string; mobile: string }) => void;
  onCancel?: () => void;
}

export const PoliceManLogin: React.FC<PoliceManLoginProps> = ({ onLogin, onCancel }) => {
  const [mobile, setMobile] = useState('۰۹۹۳۴۸۳۰۳۱۷');
  const [nationalId, setNationalId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin({ nationalId, mobile });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA]">
      {/* Blue gradient top header matching screenshot 1 */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#2E64E5] to-[#4178F6] px-4 pt-5 pb-28 text-white sm:px-6 sm:pt-6">
        {/* Subtle decorative circles matching screenshot */}
        <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full border-[18px] border-white/10" />
        <div className="pointer-events-none absolute top-4 left-4 h-16 w-16 rounded-full border-[6px] border-white/10" />

        <div className="mx-auto mb-2 flex max-w-5xl items-center justify-between gap-2">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              <ArrowRight className="h-4 w-4" />
              <span className="hidden sm:inline">بازگشت به صفحه اصلی</span>
              <span className="sm:hidden">بازگشت</span>
            </button>
          ) : (
            <span />
          )}

          <SystemDateTimeBadge variant="darkHeader" compact />
        </div>

        <div className="flex flex-col items-center justify-center pt-2">
          {/* Police-e Man white circular mark */}
          <div className="flex h-14 w-14 items-center justify-center">
            <svg viewBox="0 0 64 64" className="h-14 w-14 fill-white" aria-hidden="true">
              <path d="M32 8C19.85 8 10 17.85 10 30c0 9.4 5.9 17.42 14.2 20.58-.48-2.08.35-4.38 2.24-5.58C29.4 43.12 31.3 41.2 32 39c-5.52 0-10-4.48-10-10s4.48-10 10-10 10 4.48 10 10c0 5.52-4.48 10-10 10v13c12.15 0 22-9.85 22-22S44.15 8 32 8z" />
            </svg>
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-white">پلیس من</h1>
        </div>
      </div>

      {/* Overlapping Login Card */}
      <div className="mx-auto -mt-20 w-full max-w-md px-4 pb-8 sm:px-5">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white px-4 py-6 shadow-[0_10px_30px_rgba(15,23,42,0.08)] sm:px-6 sm:py-7"
        >
          <h2 className="text-center text-xl font-bold text-slate-900">ورود</h2>
          <p className="mt-2 text-center text-xs leading-relaxed text-slate-500">
            برای ورود شماره همراه و کد ملی خود را وارد نمایید.
          </p>

          <div className="mt-6 space-y-4">
            <div className="relative">
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(toPersianDigits(e.target.value))}
                placeholder="شماره همراه"
                className="tabular-nums h-13 w-full rounded-xl border border-slate-200 bg-white px-4 text-right text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2463EB] focus:outline-none"
              />
            </div>

            <div className="relative">
              <label className="absolute -top-2.5 right-3 bg-white px-1.5 text-[11px] font-medium text-slate-500">
                کد ملی
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={nationalId}
                onChange={(e) => setNationalId(toPersianDigits(e.target.value))}
                placeholder="کد ملی ۱۰ رقمی"
                className="tabular-nums h-13 w-full rounded-xl border-[1.5px] border-[#1E40AF] bg-white px-4 text-right text-sm text-slate-900 placeholder:text-slate-300 focus:outline-none"
              />
            </div>

            <div className="flex items-start gap-2 pt-1 text-xs text-slate-600">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <AlertCircle className="h-3.5 w-3.5" />
              </span>
              <div className="space-y-1 leading-relaxed">
                <p>شماره همراه وارد شده باید متعلق به همان کد ملی باشد.</p>
                <p className="tabular-nums text-[11px] text-slate-500">
                  جهت ورود خودکار به کارتابل افسر ارجاع کلانتری می‌توانید از کد ملی آزمایشی{' '}
                  <button
                    type="button"
                    onClick={() => setNationalId('۰۰۱۱۲۲۳۳۴۴')}
                    className="font-bold text-blue-700 underline"
                  >
                    ۰۰۱۱۲۲۳۳۴۴
                  </button>{' '}
                  استفاده کنید.
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-[#1D5BF0] text-sm font-bold text-white shadow-sm transition hover:bg-[#174CD0] active:scale-[0.99]"
            >
              ادامه
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          شرایط <span className="font-medium text-[#1D5BF0]">حریم خصوصی و قوانین</span> پلیس من
        </p>
      </div>
    </div>
  );
};
