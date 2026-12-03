import {
  CaseClassificationType,
  OfficerSession,
  SepehrTrackedCase,
  StationAdminSettings,
  StationDepartmentId,
  UserRole,
} from '../types/sepehr';
import { toEnglishDigits } from './validators';

export type OfficerScopeId =
  | 'station_chief'
  | 'deputy_chief'
  | 'deputy_judicial'
  | 'duty_officer'
  | 'officer_110'
  | 'investigation_officer'
  | 'referral'
  | StationDepartmentId;

export type OfficerInboxTab = 'new' | 'in_progress' | 'closed';

export const DEFAULT_ADMIN_SETTINGS: StationAdminSettings = {
  chiefPresent: true,
  deputyPresent: true,
  fallbackIntakeRole: 'duty_officer',
  dutyOfficerActsForAll: true,
  caseClassLabels: {
    class_21: '۲۱ کلاسه (بایگانی و ثبت گزارش در کلانتری)',
    class_7: '۷ کلاسه (رسیدگی و حل‌وفصل داخلی کلانتری)',
    specialized_police: 'ارجاع مستقیم به پلیس‌های تخصصی (آگاهی / فتا / ...)',
  },
  newsSectionTitles: {
    normal: 'اخبار عادی کلانتری',
    important: 'اخبار مهم و فوری (ارجاع به معاون قضایی)',
  },
};

