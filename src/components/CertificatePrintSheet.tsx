import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowRight, Award, Download, Loader2, Printer, X } from 'lucide-react';
import { CaseCertificateRecord, SepehrTrackedCase } from '../types/sepehr';
import { toPersianDigits } from '../utils/validators';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { useLiveSystemDateTime } from '../utils/dateTime';
import { exportElementToPdf, loadImageAsDataUrl, printSinglePageA4 } from '../utils/pdfExport';
import { CaseBarcode } from './CaseBarcode';

interface CertificatePrintSheetProps {
  trackedCase: SepehrTrackedCase;
  certificate: CaseCertificateRecord;
  onClose: () => void;
}

function buildCertSignatureId(serial: string, trackingCode: string): string {
  const raw = `${serial}-${trackingCode}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 33 + raw.charCodeAt(i)) >>> 0;
  }
  return `DSIG-FRJ-${hash.toString(16).toUpperCase().padStart(8, '0')}`;
}

export const CertificatePrintSheet: React.FC<CertificatePrintSheetProps> = ({
  trackedCase,
  certificate,
  onClose,
}) => {
  const { date: sysDate, timeShort: sysTime } = useLiveSystemDateTime();
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('/assets/aistudio/image_7c50f73a.png');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState('');
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const citizenName = trackedCase.beneficiary?.fullName || 'محمدرضا یزدان پناه نامقی';
  const fatherName = trackedCase.submitter?.fatherName || 'حسین';
  const nationalId = toPersianDigits(trackedCase.beneficiary?.nationalId || '0081234567');
  const certSerial =
    certificate.certificateCode ||
    `CRT-${trackedCase.trackingCode.replace(/[^\d\u06F0-\u06F9]/g, '').slice(-6) || '۱۴۰۵۰۱'}`;
  const recipient =
    certificate.recipientAuthority ||
    trackedCase.targetReferralUnit ||
    'مراجع ذی‌صلاح و سازمان‌های مرتبط';
  const issuedDate = certificate.issuedAt || trackedCase.createdAt;
  const commanderSigId = useMemo(
    () => buildCertSignatureId(certSerial, trackedCase.trackingCode),
    [certSerial, trackedCase.trackingCode]
  );

  const qrPayload = `FARAJA-CERT:${certSerial}|CASE:${trackedCase.trackingCode}|CERT:${certificate.id}|FROM:${trackedCase.station}|TO:${recipient}|SIG:${commanderSigId}`;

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
      const safeSerial = certSerial.replace(/[^\w\d\u06F0-\u06F9-]/g, '');
      await exportElementToPdf(sheetRef.current, `Govahi-${safeSerial || 'Sepehr'}.pdf`);
    } catch {
      setExportError('خطا در تولید PDF رخ داد؛ از دکمه چاپ برای ذخیره PDF استفاده کنید.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="sepehr-print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-2 backdrop-blur-xs sm:p-4">
      <div className="sepehr-print-modal-panel flex max-h-[95vh] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl bg-slate-100 shadow-2xl">
        {/* Top Modal Action Bar */}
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
            <Award className="h-4.5 w-4.5 text-emerald-700 shrink-0" />
            <span className="truncate text-xs sm:text-sm">{certificate.title} (قالب A4)</span>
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
                {isExportingPdf ? 'در حال ساخت PDF...' : 'دانلود PDF گواهی (A4)'}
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
          {/* Official Single-Page A4 Faraja Certificate */}
          <div
            ref={sheetRef}
            id="sepehr-print-sheet"
            className="sepehr-a4-sheet border-2 border-slate-900 bg-white p-[3px] shadow-md"
          >
            <div className="flex min-h-[1086px] flex-col justify-between border border-slate-400 px-7 py-5">
              <div>
                {/* Official 3-Column Faraja Administrative Header */}
                <header className="grid grid-cols-12 items-start gap-2 border-b-2 border-slate-900 pb-3.5">
                  {/* Right Column: Official Hierarchy */}
                  <div className="col-span-4 pt-1 text-right leading-relaxed">
                    <div className="text-[10px] font-bold text-slate-700">جمهوری اسلامی ایران</div>
                    <div className="text-[11px] font-extrabold text-slate-950">
                      فرماندهی انتظامی جمهوری اسلامی ایران (فراجا)
                    </div>
                    <div className="text-[9.5px] font-semibold text-slate-600">
                      پلیس پیشگیری — کلانتری مجازی (سپهر)
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-extrabold text-[#1E3A8A]">
                      {trackedCase.station}
                    </div>
                  </div>

                  {/* Center Column: بسمه تعالی + Faraja Emblem */}
                  <div className="col-span-4 flex flex-col items-center text-center">
                    <div className="text-[13px] font-extrabold tracking-wide text-slate-950">
                      بسمه تعالی
                    </div>
                    <img
                      src={logoDataUrl}
                      alt="لوگوی فرماندهی انتظامی جمهوری اسلامی ایران (فراجا)"
                      referrerPolicy="no-referrer"
                      className="my-1.5 h-[68px] w-auto object-contain"
                    />
                    <div className="border-t border-slate-300 px-3 pt-1 text-[10.5px] font-extrabold text-emerald-900">
                      گواهی رسمی کلانتری مجازی (سپهر)
                    </div>
                  </div>

                  {/* Left Column: Official Certificate Registry + Dedicated Linear Barcode */}
                  <div className="col-span-4 border border-slate-700 bg-slate-50/70">
                    <div className="divide-y divide-slate-300 text-[9.5px] text-slate-800">
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="font-semibold text-slate-600">شماره گواهی:</span>
                        <strong className="tabular-nums font-extrabold text-emerald-800">
                          {certSerial}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="font-semibold text-slate-600">کلاسه پرونده:</span>
                        <strong dir="ltr" className="tabular-nums font-extrabold text-[#1E3A8A]">
                          {trackedCase.trackingCode}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="font-semibold text-slate-600">تاریخ صدور:</span>
                        <strong className="tabular-nums font-bold text-slate-900">{issuedDate}</strong>
                      </div>
                    </div>
                    <div className="border-t border-slate-400 bg-white px-2 py-1">
                      <CaseBarcode value={trackedCase.trackingCode} height={24} />
                    </div>
                  </div>
                </header>

                {/* Official Routing Table (از / به / عنوان گواهی) */}
                <section className="mt-4 border border-slate-400 bg-slate-50/70 px-4 py-2.5 text-[11.5px] leading-relaxed">
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                    <div>
                      <span className="font-bold text-slate-600">از: </span>
                      <strong className="font-extrabold text-slate-950">{trackedCase.station}</strong>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600">به: </span>
                      <strong className="font-extrabold text-[#1E3A8A]">{recipient}</strong>
                    </div>
                    <div className="col-span-2 border-t border-slate-200 pt-1.5">
                      <span className="font-bold text-slate-600">موضوع گواهی: </span>
                      <strong className="font-extrabold text-emerald-900">{certificate.title}</strong>
                    </div>
                  </div>
                </section>

                {/* Formal Administrative Certification Body */}
                <section className="mt-5 space-y-3 text-[12px] leading-[2.05] text-slate-900">
                  <div className="font-extrabold text-slate-950">سلام علیکم؛</div>
                  <p className="text-justify">
                    با احترام، پیرو ثبت و تایید نهایی پرونده با شماره کلاسه{' '}
                    <strong dir="ltr" className="tabular-nums font-extrabold text-[#1E3A8A]">
                      {trackedCase.trackingCode}
                    </strong>{' '}
                    در سامانه کلانتری مجازی (سپهر)، بدینوسیله گواهی می‌گردد آقای / خانم{' '}
                    <strong className="font-extrabold text-slate-950">{citizenName}</strong> فرزند{' '}
                    <strong className="font-extrabold text-slate-950">{fatherName}</strong> دارای
                    شماره ملی{' '}
                    <strong className="tabular-nums font-extrabold text-slate-950">
                      {nationalId}
                    </strong>{' '}
                    در خصوص موضوع{' '}
                    <strong className="font-extrabold text-slate-950">«{trackedCase.title}»</strong>{' '}
                    اقدام قانونی نموده و مراتب در این کلانتری به ثبت رسیده است.
                  </p>
                  <p className="text-justify">
                    این گواهی با تایید رئیس دایره ذی‌ربط و ریاست محترم{' '}
                    <strong className="font-extrabold text-slate-950">{trackedCase.station}</strong>{' '}
                    صرفاً جهت ارائه به{' '}
                    <strong className="font-extrabold text-[#1E3A8A]">{recipient}</strong> و انجام
                    تشریفات اداری و قانونی صادر گردیده و دارای اعتبار رسمی می‌باشد.
                  </p>
                </section>

                {/* Certified Specifications Table */}
                {certificate.summaryLines && certificate.summaryLines.length > 0 && (
                  <section className="mt-5 border border-slate-500">
                    <div className="border-b border-slate-500 bg-slate-100 px-3.5 py-1.5 text-[11px] font-extrabold text-slate-900">
                      مشخصات و مندرجات تاییدشده گواهی
                    </div>
                    <table className="w-full border-collapse text-[11px]">
                      <tbody className="divide-y divide-slate-300">
                        {certificate.summaryLines.map((row, idx) => (
                          <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                            <td className="w-2/5 border-l border-slate-300 px-3.5 py-2 font-semibold text-slate-600">
                              {row.label}
                            </td>
                            <td className="tabular-nums w-3/5 px-3.5 py-2 font-extrabold text-slate-950">
                              {row.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                )}

                {/* Official Administrative Authenticity Notice */}
                <section className="mt-5 border border-dashed border-slate-400 bg-slate-50/60 px-4 py-2.5 text-[10px] leading-relaxed text-slate-700">
                  <strong className="font-extrabold text-slate-900">تذکر اداری: </strong>
                  اصالت، تاریخ صدور و مندرجات این گواهی از طریق اسکن کد دوبعدی زیر و همچنین استعلام
                  شماره پرونده و بارکد دبیرخانه در سامانه رسمی «پلیس من» و کلانتری مجازی (سپهر)
                  به‌صورت برخط قابل بررسی و تایید است و هرگونه خدشه یا قلم‌خوردگی موجب ابطال مدرک
                  می‌گردد.
                </section>
              </div>

              {/* Bottom Official Signature, Verification QR & Document Control Bar */}
              <footer className="mt-6 pt-2">
                <div className="grid grid-cols-12 items-end gap-4 border-t-2 border-slate-800 pt-4">
                  {/* Right Side (RTL): Verification QR Code */}
                  <div className="col-span-7 flex items-center gap-3">
                    <div className="shrink-0 border border-slate-400 bg-white p-1.5 text-center">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`تصدیق گواهی ${certSerial}`}
                          referrerPolicy="no-referrer"
                          className="h-[62px] w-[62px]"
                        />
                      ) : (
                        <div className="flex h-[62px] w-[62px] items-center justify-center bg-slate-100 text-[9px]">
                          QR
                        </div>
                      )}
                      <div className="mt-0.5 text-[7.5px] font-bold text-slate-600">
                        تصدیق اصالت
                      </div>
                    </div>
                    <div className="space-y-1 text-[9.5px] leading-relaxed text-slate-700">
                      <div className="font-extrabold text-slate-900">
                        مهر و تاییدیه الکترونیکی کلانتری مجازی (سپهر)
                      </div>
                      <p>
                        صادرشده پس از تایید دایره ذی‌ربط و ریاست {trackedCase.station}. جهت استعلام
                        اصالت، کد دوبعدی مقابل را اسکن نمایید.
                      </p>
                      <div className="tabular-nums text-[9px] font-bold text-slate-800">
                        شناسه دیجیتال صدور: <span dir="ltr">{commanderSigId}</span>
                      </div>
                    </div>
                  </div>

                  {/* Left Side (RTL - Official Signatory Zone): Station Commander Digital Signature */}
                  <div className="col-span-5 flex flex-col items-center border border-slate-700 bg-slate-50/50 px-3 py-2.5 text-center">
                    <div className="text-[11px] font-extrabold text-slate-950">
                      رئیس {trackedCase.station}
                    </div>
                    <svg
                      viewBox="0 0 180 48"
                      className="my-1 h-11 w-36 text-[#1E3A8A]"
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
                    <div className="w-full border-t border-slate-300 pt-1 text-[9.5px] font-extrabold text-emerald-900">
                      تایید و امضای دیجیتال کلانتری مجازی (سپهر)
                    </div>
                    <div className="tabular-nums mt-0.5 text-[8.5px] font-semibold text-slate-600">
                      کد تصدیق: {commanderSigId} · {issuedDate}
                    </div>
                  </div>
                </div>

                {/* Official 4-Column A4 Document Control Footer */}
                <div className="mt-3.5 grid grid-cols-4 divide-x divide-x-reverse divide-slate-400 border border-slate-800 bg-slate-50 text-center text-[9px] font-bold text-slate-800">
                  <div className="px-2 py-1">کد فرم: SPR-CERT-۰۲</div>
                  <div className="tabular-nums px-2 py-1">تاریخ صدور: {issuedDate}</div>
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
