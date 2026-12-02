import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Eye, FolderSearch, Lock, PhoneCall, Scale } from 'lucide-react';
import { SepehrTrackedCase } from '../types/sepehr';
import { buildCitizenSakhaPriorHistory } from '../utils/sakhaHistory';
import { toPersianDigits } from '../utils/validators';

interface SakhaPriorComplaintsBoxProps {
  currentCase: SepehrTrackedCase;
  allCases: SepehrTrackedCase[];
  viewerRoleLabel: string;
}

type SakhaFilterTab = 'all' | 'complainant' | 'calls_110' | 'witness' | 'similar';

export const SakhaPriorComplaintsBox: React.FC<SakhaPriorComplaintsBoxProps> = ({
  currentCase,
  allCases,
  viewerRoleLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filterKind, setFilterKind] = useState<SakhaFilterTab>('all');

  useEffect(() => {
    setIsOpen(false);
    setFilterKind('all');
  }, [currentCase.id]);

  const report = useMemo(
    () => buildCitizenSakhaPriorHistory(currentCase, allCases),
    [currentCase, allCases]
  );

  const filteredItems = useMemo(() => {
    if (filterKind === 'complainant') {
      return report.items.filter(
        (x) => x.recordKind === 'شکایت انتظامی' || x.recordKind === 'مرجوعه قضایی'
      );
    }
    if (filterKind === 'similar') {
      return report.items.filter((x) => x.isSimilarTopic);
    }
    if (filterKind === 'all') {
      return report.items;
    }
    return [];
  }, [report.items, filterKind]);

  return (
    <section
      aria-label="سوابق جامع کد ملی شاکی در سامانه سخا و ۱۱۰"
      className={`overflow-hidden rounded-2xl border bg-white transition ${
        isOpen
          ? 'border-indigo-300/90 shadow-xs'
          : 'border-slate-200/90 hover:border-slate-300'
      }`}
    >
      {/* Minimal Collapsible Slide Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className={`flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-right transition focus:outline-none ${
          isOpen ? 'bg-slate-50/70' : 'hover:bg-slate-50/50'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
              isOpen
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            <FolderSearch className="h-4.5 w-4.5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="text-xs font-extrabold text-slate-900 sm:text-[13px]">
                سوابق کد ملی در سخا و مرکز پیام ۱۱۰
              </h3>
              <span className="tabular-nums text-[11px] font-bold text-indigo-700">
                (شاکی: {toPersianDigits(report.complainantCount)} · تماس ۱۱۰:{' '}
                {toPersianDigits(report.call110Count)} · شاهد: {toPersianDigits(report.witnessCount)})
              </span>
              {report.similarTopicCount > 0 && (
                <span className="tabular-nums text-[10.5px] font-bold text-rose-600">
                  · {toPersianDigits(report.similarTopicCount)} هم‌موضوع
                </span>
              )}
            </div>
            <p className="tabular-nums mt-0.5 truncate text-[11px] text-slate-500">
              کد ملی {report.nationalId} · {report.complainantSummary}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-[11px] font-bold text-slate-500 sm:inline">
            {isOpen ? 'بستن' : 'مشاهده سوابق'}
          </span>
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
              isOpen ? 'bg-white text-indigo-700 ring-1 ring-slate-200' : 'bg-slate-100 text-slate-500'
            }`}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </div>
      </button>

      {/* Minimal Slide-Down Content */}
      {isOpen && (
        <div className="sepehr-slide-reveal space-y-3 border-t border-slate-100 px-4 py-3.5">
          {/* Minimal Counters & Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500">
              <span>
                پرونده‌ها: <strong className="text-slate-900">{toPersianDigits(report.totalRecordsCount)}</strong>
              </span>
              <span>
                سابقه شاکی: <strong className="text-slate-900">{toPersianDigits(report.complainantCount)}</strong>
              </span>
              <span>
                تماس ۱۱۰: <strong className="text-slate-900">{toPersianDigits(report.call110Count)}</strong>
              </span>
              <span>
                سابقه شاهد: <strong className="text-slate-900">{toPersianDigits(report.witnessCount)}</strong>
              </span>
              <span className="text-emerald-700">{report.sakhaResidenceStatus}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'all' as const, label: 'همه سوابق' },
                { id: 'complainant' as const, label: `شاکی (${toPersianDigits(report.complainantCount)})` },
                { id: 'calls_110' as const, label: `تماس ۱۱۰ (${toPersianDigits(report.call110Count)})` },
                { id: 'witness' as const, label: `شاهد (${toPersianDigits(report.witnessCount)})` },
                { id: 'similar' as const, label: 'هم‌موضوع' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterKind(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition ${
                    filterKind === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1. Prior Complaints & Cases Section */}
          {(filterKind === 'all' || filterKind === 'complainant' || filterKind === 'similar') && (
            <div className="space-y-1.5">
              {filterKind === 'all' && (
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                  <Scale className="h-3.5 w-3.5 text-indigo-600" />
                  <span>سوابق پرونده‌های قبلی و وضعیت شاکی بودن</span>
                </div>
              )}
              {filteredItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-[11px] text-slate-400">
                  موردی در سوابق پرونده‌های سخا یافت نشد.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/40">
                  {filteredItems.map((rec) => {
                    const statusColorCls =
                      rec.statusTone === 'closed'
                        ? 'text-emerald-700'
                        : rec.statusTone === 'judicial_sana'
                        ? 'text-purple-700'
                        : rec.statusTone === 'withdrawn'
                        ? 'text-rose-700'
                        : 'text-sky-700';

                    return (
                      <div key={rec.id} className="px-3.5 py-2.5 text-xs">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="font-bold text-slate-900">{rec.title}</span>
                            <span className="text-[10.5px] text-slate-400">· {rec.recordKind}</span>
                            {rec.isSimilarTopic && (
                              <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                هم‌موضوع
                              </span>
                            )}
                          </div>
                          <span className="tabular-nums text-[10.5px] font-semibold text-slate-500">
                            {rec.caseCode}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                          <span className="tabular-nums">
                            {rec.stationName} ({rec.departmentLabel}) · {rec.filedDate}
                          </span>
                          <span className={`font-bold ${statusColorCls}`}>{rec.statusLabel}</span>
                        </div>

                        {rec.sanaNote && (
                          <div className="mt-1 text-[10.5px] text-slate-400">{rec.sanaNote}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. 110 Call History */}
          {(filterKind === 'all' || filterKind === 'calls_110') && (
            <div className="space-y-1.5">
              {filterKind === 'all' && (
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                  <PhoneCall className="h-3.5 w-3.5 text-sky-600" />
                  <span>سابقه تماس با مرکز فوریت‌های پلیسی ۱۱۰</span>
                </div>
              )}
              {report.call110Records.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-[11px] text-slate-400">
                  تماس ثبت‌شده‌ای با ۱۱۰ برای این کد ملی یافت نشد.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-sky-50/30">
                  {report.call110Records.map((call) => (
                    <div key={call.id} className="px-3.5 py-2.5 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold text-slate-900">{call.topic}</span>
                        <span className="tabular-nums text-[10.5px] font-bold text-sky-700">
                          کد خبر: {call.newsCode}
                        </span>
                      </div>
                      <div className="tabular-nums mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          {call.stationName} · {call.location} · {call.callDate} ({call.callTime})
                        </span>
                        <span className="font-semibold text-slate-700">{call.outcome}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. Witness History */}
          {(filterKind === 'all' || filterKind === 'witness') && (
            <div className="space-y-1.5">
              {filterKind === 'all' && (
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                  <Eye className="h-3.5 w-3.5 text-amber-600" />
                  <span>سابقه شاهد بودن در پرونده‌های کلانتری</span>
                </div>
              )}
              {report.witnessRecords.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-3 text-center text-[11px] text-slate-400">
                  سابقه شاهد بودن در پرونده‌ای ثبت نشده است.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-amber-50/30">
                  {report.witnessRecords.map((wit) => (
                    <div key={wit.id} className="px-3.5 py-2.5 text-xs">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold text-slate-900">{wit.caseTitle}</span>
                        <span className="tabular-nums text-[10.5px] font-semibold text-slate-500">
                          {wit.caseTrackingCode}
                        </span>
                      </div>
                      <div className="tabular-nums mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          {wit.stationName} · {wit.roleDetail} · {wit.testimonyDate}
                        </span>
                        <span className="font-semibold text-emerald-700">{wit.statusLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Minimal Confidentiality Footnote */}
          <div className="flex items-center gap-1.5 pt-0.5 text-[10.5px] text-slate-400">
            <Lock className="h-3 w-3 shrink-0" />
            <span>
              نمایش اختصاصی در کارتابل {viewerRoleLabel} (محرمانه سخا — در نامه رسمی و گواهی‌های کلانتری درج نمی‌شود)
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
