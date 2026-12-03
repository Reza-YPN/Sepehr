import { SepehrTrackedCase } from '../types/sepehr';
import { toEnglishDigits } from './validators';

export type CaseTrackCategory =
  | 'judicial_order'
  | 'judicial_referral'
  | 'police_service'
  | 'complaint';

export type StageIconKey =
  | 'register'
  | 'station'
  | 'returned'
  | 'withdrawn'
  | 'unit'
  | 'judicial'
  | 'certificate'
  | 'done';

export interface LinearStageNode {
  id: string;
  stepNumber: number;
  label: string;
  sublabel: string;
  detailTitle: string;
  detailText: string;
  actorLabel: string;
  icon: StageIconKey;
  date?: string;
  time?: string;
  accent: 'sky' | 'blue' | 'indigo' | 'violet' | 'purple' | 'teal' | 'emerald' | 'amber' | 'rose';
}

export interface CaseStageVisualInfo {
  track: CaseTrackCategory;
  trackLabel: string;
  /** Primary colorful label displayed prominently at the top of the case record */
  primaryLabel: string;
  /** Short badge explanation of current position */
  stageHint: string;
  /** Explicit text showing what the case is currently waiting for (displayed across from «روند پرونده») */
  waitingForLabel: string;
  /** Styling classes for the waiting-for badge */
  waitingForCls: string;
  /** Tailwind classes for the colorful primary label */
  labelCls: string;
  /** Tailwind classes for the thin top accent indicator or dot */
  dotCls: string;
  /** Tailwind classes for the secondary category tag */
  trackTagCls: string;
  /** Active index in 0..6 (7-step pipeline) */
  activeIdx: number;
  isWithdrawn: boolean;
  isClosed: boolean;
  isPendingPrelim: boolean;
  isReturned: boolean;
  nodes: LinearStageNode[];
}

// احکام و دستورات قضایی: جلب، توقیف/پلمپ و فک پلمپ، خلع ید، تخلیه، جهیزیه، کارشناسی اموال، اعزام متهم، ابلاغ
const JUDICIAL_ORDER_CODES = new Set([
  'SV-14',
  'SV-15',
  'SV-16',
  'SV-24',
  'SV-26',
  'SV-27',
  'SV-28',
  'SV-36',
  'SV-39',
  'SV-40',
]);

// مرجوعه قضایی و تحقیقات ارجاعی دادسرا و دادگاه
const JUDICIAL_REFERRAL_CODES = new Set([
  'SV-17',
  'SV-18',
  'SV-20',
  'SV-21',
  'SV-22',
  'SV-23',
  'SV-33',
]);

// خدمات انتظامی، گواهی‌ها، حمل اثاثیه، تایید عکس، مفقودی، ترخیص و امور سازمان‌ها
const POLICE_SERVICE_CODES = new Set([
  'SV-01',
  'SV-02',
  'SV-03',
  'SV-04',
  'SV-05',
  'SV-06',
  'SV-07',
  'SV-08',
  'SV-09',
  'SV-10',
  'SV-11',
  'SV-12',
  'SV-13',
  'SV-19',
  'SV-25',
  'SV-29',
  'SV-30',
  'SV-31',
  'SV-32',
  'SV-34',
  'SV-35',
  'SV-37',
  'SV-38',
]);