export interface StationDepartmentDef {
  id: StationDepartmentId;
  role:
    | 'dept_judicial'
    | 'dept_prevention'
    | 'dept_intelligence'
    | 'dept_social'
    | 'dept_admin_support'
    | 'dept_investigation';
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
    shortDesc: 'اختلافات خانوادگی، صلح و سازش، امور حمایتی و کفالت کلانتری',
    accentCls: 'from-teal-600 to-emerald-700',
    badgeCls: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'admin_support',
    role: 'dept_admin_support',
    title: 'دایره اداری و پشتیبانی',
    headTitle: 'رئیس دایره اداری و پشتیبانی',
    shortDesc: 'امور دبیرخانه، مفقودی مدارک و پلاک، ترخیص وسیله نقلیه، تایید عکس و خدمات غیرجرمی',
    accentCls: 'from-slate-600 to-slate-800',
    badgeCls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  {
    id: 'investigation',
    role: 'dept_investigation',
    title: 'دایره تجسس',
    headTitle: 'رئیس دایره تجسس',
    shortDesc: 'تحقیقات میدانی و کشف جرایم، سرقت لوازم و خودرو، ضرب و جرح و تخریب',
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
  isSuperAdmin: boolean;
  isChiefOrDeputy: boolean;
  isActingForAll: boolean;
  isReferralOfficer: boolean;
  is110Officer: boolean;
  isInvestigationOfficer: boolean;
  isJudicialDeputy: boolean;
  canReferCases: boolean;
  canAssignInvestigator: boolean;
  canViewFullDetails: boolean;
  canReturnToCitizen: boolean;
  canReturnToReferral: boolean;
  canRemandSubjectMismatch: boolean;
  canIssueCertificate: boolean;
  canAddDepartmentNote: boolean;
  canCloseCase: boolean;
  canAccessNews: boolean;
  canReferNewsToJudicial: boolean;
  canCreate110Report: boolean;
  canSendToProsecutor: boolean;
  canAccessAdminPanel: boolean;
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
 * پروفایل‌های شغلی مأمورین و فرماندهی کلانتری جهت تطبیق با کد ملی یا سوییچ آزمایشی
 * [API_INTEGRATION_POINT: OFFICER_RBAC_AUTH]
 */
export const OFFICER_PRESET_PROFILES: OfficerPresetProfile[] = [
  {
    id: 'station-chief-126',
    nationalId: '0000112233',
    fullName: 'سرهنگ‌دوم محمدجواد منصوری',
    personnelCode: '۱۰۱۲۴۵',
    rankTitle: 'رئیس کلانتری (ادمین کل سامانه)',
    role: 'station_chief',
    roleLabel: 'رئیس کلانتری (ادمین کل)',
    assignedUnit: 'فرماندهی کلانتری ۱۲۶ تهرانپارس',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'ادمین کل سامانه · دریافت اولیه تمامی پرونده‌ها و اخبار کلانتری، ارجاع، تعیین جانشین و افسر نگهبان همه‌کاره، و ویرایش عناوین کلاسه‌بندی',
  },
  {
    id: 'deputy-chief-126',
    nationalId: '0000223344',
    fullName: 'سرگرد علی‌اکبر رضوانی',
    personnelCode: '۲۰۴۸۱۱',
    rankTitle: 'جانشین رئیس کلانتری',
    role: 'deputy_chief',
    roleLabel: 'جانشین رئیس کلانتری',
    assignedUnit: 'جانشینی فرماندهی کلانتری ۱۲۶ تهرانپارس',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'در غیاب رئیس کلانتری، دریافت و توزیع پرونده‌ها، پیگیری دوایر، مدیریت اخبار کلانتری و نظارت بر اقدامات',
  },
  {
    id: 'deputy-judicial-126',
    nationalId: '0000334455',
    fullName: 'سروان محسن تقوی',
    personnelCode: '۳۰۱۹۸۷',
    rankTitle: 'معاون قضایی کلانتری',
    role: 'deputy_judicial',
    departmentId: 'judicial',
    roleLabel: 'معاون قضایی کلانتری',
    assignedUnit: 'معاونت قضایی کلانتری ۱۲۶ تهرانپارس',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'رسیدگی به اخبار مهم ارجاع‌شده از سوی رئیس کلانتری (آتش‌سوزی و حوادث خاص)، پرونده‌های قضایی و ارسال پرونده به دادسرا',
  },
  {
    id: 'duty-officer-126',
    nationalId: '0000445566',
    fullName: 'ستوان‌یکم امیرحسین کریمی‌فر',
    personnelCode: '۴۰۰۵۳۱',
    rankTitle: 'افسر نگهبان کلانتری',
    role: 'duty_officer',
    roleLabel: 'افسر نگهبان کلانتری',
    assignedUnit: 'واحد افسر نگهبانی کلانتری ۱۲۶ تهرانپارس',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'همه‌کاره کلانتری در نبود سایر مأمورین (تاییدشده توسط رئیس کلانتری) · دسترسی کامل به کارتابل ارجاع، دوایر، اخبار و ثبت ۱۱٠',
  },
  {
    id: 'officer-110-126',
    nationalId: '0000556677',
    fullName: 'ستوان‌یکم مهدی یوسفی',
    personnelCode: '۴۱۸۳۲۰',
    rankTitle: 'افسر ۱۱٠ کلانتری',
    role: 'officer_110',
    roleLabel: 'افسر ۱۱۰ کلانتری',
    assignedUnit: 'واحد فوریت‌های پلیسی ۱۱۰ کلانتری ۱۲۶',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'ثبت سیستمی شکایات و وقایع ۱۱۰، صدور و پیامک کد خبر به شهروند و ارسال مستقیم به افسر ارجاع کلانتری',
  },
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
      'دریافت پرونده‌ها از رئیس کلانتری یا شکایات ۱۱۰، تعیین کلاسه‌بندی و ارجاع به افسر تحقیق یا رؤسای دوایر ۶گانه',
  },
  {
    id: 'investigation-officer-126',
    nationalId: '0000667788',
    fullName: 'سروان ابوالفضل قاسمی',
    personnelCode: '۳۱۹۷۴۲',
    rankTitle: 'افسر تحقیق کلانتری',
    role: 'investigation_officer',
    departmentId: 'investigation',
    roleLabel: 'افسر تحقیق کلانتری',
    assignedUnit: 'واحد تحقیقات کلانتری ۱۲۶ تهرانپارس',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint:
      'انجام تحقیقات پرونده‌های ارجاعی از افسر ارجاع (از جمله پرونده‌های ۱۱٠)، پیگیری گواهی پزشکی قانونی و ارسال به دادسرا',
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
    assignedUnit: 'دایره اجتماعی کلانتری',
    stationName: 'کلانتری ۱۲۶ تهرانپارس',
    unitScopeHint: 'پرونده‌های خانوادگی، صلح و سازش، اختلافات همسایگی و امور حمایتی',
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
    unitScopeHint: 'مفقودی پلاک و مدارک، ترخیص خودرو و موتورسیکلت، تایید عکس و امور دبیرخانه',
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
    unitScopeHint: 'پرونده‌های سرقت لوازم خودرو/دوچرخه/اموال، ضرب و جرح، تحقیقات میدانی و کشف جرم',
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
    case 'deputy_judicial':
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
    case 'investigation_officer':
      return 'investigation';
    default:
      return undefined;
  }
}

export function getOfficerScopeId(session: OfficerSession): OfficerScopeId {
  if (session.role === 'station_chief') return 'station_chief';
  if (session.role === 'deputy_chief') return 'deputy_chief';
  if (session.role === 'deputy_judicial') return 'deputy_judicial';
  if (session.role === 'duty_officer') return 'duty_officer';
  if (session.role === 'officer_110') return 'officer_110';
  if (session.role === 'investigation_officer') return 'investigation_officer';
  return getDepartmentIdFromRole(session.role) || 'referral';
}

export function getRoleDisplayLabel(role: UserRole): string {
  switch (role) {
    case 'station_chief':
      return 'رئیس کلانتری (ادمین کل)';
    case 'deputy_chief':
      return 'جانشین رئیس کلانتری';
    case 'deputy_judicial':
      return 'معاون قضایی کلانتری';
    case 'duty_officer':
      return 'افسر نگهبان کلانتری';
    case 'officer_110':
      return 'افسر ۱۱٠ کلانتری';
    case 'referral_officer':
      return 'افسر ارجاع کلانتری';
    case 'investigation_officer':
      return 'افسر تحقیق کلانتری';
    case 'citizen':
      return 'شهروند';
    default: {
      const dept = getDepartmentDef(getDepartmentIdFromRole(role));
      return dept ? dept.headTitle : 'مأمور کلانتری';
    }
  }
}

export function getOfficerPermissions(
  session: OfficerSession,
  adminSettings: StationAdminSettings = DEFAULT_ADMIN_SETTINGS
): OfficerPermissions {
  if (session.role === 'citizen') {
    return {
      scopeId: 'referral',
      scopeBadgeLabel: 'شهروند',
      scopeSummary: 'دسترسی درگاه شهروندی',
      canAccessOfficerPortal: false,
      isSuperAdmin: false,
      isChiefOrDeputy: false,
      isActingForAll: false,
      isReferralOfficer: false,
      is110Officer: false,
      isInvestigationOfficer: false,
      isJudicialDeputy: false,
      canReferCases: false,
      canAssignInvestigator: false,
      canViewFullDetails: false,
      canReturnToCitizen: false,
      canReturnToReferral: false,
      canRemandSubjectMismatch: false,
      canIssueCertificate: false,
      canAddDepartmentNote: false,
      canCloseCase: false,
      canAccessNews: false,
      canReferNewsToJudicial: false,
      canCreate110Report: false,
      canSendToProsecutor: false,
      canAccessAdminPanel: false,
    };
  }

  const isSuperAdmin = session.role === 'station_chief';
  const isChiefOrDeputy = session.role === 'station_chief' || session.role === 'deputy_chief';
  const isActingForAll =
    session.role === 'duty_officer' && adminSettings.dutyOfficerActsForAll;

  if (isChiefOrDeputy || isActingForAll) {
    return {
      scopeId: getOfficerScopeId(session),
      scopeBadgeLabel: isSuperAdmin
        ? 'رئیس کلانتری · ادمین کل سامانه'
        : session.role === 'deputy_chief'
        ? 'جانشین رئیس کلانتری'
        : 'افسر نگهبان (جانشین همه‌کاره)',
      scopeSummary: isSuperAdmin
        ? 'ادمین کل سامانه · ورود اولیه تمامی پرونده‌ها، ارجاع به افسر ارجاع/تحقیق و دوایر ۶گانه، مدیریت اخبار مهم و تنظیمات کلانتری'
        : session.role === 'deputy_chief'
        ? 'جانشینی رئیس کلانتری · ارجاع پرونده‌ها، رسیدگی و مدیریت اخبار در غیاب رئیس کلانتری'
        : 'افسر نگهبان کلانتری با اختیار کامل (در نبود سایر مأموران جایگزین تمام نقش‌های کلانتری است)',
      canAccessOfficerPortal: true,
      isSuperAdmin,
      isChiefOrDeputy,
      isActingForAll,
      isReferralOfficer: true,
      is110Officer: false,
      isInvestigationOfficer: false,
      isJudicialDeputy: false,
      canReferCases: true,
      canAssignInvestigator: true,
      canViewFullDetails: true,
      canReturnToCitizen: true,
      canReturnToReferral: false,
      canRemandSubjectMismatch: true,
      canIssueCertificate: true,
      canAddDepartmentNote: true,
      canCloseCase: true,
      canAccessNews: true,
      canReferNewsToJudicial: isChiefOrDeputy || isActingForAll,
      canCreate110Report: true,
      canSendToProsecutor: true,
      canAccessAdminPanel: isChiefOrDeputy,
    };
  }

  if (session.role === 'officer_110') {
    return {
      scopeId: 'officer_110',
      scopeBadgeLabel: 'افسر ۱۱۰ کلانتری',
      scopeSummary:
        'ثبت سیستمی گزارش‌ها و شکایات فوریتی ۱۱۰، تولید و پیامک کد خبر به شهروند و ارسال مستقیم به کارتابل افسر ارجاع',
      canAccessOfficerPortal: true,
      isSuperAdmin: false,
      isChiefOrDeputy: false,
      isActingForAll: false,
      isReferralOfficer: false,
      is110Officer: true,
      isInvestigationOfficer: false,
      isJudicialDeputy: false,
      canReferCases: false,
      canAssignInvestigator: false,
      canViewFullDetails: true,
      canReturnToCitizen: false,
      canReturnToReferral: false,
      canRemandSubjectMismatch: true,
      canIssueCertificate: false,
      canAddDepartmentNote: true,
      canCloseCase: false,
      canAccessNews: true,
      canReferNewsToJudicial: false,
      canCreate110Report: true,
      canSendToProsecutor: false,
      canAccessAdminPanel: false,
    };
  }

  if (session.role === 'referral_officer') {
    return {
      scopeId: 'referral',
      scopeBadgeLabel: 'افسر ارجاع کلانتری',
      scopeSummary:
        'دریافت پرونده‌های ارجاع‌شده از رئیس کلانتری یا گزارش‌های ۱۱۰، تعیین کلاسه‌بندی و ارجاع به افسر تحقیق یا دوایر ۶گانه',
      canAccessOfficerPortal: true,
      isSuperAdmin: false,
      isChiefOrDeputy: false,
      isActingForAll: false,
      isReferralOfficer: true,
      is110Officer: false,
      isInvestigationOfficer: false,
      isJudicialDeputy: false,
      canReferCases: true,
      canAssignInvestigator: true,
      canViewFullDetails: true,
      canReturnToCitizen: true,
      canReturnToReferral: false,
      canRemandSubjectMismatch: true,
      canIssueCertificate: false,
      canAddDepartmentNote: true,
      canCloseCase: false,
      canAccessNews: false,
      canReferNewsToJudicial: false,
      canCreate110Report: true,
      canSendToProsecutor: false,
      canAccessAdminPanel: false,
    };
  }

  if (session.role === 'investigation_officer') {
    return {
      scopeId: 'investigation_officer',
      departmentId: 'investigation',
      scopeBadgeLabel: 'افسر تحقیق کلانتری',
      scopeSummary:
        'انجام تحقیقات پرونده‌های ارجاعی از افسر ارجاع (از جمله شکایات ۱۱۰)، بررسی گواهی پزشکی قانونی و ارسال پرونده به دادسرا',
      canAccessOfficerPortal: true,
      isSuperAdmin: false,
      isChiefOrDeputy: false,
      isActingForAll: false,
      isReferralOfficer: false,
      is110Officer: false,
      isInvestigationOfficer: true,
      isJudicialDeputy: false,
      canReferCases: false,
      canAssignInvestigator: false,
      canViewFullDetails: true,
      canReturnToCitizen: true,
      canReturnToReferral: true,
      canRemandSubjectMismatch: true,
      canIssueCertificate: true,
      canAddDepartmentNote: true,
      canCloseCase: true,
      canAccessNews: false,
      canReferNewsToJudicial: false,
      canCreate110Report: false,
      canSendToProsecutor: true,
      canAccessAdminPanel: false,
    };
  }

  if (session.role === 'deputy_judicial') {
    return {
      scopeId: 'deputy_judicial',
      departmentId: 'judicial',
      scopeBadgeLabel: 'معاون قضایی کلانتری',
      scopeSummary:
        'رسیدگی به اخبار مهم ارجاعی رئیس کلانتری، پرونده‌های قضایی و پرونده‌های نیازمند ارسال به دادسرا',
      canAccessOfficerPortal: true,
      isSuperAdmin: false,
      isChiefOrDeputy: false,
      isActingForAll: false,
      isReferralOfficer: false,
      is110Officer: false,
      isInvestigationOfficer: false,
      isJudicialDeputy: true,
      canReferCases: false,
      canAssignInvestigator: false,
      canViewFullDetails: true,
      canReturnToCitizen: true,
      canReturnToReferral: true,
      canRemandSubjectMismatch: true,
      canIssueCertificate: true,
      canAddDepartmentNote: true,
      canCloseCase: true,
      canAccessNews: true,
      canReferNewsToJudicial: false,
      canCreate110Report: false,
      canSendToProsecutor: true,
      canAccessAdminPanel: false,
    };
  }

  const deptId = getDepartmentIdFromRole(session.role);
  const deptDef = getDepartmentDef(deptId);

  return {
    scopeId: deptId || 'judicial',
    departmentId: deptId,
    scopeBadgeLabel: deptDef?.headTitle || getRoleDisplayLabel(session.role),
    scopeSummary:
      deptDef?.shortDesc ||
      'مشاهده کامل جزئیات پرونده‌های ارجاع‌شده به دایره و اقدام نهایی',
    canAccessOfficerPortal: true,
    isSuperAdmin: false,
    isChiefOrDeputy: false,
    isActingForAll: false,
    isReferralOfficer: false,
    is110Officer: false,
    isInvestigationOfficer: false,
    isJudicialDeputy: false,
    canReferCases: false,
    canAssignInvestigator: false,
    canViewFullDetails: true,
    canReturnToCitizen: true,
    canReturnToReferral: true,
    canRemandSubjectMismatch: true,
    canIssueCertificate: true,
    canAddDepartmentNote: true,
    canCloseCase: true,
    canAccessNews: false,
    canReferNewsToJudicial: false,
    canCreate110Report: false,
    canSendToProsecutor: deptId === 'judicial' || deptId === 'investigation',
    canAccessAdminPanel: false,
  };
}

/**
 * پیشنهاد هوشمند یکی از ۳ کلاسه‌بندی اصلی پرونده در کلانتری:
 * ۲۱ کلاسه (بایگانی/گزارش)، ۷ کلاسه (حل داخلی کلانتری)، یا ارجاع مستقیم به پلیس تخصصی
 */
export function suggestCaseClassification(
  item: SepehrTrackedCase
): CaseClassificationType {
  if (item.caseClass) return item.caseClass;

  const code = (item.caseTypeCode || '').toUpperCase().trim();
  const hay = `${item.title} ${item.note || ''} ${item.targetReferralUnit || ''}`;

  // ۳. پرونده‌های مهم که مستقیم به پلیس‌های تخصصی (آگاهی / فتا / جنایی) ارجاع می‌شوند
  if (
    ['CR-01', 'CR-02', 'CR-04', 'CR-07', 'CR-08', 'CR-24', 'CR-26', 'CR-35'].includes(code) ||
    hay.includes('قتل') ||
    hay.includes('سرقت منزل') ||
    hay.includes('سرقت مغازه') ||
    hay.includes('پلیس تخصصی') ||
    hay.includes('آگاهی') ||
    hay.includes('پلیس فتا')
  ) {
    return 'specialized_police';
  }

  // ۱. پرونده‌های خدماتی و گزارش‌های غیرجرمی که مستقیم در ۲۱ کلاسه کلانتری بایگانی/ثبت می‌شوند
  if (code.startsWith('SV-') && !['SV-27'].includes(code)) {
    return 'class_21';
  }

  // ۲. پرونده‌های داخلی kl (مانند سرقت لوازم خودرو CR-03، سرقت دوچرخه CR-10، نزاع/تخریب جزئی) -> ۷ کلاسه
  return 'class_7';
}

/**
 * تشخیص دایره پیش‌فرض متناسب با موضوع پرونده
 */
export function inferDefaultDepartmentForCase(
  item: SepehrTrackedCase,
  ignoreExistingAssignment = false
): StationDepartmentId {
  if (!ignoreExistingAssignment && item.assignedDepartmentId) return item.assignedDepartmentId;

  const code = (item.caseTypeCode || '').toUpperCase().trim();
  const text = `${item.title} ${item.note || ''} ${item.targetReferralUnit || ''}`;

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

  if (['CR-13', 'CR-24', 'CR-26', 'CR-27'].includes(code)) {
    return 'intelligence';
  }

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
      'SV-39',
      'SV-40',
    ].includes(code)
  ) {
    return 'judicial';
  }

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
    ].includes(code)
  ) {
    return 'social';
  }

  if (['SV-02', 'SV-03', 'SV-06', 'SV-07', 'SV-08', 'SV-09', 'SV-10'].includes(code)) {
    return 'prevention';
  }

  if (['SV-01', 'SV-05', 'SV-29', 'SV-30', 'SV-31', 'SV-32', 'SV-34', 'SV-35', 'SV-38'].includes(code)) {
    return 'admin_support';
  }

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
    text.includes('گشت')
  ) {
    return 'prevention';
  }

  if (
    text.includes('مفقودی') ||
    text.includes('گم شدن') ||
    text.includes('تایید عکس') ||
    text.includes('ترخیص') ||
    text.includes('موتور') ||
    text.includes('پلاک') ||
    text.includes('مدارک') ||
    text.includes('اشیای پیداشده')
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
  recommendedClass: CaseClassificationType;
  reason: string;
  urgencyLabel: 'فوری' | 'عادی';
}

