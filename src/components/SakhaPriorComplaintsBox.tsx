import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, FolderSearch, Lock } from 'lucide-react';
import { SepehrTrackedCase } from '../types/sepehr';
import { buildCitizenSakhaPriorHistory } from '../utils/sakhaHistory';
import { toPersianDigits } from '../utils/validators';

interface SakhaPriorComplaintsBoxProps {
  currentCase: SepehrTrackedCase;
  allCases: SepehrTrackedCase[];
  viewerRoleLabel: string;
}

export const SakhaPriorComplaintsBox: React.FC<SakhaPriorComplaintsBoxProps> = ({
  currentCase,
  allCases,
  viewerRoleLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filterKind, setFilterKind] = useState<'all' | 'complaints' | 'similar'>('all');

  useEffect(() => {
    setIsOpen(false);
    setFilterKind('all');
  }, [currentCase.id]);

  const report = useMemo(
    () => buildCitizenSakhaPriorHistory(currentCase, allCases),
    [currentCase, allCases]
  );

  const filteredItems = useMemo(() => {
    if (filterKind === 'complaints') {
      return report.items.filter(
        (x) => x.recordKind === 'شکایت انتظامی' || x.recordKind === 'مرجوعه قضایی'
      );
    }
    if (filterKind === 'similar') {
      return report.items.filter((x) => x.isSimilarTopic);
    }
    return report.items;
  }, [report.items, filterKind]);

  const headlineSummary =
    report.priorComplaintsCount > 0
      ? `این فرد قبلاً ${toPersianDigits(report.priorComplaintsCount)} بار شکایت${
          report.priorServicesCount > 0
            ? ` و ${toPersianDigits(report.priorServicesCount)} خدمت انتظامی`
            : ''
        } ثبت کرده است`
      : report.priorServicesCount > 0
      ? `دارای ${toPersianDigits(report.priorServicesCount)} سابقه خدمت انتظامی قبلی`
      : 'فاقد سابقه شکایت قبلی در سامانه سخا';

  return (
    <section
      aria-label="سوابق شکایات قبلی متقاضی در سامانه سخا"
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
                سوابق شکایات قبلی در سامانه سخا
              </h3>
              <span className="tabular-nums text-[11px] font-bold text-indigo-700">
                ({toPersianDigits(report.totalRecordsCount)} پرونده)
              </span>
              {report.similarTopicCount > 0 && (
                <span className="tabular-nums text-[10.5px] font-bold text-rose-600">
                  · {toPersianDigits(report.similarTopicCount)} هم‌موضوع
                </span>
              )}
            </div>
            <p className="tabular-nums mt-0.5 truncate text-[11px] text-slate-500">
              {headlineSummary} · کد ملی {report.nationalId}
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
          {/* Compact Inline Metrics & Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500">
              <span>
                جاری: <strong className="text-slate-900">{toPersianDigits(report.activeCount)}</strong>
              </span>
              <span>
                مختومه و ثنا:{' '}
                <strong className="text-slate-900">
                  {toPersianDigits(report.closedCount + report.sanaReferredCount)}
                </strong>
              </span>
              <span className="text-emerald-700">{report.sakhaResidenceStatus}</span>
            </div>

            {report.items.length > 0 && (
              <div className="flex items-center gap-1">
                {[
                  { id: 'all' as const, label: 'همه' },
                  { id: 'complaints' as const, label: 'شکایت‌ها' },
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
            )}
          </div>

          {/* Clean Minimal List */}
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-4 text-center text-[11px] text-slate-400">
              موردی با این فیلتر در سوابق سخا ثبت نشده است.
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
                        {rec.stationName} ({rec.departmentLabel}) · {rec.filedDate} ·{' '}
                        <span className="text-slate-400">{rec.sakhaSection}</span>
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