export function detectCaseTrack(item: SepehrTrackedCase): CaseTrackCategory {
  const code = item.caseTypeCode || '';
  if (JUDICIAL_ORDER_CODES.has(code)) return 'judicial_order';
  if (JUDICIAL_REFERRAL_CODES.has(code)) return 'judicial_referral';
  if (POLICE_SERVICE_CODES.has(code)) return 'police_service';

  // Fallback inspection by title / referral unit for manual cases
  const combined = `${item.title} ${item.currentUnit || ''} ${item.targetReferralUnit || ''}`;
  if (
    combined.includes('حکم جلب') ||
    combined.includes('پلمپ') ||
    combined.includes('توقیف') ||
    combined.includes('خلع ید') ||
    combined.includes('تخلیه') ||
    combined.includes('جهیزیه')
  ) {
    return 'judicial_order';
  }
  if (
    combined.includes('مرجوعه') ||
    combined.includes('تحقیق کفالت') ||
    combined.includes('صلاحیت') ||
    combined.includes('استعلام قضایی')
  ) {
    return 'judicial_referral';
  }
  if (
    code.startsWith('SV-') ||
    combined.includes('حمل اثاثیه') ||
    combined.includes('تایید عکس') ||
    combined.includes('گواهی') ||
    combined.includes('مفقودی') ||
    combined.includes('ترخیص')
  ) {
    return 'police_service';
  }
  return 'complaint';
}

