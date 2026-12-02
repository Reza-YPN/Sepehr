import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowRight, Download, Loader2, Printer, X, ShieldCheck } from 'lucide-react';
import { SepehrTrackedCase } from '../types/sepehr';
import { getCaseByCode } from '../data/sepehrCatalog';
import { getOfficialReferralDestination } from '../utils/smartSystems';
import { toPersianDigits } from '../utils/validators';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { useLiveSystemDateTime } from '../utils/dateTime';
import { exportElementToPdf, loadImageAsDataUrl, printSinglePageA4 } from '../utils/pdfExport';
import { CaseBarcode } from './CaseBarcode';

interface CasePrintSheetProps {
  trackedCase: SepehrTrackedCase;
  onClose: () => void;
}

function buildCaseSignatureId(trackingCode: string, station: string): string {
  const raw = `${trackingCode}-${station}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  return `DSIG-SPR-${hash.toString(16).toUpperCase().padStart(8, '0')}`;
}

export const CasePrintSheet: React.FC<CasePrintSheetProps> = ({ trackedCase, onClose }) => {
  const { date: sysDate, timeShort: sysTime } = useLiveSystemDateTime();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [logoDataUrl, setLogoDataUrl] = useState<string>('/assets/aistudio/image_7c50f73a.png');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState('');
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const caseDef = trackedCase.caseTypeCode ? getCaseByCode(trackedCase.caseTypeCode) : undefined;
  const referralDestination =
    trackedCase.targetReferralUnit ||
    getOfficialReferralDestination(caseDef, trackedCase.certificates || []);

  const citizenName = trackedCase.beneficiary?.fullName || 'محمدرضا یزدان پناه نامقی';
  const fatherName = trackedCase.submitter?.fatherName || 'حسین';
  const nationalId = toPersianDigits(trackedCase.beneficiary?.nationalId || '0081234567');

  const isClosed = trackedCase.status === 'closed';
  const isWithdrawn = trackedCase.status === 'withdrawn';
  const isPreliminaryPending = trackedCase.preliminaryStatus === 'pending_station';
  const hasCerts = Boolean(trackedCase.certificates && trackedCase.certificates.length > 0);
  const letterFromLabel = isClosed
    ? `${citizenName} (کد ملی: ${nationalId})`
    : trackedCase.station;
  const letterToLabel = isClosed
    ? `رئیس محترم ${trackedCase.station}`
    : referralDestination;
  const caseSigId = useMemo(
    () => buildCaseSignatureId(trackedCase.trackingCode, trackedCase.station),
    [trackedCase.trackingCode, trackedCase.station]
  );

  // Compact flattened rows for crisp single-page A4 presentation
  const flattenedDetails = useMemo(() => {
    const rows: Array<{ label: string; value: string }> = [];
    for (const sec of trackedCase.filledDetails || []) {
      if (hasCerts && sec.section.includes('گواهی‌ها')) continue;
      for (const item of sec.items) {
        rows.push({ label: item.label, value: item.value });
      }
    }
    return rows;
  }, [trackedCase.filledDetails, hasCerts]);

  const qrPayload = [
    `FARAJA-SEPEHR:${trackedCase.trackingCode}`,
    `FROM:${letterFromLabel}`,
    `TO:${letterToLabel}`,
    `TYPE:${trackedCase.caseTypeCode || 'MANUAL'}`,
    trackedCase.beneficiary?.nationalId ? `NID:${trackedCase.beneficiary.nationalId}` : '',
    `STATUS:${trackedCase.status}`,
    `SIG:${caseSigId}`,
  ]
    .filter(Boolean)
    .join('|');

  useEffect(() => {
    let active = true;
    loadImageAsDataUrl(`${window.location.origin}/assets/aistudio/image_7c50f73a.png`).then(
      (dataUrl) => {
        if (active && dataUrl) setLogoDataUrl(dataUrl);
      }
    );

    QRCode.toDataURL(qrPayload, {
      width: 140,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handlePrint = () => {
    printSinglePageA4(sheetRef.current);
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || isExportingPdf) return;
    setExportError('');
    setIsExportingPdf(true);
    try {
      const safeCode = trackedCase.trackingCode.replace(/[^\w\d\u06F0-\u06F9-]/g, '');
      await exportElementToPdf(sheetRef.current, `Nameh-Sepehr-${safeCode || 'Case'}.pdf`);
    } catch {
      setExportError('خطا در تولید PDF رخ داد؛ از دکمه چاپ برای ذخیره PDF استفاده کنید.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="sepehr-print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-2 backdrop-blur-xs sm:p-4">
      <div className="sepehr-print-modal-panel flex max-h-[95vh] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl bg-slate-100 shadow-2xl">
        {/* Top Modal Controls */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 text-sm font-extrabold text-slate-900">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <ArrowRight className="h-4 w-4" />
              <span>بازگشت</span>
            </button>
            <ShieldCheck className="h-4.5 w-4.5 text-blue-700 shrink-0" />
            <span className="truncate text-xs sm:text-sm">نامه رسمی و خلاصه پرونده کلانتری (قالب A4)</span>
            <SystemDateTimeBadge variant="lightBar" compact className="hidden md:inline-flex" />
          </div>

          <div className="flex w-full items-center justify-end gap-1.5 sm:w-auto sm:gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap sm:flex-none sm:px-3.5"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {isExportingPdf ? 'در حال ساخت PDF...' : 'دانلود PDF (یک صفحه A4)'}
              </span>
              <span className="sm:hidden">
                {isExportingPdf ? 'در حال ساخت...' : 'دانلود PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1649C7] whitespace-nowrap shrink-0 sm:px-3.5"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>چاپ</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 shrink-0"
              aria-label="بستن"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {exportError && (
          <div className="no-print border-b border-rose-200 bg-rose-50 px-5 py-2 text-xs font-bold text-rose-700">
            {exportError}
          </div>
        )}

        {/* A4 Paper Preview Desk */}
        <div className="sepehr-print-scroll overflow-auto bg-slate-200/75 p-3 sm:p-5">
          {/* Official Single-Page A4 Faraja Letterhead */}
          <div
            ref={sheetRef}
            id="sepehr-print-sheet"
            className="sepehr-a4-sheet border-2 border-slate-900 bg-white p-[3px] shadow-md"
          >
            <div className="flex min-h-[1086px] flex-col justify-between border border-slate-400 px-6 py-4">
              <div>
                {/* Official 3-Column Faraja Header */}
                <header className="grid grid-cols-12 items-start gap-2 border-b-2 border-slate-900 pb-3">
                  {/* Right Column: Official Hierarchy */}
                  <div className="col-span-4 pt-1 text-right leading-relaxed">
                    <div className="text-[10px] font-bold text-slate-700">جمهوری اسلامی ایران</div>
                    <div className="text-[11px] font-extrabold text-slate-950">
                      فرماندهی انتظامی جمهوری اسلامی ایران (فراجا)
                    </div>
                    <div className="text-[9.5px] font-semibold text-slate-600">
                      پلیس پیشگیری — کلانتری مجازی (سپهر)
                    </div>
                    <div className="mt-0.5 text-[10px] font-extrabold text-[#1E3A8A]">
                      {trackedCase.station}
                    </div>
                  </div>

                  {/* Center Column: بسمه تعالی + Official Faraja Emblem */}
                  <div className="col-span-4 flex flex-col items-center text-center">
                    <div className="text-[12.5px] font-extrabold tracking-wide text-slate-950">
                      بسمه تعالی
                    </div>
                    <img
                      src={logoDataUrl}
                      alt="لوگوی فرماندهی انتظامی جمهوری اسلامی ایران (فراجا)"
                      referrerPolicy="no-referrer"
                      className="my-1 h-[64px] w-auto object-contain"
                    />
                    <div className="border-t border-slate-300 px-3 pt-1 text-[10.5px] font-extrabold text-slate-900">
                      نامه رسمی و خلاصه پرونده کلانتری
                    </div>
                  </div>

                  {/* Left Column: Classification, Tracking Number, Date, Attachment + Dedicated Barcode */}
                  <div className="col-span-4 border border-slate-700 bg-slate-50/70">
                    <div className="divide-y divide-slate-300 text-[9.5px] text-slate-800">
                      <div className="flex items-center justify-between px-2 py-0.5">
                        <span className="font-semibold text-slate-600">طبقه‌بندی:</span>
                        <strong className="font-bold text-slate-900">
                          {trackedCase.caseTypeCode?.startsWith('CR-3') ? 'محرمانه' : 'عادی'}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-0.5">
                        <span className="font-semibold text-slate-600">شماره کلاسه:</span>
                        <strong dir="ltr" className="tabular-nums font-extrabold text-[#1E3A8A]">
                          {trackedCase.trackingCode}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-0.5">
                        <span className="font-semibold text-slate-600">تاریخ:</span>
                        <strong className="tabular-nums font-bold text-slate-900">
                          {trackedCase.createdAt}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-0.5">
                        <span className="font-semibold text-slate-600">پیوست:</span>
                        <strong className="font-bold text-slate-900">
                          {hasCerts ? 'دارد (ضمیمه سامانه)' : 'ندارد'}
                        </strong>
                      </div>
                    </div>
                    <div className="border-t border-slate-400 bg-white px-2 py-1">
                      <CaseBarcode value={trackedCase.trackingCode} height={22} />
                    </div>
                  </div>
                </header>

                {/* Official Routing Block: از / به / موضوع */}
                <section className="mt-3 border border-slate-400 bg-slate-50/60 px-3.5 py-2 text-[11px] leading-relaxed">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-600">از: </span>
                      <strong className="font-extrabold text-slate-950">{letterFromLabel}</strong>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600">به: </span>
                      <strong className="font-extrabold text-[#1E3A8A]">
                        {letterToLabel}
                      </strong>
                    </div>
                    <div className="col-span-2 border-t border-slate-200 pt-1">
                      <span className="font-bold text-slate-600">موضوع: </span>
                      <strong className="font-extrabold text-slate-950">
                        {trackedCase.title}
                        {trackedCase.relatedCaseTitles && trackedCase.relatedCaseTitles.length > 0
                          ? ` (به انضمام: ${trackedCase.relatedCaseTitles.join('، ')})`
                          : ''}
                      </strong>
                    </div>
                  </div>
                </section>

                {/* Status Notice if preliminary pending or withdrawn */}
                {(isPreliminaryPending || isWithdrawn) && (
                  <div
                    className={`mt-2.5 border px-3 py-1.5 text-[10px] font-bold ${
                      isWithdrawn
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-amber-400 bg-amber-50 text-amber-950'
                    }`}
                  >
                    {isWithdrawn
                      ? `وضعیت پرونده: انصراف توسط متقاضی ثبت شده است${
                          trackedCase.withdrawalReason ? ` (${trackedCase.withdrawalReason})` : ''
                        }.`
                      : 'یادآوری اداری: این برگه در وضعیت تایید اولیه است و پس از تایید نهایی کلانتری به یگان مقصد ارسال می‌شود.'}
                  </div>
                )}

                {/* Formal Letter Body */}
                <section className="mt-3 flex items-start gap-3 text-[11px] leading-[1.9] text-slate-900">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="font-extrabold text-slate-950">سلام علیکم؛</div>
                    {isClosed ? (
                      <p className="text-justify">
                        با احترام، اینجانب{' '}
                        <strong className="font-extrabold text-slate-950">{citizenName}</strong> فرزند{' '}
                        <strong className="font-extrabold text-slate-950">{fatherName}</strong> دارای
                        شماره ملی{' '}
                        <strong className="tabular-nums font-extrabold text-slate-950">
                          {nationalId}
                        </strong>{' '}
                        پیرو ثبت و پیگیری پرونده{' '}
                        <strong className="font-extrabold text-slate-950">«{trackedCase.title}»</strong>{' '}
                        در سامانه سپهر، ضمن تایید تکمیل مراحل رسیدگی
                        {trackedCase.closingSummary ? ` (${trackedCase.closingSummary})` : ''}، مراتب
                        اختتام پرونده را جهت درج در سوابق به استحضار رئیس محترم{' '}
                        <strong className="font-extrabold text-slate-950">{trackedCase.station}</strong>{' '}
                        می‌رساند.
                      </p>
                    ) : (
                      <p className="text-justify">
                        با احترام، آقای / خانم{' '}
                        <strong className="font-extrabold text-slate-950">{citizenName}</strong> فرزند{' '}
                        <strong className="font-extrabold text-slate-950">{fatherName}</strong> دارای
                        شماره ملی{' '}
                        <strong className="tabular-nums font-extrabold text-slate-950">
                          {nationalId}
                        </strong>{' '}
                        با توجه به اطلاعات و مستندات ثبت‌شده در کلانتری مجازی (سپهر)، جهت رسیدگی و اقدام
                        مقتضی در خصوص{' '}
                        <strong className="font-extrabold text-slate-950">«{trackedCase.title}»</strong>{' '}
                        معرفی می‌گردد. خواهشمند است دستور فرمایید اقدامات و بررسی‌های لازم معمول و نتیجه
                        را به این کلانتری اعلام نمایند.
                      </p>
                    )}
                  </div>
                  {trackedCase.beneficiary?.facePhotoDataUrl && (
                      <div className="shrink-0 border border-slate-400 bg-white p-1 text-center">
                        <img
                          src={trackedCase.beneficiary.facePhotoDataUrl}
                          alt={`تصویر چهره ${citizenName}`}
                          referrerPolicy="no-referrer"
                          className="h-20 w-16 object-cover"
                        />
                        <div className="mt-0.5 text-[8px] font-bold text-slate-700">
                          چهره احرازشده
                        </div>
                      </div>
                    )}
                </section>

                {/* Smart Vehicle & Insurance Inquiry Block (if present) */}
                {trackedCase.vehicleSmartInfo && (
                  <section className="mt-3 border border-slate-400">
                    <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-900">
                      اطلاعات استعلام‌شده از سامانه راهور و بیمه مرکزی
                    </div>
                    <div className="grid grid-cols-2 divide-x divide-x-reverse divide-slate-300 border-b border-slate-300 text-[9.5px]">
                      <div className="px-2.5 py-1">
                        <span className="text-slate-500">وسیله نقلیه: </span>
                        <strong>
                          {trackedCase.vehicleSmartInfo.brandModel} ({trackedCase.vehicleSmartInfo.color} ·{' '}
                          {trackedCase.vehicleSmartInfo.year})
                        </strong>
                      </div>
                      <div className="px-2.5 py-1">
                        <span className="text-slate-500">پلاک / VIN: </span>
                        <strong className="tabular-nums">
                          {trackedCase.vehicleSmartInfo.plateText} · {trackedCase.vehicleSmartInfo.vin}
                        </strong>
                      </div>
                    </div>
                    <div className="px-2.5 py-1 text-[9.5px] font-bold text-slate-800">
                      {trackedCase.vehicleSmartInfo.insurance.hasInsurance
                        ? `بیمه‌نامه معتبر: ${trackedCase.vehicleSmartInfo.insurance.companyName} · شماره ${trackedCase.vehicleSmartInfo.insurance.policyNumber} (اعتبار تا ${trackedCase.vehicleSmartInfo.insurance.expiryDate})`
                        : `وضعیت بیمه مرکزی: فاقد بیمه‌نامه معتبر / منقضی‌شده${
                            trackedCase.vehicleSmartInfo.insurance.previousExpiryDate
                              ? ` · تاریخ انقضای بیمه‌نامه قبلی: ${trackedCase.vehicleSmartInfo.insurance.previousExpiryDate}`
                              : ''
                          }`}
                    </div>
                  </section>
                )}

                {/* Unified 2-Column Case Details Table */}
                {flattenedDetails.length > 0 && (
                  <section className="mt-3 border border-slate-400">
                    <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-900">
                      خلاصه اطلاعات و جزئیات ثبت‌شده پرونده
                    </div>
                    <div className="-mb-px grid grid-cols-2 text-[9.5px]">
                      {flattenedDetails.map((row, idx) => (
                        <div
                          key={idx}
                          className={`flex items-baseline justify-between gap-2 border-b border-slate-200 px-2.5 py-1 ${
                            idx % 2 === 0 ? 'border-l border-slate-200' : ''
                          }`}
                        >
                          <span className="shrink-0 text-slate-500">{row.label}:</span>
                          <span className="tabular-nums text-left font-bold text-slate-900">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Attached Certificates Compact Table */}
                {hasCerts && trackedCase.certificates && (
                  <section className="mt-3 border border-slate-400">
                    <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-900">
                      گواهی‌ها و معرفی‌نامه‌های ضمیمه پرونده
                    </div>
                    <div className="divide-y divide-slate-200 text-[9.5px]">
                      {trackedCase.certificates.map((cert) => (
                        <div
                          key={cert.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1"
                        >
                          <strong className="font-bold text-slate-950">{cert.title}</strong>
                          <span className="font-bold text-emerald-800">{cert.statusLabel}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Instructions & Latest Stage Box */}
                <section className="mt-3 border border-dashed border-slate-400 bg-slate-50/70 px-3 py-2 text-[10px] text-slate-800">
                  <strong className="font-extrabold text-slate-950">دستورات و آخرین وضعیت: </strong>
                  <span>{trackedCase.stageLabel}</span>
                </section>
              </div>

              {/* Bottom Official Signature, Verification QR & Document Control Bar */}
              <footer className="mt-4 pt-2">
                <div className="grid grid-cols-12 items-end gap-4 border-t-2 border-slate-800 pt-3">
                  {/* Right Side (RTL): Verification QR Code */}
                  <div className="col-span-7 flex items-center gap-3">
                    <div className="shrink-0 border border-slate-400 bg-white p-1 text-center">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`کد QR پرونده ${trackedCase.trackingCode}`}
                          referrerPolicy="no-referrer"
                          className="h-[58px] w-[58px]"
                        />
                      ) : (
                        <div className="flex h-[58px] w-[58px] items-center justify-center bg-slate-100 text-[9px]">
                          QR
                        </div>
                      )}
                      <div className="mt-0.5 text-[7.5px] font-bold text-slate-600">
                        تایید اصالت
                      </div>
                    </div>
                    <div className="space-y-1 text-[9.5px] leading-relaxed text-slate-700">
                      <div className="font-extrabold text-slate-900">
                        استعلام برخط اصالت نامه و پیگیری پرونده
                      </div>
                      <p>
                        صحت صدور و وضعیت این پرونده از طریق اسکن کد دوبعدی مقابل یا بارکد دبیرخانه
                        در کلانتری مجازی (سپهر) قابل بررسی است.
                      </p>
                      <div className="tabular-nums text-[9px] font-bold text-slate-800">
                        شناسه دیجیتال سند: <span dir="ltr">{caseSigId}</span>
                      </div>
                    </div>
                  </div>

                  {/* Left Side (RTL - Standard Signatory Zone): Commander Signature */}
                  <div className="col-span-5 flex flex-col items-center border border-slate-700 bg-slate-50/50 px-3 py-2 text-center">
                    <div className="text-[10.5px] font-extrabold text-slate-950">
                      رئیس {trackedCase.station}
                    </div>
                    {!isWithdrawn && !isPreliminaryPending ? (
                      <svg
                        viewBox="0 0 180 48"
                        className="my-1 h-10 w-32 text-[#1E3A8A]"
                        fill="none"
                        aria-label="امضای دیجیتال رئیس کلانتری"
                      >
                        <path
                          d="M158 30C142 14 128 36 114 26C102 18 98 11 90 24C84 34 74 36 66 24C60 15 50 28 38 30C28 32 22 25 18 28"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M132 37C106 33 76 35 46 39"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          opacity="0.75"
                        />
                      </svg>
                    ) : (
                      <div className="my-2 h-6 text-[9.5px] font-bold text-slate-500">
                        {isWithdrawn ? '— ابطال شده —' : '— در انتظار امضا —'}
                      </div>
                    )}
                    <div className="w-full border-t border-slate-300 pt-1 text-[9px] font-extrabold text-emerald-900">
                      {isWithdrawn
                        ? 'ابطال به‌دلیل انصراف متقاضی'
                        : isPreliminaryPending
                        ? 'در انتظار تایید اولیه کلانتری'
                        : 'تایید و امضای دیجیتال کلانتری مجازی (سپهر)'}
                    </div>
                  </div>
                </div>

                {/* Official 4-Column A4 Document Control Footer */}
                <div className="mt-3 grid grid-cols-4 divide-x divide-x-reverse divide-slate-400 border border-slate-800 bg-slate-50 text-center text-[9px] font-bold text-slate-800">
                  <div className="px-2 py-1">کد مدرک: O-POP-FO-۰۰۲۵-۰۱</div>
                  <div className="tabular-nums px-2 py-1">تاریخ ثبت: {trackedCase.createdAt}</div>
                  <div className="tabular-nums px-2 py-1">
                    چاپ سامانه: {sysDate} · {sysTime}
                  </div>
                  <div className="px-2 py-1">صفحه ۱ از ۱ (A4)</div>
                </div>
              </footer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
