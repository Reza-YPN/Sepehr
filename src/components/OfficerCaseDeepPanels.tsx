import React, { useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Camera,
  CarFront,
  CheckCircle2,
  Clock,
  Compass,
  FileAudio,
  FileCheck2,
  Fingerprint,
  Gavel,
  Globe,
  Layers,
  MapPin,
  Mic,
  Moon,
  Package,
  PhoneCall,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { SepehrTrackedCase } from '../types/sepehr';
import { OfficerCaseAnalysis } from '../utils/officerCaseMeta';
import {
  CasePersonProfile,
  InquiryScopeGroup,
  OfficerCaseIntelligence,
  STATION_SLA_OVERVIEW,
  SYSTEM_INQUIRY_CATALOG,
  SystemInquiryDef,
  TASK_PROCESSING_STEPS,
} from '../utils/officerIntelligence';
import { toPersianDigits } from '../utils/validators';

export function triggerOfficerAiPrompt(prompt: string) {
  window.dispatchEvent(new CustomEvent('sepehr:ask-officer-ai', { detail: { prompt } }));
}

// 1. Station-Wide SLA & Structural Bottleneck Monitor
export const OfficerSlaHubPanel: React.FC<{
  urgentCount: number;
  pendingCount: number;
  stationName?: string;
  canViewMultiStationSla?: boolean;
}> = ({ urgentCount, pendingCount, stationName = 'کلانتری محل', canViewMultiStationSla = true }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3.5">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
            {canViewMultiStationSla
              ? 'پایش جامع SLA شبکه کلانتری‌ها و یگان‌های تخصصی'
              : `پایش SLA عملیاتی — ${stationName}`}
          </h3>
          <p className="text-[11px] text-slate-500">
            تفکیک هوشمند خطای قطعی سرویس‌های برون‌سازمانی از تاخیر عملیاتی افسر
          </p>
        </div>
      </div>
      <div className="tabular-nums flex items-center gap-3 text-xs font-bold text-slate-700">
        <span>انطباق زمان طلایی: {STATION_SLA_OVERVIEW.stationGoldenCompliance}</span>
        <span aria-hidden="true">·</span>
        <span>میانگین تریاژ: {STATION_SLA_OVERVIEW.avgTriageMinutes}</span>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs">
        <div className="text-[11px] text-slate-500">اولویت ضرب‌الاجل (Golden Time)</div>
        <div className="tabular-nums mt-1 text-sm font-extrabold text-rose-700">
          {toPersianDigits(urgentCount)} پرونده فعال فوری
        </div>
      </div>
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs">
        <div className="text-[11px] text-slate-500">در صف اقدام / تریاژ حوزه فعال</div>
        <div className="tabular-nums mt-1 text-sm font-extrabold text-blue-700">
          {toPersianDigits(pendingCount)} پرونده منتظر اقدام
        </div>
      </div>
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs">
        <div className="text-[11px] text-slate-500">وضعیت تفکیک خطای سیستمی</div>
        <div className="mt-1 text-xs font-extrabold text-emerald-700">
          محاسبه خودکار قطعی سرویس فعال
        </div>
      </div>
    </div>

    {canViewMultiStationSla ? (
      <div className="space-y-2">
        <div className="text-[11px] font-extrabold text-slate-700">
          گره‌های مشترک شناسایی‌شده بین چند کلانتری (نمای نظارتی فرماندهی):
        </div>
        {STATION_SLA_OVERVIEW.activeInfrastructuralBottlenecks.map((bn) => (
          <div
            key={bn.id}
            className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-xs space-y-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-amber-950">{bn.title}</span>
              <span className="text-[11px] font-bold text-amber-800">{bn.classification}</span>
            </div>
            <div className="text-[11px] text-slate-600">{bn.affectedStations}</div>
            <div className="text-[11px] font-semibold text-emerald-800">{bn.recommendation}</div>
          </div>
        ))}
      </div>
    ) : (
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-[11px] text-slate-600">
        نمایش تحلیل مقایسه‌ای و گره‌های مشترک بین کل کلانتری‌های شهر مختص رده{' '}
        <strong className="text-slate-900">رئیس کلانتری / ناظر</strong> است؛ در نقش فعلی آمار SLA فقط برای حوزه{' '}
        <strong className="text-blue-800">{stationName}</strong> نمایش داده می‌شود.
      </div>
    )}
  </div>
);

// 2. Intake, Jurisdiction Routing, 9-Step Task Processing & Case SLA
export const OfficerPipelineAndSlaPanel: React.FC<{
  item: SepehrTrackedCase;
  meta: OfficerCaseAnalysis;
  intel: OfficerCaseIntelligence;
  activeStep: number;
  onSelectStep: (step: number) => void;
  onQuickRouteSpecialized?: (targetUnit: string, authorityId: 'fata' | 'agahi') => void;
}> = ({ item, intel, activeStep, onSelectStep, onQuickRouteSpecialized }) => {
  const isCyber = metaOrUnitType(intel.jurisdictionDecision.targetSpecializedUnit) === 'fata';

  return (
    <div className="space-y-3">
      {/* Intake Origin + Judicial Distinction + Competence Routing */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Layers className="h-4 w-4 text-blue-600 shrink-0" />
            <span>مبدأ ورود و تفکیک دستور قضایی</span>
          </div>
          <span
            className={`text-[11px] font-extrabold ${
              intel.hasPriorJudicialOrder ? 'text-purple-700' : 'text-sky-700'
            }`}
          >
            {intel.hasPriorJudicialOrder ? 'مرجوعه / دستور قضایی قبلی' : 'ورودی نیازمند اخذ دستور (در صورت لزوم)'}
          </span>
        </div>

        <div className="space-y-1 text-[11px] text-slate-600">
          <div>
            <span className="font-bold text-slate-800">کانال ثبت: </span>
            {intel.intakeChannel}
          </div>
          <div>
            <span className="font-bold text-slate-800">وضعیت دستور قضایی: </span>
            {intel.judicialFlowBadge}
          </div>
          <div>
            <span className="font-bold text-slate-800">صلاحیت و رصد کلانتری مبدأ: </span>
            <span
              className={
                intel.jurisdictionDecision.inStationCompetence
                  ? 'font-bold text-teal-700'
                  : 'font-bold text-indigo-700'
              }
            >
              {intel.jurisdictionDecision.originTrackingStatus}
            </span>
          </div>
        </div>

        {intel.jurisdictionDecision.canOneClickRoute && onQuickRouteSpecialized && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <span className="text-[11px] font-bold text-indigo-900">
              خارج از صلاحیت کلانتری ← ارجاع فوری با تگ تخصصی و حفظ رصد رد/پذیرش در {item.station}
            </span>
            <button
              type="button"
              onClick={() =>
                onQuickRouteSpecialized(
                  intel.jurisdictionDecision.targetSpecializedUnit,
                  isCyber ? 'fata' : 'agahi'
                )
              }
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-[11px] font-extrabold text-white transition hover:bg-indigo-700 whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>تگ و ارجاع فوری به {isCyber ? 'پلیس فتا' : 'پلیس آگاهی'}</span>
            </button>
          </div>
        )}
      </div>

      {/* 9-Step Task Processing */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>فرآیند ۹ گانه انجام کار (Task Processing)</span>
          </div>
          <span className="tabular-nums text-[11px] font-bold text-blue-700">
            گام فعال: {toPersianDigits(activeStep)} از ۹
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-9">
          {TASK_PROCESSING_STEPS.map((st) => {
            const done = st.step < activeStep;
            const current = st.step === activeStep;
            return (
              <button
                key={st.step}
                type="button"
                onClick={() => onSelectStep(st.step)}
                title={st.summary}
                className={`flex min-h-[42px] flex-col items-center justify-center rounded-xl border px-1.5 py-1 text-center transition ${
                  current
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-500 hover:border-slate-300'
                }`}
              >
                <span className="tabular-nums text-[10px] font-extrabold">{st.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
          <strong className="text-slate-900">
            {TASK_PROCESSING_STEPS[Math.max(0, activeStep - 1)]?.title}:{' '}
          </strong>
          {TASK_PROCESSING_STEPS[Math.max(0, activeStep - 1)]?.summary}
        </div>
      </div>

      {/* Case SLA Golden Time Strip */}
      <div
        className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${
          intel.sla.delayClassification === 'infra_bottleneck'
            ? 'border-amber-200 bg-amber-50/50'
            : intel.sla.delayClassification === 'officer_action_needed'
            ? 'border-rose-200 bg-rose-50/50'
            : 'border-emerald-200 bg-emerald-50/40'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Clock className="h-4 w-4 text-slate-700 shrink-0" />
            <span>کنترل زمان و SLA: {intel.sla.delayTitle}</span>
          </div>
          <span className="tabular-nums text-[11px] font-extrabold text-slate-800">
            {intel.sla.remainingTimeLabel}
          </span>
        </div>
        <div className="tabular-nums text-[11px] text-slate-700">
          {intel.sla.ruleApplied} · {intel.sla.goldenTimeWindow}
        </div>
        <div className="text-[11px] text-slate-600">{intel.sla.delayReason}</div>
        {intel.sla.sharedStationBottleneck && (
          <div className="text-[11px] font-bold text-amber-900">
            هشدار ساختاری: {intel.sla.sharedStationBottleneck}
          </div>
        )}
      </div>
    </div>
  );
};

function metaOrUnitType(unitText: string): 'fata' | 'agahi' | 'station' {
  if (unitText.includes('فتا')) return 'fata';
  if (unitText.includes('آگاهی')) return 'agahi';
  return 'station';
}

// 3. Interactive Internal & External System Inquiry Console
export const OfficerInquiryConsolePanel: React.FC<{
  item: SepehrTrackedCase;
  fetchedIds: Record<string, string>;
  onFetchInquiry: (inq: SystemInquiryDef, resultText: string) => void;
}> = ({ item, fetchedIds, onFetchInquiry }) => {
  const [groupFilter, setGroupFilter] = useState<'all' | InquiryScopeGroup>('all');

  const visibleInquiries = SYSTEM_INQUIRY_CATALOG.filter((inq) =>
    groupFilter === 'all' ? true : inq.group === groupFilter
  );

  const getGroupIcon = (group: InquiryScopeGroup) => {
    if (group === 'internal_faraja') return <ShieldCheck className="h-4 w-4" />;
    if (group === 'external_instant') return <Globe className="h-4 w-4" />;
    return <Gavel className="h-4 w-4" />;
  };

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: 'all' as const, label: 'همه استعلام‌ها (۱۸ سامانه)' },
          { id: 'internal_faraja' as const, label: 'درونسازمانی فراجا (آنی)' },
          { id: 'external_instant' as const, label: 'برونسازمانی سیستمی/آنی' },
          { id: 'external_judicial' as const, label: 'برونسازمانی با دستور قضایی' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setGroupFilter(tab.id)}
            className={`inline-flex min-h-[38px] shrink-0 items-center rounded-xl px-3 text-[11px] font-bold transition whitespace-nowrap ${
              groupFilter === tab.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleInquiries.map((inq) => {
          const isFetched = Boolean(fetchedIds[inq.id]) || inq.defaultFetched;
          const resultText = fetchedIds[inq.id] || (inq.defaultFetched ? inq.detailText(item) : '');
          const isJudicial = inq.requiresJudicialOrder;

          return (
            <div
              key={inq.id}
              className={`flex flex-col justify-between gap-2 rounded-2xl border p-3 text-xs transition ${
                isFetched
                  ? 'border-emerald-200 bg-emerald-50/35'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      inq.group === 'internal_faraja'
                        ? 'bg-blue-50 text-blue-700'
                        : inq.group === 'external_instant'
                        ? 'bg-teal-50 text-teal-700'
                        : 'bg-purple-50 text-purple-700'
                    }`}
                  >
                    {getGroupIcon(inq.group)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-slate-900">{inq.title}</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {inq.orgLabel} ·{' '}
                      <span className={isJudicial ? 'font-bold text-purple-700' : 'font-bold text-teal-700'}>
                        {isJudicial ? 'نیازمند دستور قضایی' : 'آنی و برخط'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onFetchInquiry(inq, inq.detailText(item))}
                  className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition whitespace-nowrap ${
                    isFetched
                      ? 'border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                      : isJudicial
                      ? 'bg-purple-700 text-white hover:bg-purple-800'
                      : 'bg-[#1D5BF0] text-white hover:bg-[#1649C7]'
                  }`}
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{isFetched ? 'به‌روزرسانی' : isJudicial ? 'درخواست قضایی' : 'اخذ استعلام'}</span>
                </button>
              </div>

              <div className="rounded-xl bg-white/90 px-2.5 py-2 text-[11px] leading-relaxed text-slate-700 border border-slate-100">
                {isFetched ? resultText : inq.sampleSummary(item)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 4. Independent Tagharob (Proximity) & Biological Clock Panel
export const OfficerTagharobPanel: React.FC<{
  item: SepehrTrackedCase;
  intel: OfficerCaseIntelligence;
}> = ({ item, intel }) => {
  const getAxisIcon = (id: string) => {
    if (id === 'tagh-ankle') return <Fingerprint className="h-4.5 w-4.5" />;
    if (id === 'tagh-mobile') return <Smartphone className="h-4.5 w-4.5" />;
    if (id === 'tagh-plate') return <Camera className="h-4.5 w-4.5" />;
    return <Radar className="h-4.5 w-4.5" />;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-xs">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="font-extrabold text-indigo-950">
              تحلیل مستقل تقرب (تقاطع‌گیری هوشمند اقلام، مکان و زمان)
            </div>
            <div className="mt-0.5 text-[11px] text-indigo-800">
              تحلیل مستقل از «اخذ اظهارات»؛ تطبیق خودکار پابند، دکل BTS، پلاک‌خوان و پاتوق دستگیری
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            triggerOfficerAiPrompt(
              `برای پرونده ${item.trackingCode} (${item.title}) بر اساس داده‌های تقرب (پابند الکترونیک، دکل BTS موبایل اطرافیان، دوربین پلاک‌خوان و ساعت بیولوژیکی)، ادله را تطبیق بده و اولویت بررسی افسر را پیشنهاد کن.`
            )
          }
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-[11px] font-extrabold text-white transition hover:bg-slate-800 whitespace-nowrap"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>تحلیل تقرب با دستیار هوشمند</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {intel.tagharobAxes.map((ax) => (
          <div
            key={ax.id}
            className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    ax.matchLevel === 'high'
                      ? 'bg-rose-50 text-rose-700'
                      : ax.matchLevel === 'medium'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {getAxisIcon(ax.id)}
                </div>
                <div>
                  <div className="font-extrabold text-slate-900">{ax.title}</div>
                  <div className="text-[10px] text-slate-500">{ax.subtitle}</div>
                </div>
              </div>
              <span
                className={`shrink-0 text-[10px] font-extrabold ${
                  ax.matchLevel === 'high'
                    ? 'text-rose-700'
                    : ax.matchLevel === 'medium'
                    ? 'text-blue-700'
                    : 'text-slate-500'
                }`}
              >
                {ax.statusLabel}
              </span>
            </div>
            <p className="rounded-xl bg-slate-50/90 p-2.5 text-[11px] leading-relaxed text-slate-700">
              {ax.finding}
            </p>
          </div>
        ))}
      </div>

      {/* Biological Clock Analysis */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Activity className="h-4 w-4 text-teal-600" />
            <span>ساعت بیولوژیکی (تحلیل جامع زمان، مکان، افراد و اموال)</span>
          </div>
          <span className="text-[10px] font-bold text-slate-500">بازه ۷ روز گذشته</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-800">
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
              <span>نقطه خواب (محل استراحت شبانه)</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              {intel.biologicalClock.sleepPoint}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-800">
              <MapPin className="h-3.5 w-3.5 text-teal-600" />
              <span>چرخه حرکت و فعالیت روزانه</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              {intel.biologicalClock.movementCycle}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// 5. Matched Items, Persons Profiling (Criminal/Ankle Monitor/Repeat) & Statements Verification
export const OfficerPersonsAndStatementsPanel: React.FC<{
  intel: OfficerCaseIntelligence;
  customPersons: CasePersonProfile[];
  statementVerified: boolean;
  interviewMode: 'none' | 'in_person' | 'online_webinar';
  onAddPerson: (person: CasePersonProfile) => void;
  onToggleVerifyStatements: () => void;
  onScheduleInterview: (mode: 'in_person' | 'online_webinar') => void;
}> = ({
  intel,
  customPersons,
  statementVerified,
  interviewMode,
  onAddPerson,
  onToggleVerifyStatements,
  onScheduleInterview,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRole, setNewRole] = useState('شاهد / مطلع');
  const [newName, setNewName] = useState('');
  const [newNationalId, setNewNationalId] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const allPersons = [...intel.persons, ...customPersons];

  const handleSavePerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddPerson({
      id: `per-custom-${Date.now()}`,
      roleLabel: newRole,
      fullName: newName.trim(),
      nationalId: toPersianDigits(newNationalId.trim() || 'ثبت در بررسی تکمیلی'),
      contact: toPersianDigits(newPhone.trim() || 'ثبت‌نشده'),
      address: 'استعلام خودکار از پست / ثنا',
      criminalHistory: 'استعلام برخط سوابق انجام شد',
      wantedStatus: 'بررسی در سامانه محرم',
      repeatPattern: 'طرف جدید پرونده',
      ankleMonitorStatus: 'بررسی پابند الکترونیک انجام شد',
      riskFlag: newRole.includes('متشاکی') ? 'attention' : 'clear',
    });
    setNewName('');
    setNewNationalId('');
    setNewPhone('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-3">
      {/* Matched Items */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
        <div className="flex items-center gap-2 font-extrabold text-slate-900">
          <Package className="h-4 w-4 text-sky-600" />
          <span>اقلام تزریق‌شده متناسب با موضوع پرونده</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {intel.matchedItems.map((it, i) => (
            <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
              <div className="font-extrabold text-slate-800">
                {it.label} · <span className="text-[10px] text-blue-700">{it.category}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-600">{it.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Persons & Criminal/Ankle Profiling */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Users className="h-4 w-4 text-indigo-600" />
            <span>احراز افراد، سوابق کیفری، تکرار جرم و پابند الکترونیک</span>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 hover:border-blue-300"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>افزودن شخص / شاهد / وکیل</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSavePerson}
            className="grid grid-cols-1 gap-2 rounded-xl border border-blue-200 bg-blue-50/40 p-3 sm:grid-cols-4"
          >
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-800"
            >
              <option value="شاهد / مطلع">شاهد / مطلع</option>
              <option value="متشاکی">متشاکی</option>
              <option value="نماینده حقوقی / وکیل">نماینده حقوقی / وکیل</option>
              <option value="وابسته درجه یک">وابسته درجه یک</option>
            </select>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="نام و نام خانوادگی..."
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px]"
            />
            <input
              type="text"
              value={newNationalId}
              onChange={(e) => setNewNationalId(toPersianDigits(e.target.value))}
              placeholder="کد ملی (اختیاری)"
              className="tabular-nums h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px]"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(toPersianDigits(e.target.value))}
                placeholder="شماره تماس"
                className="tabular-nums h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px]"
              />
              <button
                type="submit"
                className="h-9 shrink-0 rounded-lg bg-[#1D5BF0] px-3 text-[11px] font-bold text-white"
              >
                ثبت
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {allPersons.map((p) => (
            <div
              key={p.id}
              className={`rounded-xl border p-3 ${
                p.riskFlag === 'alert'
                  ? 'border-rose-200 bg-rose-50/40'
                  : p.riskFlag === 'attention'
                  ? 'border-amber-200 bg-amber-50/40'
                  : 'border-slate-200/80 bg-slate-50/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck
                    className={`h-4 w-4 shrink-0 ${
                      p.riskFlag === 'alert'
                        ? 'text-rose-600'
                        : p.riskFlag === 'attention'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  />
                  <span className="font-extrabold text-slate-900">{p.fullName}</span>
                  <span className="text-[11px] font-bold text-blue-700">({p.roleLabel})</span>
                </div>
                <span className="tabular-nums text-[11px] text-slate-600">
                  {p.nationalId} · {p.contact}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-slate-700 sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-900">سوابق کیفری: </span>
                  {p.criminalHistory}
                </div>
                <div>
                  <span className="font-bold text-slate-900">تحت تعقیب (محرم): </span>
                  {p.wantedStatus}
                </div>
                <div>
                  <span className="font-bold text-slate-900">الگوی تکرار: </span>
                  {p.repeatPattern}
                </div>
                <div>
                  <span className="font-bold text-slate-900">پابند الکترونیک: </span>
                  {p.ankleMonitorStatus}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Statements Authentication & Online/In-person Interview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Mic className="h-4 w-4 text-teal-600" />
            <span>اخذ، اصالت‌سنجی اظهارات و مصاحبه رفع ابهام</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleVerifyStatements}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition ${
                statementVerified
                  ? 'bg-emerald-600 text-white'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{statementVerified ? 'اصالت اظهارات تایید شد' : 'تایید اصالت اظهارات'}</span>
            </button>
            <button
              type="button"
              onClick={() => onScheduleInterview('online_webinar')}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition ${
                interviewMode === 'online_webinar'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-300'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              <span>مصاحبه آنلاین/وبیناری</span>
            </button>
            <button
              type="button"
              onClick={() => onScheduleInterview('in_person')}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition ${
                interviewMode === 'in_person'
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400'
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>دعوت حضوری کلانتری</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {intel.statementsSummary.map((st, idx) => (
            <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-extrabold text-slate-900">{st.party}</span>
                <span className="font-bold text-blue-700">{st.authenticityStatus}</span>
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">{st.channel}</div>
              <p className="mt-1 text-[11px] text-slate-700">{st.excerpt}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 6. Evidence (Audio/Video/Meta), Field Investigation, Enforcement & Judicial Return Cycle + Final Report
export const OfficerFieldJudicialReportPanel: React.FC<{
  item: SepehrTrackedCase;
  intel: OfficerCaseIntelligence;
  checkedFieldIds: Record<string, boolean>;
  checkedEnforcementIds: Record<string, boolean>;
  customReturnCycles: {
    cycleNo: number;
    authority: string;
    directive: string;
    status: string;
    date: string;
  }[];
  onToggleFieldCheck: (id: string) => void;
  onToggleEnforcementCheck: (id: string) => void;
  onAddReturnCycle: (authority: string, directive: string) => void;
  onCompileFinalJudgeReport: (reportText: string) => void;
}> = ({
  item,
  intel,
  checkedFieldIds,
  checkedEnforcementIds,
  customReturnCycles,
  onToggleFieldCheck,
  onToggleEnforcementCheck,
  onAddReturnCycle,
  onCompileFinalJudgeReport,
}) => {
  const [retAuth, setRetAuth] = useState(item.targetReferralUnit || 'شعبه دادیاری / دادسرا');
  const [retDirective, setRetDirective] = useState('');

  const allReturnCycles = [...intel.returnCycleHistory, ...customReturnCycles];

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const directive = retDirective.trim() || 'دستور تکمیلی و پیگیری قضایی ثبت گردید.';
    onAddReturnCycle(retAuth.trim() || 'مرجع قضایی ذی‌صلاح', directive);
    setRetDirective('');
  };

  const handleGenerateReport = () => {
    const summary = `گزارش نهایی جامع جهت ارائه به مقام محترم قضایی (${item.trackingCode}): مبدأ ورود «${intel.intakeChannel}»؛ اقلام و سوابق افراد در شاهکار و محرم احراز گردید؛ نتایج استعلامات برخط و تحلیل مستقل تقرب (پابند/BTS/پلاک‌خوان) به همراه گزارش معاینه محلی، کروکی و اظهارات طرفین پیوست و جهت صدور دستور مقتضی اعاده می‌گردد.`;
    onCompileFinalJudgeReport(summary);
  };

  return (
    <div className="space-y-3">
      {/* Digital & Scientific Evidence */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
        <div className="flex items-center gap-2 font-extrabold text-slate-900">
          <FileAudio className="h-4 w-4 text-violet-600" />
          <span>مستندات علمی و ادله دیجیتالی (تصویر، فیلم، صوت و متادیتا)</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {intel.digitalEvidence.map((ev) => (
            <div
              key={ev.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5"
            >
              <div>
                <div className="font-extrabold text-slate-900">
                  {ev.kind}: <span className="font-bold text-slate-700">{ev.title}</span>
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">منبع: {ev.source}</div>
              </div>
              <span
                className={`shrink-0 text-[10px] font-extrabold ${
                  ev.available ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {ev.available ? 'موجود' : 'در دست جمع‌آوری'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Field Investigation + Enforcement / Smart Patrol */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <MapPin className="h-4 w-4 text-blue-600" />
            <span>تحقیقات محلی، کروکی و بازبینی دوربین</span>
          </div>
          <div className="space-y-1.5">
            {intel.fieldInvestigationSteps.map((step) => {
              const checked =
                checkedFieldIds[step.id] !== undefined
                  ? checkedFieldIds[step.id]
                  : step.defaultDone;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onToggleFieldCheck(step.id)}
                  className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-right transition ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-blue-300'
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      checked ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <div className="font-bold text-slate-900">{step.label}</div>
                    <div className="text-[10px] text-slate-500">{step.detail}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <span>اقدامات انتظامی، کشف و گشت هوشمند</span>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-2.5 text-[11px] font-bold text-sky-900">
            <CarFront className="ml-1 inline h-3.5 w-3.5 text-sky-700" />
            {intel.smartPatrolStatus}
          </div>
          <div className="space-y-1.5">
            {intel.enforcementActions.map((act) => {
              const checked =
                checkedEnforcementIds[act.id] !== undefined
                  ? checkedEnforcementIds[act.id]
                  : act.defaultDone;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onToggleEnforcementCheck(act.id)}
                  className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-right transition ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200/80 bg-slate-50/60 hover:border-rose-300'
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      checked ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <div className="font-bold text-slate-900">{act.label}</div>
                    <div className="text-[10px] text-slate-500">{act.detail}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Judicial Return & Action Cycle (عودت و اقدام در همان کلاسه) + Comprehensive Judge Report */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Gavel className="h-4 w-4 text-purple-700" />
            <span>مکاتبات قضایی، گزارش نهایی قاضی و چرخه «عودت و اقدام»</span>
          </div>
          <button
            type="button"
            onClick={handleGenerateReport}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-[11px] font-extrabold text-white transition hover:bg-slate-800 whitespace-nowrap"
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>تنظیم گزارش نهایی جامع قاضی</span>
          </button>
        </div>

        {allReturnCycles.length > 0 && (
          <div className="space-y-1.5">
            {allReturnCycles.map((cyc) => (
              <div
                key={cyc.cycleNo}
                className="rounded-xl border border-purple-200 bg-purple-50/40 p-2.5 text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-purple-950">
                    نوبت {toPersianDigits(cyc.cycleNo)} عودت و اقدام · {cyc.authority}
                  </span>
                  <span className="tabular-nums font-bold text-purple-700">
                    {cyc.status} · {cyc.date}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">{cyc.directive}</p>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleReturnSubmit}
          className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 sm:grid-cols-[200px_1fr_auto]"
        >
          <input
            type="text"
            value={retAuth}
            onChange={(e) => setRetAuth(e.target.value)}
            placeholder="شعبه / مرجع قضایی"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px]"
          />
          <input
            type="text"
            value={retDirective}
            onChange={(e) => setRetDirective(e.target.value)}
            placeholder="ثبت دستور تکمیلی جدید عودت (جلب، احضار مجدد، تامین، استعلام تکمیلی)..."
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px]"
          />
          <button
            type="submit"
            className="h-9 rounded-lg bg-purple-700 px-3 text-[11px] font-bold text-white hover:bg-purple-800"
          >
            ثبت چرخه عودت
          </button>
        </form>
      </div>
    </div>
  );
};
