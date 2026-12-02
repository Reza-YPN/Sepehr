import {
  CaseHandlingScope,
  JudicialActionCategory,
  OfficerPriorityLevel,
  OutsourceAuthority,
  SepehrTrackedCase,
} from '../types/sepehr';
import { getCaseByCode } from '../data/sepehrCatalog';

export interface JudicialActionCategoryDef {
  id: JudicialActionCategory;
  label: string;
  description: string;
  subTypes: string[];
}

export const JUDICIAL_ACTION_TYPES: JudicialActionCategoryDef[] = [
  {
    id: 'execution_of_judgments',
    label: 'اجرای احکام',
    description: 'احکام قطعی و اجرائیه‌های قضایی ارسالی به کلانتری جهت اجرا',
    subTypes: [
      'جلب',
      'توقیف اموال (منقول و غیر منقول)',
      'پلمپ',
      'فک پلمپ',
      'تخلیه ملک',
      'تحویل/استرداد جهیزیه',
      'خلع ید',
      'رفع تصرف عدوانی',
      'قلع و قمع',
      'اجرائیه',
      'سایر احکام قضایی',
    ],
  },
  {
    id: 'service_of_papers',
    label: 'ابلاغ اوراق قضایی',
    description: 'ابلاغ رسمی اوراق و اخطاریه‌های مراجع قضایی به مخاطبان حوزه استحفاظی',
    subTypes: [
      'اخطاریه',
      'ابلاغ دادنامه',
      'احضاریه',
      'ابلاغ دادخواست',
      'اظهار نامه',
      'انواع قرار',
      'سایر ابلاغ اوراق قضایی',
    ],
  },
  {
    id: 'judicial_orders',
    label: 'اجرای دستورات قضایی',
    description: 'دستورات تحقیق، بازرسی، بدرقه و امور سرپرستی صادره از دادسرا و دادگاه',
    subTypes: [
      'دستگیری',
      'بازرسی (اماکن-منازل-اشیا)',
      'بدرقه محکومین از زندان',
      'معاینه یا تحقیق محلی',
      'ورود به منزل',
      'تحقیقات یا اظهارات، بازجویی',
      'ابقاء به کار',
      'صلاحیت اخلاقی',
      'تحقیق صلاحیت سرپرستی طفل مشترک',
      'امور مجانین',
      'ملاقات فرزند مشترک',
      'سرپرستی صغار',
      'بدرقه متهمین از یگان انتظامی',
      'سایر اجرای دستورات قضایی',
    ],
  },
];

export const JUDICIAL_RESULT_OPTIONS: string[] = [
  'در دست اجرا / تخصیص مأمور اجراکننده',
  'اجرا شد و صورت‌جلسه به مرجع قضایی اعاده گردید',
  'ابلاغ واقعی به مخاطب انجام شد',
  'ابلاغ قانونی (الصاق / تحویل به بستگان) انجام شد',
  'بدرقه و تحویل به مرجع قضایی / زندان انجام شد',
  'عدم حضور مخاطب / نشانی نادرست (گزارش اعاده)',
  'مختومه / موکول به نوبت جدید قضایی',
];

export interface PolicePlus10ServiceDef {
  id: string;
  caseCode: string;
  title: string;
  shortTag: string;
}

export const POLICE_PLUS_10_SERVICES: PolicePlus10ServiceDef[] = [
  {
    id: 'p10-photo',
    caseCode: 'SV-29',
    title: 'گواهی تأیید عکس',
    shortTag: 'تایید عکس',
  },
  {
    id: 'p10-insurance',
    caseCode: 'SV-04',
    title: 'تحقیقات جهت بیمه نامه',
    shortTag: 'تحقیقات بیمه',
  },
  {
    id: 'p10-lost-docs',
    caseCode: 'SV-31',
    title: 'فقدانی مدارک شناسایی',
    shortTag: 'فقدانی مدارک',
  },
  {
    id: 'p10-lost-phone',
    caseCode: 'SV-32',
    title: 'فقدانی گوشی همراه',
    shortTag: 'فقدانی گوشی',
  },
  {
    id: 'p10-judicial-turn',
    caseCode: 'SV-40',
    title: 'نوبت دهی احکام قضایی',
    shortTag: 'نوبت احکام قضایی',
  },
];

