import React, { useMemo, useState } from 'react';
import {
  FolderOpen,
  CheckCircle2,
  Plus,
  X,
  Building2,
  Calendar,
  FileText,
  ArrowUpLeft,
  QrCode,
  Search,
  UserCheck,
  Layers,
} from 'lucide-react';
import { SEPEHR_CASES } from '../data/sepehrCatalog';
import { SepehrTrackedCase } from '../types/sepehr';
import { toEnglishDigits, toPersianDigits } from '../utils/validators';
import { CasePrintSheet } from './CasePrintSheet';

interface SepehrCasesProps {
  cases: SepehrTrackedCase[];
  onAddManualCase: (item: SepehrTrackedCase) => void;
  onToggleStatus: (id: string) => void;
}

export const SepehrCases: React.FC<SepehrCasesProps> = ({
  cases,
  onAddManualCase,
  onToggleStatus,
}) => {
  const [tab, setTab] = useState<'active' | 'closed'>('active');
  const [filterText, setFilterText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<SepehrTrackedCase | null>(null);

  // Manual case entry state
  const [manualCode, setManualCode] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualCaseRef, setManualCaseRef] = useState('');
  const [manualStation, setManualStation] = useState('');
  const [manualStatus, setManualStatus] = useState<'active' | 'closed'>('active');
  const [manualDate, setManualDate] = useState('۱۴۰۵/۰۸/۲۵');
  const [manualNote, setManualNote] = useState('');
  const [formError, setFormError] = useState('');

  const filteredCases = useMemo(() => {
    const q = toEnglishDigits(filterText.trim().toLowerCase());
    if (!q) return cases;
    return cases.filter((c) => {
      const hay = toEnglishDigits(
        [
          c.trackingCode,
          c.title,
          c.station,
          c.beneficiary?.fullName || '',
          c.beneficiary?.nationalId || '',
          ...(c.relatedCaseTitles || []),
        ]
          .join(' ')
          .toLowerCase()
      );
      return hay.includes(q);
    });
  }, [cases, filterText]);

  const activeCases = useMemo(
    () => filteredCases.filter((c) => c.status === 'active'),
    [filteredCases]
  );
  const closedCases = useMemo(
    () => filteredCases.filter((c) => c.status === 'closed'),
    [filteredCases]
  );

  const visibleList = tab === 'active' ? activeCases : closedCases;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = manualCode.trim();
    if (trimmedCode.length < 4) {
      setFormError('لطفاً کد رهگیری یا شماره پرونده کلانتری را کامل وارد کنید.');
      return;
    }

    const pickedCase = SEPEHR_CASES.find((c) => c.code === manualCaseRef);
    const finalTitle = manualTitle.trim() || pickedCase?.shortTitle || 'پرونده کلانتری';

    const newItem: SepehrTrackedCase = {
      id: `manual-${Date.now()}`,
      trackingCode: toPersianDigits(trimmedCode),
      caseTypeCode: pickedCase?.code,
      title: finalTitle,
      station: manualStation.trim() || 'کلانتری ثبت‌شده در سامانه',
      status: manualStatus,
      stageLabel:
        manualStatus === 'active'
          ? 'ثبت‌شده در کلانتری · در حال بررسی و پیگیری'
          : 'مختومه · رسیدگی به پایان رسیده',
      createdAt: toPersianDigits(manualDate.trim() || '۱۴۰۵/۰۸/۲۵'),
      source: 'manual',
      note: manualNote.trim() || undefined,
      filledDetails: [
        {
          section: 'اطلاعات پرونده اضافه‌شده با کد کلانتری',
          items: [
            { label: 'کد رهگیری / پرونده', value: toPersianDigits(trimmedCode) },
            { label: 'عنوان پرونده', value: finalTitle },
            { label: 'کلانتری / مرجع', value: manualStation.trim() || 'ثبت‌شده در سامانه' },
            { label: 'تاریخ ثبت', value: toPersianDigits(manualDate.trim() || '۱۴۰۵/۰۸/۲۵') },
            ...(manualNote.trim() ? [{ label: 'توضیحات', value: manualNote.trim() }] : []),
          ],
        },
      ],
    };

    onAddManualCase(newItem);
    setTab(manualStatus);
    setShowAddModal(false);
    setManualCode('');
    setManualTitle('');
    setManualCaseRef('');
    setManualStation('');
    setManualNote('');
    setFormError('');
  };

  return (
    <div className="space-y-5">
      {/* Header + Add Manual Case CTA */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">پرونده‌های من در سپهر</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            پیگیری پرونده‌ها، دانلود و چاپ برگه با QR کد، یا افزودن کد پرونده‌ای که در کلانتری دریافت کرده‌اید.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1649C7] active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن پرونده با کد کلانتری</span>
        </button>
      </div>

      {/* Filter by National ID, Code or Title */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="جستجو با کد پیگیری، موضوع یا کد ملی صاحب پرونده..."
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Sub-Tabs: پرونده‌های جاری vs پرونده‌های مختومه */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-200/70 p-1.5">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
            tab === 'active'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FolderOpen className="h-4 w-4" />
          <span>پرونده‌های جاری ({toPersianDigits(activeCases.length)})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('closed')}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
            tab === 'closed'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>پرونده‌های مختومه ({toPersianDigits(closedCases.length)})</span>
        </button>
      </div>

      {/* Cases Grid */}
      {visibleList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-bold text-slate-700">
            {tab === 'active'
              ? 'پرونده جاری مطابق جستجو پیدا نشد.'
              : 'پرونده مختومه‌ای وجود ندارد.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            می‌توانید یک پرونده جدید ثبت کنید یا اگر کد پرونده کلانتری را دارید به صورت دستی اضافه نمایید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {visibleList.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums font-bold text-slate-800">
                        کد: {item.trackingCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.source === 'manual' ? 'افزوده‌شده دستی' : 'ثبت در سپهر'}</span>
                    </div>
                    <span
                      className={`font-bold ${
                        item.status === 'active' ? 'text-blue-700' : 'text-emerald-700'
                      }`}
                    >
                      {item.status === 'active' ? 'جاری' : 'مختومه'}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-extrabold text-slate-900">{item.title}</h3>

                  {item.relatedCaseTitles && item.relatedCaseTitles.length > 0 && (
                    <div className="mt-1.5 flex items-start gap-1.5 text-[11px] font-semibold text-blue-700">
                      <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>موضوعات همراه: {item.relatedCaseTitles.join('، ')}</span>
                    </div>
                  )}

                  {item.certificates && item.certificates.length > 0 && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>
                        {toPersianDigits(item.certificates.length)} گواهی / معرفی‌نامه مرتبط تکمیل‌شده
                      </span>
                    </div>
                  )}

                  {item.beneficiary && !item.beneficiary.isSelf && (
                    <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>
                        ثبت‌شده برای: {item.beneficiary.fullName} (کد ملی:{' '}
                        <span className="tabular-nums">
                          {toPersianDigits(item.beneficiary.nationalId)}
                        </span>
                        )
                      </span>
                    </div>
                  )}

                  <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{item.station}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="tabular-nums">تاریخ ثبت: {item.createdAt}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>وضعیت: {item.stageLabel}</span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                      {item.note && (
                        <div>
                          <strong className="font-bold text-slate-900">توضیحات پرونده: </strong>
                          {item.note}
                        </div>
                      )}

                      {item.certificates && item.certificates.length > 0 && (
                        <div className="space-y-2 border-t border-slate-200 pt-2">
                          <div className="text-[11px] font-extrabold text-emerald-800">
                            گواهی‌ها، معرفی‌نامه‌ها و فرم‌های مرتبط:
                          </div>
                          {item.certificates.map((cert) => (
                            <div
                              key={cert.id}
                              className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <strong className="font-bold text-slate-900">{cert.title}</strong>
                                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                  {cert.statusLabel}
                                </span>
                              </div>
                              {cert.summaryLines.length > 0 && (
                                <div className="mt-1 space-y-0.5 text-slate-600">
                                  {cert.summaryLines.map((line, lIdx) => (
                                    <div key={lIdx}>
                                      • {line.label}:{' '}
                                      <strong className="text-slate-800">{line.value}</strong>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {cert.attachedFileName && (
                                <div className="mt-1 font-semibold text-blue-700">
                                  فایل پیوست: {cert.attachedFileName}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {item.filledDetails && item.filledDetails.length > 0 && (
                        <div className="space-y-2 border-t border-slate-200 pt-2">
                          {item.filledDetails
                            .filter(
                              (sec) =>
                                !(
                                  item.certificates &&
                                  item.certificates.length > 0 &&
                                  sec.section.includes('گواهی‌ها')
                                )
                            )
                            .map((sec, idx) => (
                              <div key={idx}>
                                <div className="text-[11px] font-bold text-blue-800">
                                  {sec.section}
                                </div>
                                {sec.items.map((row, rIdx) => (
                                  <div key={rIdx} className="text-[11px] text-slate-600">
                                    • {row.label}:{' '}
                                    <strong className="text-slate-800">{row.value}</strong>
                                  </div>
                                ))}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPrintTarget(item)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      <span>دانلود / پرینت با QR کد</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                    >
                      <span>{isExpanded ? 'بستن' : 'جزئیات'}</span>
                      <ArrowUpLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleStatus(item.id)}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    {item.status === 'active' ? 'انتقال به مختومه' : 'بازگردانی به جاری'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Printable & Downloadable QR Case Sheet Modal */}
      {printTarget && (
        <CasePrintSheet trackedCase={printTarget} onClose={() => setPrintTarget(null)} />
      )}

      {/* Manual Case Entry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                افزودن دستی پرونده کلانتری
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
                aria-label="بستن"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="mt-4 space-y-3.5">
              <p className="text-xs leading-relaxed text-slate-600">
                اگر پرونده شما حضوری در کلانتری ثبت شده و کد رهگیری یا شماره پرونده دریافت کرده‌اید، آن را اینجا وارد کنید تا به فهرست پرونده‌های شما اضافه شود.
              </p>

              <div>
                <label className="text-xs font-bold text-slate-800">
                  کد رهگیری سپهر یا شماره پرونده کلانتری *
                </label>
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => {
                    setManualCode(e.target.value);
                    setFormError('');
                  }}
                  placeholder="مثلاً SPR-1405-482910 یا ۱۴۰۵/۱۰۴/۳۲۱۵"
                  className="tabular-nums mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-800">موضوع پرونده (از فهرست)</label>
                  <select
                    value={manualCaseRef}
                    onChange={(e) => {
                      setManualCaseRef(e.target.value);
                      const found = SEPEHR_CASES.find((c) => c.code === e.target.value);
                      if (found && !manualTitle) setManualTitle(found.shortTitle);
                    }}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">انتخاب موضوع (اختیاری)...</option>
                    {SEPEHR_CASES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800">عنوان دلخواه پرونده</label>
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="مثلاً سرقت گوشی یا شکایت ضرب و جرح"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-800">نام کلانتری یا مرجع ثبت</label>
                  <input
                    type="text"
                    value={manualStation}
                    onChange={(e) => setManualStation(e.target.value)}
                    placeholder="مثلاً کلانتری ۱۰۷ فلسطین"
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800">تاریخ ثبت</label>
                  <input
                    type="text"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    placeholder="۱۴۰۵/۰۸/۲۵"
                    className="tabular-nums mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800">وضعیت فعلی پرونده</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setManualStatus('active')}
                    className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                      manualStatus === 'active'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    پرونده جاری (در دست پیگیری)
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualStatus('closed')}
                    className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                      manualStatus === 'closed'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    پرونده مختومه (بسته‌شده)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800">یادداشت یا توضیح (اختیاری)</label>
                <textarea
                  rows={2}
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="شماره شعبه، نام مأمور یا آخرین نتیجه پیگیری..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs font-semibold text-rose-600">{formError}</p>}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-11 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="h-11 flex-1 rounded-xl bg-[#1D5BF0] text-xs font-bold text-white shadow-sm hover:bg-[#1649C7]"
                >
                  افزودن به فهرست پرونده‌ها
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