export function analyzeCaseForReferral(item: SepehrTrackedCase): ReferralAiSummary {
  const shouldRecompute =
    item.preliminaryStatus === 'pending_station' || Boolean(item.returnedToReferral);
  const deptId = inferDefaultDepartmentForCase(item, shouldRecompute);
  const dept = getDepartmentDef(deptId) || STATION_DEPARTMENTS[0];
  const code = (item.caseTypeCode || '').toUpperCase();
  const hay = `${item.title} ${item.note || ''}`;

  const isUrgent =
    Boolean(item.is110Report) ||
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
  if (item.is110Report && item.case110NewsCode) {
    clues.push(`گزارش فوریتی ۱۱۰ · کد خبر: ${item.case110NewsCode}`);
  }
  if (item.vehicleSmartInfo?.plateText) {
    clues.push(`وسیله نقلیه: ${item.vehicleSmartInfo.brandModel} — پلاک ${item.vehicleSmartInfo.plateText}`);
  }
  if (item.certificates && item.certificates.length > 0) {
    clues.push(`گواهی درخواستی: ${item.certificates.map((c) => c.title).join('، ')}`);
  }

  let reason = '';
  switch (deptId) {
    case 'judicial':
      reason =
        'با توجه به ماهیت مالی/حقوقی، اجرای حکم یا نیاز به پیگیری قضایی و ارسال به دادسرا، رسیدگی در صلاحیت دایره خدمات قضایی و معاونت قضایی ارزیابی می‌شود.';
      break;
    case 'intelligence':
      reason =
        'با توجه به ماهیت مخابراتی، پیامکی یا فضای مجازی (فتا)، پرونده متناسب با شرح وظایف معاونت اطلاعات تشخیص داده می‌شود.';
      break;
    case 'prevention':
      reason =
        'درخواست در زمره خدمات پیشگیرانه انتظامی، مجوز حمل اثاثیه یا پایش اماکن است و به معاونت پیشگیری مرتبط است.';
      break;
    case 'social':
      reason =
        'پرونده دارای ماهیت خانوادگی، اختلاف محلی، صلح و سازش یا امور حمایتی بوده و در حیطه دایره اجتماعی است.';
      break;
    case 'admin_support':
      reason =
        'موضوع درخواست مربوط به امور ثبتی غیرجرمی، مفقودی مدارک/تک‌پلاک، اشیای پیداشده، ترخیص خودرو/موتور یا تایید عکس است.';
      break;
    case 'investigation':
    default:
      reason =
        'با توجه به وقوع جرم، نیاز به تحقیقات میدانی، کشف جرم یا پیگیری گزارش ۱۱۰ و پزشکی قانونی، پرونده در صلاحیت دایره تجسس و افسر تحقیق است.';
      break;
  }

  const rawNote = (item.note || item.stageLabel || '').trim();
  const conciseSummary = `پرونده «${item.title}» در محدوده ${item.station} ثبت شده است.${
    rawNote ? ` شرح اولیه: ${rawNote}` : ''
  }`;

  return {
    conciseSummary,
    routingClues: clues.slice(0, 4),
    recommendedDepartmentId: dept.id,
    recommendedDepartmentTitle: dept.title,
    recommendedHeadTitle: dept.headTitle,
    recommendedClass: suggestCaseClassification(item),
    reason,
    urgencyLabel: isUrgent ? 'فوری' : 'عادی',
  };
}