export interface OutsourceOptionDef {
  id: OutsourceAuthority;
  label: string;
  targetUnitDefault: string;
  description: string;
}

export const OUTSOURCE_AUTHORITIES: OutsourceOptionDef[] = [
  {
    id: 'forensic',
    label: 'سازمان پزشکی قانونی',
    targetUnitDefault: 'ریاست محترم سازمان پزشکی قانونی شهرستان',
    description: 'صدور معرفی‌نامه معاینه صدمات بدنی، ثبت طول درمان یا معاینات تخصصی',
  },
  {
    id: 'judicial',
    label: 'مرجع قضایی (دادسرا / دادگاه)',
    targetUnitDefault: 'دادسرای عمومی و انقلاب / شعبه قضایی ذی‌صلاح',
    description: 'اجرای احکام، ابلاغ اوراق قضایی، اجرای دستورات قضایی و اعاده مرجوعه',
  },
  {
    id: 'agahi',
    label: 'پلیس تخصصی آگاهی',
    targetUnitDefault: 'پلیس تخصصی آگاهی (دایره مبارزه با سرقت و جرایم جنایی)',
    description: 'ارجاع پرونده‌های سرقت خودرو/منزل/لوازم، جرایم مالی عمده و پیگیری کشف',
  },
  {
    id: 'fata',
    label: 'پلیس تخصصی فتا',
    targetUnitDefault: 'پلیس تخصصی فتا (فضای تولید و تبادل اطلاعات)',
    description: 'برداشت اینترنتی، هک، مزاحمت خط و پیامک، کلاهبرداری رایانه‌ای',
  },
  {
    id: 'rahvar_sanhab',
    label: 'پلیس راهور / بیمه مرکزی / همتا',
    targetUnitDefault: 'واحد ترخیص راهور، شرکت بیمه و سامانه همتا',
    description: 'ترخیص خودرو از پارکینگ، گواهی خسارت بیمه و ثبت سرقتی IMEI در همتا',
  },
  {
    id: 'welfare_municipality',
    label: 'بهزیستی / شهرداری / سازمان همکار',
    targetUnitDefault: 'سازمان بهزیستی / مرکز فوریت‌های اجتماعی و دستگاه ذی‌ربط',
    description: 'حمایت از کودکان و مددجویی، ساماندهی آسیب‌های اجتماعی یا امور شهری',
  },
];

export interface OfficerCaseAnalysis {
  handlingScope: CaseHandlingScope;
  scopeLabel: string;
  scopeDetail: string;
  outsourceCategory: OutsourceAuthority | null;
  outsourceLabel: string;
  priority: OfficerPriorityLevel;
  priorityLabel: string;
  priorityReason: string;
  priorityRank: number; // Lower number = higher priority in officer queue
  queueStateLabel: string;
  verificationChecklist: {
    id: string;
    label: string;
    verified: boolean;
    hint: string;
  }[];
}

const JUDICIAL_OUTSOURCE_CODES = new Set([
  'SV-14',
  'SV-15',
  'SV-16',
  'SV-17',
  'SV-18',
  'SV-20',
  'SV-21',
  'SV-22',
  'SV-23',
  'SV-24',
  'SV-26',
  'SV-27',
  'SV-28',
  'SV-33',
  'SV-36',
  'SV-39',
  'SV-40',
]);

const WELFARE_OUTSOURCE_CODES = new Set([
  'SV-06',
  'SV-07',
  'SV-08',
  'SV-09',
  'SV-10',
  'SV-11',
  'SV-12',
  'SV-13',
]);

const INTERNAL_ONLY_CODES = new Set([
  'SV-01',
  'SV-02',
  'SV-03',
  'SV-29',
  'SV-30',
  'SV-31',
  'SV-34',
  'SV-35',
  'SV-37',
  'SV-38',
]);