export function getCaseStageVisualInfo(item: SepehrTrackedCase): CaseStageVisualInfo {
  const track = detectCaseTrack(item);
  const timeline = item.timeline || [];

  const isWithdrawn = item.status === 'withdrawn';
  const isClosed = item.status === 'closed';
  const isPendingPrelim = item.preliminaryStatus === 'pending_station';
  const isReturned = item.preliminaryStatus === 'returned_to_citizen';

  const evPrelim = timeline.find((t) => t.actionStatus === 'preliminary') || timeline[0];
  const evApproved = timeline.find(
    (t) =>
      t.actionStatus === 'approved' ||
      t.actionStatus === 'returned_question' ||
      t.actionStatus === 'withdrawn'
  );
  const evTransfer = timeline.find((t) => t.actionStatus === 'transferred');
  const evInvestigation = timeline.find(
    (t) =>
      t.actionStatus === 'investigation' ||
      t.actionStatus === 'accepted' ||
      t.actionStatus === 'certificate_issued'
  );
  const evJudicialOrder = timeline.find(
    (t) => t.actionStatus === 'judicial_order' || t.actionStatus === 'judicial_referral'
  );
  const evReturnAction = timeline.find((t) => t.actionStatus === 'return_and_action');
  const evClosed = timeline.find((t) => t.actionStatus === 'closed');

  const hasTransferred = Boolean(evTransfer || item.assignedDepartmentId);
  const hasInvestigation = Boolean(
    evInvestigation ||
      item.certificates?.some((c) => c.requested !== false && c.issued)
  );
  const hasJudicialOrder = Boolean(
    evJudicialOrder ||
      item.judicialDirectiveNumber ||
      (item.judicialRecords && item.judicialRecords.length > 0) ||
      `${item.currentUnit || ''} ${item.targetReferralUnit || ''}`.includes('دادسرا') ||
      `${item.currentUnit || ''} ${item.targetReferralUnit || ''}`.includes('قضایی')
  );
  const hasReturnAction = Boolean(
    item.judicialConfirmed ||
      timeline.some((t) => t.actionStatus === 'return_and_action')
  );

  // Determine 0..6 active stage index across the 7-step workflow
  let activeIdx = 1;
  if (isClosed) {
    activeIdx = 6;
  } else if (hasReturnAction) {
    activeIdx = 5;
  } else if (isWithdrawn) {
    activeIdx = 1;
  } else if (isPendingPrelim) {
    activeIdx = 0;
  } else if (isReturned) {
    activeIdx = 1;
  } else if (hasJudicialOrder) {
    activeIdx = 4;
  } else if (hasInvestigation) {
    activeIdx = 3;
  } else if (hasTransferred) {
    activeIdx = 2;
  } else {
    activeIdx = 1;
  }

  let trackLabel = 'پرونده شکایت';
  let trackTagCls = 'bg-rose-50 text-rose-800 border-rose-200';
  if (track === 'judicial_order') {
    trackLabel = 'احکام قضایی';
    trackTagCls = 'bg-violet-50 text-violet-800 border-violet-200';
  } else if (track === 'judicial_referral') {
    trackLabel = 'مرجوعه قضایی';
    trackTagCls = 'bg-purple-50 text-purple-800 border-purple-200';
  } else if (track === 'police_service') {
    trackLabel = 'خدمات انتظامی و گواهی';
    trackTagCls = 'bg-teal-50 text-teal-800 border-teal-200';
  }

  const assignedUnitName =
    item.assignedDepartmentLabel || item.targetReferralUnit || 'دایره تخصصی کلانتری یا یگان تخصصی';

  const nodes: LinearStageNode[] = [
    {
      id: 'n1',
      stepNumber: 1,
      label: item.source === 'manual' ? 'ثبت اولیه در کلانتری' : 'ثبت اولیه در سپهر',
      sublabel: 'ثبت اظهارات و احراز هویت',
      detailTitle: 'مرحله ۱: ثبت اولیه پرونده در سامانه سپهر',
      detailText:
        item.source === 'manual'
          ? `پرونده با کد رهگیری ${item.trackingCode} به صورت حضوری در ${item.station} ثبت و به کارتابل پیگیری اضافه شده است.`
          : `اطلاعات شکایت/درخواست، تصویر زنده چهره جهت احراز هویت دقیق و استعلام‌های برخط اولیه در سامانه سپهر ثبت و برای بررسی به ${item.station} ارسال شده است.`,
      actorLabel: item.beneficiary?.fullName || 'متقاضی / سامانه سپهر',
      icon: 'register',
      date: evPrelim?.date || item.createdAt,
      time: evPrelim?.time,
      accent: 'sky',
    },
    {
      id: 'n2',
      stepNumber: 2,
      label: isReturned ? 'نیاز به تکمیل' : isWithdrawn ? 'انصراف' : 'تایید اولیه افسر ارجاع',
      sublabel: isReturned ? 'برگشت سوال تکمیلی' : 'بررسی صحت و تایید اولیه',
      detailTitle: 'مرحله ۲: بررسی و تایید اولیه افسر ارجاع کلانتری',
      detailText: isReturned
        ? `افسر بررسی‌کننده کلانتری سوال یا نقص تکمیلی زیر را ارسال کرده و منتظر پاسخ شماست: «${item.returnedQuestion || 'تکمیل اطلاعات پرونده'}»`
        : isWithdrawn
        ? `پرونده با درخواست انصراف متقاضی متوقف و در بایگانی انصرافی ثبت شده است.`
        : `افسر ارجاع ${item.station} صحت اطلاعات و مدارک پرونده را بررسی و تایید اولیه نموده تا مسیر تخصصی ادامه کار مشخص شود.`,
      actorLabel: item.referredByName || `افسر ارجاع ${item.station}`,
      icon: isReturned ? 'returned' : isWithdrawn ? 'withdrawn' : 'station',
      date: evApproved?.date || evTransfer?.date,
      time: evApproved?.time || evTransfer?.time,
      accent: isReturned ? 'amber' : isWithdrawn ? 'rose' : 'blue',
    },
    {
      id: 'n3',
      stepNumber: 3,
      label: 'انتقال به دایره یا یگان تخصصی',
      sublabel: 'دوایر ۶گانه / فتا، آگاهی، مواد مخدر...',
      detailTitle: 'مرحله ۳: انتقال به دایره تخصصی کلانتری یا یگان برون‌سازمانی',
      detailText: hasTransferred
        ? `پرونده برای رسیدگی تخصصی به «${assignedUnitName}» (یا یگان‌های تخصصی نظیر پلیس فتا، پلیس آگاهی، پلیس مبارزه با مواد مخدر و راهور) ارجاع و پذیرفته شده است.`
        : `پس از تایید اولیه افسر ارجاع، پرونده متناسب با موضوع به یکی از دوایر شش‌گانه کلانتری (تجسس، قضایی، اطلاعات، پیشگیری، اجتماعی، اداری) یا یگان‌های تخصصی نظیر فتا، آگاهی و مبارزه با مواد مخدر منتقل می‌شود.`,
      actorLabel: assignedUnitName,
      icon: 'unit',
      date: evTransfer?.date,
      time: evTransfer?.time,
      accent: 'indigo',
    },
    {
      id: 'n4',
      stepNumber: 4,
      label: 'انجام تحقیقات اولیه',
      sublabel: 'تحقیق میدانی و تکمیل مستندات',
      detailTitle: 'مرحله ۴: انجام تحقیقات اولیه، استعلامات و کارشناسی',
      detailText:
        evInvestigation?.description ||
        'کارشناسان و مأموران دایره/یگان تخصصی نسبت به انجام تحقیقات اولیه، بازدید محل، بررسی دوربین‌های مداربسته، استعلامات سامانه‌ای (راهور، بیمه مرکزی، همتا) و تنظیم گزارش مقدماتی اقدام می‌کنند.',
      actorLabel: evInvestigation?.unit || assignedUnitName,
      icon: 'certificate',
      date: evInvestigation?.date,
      time: evInvestigation?.time,
      accent: 'teal',
    },
    {
      id: 'n5',
      stepNumber: 5,
      label: 'اخذ دستور مرجع قضایی / دادسرا',
      sublabel: 'استعلام قضایی (در صورت نیاز)',
      detailTitle: 'مرحله ۵: استعلام و اخذ دستور از مرجع قضایی یا دادستانی',
      detailText: hasJudicialOrder
        ? `${evJudicialOrder?.description || 'گزارش مقدماتی به مرجع قضایی/دادسرا ارسال و دستور قضایی صادر گردید.'}${
            item.judicialDirectiveNumber
              ? ` (شماره دستور/نامه قضایی: ${item.judicialDirectiveNumber})`
              : ''
          }`
        : 'در پرونده‌هایی که مستلزم دستور مقام قضایی است (از جمله استعلام مخابراتی و بانکی، حکم جلب، مسدودی، یا تایید مرجوعه قضایی برای بیمه سرقت)، گزارش اولیه به دادسرا/قوه قضاییه ارسال و دستور لازم اخذ می‌گردد.',
      actorLabel: 'مرجع محترم قضایی / دادسرا',
      icon: 'judicial',
      date: evJudicialOrder?.date,
      time: evJudicialOrder?.time,
      accent: 'purple',
    },
    {
      id: 'n6',
      stepNumber: 6,
      label: 'عودت و اقدام (اجرای دستور قضایی)',
      sublabel: 'اجرای دستور قضایی در کلانتری',
      detailTitle: 'مرحله ۶: عودت و اقدام — اجرای دستور قضایی توسط کلانتری',
      detailText: item.judicialConfirmed || hasReturnAction || isClosed
        ? `مرجوعه و دستور مقام قضایی تایید و برای عودت و اقدام به ${item.station} ابلاغ و اجرا شده است؛ خدمات وابسته (از جمله درخواست گواهی بیمه سرقت در پرونده‌های مشمول) نیز در همین مرحله فعال می‌شود.`
        : 'پس از صدور و تایید دستور قضایی (مرجوعه قضایی)، پرونده جهت اجرای دستور به کلانتری عودت داده می‌شود تا عملیات اجرایی («عودت و اقدام») و صدور گواهی‌های تکمیلی انجام شود.',
      actorLabel: `${item.station} (واحد اجرا)`,
      icon: 'judicial',
      date:
        evReturnAction?.date ||
        (item.judicialConfirmedAt ? item.judicialConfirmedAt.split(' · ')[0] : undefined),
      time: evReturnAction?.time,
      accent: 'violet',
    },
    {
      id: 'n7',
      stepNumber: 7,
      label: 'نتیجه نهایی و مختومه',
      sublabel: isClosed ? 'پرونده مختومه شد' : 'اعلام نتیجه و بایگانی نهایی',
      detailTitle: 'مرحله ۷: اعلام نتیجه نهایی و مختومه‌شدن پرونده',
      detailText: isClosed
        ? `تمامی مراحل رسیدگی در ${item.station} به پایان رسید و پرونده با ثبت نتیجه نهایی «${
            item.closingSummary || item.stageLabel
          }» مختومه و در سوابق ثبت گردید.`
        : 'پس از تکمیل عملیات عودت و اقدام، صدور گواهی‌های موردنیاز و ارائه گزارش نهایی به مقام قضایی، رئیس دایره نتیجه نهایی را ثبت کرده و پرونده رسماً مختومه می‌شود.',
      actorLabel: `${item.assignedDepartmentLabel || item.station} (اختتام نهایی)`,
      icon: 'done',
      date: evClosed?.date,
      time: evClosed?.time,
      accent: 'emerald',
    },
  ];

  // Dynamic colorful primary status label synchronized strictly with pipeline state & track
  let primaryLabel = '';
  let stageHint = '';
  let labelCls = 'bg-blue-100 text-blue-900 border-blue-300';
  let dotCls = 'bg-blue-600';

  if (isWithdrawn) {
    primaryLabel = 'انصرافی · ثبت انصراف شهروند';
    stageHint = 'پیگیری این پرونده با درخواست انصراف شما متوقف شده است';
    labelCls = 'bg-rose-100 text-rose-900 border-rose-300';
    dotCls = 'bg-rose-600';
  } else if (isClosed) {
    primaryLabel = 'مختومه · نتیجه نهایی و تکمیل رسیدگی';
    stageHint = 'تمامی مراحل رسیدگی، عودت و اقدام و اعلام نتیجه نهایی به پایان رسیده است';
    labelCls = 'bg-emerald-100 text-emerald-900 border-emerald-300';
    dotCls = 'bg-emerald-600';
  } else if (isReturned) {
    primaryLabel = 'جاری · برگشت از کلانتری برای سوال تکمیلی';
    stageHint = 'کلانتری سوال تکمیلی ارسال کرده و منتظر پاسخ شماست';
    labelCls = 'bg-amber-100 text-amber-950 border-amber-300';
    dotCls = 'bg-amber-500';
  } else if (isPendingPrelim) {
    primaryLabel = 'جاری · ثبت اولیه در سامانه سپهر';
    stageHint = `پرونده در سامانه سپهر ثبت شده و در انتظار تایید اولیه افسر ارجاع ${item.station} است`;
    labelCls = 'bg-sky-100 text-sky-900 border-sky-300';
    dotCls = 'bg-sky-600';
  } else if (activeIdx === 5) {
    primaryLabel = 'جاری · عودت و اقدام (اجرای دستور قضایی)';
    stageHint = `دستور مرجع قضایی تایید و برای اجرا (عودت و اقدام) به ${item.station} ابلاغ شده است`;
    labelCls = 'bg-violet-100 text-violet-900 border-violet-300';
    dotCls = 'bg-violet-600';
  } else if (activeIdx === 4) {
    primaryLabel = 'جاری · استعلام و اخذ دستور مرجع قضایی';
    stageHint = 'پرونده جهت اخذ دستور قضایی و صدور مرجوعه به دادسرا / مرجع قضایی ارسال شده است';
    labelCls = 'bg-purple-100 text-purple-900 border-purple-300';
    dotCls = 'bg-purple-600';
  } else if (activeIdx === 3) {
    primaryLabel = 'جاری · انجام تحقیقات اولیه';
    stageHint = `تحقیقات اولیه و بررسی مستندات پرونده در ${item.currentUnit || assignedUnitName} در حال انجام است`;
    labelCls = 'bg-teal-100 text-teal-900 border-teal-300';
    dotCls = 'bg-teal-600';
  } else if (activeIdx === 2) {
    primaryLabel = 'جاری · ارجاع به دایره یا یگان تخصصی';
    stageHint = `پرونده پس از تایید افسر ارجاع به ${item.currentUnit || assignedUnitName} منتقل شده است`;
    labelCls = 'bg-indigo-100 text-indigo-900 border-indigo-300';
    dotCls = 'bg-indigo-600';
  } else {
    primaryLabel = 'جاری · تایید اولیه افسر ارجاع کلانتری';
    stageHint = 'پرونده در کلانتری تایید اولیه شده و آماده انتقال به دایره یا یگان تخصصی است';
    labelCls = 'bg-blue-100 text-blue-900 border-blue-300';
    dotCls = 'bg-blue-600';
  }

  let waitingForLabel = '';
  let waitingForCls = 'border-blue-200 bg-blue-50 text-blue-900';

  if (isWithdrawn) {
    waitingForLabel = 'متوقف‌شده · انصراف متقاضی';
    waitingForCls = 'border-rose-200 bg-rose-50 text-rose-800';
  } else if (isClosed) {
    waitingForLabel = 'تکمیل‌شده · نتیجه نهایی و مختومه';
    waitingForCls = 'border-emerald-200 bg-emerald-50 text-emerald-800';
  } else if (isReturned) {
    waitingForLabel = 'در انتظار: پاسخ تکمیلی شما به کلانتری';
    waitingForCls = 'border-amber-300 bg-amber-50 text-amber-950';
  } else if (activeIdx === 0) {
    waitingForLabel = 'در انتظار: تایید اولیه افسر ارجاع کلانتری';
    waitingForCls = 'border-sky-200 bg-sky-50 text-sky-900';
  } else if (activeIdx === 1) {
    waitingForLabel = `در انتظار: انتقال به ${assignedUnitName}`;
    waitingForCls = 'border-blue-200 bg-blue-50 text-blue-900';
  } else if (activeIdx === 2) {
    waitingForLabel = 'در انتظار: شروع تحقیقات اولیه و تکمیل مستندات';
    waitingForCls = 'border-indigo-200 bg-indigo-50 text-indigo-900';
  } else if (activeIdx === 3) {
    waitingForLabel = 'در انتظار: اخذ دستور مرجع قضایی / تنظیم گزارش نهایی';
    waitingForCls = 'border-teal-200 bg-teal-50 text-teal-900';
  } else if (activeIdx === 4) {
    waitingForLabel = 'در انتظار: تایید مرجوعه قضایی و عودت به کلانتری';
    waitingForCls = 'border-purple-200 bg-purple-50 text-purple-900';
  } else {
    waitingForLabel = 'در انتظار: ثبت نتیجه نهایی و مختومه‌شدن پرونده';
    waitingForCls = 'border-violet-200 bg-violet-50 text-violet-900';
  }

  return {
    track,
    trackLabel,
    primaryLabel,
    stageHint,
    waitingForLabel,
    waitingForCls,
    labelCls,
    dotCls,
    trackTagCls,
    activeIdx,
    isWithdrawn,
    isClosed,
    isPendingPrelim,
    isReturned,
    nodes,
  };
}

/** Sort helper: newest cases first (descending by createdAtTimestamp, then Persian date, then id) */
export function sortCasesNewestFirst(list: SepehrTrackedCase[]): SepehrTrackedCase[] {
  return [...list].sort((a, b) => {
    if (a.createdAtTimestamp && b.createdAtTimestamp && a.createdAtTimestamp !== b.createdAtTimestamp) {
      return b.createdAtTimestamp - a.createdAtTimestamp;
    }
    const dateA = toEnglishDigits(a.createdAt || '').replace(/[^\d]/g, '');
    const dateB = toEnglishDigits(b.createdAt || '').replace(/[^\d]/g, '');
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }
    return 0;
  });
}