/**
 * دسته‌بندی پرونده در سبدهای سه‌گانه «پرونده‌های من»:
 * جدید | در دست اقدام | مختومه
 */
export function classifyCaseInboxStatus(
  item: SepehrTrackedCase,
  session: OfficerSession,
  adminSettings: StationAdminSettings = DEFAULT_ADMIN_SETTINGS
): OfficerInboxTab | null {
  if (session.role === 'citizen') return null;

  const viewedList = item.viewedByRoles || [];
  const isClosed = item.status === 'closed' || item.status === 'withdrawn';
  const bothBossesAbsent = !adminSettings.chiefPresent && !adminSettings.deputyPresent;
  const fallbackRole = adminSettings.fallbackIntakeRole;

  // ۱) رئیس کلانتری (ادمین کل)، جانشین و افسر نگهبان همه‌کاره: دسترسی به تمام پرونده‌های کلانتری
  if (
    session.role === 'station_chief' ||
    session.role === 'deputy_chief' ||
    (session.role === 'duty_officer' && adminSettings.dutyOfficerActsForAll)
  ) {
    if (isClosed) return 'closed';
    if (
      item.preliminaryStatus === 'pending_station' &&
      !viewedList.includes(session.role)
    ) {
      return 'new';
    }
    return 'in_progress';
  }

  // ۲) افسر نگهبان در حالت عادی (در نبود اختیار همه‌کاره)
  if (session.role === 'duty_officer') {
    const isFallbackForDuty = bothBossesAbsent && fallbackRole === 'duty_officer';
    const assignedToDuty = item.assignedOfficerRole === 'duty_officer';
    if (!isFallbackForDuty && !assignedToDuty) return null;
    if (isClosed) return 'closed';
    if (!viewedList.includes('duty_officer')) return 'new';
    return 'in_progress';
  }

  // ۳) افسر ۱۱۰ کلانتری: مشاهده گزارش‌های ۱۱۰ ثبت‌شده
  if (session.role === 'officer_110') {
    if (!item.is110Report && item.assignedOfficerRole !== 'officer_110') return null;
    if (isClosed) return 'closed';
    if (!viewedList.includes('officer_110')) return 'new';
    return 'in_progress';
  }

  // ۴) افسر ارجاع کلانتری
  if (session.role === 'referral_officer') {
    const canSee =
      item.assignedOfficerRole === 'referral_officer' ||
      Boolean(item.is110Report) ||
      Boolean(item.returnedToReferral) ||
      item.preliminaryStatus === 'approved' ||
      (item.preliminaryStatus === 'pending_station' &&
        bothBossesAbsent &&
        fallbackRole === 'referral_officer');

    if (!canSee) return null;
    if (isClosed) return 'closed';
    if (
      (item.assignedOfficerRole === 'referral_officer' ||
        item.returnedToReferral ||
        (item.is110Report && item.preliminaryStatus === 'pending_station')) &&
      !viewedList.includes('referral_officer')
    ) {
      return 'new';
    }
    return 'in_progress';
  }

  // ۵) افسر تحقیق کلانتری
  if (session.role === 'investigation_officer') {
    const canSee =
      item.assignedOfficerRole === 'investigation_officer' ||
      (item.preliminaryStatus !== 'pending_station' &&
        (item.assignedDepartmentId || inferDefaultDepartmentForCase(item)) === 'investigation') ||
      (bothBossesAbsent && fallbackRole === 'investigation_officer');

    if (!canSee) return null;
    if (isClosed) return 'closed';
    if (
      !viewedList.includes('investigation_officer') &&
      (item.assignedOfficerRole === 'investigation_officer' ||
        item.forensicStage === 'citizen_uploaded_cert')
    ) {
      return 'new';
    }
    return 'in_progress';
  }

  // ۶) معاون قضایی کلانتری
  if (session.role === 'deputy_judicial') {
    const dept = item.assignedDepartmentId || inferDefaultDepartmentForCase(item);
    const canSee =
      item.assignedOfficerRole === 'deputy_judicial' ||
      (item.preliminaryStatus !== 'pending_station' && dept === 'judicial') ||
      item.forensicStage === 'citizen_uploaded_cert' ||
      item.forensicStage === 'sent_to_prosecutor';

    if (!canSee) return null;
    if (isClosed) return 'closed';
    if (!viewedList.includes('deputy_judicial')) return 'new';
    return 'in_progress';
  }

  // ۷) رؤسای دوایر ۶گانه
  const myDeptId = getDepartmentIdFromRole(session.role);
  if (!myDeptId) return null;

  const isFallbackForRole = bothBossesAbsent && fallbackRole === session.role;
  if (item.preliminaryStatus === 'pending_station' && !isFallbackForRole && item.assignedOfficerRole !== session.role) {
    return null;
  }

  const assignedDept = item.assignedDepartmentId || inferDefaultDepartmentForCase(item);
  if (assignedDept !== myDeptId && !isFallbackForRole && item.assignedOfficerRole !== session.role) {
    return null;
  }

  if (isClosed) return 'closed';

  if (item.status === 'active' && !viewedList.includes(session.role)) {
    return 'new';
  }

  return 'in_progress';
}
