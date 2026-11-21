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
  label: string;
  sublabel: string;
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
  /** Active index in 0..4 (5-step pipeline) */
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
  const evTransfer = timeline.find(
    (t) =>
      t.actionStatus === 'transferred' ||
      t.actionStatus === 'judicial_referral' ||
      t.actionStatus === 'accepted'
  );
  const evCertOrExec = timeline.find(
    (t) => t.actionStatus === 'certificate_issued' || t.actionStatus === 'accepted'
  );
  const evClosed = timeline.find((t) => t.actionStatus === 'closed');

  const hasJudicialEvent =
    timeline.some((t) => t.actionStatus === 'judicial_referral') ||
    `${item.currentUnit || ''} ${item.targetReferralUnit || ''}`.includes('دادسرا') ||
    `${item.currentUnit || ''} ${item.targetReferralUnit || ''}`.includes('قضایی') ||
    `${item.currentUnit || ''} ${item.targetReferralUnit || ''}`.includes('دادگاه');

  const hasTransferred = timeline.some(
    (t) => t.actionStatus === 'transferred' || t.actionStatus === 'judicial_referral'
  );
  const hasIssuedCert = Boolean(
    item.certificates?.some((c) => c.requested !== false && c.issued)
  );

  // Determine 0..4 active stage index accurately so step-by-step progression reflects live updates
  let activeIdx = 1;
  if (isClosed) {
    activeIdx = 4;
  } else if (isWithdrawn) {
    activeIdx = 1;
  } else if (isPendingPrelim) {
    activeIdx = 0;
  } else if (isReturned) {
    activeIdx = 1;
  } else if (hasIssuedCert || (hasTransferred && evCertOrExec)) {
    activeIdx = 3;
  } else if (hasTransferred) {
    activeIdx = 2;
  } else {
    // Approved at station, awaiting referral / next operational step
    activeIdx = 1;
  }

  // Build 5 tailored, rich, domain-accurate stages per track
  let nodes: LinearStageNode[];
  let trackLabel = 'شکایت و اعلام جرم';
  let trackTagCls = 'bg-blue-50 text-blue-800 border-blue-200';

  if (track === 'judicial_order') {
    trackLabel = 'احکام قضایی';
    trackTagCls = 'bg-violet-50 text-violet-800 border-violet-200';
    nodes = [
      {
        id: 'n1',
        label: item.source === 'manual' ? 'ثبت در کلانتری' : 'ثبت در کلانتری مجازی',
        sublabel: 'ثبت حکم قضایی',
        icon: 'register',
        date: evPrelim?.date || item.createdAt,
        time: evPrelim?.time,
        accent: 'sky',
      },
      {
        id: 'n2',
        label: isReturned ? 'نیاز به تکمیل' : isWithdrawn ? 'انصراف' : 'تایید کلانتری',
        sublabel: isReturned ? 'برگشت به متقاضی' : 'تطبیق دستور قاضی',
        icon: isReturned ? 'returned' : isWithdrawn ? 'withdrawn' : 'station',
        date: evApproved?.date,
        time: evApproved?.time,
        accent: isReturned ? 'amber' : isWithdrawn ? 'rose' : 'indigo',
      },
      {
        id: 'n3',
        label: 'ثبت قضایی و ابلاغ',
        sublabel: 'تخصیص مأمور اجرا',
        icon: 'judicial',
        date: evTransfer?.date,
        time: evTransfer?.time,
        accent: 'violet',
      },
      {
        id: 'n4',
        label: 'اجرای حکم / صورت‌جلسه',
        sublabel: 'جلب، پلمپ یا فک پلمپ',
        icon: 'certificate',
        date: evCertOrExec?.date,
        time: evCertOrExec?.time,
        accent: 'purple',
      },
      {
        id: 'n5',
        label: 'مختومه و اعلام به دادگاه',
        sublabel: 'پایان عملیات اجرایی',
        icon: 'done',
        date: evClosed?.date,
        time: evClosed?.time,
        accent: 'emerald',
      },
    ];
  } else if (track === 'judicial_referral') {
    trackLabel = 'مرجوعه قضایی';
    trackTagCls = 'bg-purple-50 text-purple-800 border-purple-200';
    nodes = [
      {
        id: 'n1',
        label: item.source === 'manual' ? 'ثبت مرجوعه در کلانتری' : 'ثبت در کلانتری مجازی',
        sublabel: 'ثبت نامه مرجع قضایی',
        icon: 'register',
        date: evPrelim?.date || item.createdAt,
        time: evPrelim?.time,
        accent: 'sky',
      },
      {
        id: 'n2',
        label: isReturned ? 'سوال تکمیلی' : isWithdrawn ? 'انصراف' : 'تایید دبیرخانه کلانتری',
        sublabel: isReturned ? 'منتظر پاسخ شما' : 'ارجاع به افسر تحقیق',
        icon: isReturned ? 'returned' : isWithdrawn ? 'withdrawn' : 'station',
        date: evApproved?.date,
        time: evApproved?.time,
        accent: isReturned ? 'amber' : isWithdrawn ? 'rose' : 'indigo',
      },
      {
        id: 'n3',
        label: 'تحقیق و بررسی محلی',
        sublabel: 'مرجوعه در حال اقدام',
        icon: 'judicial',
        date: evTransfer?.date,
        time: evTransfer?.time,
        accent: 'purple',
      },
      {
        id: 'n4',
        label: 'تنظیم گزارش و ارسال',
        sublabel: 'اعاده به دادسرا / دادگاه',
        icon: 'certificate',
        date: evCertOrExec?.date,
        time: evCertOrExec?.time,
        accent: 'teal',
      },
      {
        id: 'n5',
        label: 'مختومه مرجوعه',
        sublabel: 'تحویل نتیجه نهایی',
        icon: 'done',
        date: evClosed?.date,
        time: evClosed?.time,
        accent: 'emerald',
      },
    ];
  } else if (track === 'police_service') {
    trackLabel = 'خدمات انتظامی و گواهی';
    trackTagCls = 'bg-teal-50 text-teal-800 border-teal-200';
    nodes = [
      {
        id: 'n1',
        label: item.source === 'manual' ? 'ثبت در کلانتری' : 'ثبت در کلانتری مجازی',
        sublabel: 'ثبت درخواست خدمت',
        icon: 'register',
        date: evPrelim?.date || item.createdAt,
        time: evPrelim?.time,
        accent: 'sky',
      },
      {
        id: 'n2',
        label: isReturned ? 'نیاز به تکمیل' : isWithdrawn ? 'انصراف' : 'بررسی و تایید کلانتری',
        sublabel: isReturned ? 'برگشت به متقاضی' : 'احراز مدارک و استعلام',
        icon: isReturned ? 'returned' : isWithdrawn ? 'withdrawn' : 'station',
        date: evApproved?.date,
        time: evApproved?.time,
        accent: isReturned ? 'amber' : isWithdrawn ? 'rose' : 'blue',
      },
      {
        id: 'n3',
        label: 'تایید سیستمی و ارجاع',
        sublabel: 'هماهنگی واحد مرتبط',
        icon: 'unit',
        date: evTransfer?.date,
        time: evTransfer?.time,
        accent: 'indigo',
      },
      {
        id: 'n4',
        label: 'صدور گواهی / مجوز',
        sublabel: hasIssuedCert ? 'آماده دریافت زیر پرونده' : 'آماده‌سازی گواهی رسمی',
        icon: 'certificate',
        date: evCertOrExec?.date,
        time: evCertOrExec?.time,
        accent: 'teal',
      },
      {
        id: 'n5',
        label: 'تکمیل و مختومه',
        sublabel: 'پایان خدمت انتظامی',
        icon: 'done',
        date: evClosed?.date,
        time: evClosed?.time,
        accent: 'emerald',
      },
    ];
  } else {
    // Crime complaint
    trackLabel = 'پرونده شکایت';
    trackTagCls = 'bg-rose-50 text-rose-800 border-rose-200';
    nodes = [
      {
        id: 'n1',
        label: item.source === 'manual' ? 'ثبت حضوری در کلانتری' : 'ثبت در کلانتری مجازی',
        sublabel: 'ثبت اولیه شکایت',
        icon: 'register',
        date: evPrelim?.date || item.createdAt,
        time: evPrelim?.time,
        accent: 'sky',
      },
      {
        id: 'n2',
        label: isReturned ? 'برگشت برای سوال' : isWithdrawn ? 'انصراف' : 'تایید کلانتری',
        sublabel: isReturned ? 'منتظر پاسخ شهروند' : 'تایید افسر نگهبان',
        icon: isReturned ? 'returned' : isWithdrawn ? 'withdrawn' : 'station',
        date: evApproved?.date,
        time: evApproved?.time,
        accent: isReturned ? 'amber' : isWithdrawn ? 'rose' : 'blue',
      },
      {
        id: 'n3',
        label: hasJudicialEvent ? 'مرجوعه قضایی' : 'ارجاع به یگان تخصصی',
        sublabel: hasJudicialEvent ? 'ارسال به مرجع قضایی' : 'آگاهی / فتا / دایره تجسس',
        icon: hasJudicialEvent ? 'judicial' : 'unit',
        date: evTransfer?.date,
        time: evTransfer?.time,
        accent: hasJudicialEvent ? 'purple' : 'indigo',
      },
      {
        id: 'n4',
        label: hasIssuedCert ? 'صدور گواهی و اقدام' : 'تحقیقات و صدور گواهی',
        sublabel: hasIssuedCert ? 'گواهی رسمی صادر شد' : 'معرفی‌نامه و کشف',
        icon: 'certificate',
        date: evCertOrExec?.date,
        time: evCertOrExec?.time,
        accent: 'teal',
      },
      {
        id: 'n5',
        label: 'مختومه',
        sublabel: 'اعلام نتیجه نهایی',
        icon: 'done',
        date: evClosed?.date,
        time: evClosed?.time,
        accent: 'emerald',
      },
    ];
  }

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
    primaryLabel =
      track === 'judicial_order'
        ? 'مختومه · حکم قضایی اجرا شد'
        : track === 'judicial_referral'
        ? 'مختومه · مرجوعه قضایی تکمیل شد'
        : track === 'police_service'
        ? 'مختومه · گواهی و خدمت تکمیل شد'
        : 'مختومه · رسیدگی به پایان رسید';
    stageHint = 'تمامی مراحل این پرونده در کلانتری و مرجع ذی‌ربط به اتمام رسیده است';
    labelCls = 'bg-emerald-100 text-emerald-900 border-emerald-300';
    dotCls = 'bg-emerald-600';
  } else if (isReturned) {
    primaryLabel =
      track === 'judicial_order'
        ? 'جاری · حکم قضایی (نیازمند تکمیل)'
        : track === 'judicial_referral'
        ? 'جاری · مرجوعه قضایی (برگشت برای سوال)'
        : 'جاری · برگشت از کلانتری برای سوال تکمیلی';
    stageHint = 'کلانتری سوال تکمیلی ارسال کرده و منتظر پاسخ شماست';
    labelCls = 'bg-amber-100 text-amber-950 border-amber-300';
    dotCls = 'bg-amber-500';
  } else if (isPendingPrelim) {
    if (track === 'judicial_order') {
      primaryLabel = 'جاری · ثبت‌شده قضایی (در انتظار تایید کلانتری)';
      stageHint = 'حکم قضایی در کلانتری مجازی (سپهر) ثبت شده و منتظر تطبیق کلانتری است';
      labelCls = 'bg-violet-100 text-violet-900 border-violet-300';
      dotCls = 'bg-violet-600';
    } else if (track === 'judicial_referral') {
      primaryLabel = 'جاری · مرجوعه قضایی (ثبت در کلانتری مجازی (سپهر))';
      stageHint = 'درخواست مرجوعه قضایی ثبت شده و در صف تایید دبیرخانه کلانتری است';
      labelCls = 'bg-purple-100 text-purple-900 border-purple-300';
      dotCls = 'bg-purple-600';
    } else if (track === 'police_service') {
      primaryLabel = 'جاری · خدمات انتظامی (ثبت‌شده در کلانتری مجازی (سپهر))';
      stageHint = 'درخواست خدمت در کلانتری مجازی (سپهر) ثبت و منتظر تایید و صدور گواهی کلانتری است';
      labelCls = 'bg-sky-100 text-sky-900 border-sky-300';
      dotCls = 'bg-sky-600';
    } else {
      primaryLabel = 'جاری · ثبت‌شده در کلانتری مجازی (سپهر)';
      stageHint = 'گزارش شما در کلانتری مجازی (سپهر) ثبت شده و در انتظار تایید اولیه کلانتری است';
      labelCls = 'bg-sky-100 text-sky-900 border-sky-300';
      dotCls = 'bg-sky-600';
    }
  } else {
    // Active & approved by station (or manually added from station)
    if (track === 'judicial_order') {
      primaryLabel = hasTransferred
        ? 'جاری · ثبت‌شده قضایی (در حال اجرا)'
        : 'جاری · ثبت‌شده قضایی (تاییدشده در کلانتری)';
      stageHint = 'دستور قضایی تایید شده و در دستور اقدام مأمور اجرای کلانتری است';
      labelCls = 'bg-violet-100 text-violet-900 border-violet-300';
      dotCls = 'bg-violet-600';
    } else if (track === 'judicial_referral' || hasJudicialEvent) {
      primaryLabel = 'جاری · مرجوعه قضایی';
      stageHint = 'پرونده در مسیر تحقیق و ارجاع قضایی بین کلانتری و دادسرا قرار دارد';
      labelCls = 'bg-purple-100 text-purple-900 border-purple-300';
      dotCls = 'bg-purple-600';
    } else if (track === 'police_service') {
      primaryLabel = hasIssuedCert
        ? 'جاری · خدمات انتظامی (گواهی صادر شد)'
        : 'جاری · خدمات انتظامی (تاییدشده در کلانتری)';
      stageHint = hasIssuedCert
        ? 'تایید کلانتری انجام شده و گواهی رسمی زیر پرونده قابل دریافت است'
        : 'درخواست خدمت شما در کلانتری تایید و در حال اقدام است';
      labelCls = 'bg-teal-100 text-teal-900 border-teal-300';
      dotCls = 'bg-teal-600';
    } else if (hasTransferred) {
      primaryLabel = 'جاری · ارجاع‌شده به یگان تخصصی';
      stageHint = `پرونده پس از تایید کلانتری به ${item.currentUnit || 'یگان تخصصی'} ارجاع و پذیرفته شده است`;
      labelCls = 'bg-indigo-100 text-indigo-900 border-indigo-300';
      dotCls = 'bg-indigo-600';
    } else {
      primaryLabel = 'جاری · ثبت‌شده در کلانتری';
      stageHint = 'پرونده در کلانتری تایید نهایی شده و در حال رسیدگی است';
      labelCls = 'bg-blue-100 text-blue-900 border-blue-300';
      dotCls = 'bg-blue-600';
    }
  }

  // Compute live "در انتظار: ..." status displayed directly across from «روند پرونده»
  let waitingForLabel = '';
  let waitingForCls = 'border-blue-200 bg-blue-50 text-blue-900';

  if (isWithdrawn) {
    waitingForLabel = 'متوقف‌شده · انصراف متقاضی';
    waitingForCls = 'border-rose-200 bg-rose-50 text-rose-800';
  } else if (isClosed) {
    waitingForLabel = 'تکمیل‌شده · مختومه';
    waitingForCls = 'border-emerald-200 bg-emerald-50 text-emerald-800';
  } else if (isReturned) {
    waitingForLabel = 'در انتظار: پاسخ تکمیلی شما به کلانتری';
    waitingForCls = 'border-amber-300 bg-amber-50 text-amber-950';
  } else if (isPendingPrelim) {
    if (track === 'judicial_order') {
      waitingForLabel = 'در انتظار: تطبیق حکم قضایی و تایید کلانتری';
      waitingForCls = 'border-violet-200 bg-violet-50 text-violet-900';
    } else if (track === 'judicial_referral') {
      waitingForLabel = 'در انتظار: تایید دبیرخانه کلانتری';
      waitingForCls = 'border-purple-200 bg-purple-50 text-purple-900';
    } else if (track === 'police_service') {
      waitingForLabel = 'در انتظار: تایید کلانتری و صدور گواهی';
      waitingForCls = 'border-sky-200 bg-sky-50 text-sky-900';
    } else {
      waitingForLabel = 'در انتظار: تایید افسر نگهبان کلانتری';
      waitingForCls = 'border-sky-200 bg-sky-50 text-sky-900';
    }
  } else if (activeIdx === 1) {
    if (track === 'judicial_order') {
      waitingForLabel = 'در انتظار: ثبت قضایی و تخصیص مأمور اجرا';
      waitingForCls = 'border-violet-200 bg-violet-50 text-violet-900';
    } else if (track === 'judicial_referral') {
      waitingForLabel = 'در انتظار: شروع تحقیقات محلی کلانتری';
      waitingForCls = 'border-purple-200 bg-purple-50 text-purple-900';
    } else if (track === 'police_service') {
      waitingForLabel = 'در انتظار: تایید سیستمی و صدور گواهی';
      waitingForCls = 'border-teal-200 bg-teal-50 text-teal-900';
    } else {
      waitingForLabel = `در انتظار: ارجاع به ${item.targetReferralUnit || 'یگان تخصصی'}`;
      waitingForCls = 'border-blue-200 bg-blue-50 text-blue-900';
    }
  } else if (activeIdx === 2) {
    if (track === 'judicial_order') {
      waitingForLabel = 'در انتظار: اجرای حکم و تنظیم صورت‌جلسه';
      waitingForCls = 'border-violet-200 bg-violet-50 text-violet-900';
    } else if (track === 'judicial_referral') {
      waitingForLabel = 'در انتظار: تنظیم گزارش و اعاده به دادگاه';
      waitingForCls = 'border-purple-200 bg-purple-50 text-purple-900';
    } else if (track === 'police_service') {
      waitingForLabel = 'در انتظار: صدور نهایی گواهی / مجوز';
      waitingForCls = 'border-teal-200 bg-teal-50 text-teal-900';
    } else {
      waitingForLabel = 'در انتظار: انجام تحقیقات و صدور گواهی';
      waitingForCls = 'border-indigo-200 bg-indigo-50 text-indigo-900';
    }
  } else {
    // activeIdx === 3
    if (track === 'judicial_order') {
      waitingForLabel = 'در انتظار: اعلام نتیجه اجرا به دادگاه و مختومه‌شدن';
      waitingForCls = 'border-violet-200 bg-violet-50 text-violet-900';
    } else if (track === 'judicial_referral') {
      waitingForLabel = 'در انتظار: ثبت وصول گزارش در دادگاه و مختومه‌شدن';
      waitingForCls = 'border-purple-200 bg-purple-50 text-purple-900';
    } else if (track === 'police_service') {
      waitingForLabel = 'در انتظار: تکمیل فرآیند و مختومه‌شدن خدمت';
      waitingForCls = 'border-teal-200 bg-teal-50 text-teal-900';
    } else {
      waitingForLabel = 'در انتظار: اعلام نتیجه نهایی و مختومه‌شدن پرونده';
      waitingForCls = 'border-emerald-200 bg-emerald-50 text-emerald-900';
    }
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
