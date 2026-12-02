import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Download,
  Printer,
  X,
  FileSignature,
  Eraser,
  CheckCircle2,
  PenTool,
  Loader2,
} from 'lucide-react';
import { SepehrTrackedCase } from '../types/sepehr';
import { toPersianDigits } from '../utils/validators';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { useLiveSystemDateTime } from '../utils/dateTime';
import { exportElementToPdf, loadImageAsDataUrl, printSinglePageA4 } from '../utils/pdfExport';
import { CaseBarcode } from './CaseBarcode';

interface CitizenStatementSheetProps {
  trackedCase: SepehrTrackedCase;
  onClose: () => void;
}

function buildSignatureCode(trackedCase: SepehrTrackedCase): string {
  const raw = `${trackedCase.id}-${trackedCase.trackingCode}-${trackedCase.beneficiary?.nationalId || '0081234567'}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  const hex = hash.toString(16).toUpperCase().padStart(8, '0');
  return `ESIG-SPR-${hex}`;
}

export const CitizenStatementSheet: React.FC<CitizenStatementSheetProps> = ({
  trackedCase,
  onClose,
}) => {
  const { date: sysDate, timeShort: sysTime } = useLiveSystemDateTime();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [logoDataUrl, setLogoDataUrl] = useState<string>('/assets/aistudio/image_7c50f73a.png');
  const [showSignPad, setShowSignPad] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState('');

  const storageSigKey = `sepehr_citizen_sig_${trackedCase.id}`;
  const [drawnSigDataUrl, setDrawnSigDataUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(storageSigKey) || '';
    } catch {
      return '';
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    let active = true;
    loadImageAsDataUrl(`${window.location.origin}/assets/aistudio/image_7c50f73a.png`).then(
      (dataUrl) => {
        if (active && dataUrl) setLogoDataUrl(dataUrl);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const signerName =
    trackedCase.submitter?.fullName ||
    trackedCase.beneficiary?.fullName ||
    'محمدرضا یزدان پناه نامقی';
  const beneficiaryName = trackedCase.beneficiary?.fullName || signerName;
  const isOnBehalf = Boolean(trackedCase.beneficiary && !trackedCase.beneficiary.isSelf);
  const fatherName = trackedCase.submitter?.fatherName || 'حسین';
  const nationalId = toPersianDigits(trackedCase.beneficiary?.nationalId || '0081234567');
  const birthDate = toPersianDigits(trackedCase.beneficiary?.birthDate || '۱۳۷۴/۰۵/۱۲');
  const mobile = toPersianDigits(
    trackedCase.submitter?.mobile || trackedCase.beneficiary?.contactPhone || '۰۹۹۳۴۸۳۰۳۱۷'
  );
  const sigCode = useMemo(() => buildSignatureCode(trackedCase), [trackedCase]);

  const extractedMeta = useMemo(() => {
    let storyText = '';
    let address = 'تهران، خیابان مطهری، پلاک ۴۲، واحد ۶';
    let roleLabel = isOnBehalf ? 'ثبت‌کننده به نیابت از فرد آسیب‌دیده' : 'شاکی / متقاضی اصلی';

    for (const sec of trackedCase.filledDetails || []) {
      for (const item of sec.items) {
        if (item.label.includes('شرح ماوقع') && item.value.trim()) {
          storyText = item.value.trim();
        } else if (item.label.includes('نشانی محل سکونت') && item.value.trim()) {
          address = item.value.trim();
        } else if (item.label.includes('سمت ثبت‌کننده') && item.value.trim()) {
          roleLabel = item.value.trim();
        }
      }
    }

    return {
      storyText,
      address,
      roleLabel,
    };
  }, [trackedCase.filledDetails, isOnBehalf]);

  const primaryNarrative =
    extractedMeta.storyText ||
    trackedCase.note ||
    `اینجانب اظهارات و جزئیات مربوط به موضوع «${trackedCase.title}» را مطابق مندرجات زیر در کلانتری مجازی (سپهر) ثبت نموده‌ام.`;

  const citizenFollowupReplies = useMemo(
    () =>
      (trackedCase.timeline || []).filter(
        (ev) => Boolean(ev.citizenReply && ev.citizenReply.trim())
      ),
    [trackedCase.timeline]
  );

  // Flatten non-duplicate detail items into a compact administrative grid so the entire sheet stays cleanly on 1 A4 page
  const flattenedDetails = useMemo(() => {
    const rows: Array<{ section: string; label: string; value: string }> = [];
    for (const sec of trackedCase.filledDetails || []) {
      if (!sec.items || sec.items.length === 0 || sec.section.includes('گواهی‌ها')) continue;
      for (const item of sec.items) {
        if (item.label.includes('شرح ماوقع')) continue;
        rows.push({
          section: sec.section,
          label: item.label,
          value: item.value,
        });
      }
    }
    return rows;
  }, [trackedCase.filledDetails]);

  const qrPayload = `FARAJA-SEPEHR-STMT:${trackedCase.trackingCode}|FROM:${signerName}|STATION:${trackedCase.station}|SIG:${sigCode}`;

  useEffect(() => {
    let active = true;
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

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSavePad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setDrawnSigDataUrl(dataUrl);
    try {
      localStorage.setItem(storageSigKey, dataUrl);
    } catch {
      // ignore storage errors
    }
    setShowSignPad(false);
  };

  const handleRemoveDrawnSig = () => {
    setDrawnSigDataUrl('');
    try {
      localStorage.removeItem(storageSigKey);
    } catch {
      // ignore
    }
  };

  const handlePrint = () => {
    setShowSignPad(false);
    setTimeout(() => {
      printSinglePageA4(sheetRef.current);
    }, 60);
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current || isExportingPdf) return;
    setShowSignPad(false);
    setExportError('');
    setIsExportingPdf(true);
    try {
      const safeCode = trackedCase.trackingCode.replace(/[^\w\d\u06F0-\u06F9-]/g, '');
      await exportElementToPdf(sheetRef.current, `Ezharaat-${safeCode || 'Sepehr'}.pdf`);
    } catch {
      setExportError('خطا در تولید PDF رخ داد؛ از دکمه چاپ برای ذخیره PDF استفاده کنید.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const hasCerts = Boolean(trackedCase.certificates && trackedCase.certificates.length > 0);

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
            <FileSignature className="h-4.5 w-4.5 text-emerald-700 shrink-0" />
            <span className="truncate text-xs sm:text-sm">فرم رسمی اظهارات شهروند (قالب A4)</span>
            <SystemDateTimeBadge variant="lightBar" compact className="hidden md:inline-flex" />
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-1.5 sm:w-auto sm:gap-2">
            <button
              type="button"
              onClick={() => setShowSignPad((v) => !v)}
              className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 whitespace-nowrap shrink-0 sm:px-3"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{drawnSigDataUrl ? 'ویرایش امضا' : 'امضای دستی'}</span>
            </button>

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

        {/* Optional Interactive Signature Pad Drawer */}
        {showSignPad && (
          <div className="no-print border-b border-emerald-200 bg-emerald-50/80 px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-950">
                امضای دستی خود را در کادر زیر ترسیم کنید تا در بخش امضای برگ A4 ثبت شود:
              </div>
              {drawnSigDataUrl && (
                <button
                  type="button"
                  onClick={handleRemoveDrawnSig}
                  className="text-[11px] font-bold text-rose-600 hover:underline"
                >
                  حذف امضای دستی
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <canvas
                ref={canvasRef}
                width={380}
                height={100}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="h-24 w-full max-w-[380px] touch-none cursor-crosshair rounded-lg border-2 border-dashed border-emerald-400 bg-white"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearPad}
                  className="flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>پاک کردن</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePad}
                  className="flex h-9 items-center gap-1 rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>ثبت امضا روی فرم</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* A4 Paper Preview Desk */}
        <div className="sepehr-print-scroll overflow-auto bg-slate-200/75 p-3 sm:p-5">
          {/* Official Single-Page A4 Faraja Form */}
          <div
            ref={sheetRef}
            id="sepehr-print-sheet"
            className="sepehr-a4-sheet border-2 border-slate-900 bg-white p-[3px] shadow-md"
          >
            <div className="flex min-h-[1086px] flex-col justify-between border border-slate-400 px-6 py-4">
              {/* Top & Body Wrapper */}
              <div>
                {/* Official 3-Column Iranian Administrative Letterhead */}
                <header className="grid grid-cols-12 items-start gap-2 border-b-2 border-slate-900 pb-3">
                  {/* Right Column (34%): Official Organization Hierarchy */}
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

                  {/* Center Column (32%): بسمه تعالی + Official Faraja Logo + Document Title */}
                  <div className="col-span-4 flex flex-col items-center text-center">
                    <div className="text-[12.5px] font-extrabold tracking-wide text-slate-950">
                      بسمه تعالی
                    </div>
                    <img
                      src={logoDataUrl}
                      alt="لوگوی فرماندهی انتظامی جمهوری اسلامی ایران (فراجا)"
                      referrerPolicy="no-referrer"
                      className="my-1 h-[62px] w-auto object-contain"
                    />
                    <div className="border-t border-slate-300 px-3 pt-1 text-[10.5px] font-extrabold text-slate-900">
                      برگ اظهارات رسمی شاکی / متقاضی
                    </div>
                  </div>

                  {/* Left Column (34%): Administrative Registry Metadata + Dedicated Case Barcode */}
                  <div className="col-span-4 border border-slate-700 bg-slate-50/70">
                    <div className="divide-y divide-slate-300 text-[9.5px] text-slate-800">
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="font-semibold text-slate-600">کلاسه پرونده:</span>
                        <strong dir="ltr" className="tabular-nums font-extrabold text-[#1E3A8A]">
                          {trackedCase.trackingCode}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="font-semibold text-slate-600">تاریخ تنظیم:</span>
                        <strong className="tabular-nums font-bold text-slate-900">
                          {trackedCase.createdAt}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between px-2 py-1">
                        <span className="font-semibold text-slate-600">پیوست:</span>
                        <strong className="font-bold text-slate-900">
                          {hasCerts ? 'دارد (گواهی ضمیمه)' : 'ندارد'}
                        </strong>
                      </div>
                    </div>
                    <div className="border-t border-slate-400 bg-white px-2 py-1">
                      <CaseBarcode value={trackedCase.trackingCode} height={24} />
                    </div>
                  </div>
                </header>

                {/* Official Routing Box (از / به / موضوع) */}
                <section className="mt-2.5 border border-slate-400 bg-slate-50/60 px-3 py-2 text-[11px] leading-relaxed">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div>
                      <span className="font-bold text-slate-600">از: </span>
                      <strong className="font-extrabold text-slate-950">
                        {signerName}
                        {isOnBehalf ? ` (به نیابت از ${beneficiaryName})` : ''}
                      </strong>
                    </div>
                    <div>
                      <span className="font-bold text-slate-600">به: </span>
                      <strong className="font-extrabold text-[#1E3A8A]">
                        ریاست محترم {trackedCase.station}
                      </strong>
                    </div>
                    <div className="col-span-2 border-t border-slate-200 pt-1">
                      <span className="font-bold text-slate-600">موضوع اظهارات: </span>
                      <strong className="font-extrabold text-slate-950">
                        {trackedCase.title}
                        {trackedCase.relatedCaseTitles && trackedCase.relatedCaseTitles.length > 0
                          ? ` (همراه با: ${trackedCase.relatedCaseTitles.join('، ')})`
                          : ''}
                      </strong>
                    </div>
                  </div>
                </section>

                {/* Section 1: Compact 3-Column Identity & Residence Table */}
                <section className="mt-2.5 border border-slate-400">
                  <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10.5px] font-extrabold text-slate-900">
                    ۱. مشخصات هویتی و نشانی اظهارکننده
                  </div>
                  <div className="flex items-stretch">
                    <div className="min-w-0 flex-1">
                      <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-300 border-b border-slate-300 text-[10px]">
                        <div className="px-2.5 py-1.5">
                          <span className="text-slate-500">نام و نام خانوادگی: </span>
                          <strong className="font-bold text-slate-950">{signerName}</strong>
                        </div>
                        <div className="px-2.5 py-1.5">
                          <span className="text-slate-500">نام پدر: </span>
                          <strong className="font-bold text-slate-950">{fatherName}</strong>
                        </div>
                        <div className="px-2.5 py-1.5">
                          <span className="text-slate-500">کد ملی: </span>
                          <strong className="tabular-nums font-bold text-slate-950">{nationalId}</strong>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-300 border-b border-slate-300 text-[10px]">
                        <div className="px-2.5 py-1.5">
                          <span className="text-slate-500">تاریخ تولد: </span>
                          <strong className="tabular-nums font-bold text-slate-950">{birthDate}</strong>
                        </div>
                        <div className="px-2.5 py-1.5">
                          <span className="text-slate-500">تلفن تماس: </span>
                          <strong className="tabular-nums font-bold text-slate-950">{mobile}</strong>
                        </div>
                        <div className="px-2.5 py-1.5">
                          <span className="text-slate-500">سمت: </span>
                          <strong className="font-bold text-slate-950">{extractedMeta.roleLabel}</strong>
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 text-[10px]">
                        <span className="text-slate-500">نشانی محل سکونت: </span>
                        <strong className="font-bold text-slate-950">{extractedMeta.address}</strong>
                      </div>
                    </div>
                    {trackedCase.beneficiary?.facePhotoDataUrl && (
                      <div className="flex shrink-0 flex-col items-center justify-center border-r border-slate-300 bg-white px-2 py-1.5">
                        <img
                          src={trackedCase.beneficiary.facePhotoDataUrl}
                          alt={`تصویر چهره ${beneficiaryName}`}
                          referrerPolicy="no-referrer"
                          className="h-16 w-14 border border-slate-300 object-cover"
                        />
                        <span className="mt-0.5 text-[7.5px] font-bold text-slate-600">
                          {isOnBehalf ? 'چهره صاحب پرونده' : 'چهره متقاضی'}
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {/* Section 2: Formal Opening & Full Narrative */}
                <section className="mt-2.5 border border-slate-400">
                  <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10.5px] font-extrabold text-slate-900">
                    ۲. شرح مشروح اظهارات و ماوقع
                  </div>
                  <div className="px-3 py-2 text-[10.5px] leading-[1.8] text-slate-900">
                    <p className="text-justify text-slate-700">
                      اینجانب با مشخصات مندرج در بند فوق، با آگاهی کامل و تایید صحت مطالب، کلیه
                      اظهارات خود را در خصوص{' '}
                      <strong className="font-extrabold text-slate-950">«{trackedCase.title}»</strong>{' '}
                      به <strong className="font-extrabold text-slate-950">{trackedCase.station}</strong>{' '}
                      اعلام می‌نمایم:
                    </p>
                    <p className="mt-1.5 border-t border-dashed border-slate-300 pt-1.5 text-justify font-medium text-slate-950">
                      {primaryNarrative}
                    </p>
                  </div>
                </section>

                {/* Optional Vehicle Smart Inquiry Strip */}
                {trackedCase.vehicleSmartInfo && (
                  <section className="mt-2.5 border border-slate-400">
                    <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-900">
                      مشخصات وسیله نقلیه و استعلام بیمه مرکزی
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-300 text-[9.5px]">
                      <div className="px-2.5 py-1.5">
                        <span className="text-slate-500">خودرو: </span>
                        <strong>
                          {trackedCase.vehicleSmartInfo.brandModel} ({trackedCase.vehicleSmartInfo.color} ·{' '}
                          {trackedCase.vehicleSmartInfo.year})
                        </strong>
                      </div>
                      <div className="px-2.5 py-1.5">
                        <span className="text-slate-500">پلاک: </span>
                        <strong className="tabular-nums">{trackedCase.vehicleSmartInfo.plateText}</strong>
                      </div>
                      <div className="px-2.5 py-1.5">
                        <span className="text-slate-500">بیمه: </span>
                        <strong
                          className={
                            trackedCase.vehicleSmartInfo.insurance.hasInsurance
                              ? 'text-emerald-800'
                              : 'text-rose-800'
                          }
                        >
                          {trackedCase.vehicleSmartInfo.insurance.hasInsurance
                            ? `${trackedCase.vehicleSmartInfo.insurance.companyName} (${trackedCase.vehicleSmartInfo.insurance.policyNumber})`
                            : 'فاقد بیمه‌نامه معتبر'}
                        </strong>
                      </div>
                    </div>
                  </section>
                )}

                {/* Section 3: Compact 2-Column Unified Administrative Table of Case Details */}
                {flattenedDetails.length > 0 && (
                  <section className="mt-2.5 border border-slate-400">
                    <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10.5px] font-extrabold text-slate-900">
                      ۳. جزئیات و مندرجات ثبت‌شده در پرونده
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

                {/* Follow-up Citizen Replies & Requested Certificates (Compact Combined Row if Present) */}
                {(citizenFollowupReplies.length > 0 || hasCerts) && (
                  <div className="mt-2.5 grid grid-cols-1 gap-2">
                    {citizenFollowupReplies.length > 0 && (
                      <section className="border border-slate-400">
                        <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-900">
                          پاسخ‌ها و اظهارات تکمیلی ارسال‌شده به کلانتری
                        </div>
                        <div className="divide-y divide-slate-200 px-2.5 py-1 text-[9.5px]">
                          {citizenFollowupReplies.map((ev) => (
                            <div key={ev.id} className="py-1">
                              <span className="tabular-nums font-bold text-slate-600">
                                [{ev.date} · {ev.time}]
                              </span>{' '}
                              <span className="font-semibold text-slate-900">{ev.citizenReply}</span>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {hasCerts && trackedCase.certificates && (
                      <section className="border border-slate-400">
                        <div className="border-b border-slate-400 bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-900">
                          گواهی‌ها و معرفی‌نامه‌های مورد درخواست
                        </div>
                        <div className="flex flex-wrap gap-x-5 gap-y-1 px-3 py-1.5 text-[9.5px] text-slate-800">
                          {trackedCase.certificates.map((c) => (
                            <div key={c.id}>
                              • <strong className="text-slate-950">{c.title}</strong> ({c.statusLabel})
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                )}

                {/* Section 4: Compact Legal Pledge */}
                <section className="mt-2.5 border border-slate-400 bg-slate-50/70 px-3 py-2 text-[9.5px] leading-[1.7] text-slate-800">
                  <div className="font-extrabold text-slate-950">اقرار و تعهد قانونی اظهارکننده:</div>
                  <ol className="mt-0.5 list-decimal space-y-0.5 pr-4">
                    <li>
                      کلیه مطالب و اظهارات مندرج در این برگه مطابق واقعیت بوده و مسئولیت قانونی صحت
                      آن بر عهده اینجانب است.
                    </li>
                    <li>
                      متعهد می‌شوم در صورت تغییر نشانی یا تلفن تماس، مراتب را در کلانتری مجازی (سپهر)
                      اصلاح نموده و در صورت احضار مرجع قضایی یا کلانتری حضور یابم.
                    </li>
                    <li>
                      بدینوسیله درخواست ثبت، بررسی و پیگیری قانونی موضوع فوق را از کلانتری و مراجع
                      ذی‌صلاح دارم.
                    </li>
                  </ol>
                </section>
              </div>

              {/* Bottom Official Signature, Verification QR & Document Control Bar */}
              <footer className="mt-3 pt-2">
                {/* Official Signature & Verification Row */}
                <div className="grid grid-cols-12 items-end gap-3 border-t-2 border-slate-800 pt-3">
                  {/* Right Side (RTL): Verification QR Code & Electronic Authenticity Note */}
                  <div className="col-span-7 flex items-center gap-3">
                    <div className="shrink-0 border border-slate-400 bg-white p-1 text-center">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`کد تصدیق اظهارات ${trackedCase.trackingCode}`}
                          referrerPolicy="no-referrer"
                          className="h-[58px] w-[58px]"
                        />
                      ) : (
                        <div className="flex h-[58px] w-[58px] items-center justify-center bg-slate-100 text-[9px]">
                          QR
                        </div>
                      )}
                      <div className="mt-0.5 text-[7.5px] font-bold text-slate-600">
                        استعلام اصالت
                      </div>
                    </div>

                    <div className="space-y-1 text-[9.5px] leading-relaxed text-slate-700">
                      <div className="font-extrabold text-slate-900">
                        تصدیق الکترونیکی اصالت برگ اظهارات
                      </div>
                      <p>
                        هویت اظهارکننده و صحت ثبت الکترونیکی این برگه از طریق حساب کاربری «پلیس من»
                        و استعلام برخط ثبت احوال احراز و در کلانتری مجازی (سپهر) بایگانی شده است.
                      </p>
                      <div className="tabular-nums text-[9px] font-bold text-slate-800">
                        شناسه دیجیتال سند: <span dir="ltr">{sigCode}</span>
                      </div>
                    </div>
                  </div>

                  {/* Left Side (RTL - Official Administrative Signature Position): Declarant Digital/Handwritten Signature */}
                  <div className="col-span-5 flex flex-col items-center border border-slate-700 bg-slate-50/50 px-3 py-2 text-center">
                    <div className="text-[10px] font-extrabold text-slate-900">
                      امضای دیجیتال و تایید اظهارکننده
                    </div>

                    <div className="my-1.5 flex h-[48px] w-full items-center justify-center border-b border-dashed border-slate-400 bg-white px-2">
                      {drawnSigDataUrl ? (
                        <img
                          src={drawnSigDataUrl}
                          alt="امضای دستی شهروند"
                          className="max-h-[42px] w-auto max-w-[165px] object-contain"
                        />
                      ) : (
                        <span className="font-serif text-[13px] font-extrabold italic tracking-wide text-[#1E3A8A]">
                          {signerName}
                        </span>
                      )}
                    </div>

                    <div className="text-[10.5px] font-extrabold text-slate-950">{signerName}</div>
                    <div className="tabular-nums mt-0.5 text-[8.5px] font-semibold text-slate-600">
                      شناسه امضا: {sigCode} · {trackedCase.createdAt}
                    </div>
                  </div>
                </div>

                {/* Official 4-Column A4 Document Control Bar */}
                <div className="mt-3 grid grid-cols-4 divide-x divide-x-reverse divide-slate-400 border border-slate-800 bg-slate-50 text-center text-[9px] font-bold text-slate-800">
                  <div className="px-2 py-1">کد فرم: SPR-STMT-۰۱</div>
                  <div className="tabular-nums px-2 py-1">تاریخ تنظیم: {trackedCase.createdAt}</div>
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
