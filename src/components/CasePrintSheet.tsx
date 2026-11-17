import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, X, ShieldCheck, Building2, Calendar, UserCheck } from 'lucide-react';
import { SepehrTrackedCase } from '../types/sepehr';
import { toPersianDigits } from '../utils/validators';

interface CasePrintSheetProps {
  trackedCase: SepehrTrackedCase;
  onClose: () => void;
}

export const CasePrintSheet: React.FC<CasePrintSheetProps> = ({ trackedCase, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrSvgString, setQrSvgString] = useState<string>('');

  const qrPayload = [
    `SEPEHR:${trackedCase.trackingCode}`,
    `TYPE:${trackedCase.caseTypeCode || 'MANUAL'}`,
    trackedCase.relatedCaseCodes?.length
      ? `RELATED:${trackedCase.relatedCaseCodes.join(',')}`
      : '',
    `STATION:${trackedCase.station}`,
    trackedCase.beneficiary?.nationalId ? `NID:${trackedCase.beneficiary.nationalId}` : '',
    `STATUS:${trackedCase.status}`,
  ]
    .filter(Boolean)
    .join('|');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 180,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    QRCode.toString(qrPayload, {
      type: 'svg',
      width: 150,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setQrSvgString(svg);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPrintableFile = () => {
    const hasCerts = Boolean(trackedCase.certificates && trackedCase.certificates.length > 0);
    const sectionsHtml = (trackedCase.filledDetails || [])
      .filter((sec) => !(hasCerts && sec.section.includes('گواهی‌ها')))
      .map(
        (sec) => `
      <div style="margin-top:16px; border:1px solid #E2E8F0; border-radius:12px; padding:12px 16px;">
        <h3 style="margin:0 0 8px 0; font-size:14px; color:#1E40AF; border-bottom:1px solid #F1F5F9; padding-bottom:6px;">${sec.section}</h3>
        <table style="width:100%; border-collapse:collapse; font-size:12px;">
          ${sec.items
            .map(
              (item) => `
            <tr>
              <td style="padding:5px 0; color:#475569; width:38%; vertical-align:top;">${item.label}</td>
              <td style="padding:5px 0; color:#0F172A; font-weight:600;">${item.value}</td>
            </tr>
          `
            )
            .join('')}
        </table>
      </div>
    `
      )
      .join('');

    const certificatesHtml = hasCerts
      ? `
      <div style="margin-top:16px; border:1.5px solid #93C5FD; background:#EFF6FF; border-radius:12px; padding:12px 16px;">
        <h3 style="margin:0 0 10px 0; font-size:14px; color:#1E3A8A;">گواهی‌ها، معرفی‌نامه‌ها و فرم‌های تکمیل‌شده پرونده</h3>
        ${(trackedCase.certificates || [])
          .map(
            (cert) => `
          <div style="background:#fff; border:1px solid #DBEAFE; border-radius:10px; padding:10px 12px; margin-bottom:8px; font-size:12px;">
            <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
              <strong style="color:#0F172A;">${cert.title}</strong>
              <span style="background:#ECFDF5; color:#047857; padding:2px 8px; border-radius:6px; font-size:11px; font-weight:bold;">${cert.statusLabel}</span>
            </div>
            ${
              cert.summaryLines.length > 0
                ? `<div style="margin-top:6px; color:#334155;">${cert.summaryLines
                    .map((l) => `<div>• ${l.label}: <strong>${l.value}</strong></div>`)
                    .join('')}</div>`
                : ''
            }
            ${
              cert.attachedFileName
                ? `<div style="margin-top:4px; color:#1D4ED8; font-weight:600;">فایل پیوست: ${cert.attachedFileName}</div>`
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
    `
      : '';

    const beneficiaryHtml = trackedCase.beneficiary
      ? `
      <div style="margin-top:14px; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:12px; padding:12px 16px; font-size:12px;">
        <strong>صاحب پرونده (شخص آسیب‌دیده / متقاضی):</strong>
        ${trackedCase.beneficiary.fullName} · کد ملی: ${toPersianDigits(trackedCase.beneficiary.nationalId)} · تاریخ تولد: ${toPersianDigits(trackedCase.beneficiary.birthDate)}
        ${
          !trackedCase.beneficiary.isSelf && trackedCase.submitter
            ? `<div style="margin-top:4px; color:#334155;"><strong>ثبت‌کننده به نیابت:</strong> ${trackedCase.submitter.fullName} (${toPersianDigits(trackedCase.submitter.mobile)})</div>`
            : ''
        }
      </div>
    `
      : '';

    const relatedHtml =
      trackedCase.relatedCaseTitles && trackedCase.relatedCaseTitles.length > 0
        ? `<div style="margin-top:8px; font-size:12px; color:#334155;"><strong>موضوعات همراه پرونده:</strong> ${trackedCase.relatedCaseTitles.join('، ')}</div>`
        : '';

    const htmlDoc = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>برگه پرونده سپهر - ${trackedCase.trackingCode}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; direction: rtl; background:#fff; color:#0F172A; margin:0; padding:24px; line-height:1.7; }
    .container { max-width:780px; margin:0 auto; border:1.5px solid #CBD5E1; border-radius:16px; padding:24px; }
    .header { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1E40AF; padding-bottom:14px; gap:16px; }
    .qr-box { text-align:center; border:1px solid #E2E8F0; border-radius:12px; padding:8px; background:#fff; }
    @media print { body { padding:0; } .print-btn { display:none; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div style="font-size:12px; color:#1E40AF; font-weight:bold;">سامانه خدمات کلانتری سپهر (اپلیکیشن پلیس من)</div>
        <h1 style="margin:4px 0; font-size:20px;">برگه خلاصه و پیگیری پرونده</h1>
        <div style="font-size:13px; margin-top:4px;">کد رهگیری: <strong style="font-size:15px;">${trackedCase.trackingCode}</strong></div>
        <div style="font-size:12px; color:#475569; margin-top:4px;">کلانتری / مرجع: ${trackedCase.station} · تاریخ ثبت: ${trackedCase.createdAt}</div>
      </div>
      <div class="qr-box">
        ${qrSvgString}
        <div style="font-size:10px; color:#475569; margin-top:2px;">اسکن جهت پیگیری در کلانتری</div>
      </div>
    </div>

    <div style="margin-top:14px;">
      <div style="font-size:15px; font-weight:bold;">موضوع اصلی: ${trackedCase.title}</div>
      ${relatedHtml}
      <div style="font-size:12px; color:#475569; margin-top:4px;">وضعیت فعلی: ${trackedCase.stageLabel}</div>
    </div>

    ${beneficiaryHtml}
    ${certificatesHtml}
    ${sectionsHtml}

    ${
      trackedCase.note
        ? `<div style="margin-top:14px; border:1px solid #E2E8F0; border-radius:12px; padding:12px 16px; font-size:12px;"><strong>شرح و یادداشت:</strong><div style="margin-top:4px;">${trackedCase.note}</div></div>`
        : ''
    }

    <div style="margin-top:18px; border-top:1px dashed #CBD5E1; padding-top:10px; font-size:11px; color:#64748B; display:flex; justify-content:space-between;">
      <span>این برگه با کد رهگیری و QR کد اختصاصی برای مراجعه حضوری به کلانتری صادر شده است.</span>
      <button class="print-btn" onclick="window.print()" style="padding:6px 12px; background:#1D5BF0; color:#fff; border:none; border-radius:8px; cursor:pointer;">چاپ برگه</button>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sepehr-Case-${trackedCase.trackingCode.replace(/[^\w\d\u06F0-\u06F9-]/g, '')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Top Modal Controls (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <span>پیش‌نمایش برگه دانلود و چاپ پرونده</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPrintableFile}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-600 bg-white px-3.5 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
            >
              <Download className="h-4 w-4" />
              <span>دانلود برگه (با QR کد)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1D5BF0] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#1649C7]"
            >
              <Printer className="h-4 w-4" />
              <span>چاپ / ذخیره PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200"
              aria-label="بستن"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="overflow-y-auto p-5 sm:p-7">
          <div
            id="sepehr-print-sheet"
            className="rounded-2xl border border-slate-300 bg-white p-5 sm:p-6"
          >
            {/* Header + QR Code */}
            <div className="flex flex-col-reverse items-start justify-between gap-4 border-b-2 border-blue-700 pb-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-[#0046D5]">
                    <img
                      src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                      alt="لوگوی سامانه سپهر"
                      className="h-full w-full scale-[1.13] object-cover object-center"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="text-xs font-bold text-blue-700">
                    سامانه خدمات کلانتری سپهر — اپلیکیشن پلیس من
                  </div>
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  برگه رسمی خلاصه پرونده و پیگیری حضوری
                </h2>
                <div className="tabular-nums text-sm font-bold text-slate-800">
                  کد رهگیری: <span className="text-blue-800">{trackedCase.trackingCode}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    {trackedCase.station}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {trackedCase.createdAt}
                  </span>
                </div>
              </div>

              {/* Scannable QR Code */}
              <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-2.5 text-center shadow-xs">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`کد QR پرونده ${trackedCase.trackingCode}`}
                    className="h-28 w-28"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center bg-slate-100 text-xs text-slate-500">
                    در حال ساخت QR...
                  </div>
                )}
                <span className="mt-1 text-[10px] font-semibold text-slate-600">
                  اسکن در کلانتری برای بازخوانی پرونده
                </span>
              </div>
            </div>

            {/* Primary & Cross-Cutting Topics */}
            <div className="mt-4 space-y-1.5">
              <div className="text-sm font-extrabold text-slate-900">
                موضوع اصلی: {trackedCase.title}
                {trackedCase.caseTypeCode ? ` (${trackedCase.caseTypeCode})` : ''}
              </div>
              {trackedCase.relatedCaseTitles && trackedCase.relatedCaseTitles.length > 0 && (
                <div className="text-xs font-semibold text-blue-800">
                  موضوعات همراه پرونده: {trackedCase.relatedCaseTitles.join(' ، ')}
                </div>
              )}
              <div className="text-xs text-slate-600">وضعیت فعلی: {trackedCase.stageLabel}</div>
            </div>

            {/* Beneficiary & Submitter Info */}
            {trackedCase.beneficiary && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800">
                <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <span>مشخصات صاحب پرونده (فرد آسیب‌دیده / متقاضی)</span>
                </div>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  <div>
                    <span className="text-slate-500">نام: </span>
                    <strong>{trackedCase.beneficiary.fullName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">کد ملی: </span>
                    <strong className="tabular-nums">
                      {toPersianDigits(trackedCase.beneficiary.nationalId)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">تاریخ تولد: </span>
                    <strong className="tabular-nums">
                      {toPersianDigits(trackedCase.beneficiary.birthDate)}
                    </strong>
                  </div>
                </div>
                {!trackedCase.beneficiary.isSelf && trackedCase.submitter && (
                  <div className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-600">
                    ثبت‌شده به نیابت توسط: <strong>{trackedCase.submitter.fullName}</strong> (شماره
                    همراه:{' '}
                    <span className="tabular-nums">
                      {toPersianDigits(trackedCase.submitter.mobile)}
                    </span>
                    )
                  </div>
                )}
              </div>
            )}

            {/* Linked Certificates & Referrals */}
            {trackedCase.certificates && trackedCase.certificates.length > 0 && (
              <div className="mt-4 space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
                <h3 className="text-xs font-extrabold text-blue-900">
                  گواهی‌ها، معرفی‌نامه‌ها و فرم‌های مرتبط پرونده
                </h3>
                {trackedCase.certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="rounded-lg border border-blue-100 bg-white p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="font-bold text-slate-900">{cert.title}</strong>
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {cert.statusLabel}
                      </span>
                    </div>
                    {cert.summaryLines.length > 0 && (
                      <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-600">
                        {cert.summaryLines.map((line, lIdx) => (
                          <div key={lIdx}>
                            • {line.label}:{' '}
                            <strong className="text-slate-900">{line.value}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                    {cert.attachedFileName && (
                      <div className="mt-1 text-[11px] font-semibold text-blue-700">
                        فایل پیوست: {cert.attachedFileName}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* All Filled Sections & Fields */}
            {trackedCase.filledDetails && trackedCase.filledDetails.length > 0 ? (
              <div className="mt-4 space-y-3">
                {trackedCase.filledDetails
                  .filter(
                    (sec) =>
                      !(
                        trackedCase.certificates &&
                        trackedCase.certificates.length > 0 &&
                        sec.section.includes('گواهی‌ها')
                      )
                  )
                  .map((sec, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 p-3.5">
                      <h3 className="border-b border-slate-100 pb-1.5 text-xs font-extrabold text-blue-800">
                        {sec.section}
                      </h3>
                      <dl className="mt-2 space-y-1.5 text-xs">
                        {sec.items.map((row, rIdx) => (
                          <div
                            key={rIdx}
                            className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4"
                          >
                            <dt className="text-slate-500 sm:w-2/5">{row.label}</dt>
                            <dd className="tabular-nums font-semibold text-slate-900 sm:w-3/5 sm:text-left">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
              </div>
            ) : (
              trackedCase.note && (
                <div className="mt-4 rounded-xl border border-slate-200 p-3.5 text-xs text-slate-700">
                  <strong className="font-bold text-slate-900">توضیحات ثبت‌شده: </strong>
                  {trackedCase.note}
                </div>
              )
            )}

            <div className="mt-5 border-t border-dashed border-slate-300 pt-3 text-[11px] text-slate-500">
              این برگه حاوی تمامی اطلاعات ثبت‌شده و کد QR اختصاصی است. در صورت نیاز به پیگیری یا
              مراجعه حضوری به کلانتری، نسخه چاپی یا فایل آن را همراه داشته باشید.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
