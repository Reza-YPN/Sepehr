import {
  OfficerSession,
  SepehrTrackedCase,
  StationDepartmentId,
  UserRole,
} from '../types/sepehr';
import { toEnglishDigits } from './validators';

export type OfficerScopeId = 'referral' | StationDepartmentId;
export type OfficerInboxTab = 'new' | 'viewed' | 'returned';

export interface StationDepartmentDef {
  id: StationDepartmentId;
  role: Exclude<UserRole, 'citizen' | 'referral_officer'>;
  title: string;
  headTitle: string;
  shortDesc: string;
  accentCls: string;
  badgeCls: string;
}

export const STATION_DEPARTMENTS: StationDepartmentDef[] = [
  {
    id: 'judicial',
    role: 'dept_judicial',
    title: 'دایره خدمات قضایی',
    headTitle: 'رئیس دایره خدمات قضایی',
    shortDesc: 'شکایات کیفری، اجرای احکام و دستورات قضایی، ابلاغ اوراق و پیگیری مرجوعه‌های محاکم',
    accentCls: 'from-violet-600 to-purple-700',
    badgeCls: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    id: 'prevention',
    role: 'dept_prevention',
    title: 'معاونت پیشگیری',
    headTitle: 'معاون پیشگیری',
    shortDesc: 'امور پیشگیری انتظامی، صدور مجوز حمل اثاثیه، پایش اماکن و هماهنگی واحدهای گشت',
    accentCls: 'from-sky-600 to-blue-700',
    badgeCls: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    id: 'intelligence',
    role: 'dept_intelligence',
    title: 'معاونت اطلاعات',
    headTitle: 'معاون اطلاعات',
    shortDesc: 'بررسی موارد اطلاعاتی، مزاحمت‌های مخابراتی و پیامکی و هماهنگی استعلامات تخصصی',
    accentCls: 'from-indigo-600 to-slate-800',
    badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    id: 'social',
    role: 'dept_social',
    title: 'دایره اجتماعی',
    headTitle: 'رئیس دایره اجتماعی',
    shortDesc: 'مددکاری اجتماعی، صلح و سازش، اختلافات خانوادگی و محلی و امور مشاوره‌ای',
    accentCls: 'from-teal-600 to-emerald-700',
    badgeCls: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'admin_support',
    role: 'dept_admin_support',
    title: 'دایره اداری و پشتیبانی',
    headTitle: 'رئیس دایره اداری و پشتیبانی',
    shortDesc: 'امور دبیرخانه، گواهی مفقودی مدارک و پلاک، تایید عکس و خدمات غیرجرمی کلانتری',
    accentCls: 'from-slate-600 to-slate-800',
    badgeCls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  {
    id: 'investigation',
    role: 'dept_investigation',
    title: 'دایره تجسس',
    headTitle: 'رئیس دایره تجسس',
    shortDesc: 'تحقیقات میدانی و کشف جرایم، سرقت خودرو و اموال، ضرب و جرح و تخریب',
    accentCls: 'from-amber-600 to-orange-700',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
];

export interface OfficerPermissions {
  scopeId: OfficerScopeId;
  departmentId?: StationDepartmentId;
  scopeBadgeLabel: string;
  scopeSummary: string;
  canAccessOfficerPortal: boolean;
  isReferralOfficer: boolean;
  canReferCases: boolean;
  canViewFullDetails: boolean;
  canReturnToCitizen: boolean;
  canReturnToReferral: boolean;
  canIssueCertificate: boolean;
  canAddDepartmentNote: boolean;
  canCloseCase: boolean;
}

export interface OfficerPresetProfile {
  id: string;
  nationalId: string;
  fullName: string;
  personnelCode: string;
  rankTitle: string;
  role: Exclude<UserRole, 'citizen'>;
  departmentId?: StationDepartmentId;
  roleLabel: string;
  assignedUnit: string;
  stationName: string;
  unitScopeHint: string;
}

/**
 * پروفایل‌های شغلی مأمورین کلانتری جهت تطبیق با کد ملی یا سوییچ آزمایشی
 * [API_INTEGRATION_POINT: OFFICER_RBAC_AUTH]
 */
export const OFFICER_PRESET_PROFILES: OfficerPresetProfile[] = [
  {
    id: 'referral-officer-126',
    nationalId: '0011223344',
    fullName: 'ستوان‌یکم علیرضا محمدی',
    personnelCode: '۴۰۹۸۱۲',
    rankTitle: 'افسر ارجاع کلانتری',
    role: 'referral_officer',
    roleLabel: 'افسر ارجاع کلانتری',
    assignedUnit: 'واحد ارجاع و توزیع پرونده کلانتری ۱۲۶ تهرانپارس',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'مطالعه خلاصه پرونده‌های ورودی از سامانه سپهر و توزیع و ارجاع آن‌ها به رؤسای دوایر و معاونت‌های شش‌گانه کلانتری',
  },
  {
    id: 'dept-judicial',
    nationalId: '0022334455',
    fullName: 'سروان حمیدرضا حسینی',
    personnelCode: '۳۱۲۴۰۸',
    rankTitle: 'رئیس دایره خدمات قضایی',
    role: 'dept_judicial',
    departmentId: 'judicial',
    roleLabel: 'رئیس دایره خدمات قضایی',
    assignedUnit: 'دایره خدمات قضایی کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'رسیدگی کامل به شکایات کیفری، اجرای احکام، ابلاغ اوراق و مرجوعه‌های قضایی',
  },
  {
    id: 'dept-prevention',
    nationalId: '0033445566',
    fullName: 'سرگرد حسین کریمی',
    personnelCode: '۲۸۱۷۴۰',
    rankTitle: 'معاون پیشگیری',
    role: 'dept_prevention',
    departmentId: 'prevention',
    roleLabel: 'معاون پیشگیری',
    assignedUnit: 'معاونت پیشگیری و عملیات کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'مجوزهای انتظامی، برگه حمل اثاثیه، پیشگیری از سرقت و هماهنگی گشت‌های کلانتری',
  },
  {
    id: 'dept-intelligence',
    nationalId: '0044556677',
    fullName: 'ستوان‌یکم مهدی رضایی',
    personnelCode: '۴۱۲۹۰۵',
    rankTitle: 'معاون اطلاعات',
    role: 'dept_intelligence',
    departmentId: 'intelligence',
    roleLabel: 'معاون اطلاعات',
    assignedUnit: 'معاونت اطلاعات کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'بررسی مزاحمت‌های خط و پیامک، جرایم سایبری/تلفنی و استعلامات اطلاعاتی',
  },
  {
    id: 'dept-social',
    nationalId: '0055667788',
    fullName: 'سروان فاطمه امیری',
    personnelCode: '۳۵۶۱۲۰',
    rankTitle: 'رئیس دایره اجتماعی',
    role: 'dept_social',
    departmentId: 'social',
    roleLabel: 'رئیس دایره اجتماعی',
    assignedUnit: 'دایره اجتماعی و مشاوره کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'پرونده‌های خانوادگی، صلح و سازش، اختلافات همسایگی و ارجاعات مددکاری',
  },
  {
    id: 'dept-admin-support',
    nationalId: '0066778899',
    fullName: 'ستوان‌دوم سعید نوری',
    personnelCode: '۴۴۱۸۷۰',
    rankTitle: 'رئیس دایره اداری و پشتیبانی',
    role: 'dept_admin_support',
    departmentId: 'admin_support',
    roleLabel: 'رئیس دایره اداری و پشتیبانی',
    assignedUnit: 'دایره اداری و پشتیبانی کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'مفقودی پلاک و مدارک، تایید عکس، گواهی‌های غیرجرمی و امور اداری دبیرخانه',
  },
  {
    id: 'dept-investigation',
    nationalId: '0077889900',
    fullName: 'سروان رضا شریفی',
    personnelCode: '۳۲۹۱۰۴',
    rankTitle: 'رئیس دایره تجسس',
    role: 'dept_investigation',
    departmentId: 'investigation',
    roleLabel: 'رئیس دایره تجسس',
    assignedUnit: 'دایره تجسس کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'پرونده‌های سرقت خودرو/منزل/اموال، ضرب و جرح، تحقیقات میدانی و کشف جرم',
  },
];

export const DEFAULT_CITIZEN_SESSION: OfficerSession = {
  nationalId: '0081234567',
  fullName: 'محمدرضا یزدان پناه نامقی',
  rankTitle: 'شهروند احرازشده',
  role: 'citizen',
  assignedUnit: 'درگاه شهروندی پلیس من',
  stationName: 'کلانتری مجازی (سپهر)',
  isAuthorizedOfficer: false,
  authSource: 'national_id_rbac',
};

export function resolveSessionByNationalId(
  rawNationalId: string,
  _mobile?: string
): OfficerSession {
  const cleanNid = toEnglishDigits(rawNationalId || '').replace(/\D/g, '');
  const matchedOfficer = OFFICER_PRESET_PROFILES.find((p) => p.nationalId === cleanNid);

  if (matchedOfficer) {
    return {
      nationalId: matchedOfficer.nationalId,
      fullName: matchedOfficer.fullName,
      personnelCode: matchedOfficer.personnelCode,
      rankTitle: matchedOfficer.rankTitle,
      role: matchedOfficer.role,
      departmentId: matchedOfficer.departmentId,
      assignedUnit: matchedOfficer.assignedUnit,
      stationName: matchedOfficer.stationName,
      isAuthorizedOfficer: true,
      authSource: 'national_id_rbac',
    };
  }

  return {
    ...DEFAULT_CITIZEN_SESSION,
    nationalId: cleanNid || DEFAULT_CITIZEN_SESSION.nationalId,
  };
}

export function buildQuickSwitchOfficerSession(presetId?: string): OfficerSession {
  const preset =
    OFFICER_PRESET_PROFILES.find((p) => p.id === presetId) || OFFICER_PRESET_PROFILES[0];
  return {
    nationalId: preset.nationalId,
    fullName: preset.fullName,
    personnelCode: preset.personnelCode,
    rankTitle: preset.rankTitle,
    role: preset.role,
    departmentId: preset.departmentId,
    assignedUnit: preset.assignedUnit,
    stationName: preset.stationName,
    isAuthorizedOfficer: true,
    authSource: 'quick_switch',
  };
}

export function getDepartmentDef(deptId?: StationDepartmentId): StationDepartmentDef | undefined {
  if (!deptId) return undefined;
  return STATION_DEPARTMENTS.find((d) => d.id === deptId);
}

export function getDepartmentIdFromRole(role: UserRole): StationDepartmentId | undefined {
  switch (role) {
    case 'dept_judicial':
      return 'judicial';
    case 'dept_prevention':
      return 'prevention';
    case 'dept_intelligence':
      return 'intelligence';
    case 'dept_social':
      return 'social';
    case 'dept_admin_support':
      return 'admin_support';
    case 'dept_investigation':
      return 'investigation';
    default:
      return undefined;
  }
}

export function getOfficerScopeId(session: OfficerSession): OfficerScopeId {
  return getDepartmentIdFromRole(session.role) || 'referral';
}

export function getOfficerPermissions(session: OfficerSession): OfficerPermissions {
  if (session.role === 'citizen') {
    return {
      scopeId: 'referral',
      scopeBadgeLabel: 'شهروند',
      scopeSummary: 'دسترسی درگاه شهروندی',
      canAccessOfficerPortal: false,
      isReferralOfficer: false,
      canReferCases: false,
      canViewFullDetails: false,
      canReturnToCitizen: false,
      canReturnToReferral: false,
      canIssueCertificate: false,
      canAddDepartmentNote: false,
      canCloseCase: false,
    };
  }

  if (session.role === 'referral_officer') {
    return {
      scopeId: 'referral',
      scopeBadgeLabel: 'افسر ارجاع کلانتری',
      scopeSummary:
        'مشاهده خلاصه پرونده‌های ورودی از سامانه سپهر جهت تصمیم‌گیری و ارجاع به رؤسای دوایر و معاونت‌های شش‌گانه کلانتری',
      canAccessOfficerPortal: true,
      isReferralOfficer: true,
      canReferCases: true,
      canViewFullDetails: false,
      canReturnToCitizen: true,
      canReturnToReferral: false,
      canIssueCertificate: false,
      canAddDepartmentNote: false,
      canCloseCase: false,
    };
  }

  const deptId = getDepartmentIdFromRole(session.role);
  const deptDef = getDepartmentDef(deptId);

  return {
    scopeId: deptId || 'judicial',
    departmentId: deptId,
    scopeBadgeLabel: deptDef?.headTitle || session.rankTitle,
    scopeSummary:
      deptDef?.shortDesc ||
      'مشاهده کامل جزئیات پرونده‌های ارجاع‌شده به دایره و اقدام نهایی',
    canAccessOfficerPortal: true,
    isReferralOfficer: false,
    canReferCases: false,
    canViewFullDetails: true,
    canReturnToCitizen: true,
    canReturnToReferral: true,
    canIssueCertificate: true,
    canAddDepartmentNote: true,
    canCloseCase: true,
  };
}

export function getRoleDisplayLabel(role: UserRole): string {
  if (role === 'referral_officer') return 'افسر ارجاع کلانتری';
  const dept = getDepartmentDef(getDepartmentIdFromRole(role));
  if (dept) return dept.headTitle;
  return 'شهروند';
}

/**
 * تشخیص دایره پیش‌فرض متناسب با موضوع پرونده برای موارد قدیمی یا تحلیل هوشمند
 */
export function inferDefaultDepartmentForCase(
  item: SepehrTrackedCase,
  ignoreExistingAssignment = false
): StationDepartmentId {
  if (!ignoreExistingAssignment && item.assignedDepartmentId) return item.assignedDepartmentId;

  const code = (item.caseTypeCode || '').toUpperCase().trim();
  const text = `${item.title} ${item.note || ''} ${item.targetReferralUnit || ''}`;

  // ۱. تطبیق دقیق بر اساس کد موضوع پرونده (پیش از بررسی کلمات کلیدی تا سرقت پلاک/مدارک اشتباهاً به دایره اداری نرود)

  // الف) دایره تجسس: سرقت‌ها (از جمله سرقت خودرو، پلاک، لوازم، گوشی، منزل، مغازه و سرقت نافرجام)، ضرب و جرح، نزاع، تخریب، تصادف جرحی و گم‌شدن اشخاص
  if (
    [
      'CR-01',
      'CR-02',
      'CR-03',
      'CR-04',
      'CR-05',
      'CR-06',
      'CR-07',
      'CR-08',
      'CR-09',
      'CR-10',
      'CR-11',
      'CR-19',
      'CR-20',
      'CR-28',
      'CR-29',
      'CR-35',
      'SV-04',
      'SV-19',
      'SV-25',
      'SV-37',
    ].includes(code)
  ) {
    return 'investigation';
  }

  // ب) معاونت اطلاعات: برداشت اینترنتی، مزاحمت تلفنی و پیامکی، آبروریزی فضای مجازی و هک
  if (['CR-13', 'CR-24', 'CR-26', 'CR-27'].includes(code)) {
    return 'intelligence';
  }

  // ج) دایره خدمات قضایی: کلاهبرداری، خیانت در امانت، فروش مال غیر، چک، جعل، اخاذی، تصرف/ورود به عنف، احکام و مرجوعه‌های قضایی
  if (
    [
      'CR-12',
      'CR-14',
      'CR-15',
      'CR-16',
      'CR-17',
      'CR-18',
      'CR-30',
      'CR-31',
      'SV-14',
      'SV-15',
      'SV-16',
      'SV-24',
      'SV-26',
      'SV-27',
      'SV-28',
      'SV-33',
      'SV-36',
    ].includes(code)
  ) {
    return 'judicial';
  }

  // د) دایره اجتماعی: تهدید، توهین، تهمت، مزاحمت بانوان و کودکان، خانواده/نفقه/فرزند، مشاوره، مددکاری، کفالت و امور حمایتی
  if (
    [
      'CR-21',
      'CR-22',
      'CR-23',
      'CR-25',
      'CR-32',
      'CR-33',
      'CR-34',
      'SV-11',
      'SV-12',
      'SV-13',
      'SV-17',
      'SV-18',
      'SV-20',
      'SV-21',
      'SV-22',
      'SV-23',
      'SV-34',
      'SV-38',
    ].includes(code)
  ) {
    return 'social';
  }

  // هـ) معاونت پیشگیری: حمل اثاثیه و احشام، چاه غیرمجاز، متوفی/بررسی محل، احراز نشانی، همکاری تخریب ساخت‌وساز
  if (['SV-02', 'SV-03', 'SV-06', 'SV-07', 'SV-08', 'SV-09', 'SV-10'].includes(code)) {
    return 'prevention';
  }

  // و) دایره اداری و پشتیبانی: مفقودی غیرجرمی پلاک/مدارک/گوشی، ترخیص خودرو، تایید عکس، صدور گواهی و تاییدیه دبیرخانه‌ای
  if (['SV-01', 'SV-05', 'SV-29', 'SV-30', 'SV-31', 'SV-32', 'SV-35'].includes(code)) {
    return 'admin_support';
  }

  // ۲. تشخیص متنی برای پرونده‌های دستی فاقد کد (بررسی جرم و سرقت همیشه مقدم بر واژگان پلاک/مدارک است)
  if (
    text.includes('سرقت') ||
    text.includes('دزدی') ||
    text.includes('نافرجام') ||
    text.includes('کیف‌قاپی') ||
    text.includes('جیب‌بری') ||
    text.includes('ضرب و جرح') ||
    text.includes('نزاع') ||
    text.includes('تخریب') ||
    text.includes('آتش‌سوزی') ||
    text.includes('تصادف جرحی')
  ) {
    return 'investigation';
  }

  if (
    text.includes('مزاحمت تلفنی') ||
    text.includes('پیامکی') ||
    text.includes('سایبری') ||
    text.includes('برداشت اینترنتی') ||
    text.includes('فضای مجازی') ||
    text.includes('هک') ||
    text.includes('فتا')
  ) {
    return 'intelligence';
  }

  if (
    text.includes('حکم جلب') ||
    text.includes('دستور قضایی') ||
    text.includes('ابلاغ') ||
    text.includes('خلع ید') ||
    text.includes('تخلیه') ||
    text.includes('جهیزیه') ||
    text.includes('کلاهبرداری') ||
    text.includes('خیانت در امانت') ||
    text.includes('جعل') ||
    text.includes('چک') ||
    text.includes('دادگاه') ||
    text.includes('دادسرا')
  ) {
    return 'judicial';
  }

  if (
    text.includes('خانواده') ||
    text.includes('نفقه') ||
    text.includes('زندگی مشترک') ||
    text.includes('مشاوره') ||
    text.includes('مددکاری') ||
    text.includes('کودک') ||
    text.includes('کفالت') ||
    text.includes('صلح و سازش') ||
    text.includes('توهین') ||
    text.includes('تهمت') ||
    text.includes('تهدید')
  ) {
    return 'social';
  }

  if (
    text.includes('حمل اثاثیه') ||
    text.includes('اسباب') ||
    text.includes('احشام') ||
    text.includes('پلمب') ||
    text.includes('اماکن') ||
    text.includes('صنفی') ||
    text.includes('ساخت‌وساز') ||
    text.includes('گشت')
  ) {
    return 'prevention';
  }

  if (
    text.includes('مفقودی') ||
    text.includes('گم شدن') ||
    text.includes('تایید عکس') ||
    text.includes('ترخیص خودرو') ||
    text.includes('پلاک') ||
    text.includes('مدارک')
  ) {
    return 'admin_support';
  }

  return 'investigation';
}

export interface ReferralAiSummary {
  conciseSummary: string;
  routingClues: string[];
  recommendedDepartmentId: StationDepartmentId;
  recommendedDepartmentTitle: string;
  recommendedHeadTitle: string;
  reason: string;
  urgencyLabel: 'فوری' | 'عادی';
}

/**
 * تحلیل خلاصه پرونده برای افسر ارجاع
 * ارائه نکات کلیدی، موضوعات همراه و علت صلاحیت دایره بدون ورود به جزئیات پیوست‌های محرمانه
 */
export function analyzeCaseForReferral(item: SepehrTrackedCase): ReferralAiSummary {
  const shouldRecompute =
    item.preliminaryStatus === 'pending_station' || Boolean(item.returnedToReferral);
  const deptId = inferDefaultDepartmentForCase(item, shouldRecompute);
  const dept = getDepartmentDef(deptId) || STATION_DEPARTMENTS[0];
  const code = (item.caseTypeCode || '').toUpperCase();
  const hay = `${item.title} ${item.note || ''}`;

  const isUrgent =
    hay.includes('ضرب و جرح') ||
    hay.includes('حکم جلب') ||
    hay.includes('آتش') ||
    hay.includes('مشهود') ||
    hay.includes('نافرجام') ||
    ['CR-01', 'CR-02', 'CR-07', 'CR-19', 'CR-20', 'CR-29', 'CR-35', 'SV-27'].includes(code);

  const clues: string[] = [];
  if (code) {
    clues.push(`کد موضوع پرونده: ${code}${item.relatedCaseTitles?.length ? ` (همراه با ${item.relatedCaseTitles.join('، ')})` : ''}`);
  }
  if (item.vehicleSmartInfo?.plateText) {
    clues.push(`وسیله نقلیه ثبت‌شده: ${item.vehicleSmartInfo.brandModel} — پلاک ${item.vehicleSmartInfo.plateText}`);
  }
  if (item.certificates && item.certificates.length > 0) {
    clues.push(`گواهی درخواستی: ${item.certificates.map((c) => c.title).join('، ')}`);
  }
  clues.push(
    item.source === 'manual'
      ? 'نحوه ثبت: ثبت دبیرخانه / حضوری کلانتری'
      : 'نحوه ثبت: خوداظهاری شهروند در سامانه سپهر'
  );

  let reason = '';
  switch (deptId) {
    case 'judicial':
      reason =
        'با توجه به ماهیت مالی/حقوقی، اجرای حکم، جعل/کلاهبرداری یا نیاز به پیگیری در مراجع قضایی، رسیدگی در صلاحیت دایره خدمات قضایی ارزیابی می‌شود.';
      clues.push('شاخص تخصصی: مرتبط با امور قضایی و محاکم');
      break;
    case 'intelligence':
      reason =
        'با توجه به ماهیت ارتباطی، مخابراتی، پیامکی یا فضای مجازی (فتا)، پرونده متناسب با شرح وظایف معاونت اطلاعات تشخیص داده می‌شود.';
      clues.push('شاخص تخصصی: مخابراتی / سایبری / فضای مجازی');
      break;
    case 'prevention':
      reason =
        'درخواست در زمره خدمات پیشگیرانه انتظامی، مجوز حمل اثاثیه/بار یا پایش اماکن و محدوده استحفاظی بوده و به معاونت پیشگیری مرتبط است.';
      clues.push('شاخص تخصصی: خدمات پیشگیرانه و انتظامی کلانتری');
      break;
    case 'social':
      reason =
        'پرونده دارای ماهیت خانوادگی، اختلاف محلی، صلح و سازش یا موضوعات مددکاری است و متناسب با وظایف دایره اجتماعی است.';
      clues.push('شاخص تخصصی: امور اجتماعی، خانواده و صلح و سازش');
      break;
    case 'admin_support':
      reason =
        'موضوع درخواست مربوط به امور ثبتی غیرجرمی، مفقودی مدارک/تک‌پلاک، ترخیص عادی یا تایید عکس بوده و در حیطه دایره اداری و پشتیبانی است.';
      clues.push('شاخص تخصصی: امور دبیرخانه و گواهی‌های غیرجرمی');
      break;
    case 'investigation':
    default:
      reason =
        'با توجه به وقوع جرم (سرقت، سرقت نافرجام، ضرب و جرح، نزاع یا تخریب اموال) و نیاز به تحقیقات میدانی، بررسی صحنه و کشف جرم، پرونده در صلاحیت دایره تجسس است.';
      clues.push('شاخص تخصصی: کشف جرم، تحقیق میدانی و سرقت/خسارت');
      break;
  }

  const rawNote = (item.note || item.stageLabel || '').trim();
  const conciseSummary = `پرونده «${item.title}» در محدوده ${item.station} ثبت شده است.${
    rawNote
      ? ` شرح اولیه: ${rawNote}`
      : ' مندرجات اولیه آماده بررسی خلاصه و تعیین دایره مسئول است.'
  }`;

  return {
    conciseSummary,
    routingClues: clues.slice(0, 4),
    recommendedDepartmentId: dept.id,
    recommendedDepartmentTitle: dept.title,
    recommendedHeadTitle: dept.headTitle,
    reason,
    urgencyLabel: isUrgent ? 'فوری' : 'عادی',
  };
}

/**
 * دسته‌بندی پرونده در سبدهای سه‌گانه «پرونده‌های من»:
 * جدید | مشاهده‌شده | مرجوع‌شده
 * بر اساس نقش فعال (افسر ارجاع یا رئیس یکی از دوایر ۶گانه)
 */
export function classifyCaseInboxStatus(
  item: SepehrTrackedCase,
  session: OfficerSession
): OfficerInboxTab | null {
  if (session.role === 'citizen') return null;

  const viewedList = item.viewedByRoles || [];

  // ۱) افسر ارجاع کلانتری
  if (session.role === 'referral_officer') {
    if (item.preliminaryStatus === 'returned_to_citizen' || item.returnedToReferral) {
      return 'returned';
    }
    if (
      item.status === 'active' &&
      item.preliminaryStatus === 'pending_station' &&
      !viewedList.includes('referral_officer')
    ) {
      return 'new';
    }
    return 'viewed';
  }

  // ۲) رؤسای دوایر ۶گانه و معاونین
  const myDeptId = getDepartmentIdFromRole(session.role);
  if (!myDeptId) return null;

  // پرونده‌ای که هنوز تایید اولیه و ارجاع نشده در کارتابل دوایر دیده نمی‌شود
  if (item.preliminaryStatus === 'pending_station') {
    return null;
  }

  const assignedDept =
    item.assignedDepartmentId || inferDefaultDepartmentForCase(item);

  if (assignedDept !== myDeptId) {
    return null;
  }

  if (item.preliminaryStatus === 'returned_to_citizen' || item.returnedToReferral) {
    return 'returned';
  }

  if (
    item.status === 'active' &&
    item.preliminaryStatus === 'approved' &&
    !viewedList.includes(session.role)
  ) {
    return 'new';
  }

  return 'viewed';
}