export function analyzeCaseForOfficer(item: SepehrTrackedCase): OfficerCaseAnalysis {
  const code = item.caseTypeCode || '';
  const caseDef = code ? getCaseByCode(code) : undefined;
  const hay = `${item.title} ${item.currentUnit || ''} ${item.targetReferralUnit || ''} ${
    item.outsourcedAuthorityLabel || ''
  } ${(item.certificates || []).map((c) => `${c.id} ${c.title} ${c.recipientAuthority || ''}`).join(' ')}`;

  // 1. Determine Internal vs Outsourced (برون‌سپاری)
  let outsourceCategory: OutsourceAuthority | null = null;
  let outsourceLabel = 'اقدام مستقیم کلانتری محل';
  let handlingScope: CaseHandlingScope = item.handlingScopeOverride || 'internal';

  if (
    hay.includes('پزشکی قانونی') ||
    hay.includes('FORENSIC') ||
    code === 'CR-19' ||
    code === 'CR-20'
  ) {
    outsourceCategory = 'forensic';
    outsourceLabel = 'معرفی به پزشکی قانونی';
    handlingScope = item.handlingScopeOverride || 'outsourced';
  } else if (
    JUDICIAL_OUTSOURCE_CODES.has(code) ||
    hay.includes('دادسرا') ||
    hay.includes('دادگاه') ||
    hay.includes('مرجع قضایی') ||
    hay.includes('دادیاری') ||
    hay.includes('حکم جلب') ||
    hay.includes('مرجوعه')
  ) {
    outsourceCategory = 'judicial';
    outsourceLabel = 'ارجاع / مکاتبه قضایی';
    handlingScope = item.handlingScopeOverride || 'outsourced';
  } else if (
    code === 'CR-13' ||
    code === 'CR-24' ||
    code === 'CR-26' ||
    code === 'CR-27' ||
    hay.includes('فتا') ||
    hay.includes('FATA')
  ) {
    outsourceCategory = 'fata';
    outsourceLabel = 'ارجاع به پلیس فتا';
    handlingScope = item.handlingScopeOverride || 'outsourced';
  } else if (
    WELFARE_OUTSOURCE_CODES.has(code) ||
    hay.includes('بهزیستی') ||
    hay.includes('شهرداری') ||
    hay.includes('اورژانس اجتماعی')
  ) {
    outsourceCategory = 'welfare_municipality';
    outsourceLabel = 'ارجاع به سازمان همکار / بهزیستی';
    handlingScope = item.handlingScopeOverride || 'outsourced';
  } else if (
    code === 'CR-01' ||
    code === 'CR-02' ||
    code === 'CR-03' ||
    code === 'CR-05' ||
    code === 'CR-07' ||
    code === 'CR-08' ||
    code === 'CR-12' ||
    code === 'CR-15' ||
    code === 'CR-17' ||
    code === 'CR-18' ||
    hay.includes('آگاهی')
  ) {
    outsourceCategory = 'agahi';
    outsourceLabel = 'ارجاع به پلیس آگاهی';
    handlingScope = item.handlingScopeOverride || 'outsourced';
  } else if (
    code === 'SV-04' ||
    code === 'SV-05' ||
    code === 'SV-25' ||
    code === 'SV-32' ||
    code === 'CR-04' ||
    hay.includes('بیمه') ||
    hay.includes('پارکینگ') ||
    hay.includes('همتا') ||
    hay.includes('HAMTA')
  ) {
    outsourceCategory = 'rahvar_sanhab';
    outsourceLabel = 'مکاتبه راهور / بیمه / همتا';
    handlingScope = item.handlingScopeOverride || 'outsourced';
  } else if (INTERNAL_ONLY_CODES.has(code)) {
    handlingScope = item.handlingScopeOverride || 'internal';
  } else if (item.outsourcedAuthorityLabel) {
    handlingScope = 'outsourced';
    outsourceLabel = item.outsourcedAuthorityLabel;
  }

  if (item.outsourcedAuthorityLabel && handlingScope === 'outsourced') {
    outsourceLabel = item.outsourcedAuthorityLabel;
  }

  const scopeLabel = handlingScope === 'outsourced' ? 'برون‌سپاری' : 'داخلی کلانتری';
  const scopeDetail =
    handlingScope === 'outsourced'
      ? item.outsourcedAuthorityLabel || item.targetReferralUnit || outsourceLabel
      : `رسیدگی و صدور در ${item.station}`;

  // 2. Determine Operational Priority (اولویت دید مأمور)
  let priority: OfficerPriorityLevel = 'normal';
  let priorityLabel = 'عادی';
  let priorityReason = 'رسیدگی در نوبت عادی دبیرخانه کلانتری';

  const isUrgentType =
    Boolean(caseDef?.urgent110Note) ||
    code === 'CR-19' ||
    code === 'CR-20' ||
    code === 'CR-29' ||
    code === 'CR-34' ||
    code === 'SV-27' ||
    code === 'SV-37' ||
    hay.includes('کودک‌آزاری') ||
    hay.includes('حکم جلب') ||
    hay.includes('آتش‌سوزی') ||
    hay.includes('پزشکی قانونی');

  const citizenJustReplied =
    item.status === 'active' &&
    item.preliminaryStatus === 'approved' &&
    item.timeline?.[item.timeline.length - 1]?.actionStatus === 'citizen_replied';

  if (item.status === 'active' && isUrgentType) {
    priority = 'urgent';
    priorityLabel = 'فوری / ضرب‌الاجل';
    priorityReason =
      code === 'CR-19' || code === 'CR-20'
        ? 'نیاز به معاینه فوری پزشکی قانونی پیش از محو آثار جراحت'
        : code === 'SV-27'
        ? 'اجرای دستور قضایی و حکم جلب دارای اولویت اجرایی'
        : 'موضوع دارای ریسک فوری و نیازمند تصمیم سریع افسر ارجاع';
  } else if (
    item.status === 'active' &&
    (item.preliminaryStatus === 'pending_station' ||
      citizenJustReplied ||
      handlingScope === 'outsourced' ||
      code === 'SV-40' ||
      code === 'SV-39')
  ) {
    priority = 'high';
    priorityLabel = 'اولویت بالا';
    priorityReason = citizenJustReplied
      ? 'شاکی پاسخ استعلام تکمیلی کلانتری را ارسال کرده و منتظر اقدام افسر است'
      : item.preliminaryStatus === 'pending_station'
      ? 'ثبت اولیه در صف بررسی افسر ارجاع کلانتری'
      : code === 'SV-40'
      ? 'درخواست نوبت‌دهی احکام قضایی ثبت‌شده از دفتر پلیس+۱۰'
      : 'نیازمند هماهنگی و مکاتبه برون‌سپاری با مرجع همکار';
  }

  // Queue sort rank (smaller = shows first to officer)
  let priorityRank = 50;
  if (item.status === 'closed' || item.status === 'withdrawn') {
    priorityRank = 90;
  } else if (priority === 'urgent' && item.preliminaryStatus === 'pending_station') {
    priorityRank = 1;
  } else if (priority === 'urgent') {
    priorityRank = 2;
  } else if (item.preliminaryStatus === 'pending_station') {
    priorityRank = 3;
  } else if (citizenJustReplied) {
    priorityRank = 4;
  } else if (item.preliminaryStatus === 'returned_to_citizen') {
    priorityRank = 6;
  } else if (handlingScope === 'outsourced') {
    priorityRank = 5;
  } else {
    priorityRank = 7;
  }

  // 3. Professional Law-Enforcement Queue Label
  let queueStateLabel = 'در جریان رسیدگی کلانتری';
  if (item.status === 'withdrawn') {
    queueStateLabel = 'مختومه با انصراف شاکی';
  } else if (item.status === 'closed') {
    queueStateLabel = 'مختومه و بایگانی کلانتری';
  } else if (item.preliminaryStatus === 'pending_station') {
    queueStateLabel = 'در صف بررسی و ارجاع اولیه';
  } else if (item.preliminaryStatus === 'returned_to_citizen') {
    queueStateLabel = 'نقص اظهارات · منتظر پاسخ شاکی';
  } else if (citizenJustReplied) {
    queueStateLabel = 'وصول پاسخ شاکی · آماده تصمیم افسر';
  } else if (handlingScope === 'outsourced') {
    queueStateLabel = `ارجاع / برون‌سپاری (${outsourceLabel})`;
  }

  // 4. Officer Verification Checklist
  const hasCertRequested = Boolean(item.certificates?.some((c) => c.requested !== false));
  const hasUnissuedCert = Boolean(
    item.certificates?.some((c) => c.requested !== false && !c.issued)
  );
  const checklist: OfficerCaseAnalysis['verificationChecklist'] = [
    {
      id: 'chk-identity',
      label: 'احراز هویت شاکی / متقاضی در شاهکار و ثبت احوال',
      verified: Boolean(item.beneficiary?.verified ?? true),
      hint:
        item.amayeshCode
          ? `شناسه / کد آمایش ثبت‌شده: ${item.amayeshCode}`
          : item.beneficiary?.isSelf === false
          ? 'ثبت به نیابت/نمایندگی انجام شده است'
          : 'کد ملی و شماره همراه تطبیق داده شد',
    },
    {
      id: 'chk-jurisdiction',
      label: 'تطبیق حوزه استحفاظی کلانتری و محل وقوع',
      verified: Boolean(item.station),
      hint: item.officeCode
        ? `حوزه ${item.station} · کد دفتر پلیس+۱۰: ${item.officeCode}`
        : `حوزه ثبت‌شده: ${item.station}`,
    },
  ];

  if (item.vehicleSmartInfo) {
    checklist.push({
      id: 'chk-vehicle',
      label: 'تطبیق پلاک در راهور و وضعیت بیمه‌نامه سنهاب',
      verified: item.vehicleSmartInfo.ownerMatch || Boolean(item.vehicleSmartInfo.vin),
      hint: item.vehicleSmartInfo.insurance.hasInsurance
        ? `بیمه فعال: ${item.vehicleSmartInfo.insurance.companyName}`
        : 'هشدار سنهاب: فاقد بیمه‌نامه معتبر',
    });
  }

  if (hasCertRequested) {
    checklist.push({
      id: 'chk-cert',
      label: 'بررسی اصالت و صدور گواهی / معرفی‌نامه درخواستی',
      verified: !hasUnissuedCert,
      hint: hasUnissuedCert ? 'گواهی درخواستی در انتظار تایید و صدور مأمور است' : 'گواهی(ها) صادر شده است',
    });
  }

  if (handlingScope === 'outsourced') {
    checklist.push({
      id: 'chk-outsource',
      label: `تکمیل مستندات پیش از برون‌سپاری (${outsourceLabel})`,
      verified: item.preliminaryStatus === 'approved' && Boolean(item.outsourceRefCode),
      hint: item.outsourceRefCode
        ? `شماره مکاتبه ثبت‌شده: ${item.outsourceRefCode}`
        : `مرجع مقصد: ${scopeDetail}`,
    });
  }

  if (outsourceCategory === 'judicial') {
    const latestJudicial = item.judicialRecords?.[0];
    checklist.push({
      id: 'chk-judicial-exec',
      label: 'ثبت رده‌بندی و نتیجه اقدام قضایی (اجرای احکام / ابلاغ / دستور)',
      verified: Boolean(latestJudicial),
      hint: latestJudicial
        ? `${latestJudicial.categoryLabel} (${latestJudicial.subType}) — ${latestJudicial.result}`
        : 'در بخش «اقدامات افسر ← اطلاعات قضایی» نوع حکم و نتیجه را ثبت کنید',
    });
  }

  return {
    handlingScope,
    scopeLabel,
    scopeDetail,
    outsourceCategory,
    outsourceLabel,
    priority,
    priorityLabel,
    priorityReason,
    priorityRank,
    queueStateLabel,
    verificationChecklist: checklist,
  };
}
