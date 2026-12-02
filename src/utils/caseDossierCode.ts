import { toEnglishDigits } from './validators';
import { getSystemDatePersian } from './dateTime';

export interface CaseDossierPrefixDef {
  letters: string;
  enName: string;
}

/**
 * نگاشت کد نوع پرونده (CR-* و SV-*) به نام انگلیسی و دو حرف اختصاری پرونده
 * مثال: CR-01 (سرقت خودرو) -> ThiefCar -> TC -> پیشوند کلاسه: STC
 */
export const CASE_DOSSIER_PREFIX_MAP: Record<string, CaseDossierPrefixDef> = {
  // === جرایم و سرقت‌ها (CR) ===
  'CR-01': { letters: 'TC', enName: 'ThiefCar' },
  'CR-02': { letters: 'TM', enName: 'ThiefMotor' },
  'CR-03': { letters: 'TA', enName: 'ThiefAutoParts' },
  'CR-04': { letters: 'TD', enName: 'ThiefDevice' },
  'CR-05': { letters: 'TS', enName: 'ThiefSnatch' },
  'CR-06': { letters: 'TP', enName: 'ThiefPickpocket' },
  'CR-07': { letters: 'TH', enName: 'ThiefHome' },
  'CR-08': { letters: 'TW', enName: 'ThiefWorkplace' },
  'CR-09': { letters: 'TL', enName: 'ThiefLivestock' },
  'CR-10': { letters: 'TB', enName: 'ThiefBicycle' },
  'CR-11': { letters: 'TU', enName: 'ThiefUtilities' },
  'CR-12': { letters: 'FF', enName: 'FinancialFraud' },
  'CR-13': { letters: 'CF', enName: 'CyberFraud' },
  'CR-14': { letters: 'BT', enName: 'BreachTrust' },
  'CR-15': { letters: 'IS', enName: 'IllicitSale' },
  'CR-16': { letters: 'BC', enName: 'BouncedCheck' },
  'CR-17': { letters: 'DF', enName: 'DocumentForgery' },
  'CR-18': { letters: 'BE', enName: 'BlackmailExtortion' },
  'CR-19': { letters: 'PA', enName: 'PhysicalAssault' },
  'CR-20': { letters: 'GB', enName: 'GroupBrawl' },
  'CR-21': { letters: 'TI', enName: 'ThreatIntimidation' },
  'CR-22': { letters: 'VI', enName: 'VerbalInsult' },
  'CR-23': { letters: 'DS', enName: 'DefamationSlander' },
  'CR-24': { letters: 'PH', enName: 'PhoneHarassment' },
  'CR-25': { letters: 'SH', enName: 'StreetHarassment' },
  'CR-26': { letters: 'CH', enName: 'CyberHarassment' },
  'CR-27': { letters: 'AH', enName: 'AccountHack' },
  'CR-28': { letters: 'PD', enName: 'PropertyDamage' },
  'CR-29': { letters: 'AF', enName: 'ArsonFire' },
  'CR-30': { letters: 'FT', enName: 'ForcedTrespass' },
  'CR-31': { letters: 'LU', enName: 'LandUsurpation' },
  'CR-32': { letters: 'AN', enName: 'AlimonyNeglect' },
  'CR-33': { letters: 'CC', enName: 'ChildCustody' },
  'CR-34': { letters: 'CA', enName: 'ChildAbuse' },
  'CR-35': { letters: 'TF', enName: 'ThiefFailed' },

  // === خدمات انتظامی و امور قضایی (SV) ===
  'SV-01': { letters: 'LP', enName: 'LostPlate' },
  'SV-02': { letters: 'HT', enName: 'HomeTransport' },
  'SV-03': { letters: 'LM', enName: 'LivestockMove' },
  'SV-04': { letters: 'II', enName: 'InsuranceInquiry' },
  'SV-05': { letters: 'VR', enName: 'VehicleRelease' },
  'SV-06': { letters: 'IW', enName: 'IllegalWell' },
  'SV-07': { letters: 'DT', enName: 'DeceasedTransport' },
  'SV-08': { letters: 'VC', enName: 'VitalCheck' },
  'SV-11': { letters: 'SN', enName: 'SpecialNeeds' },
  'SV-12': { letters: 'SS', enName: 'StreetSupport' },
  'SV-13': { letters: 'CP', enName: 'ChildProtect' },
  'SV-14': { letters: 'SA', enName: 'SeizedAppraisal' },
  'SV-15': { letters: 'DR', enName: 'DowryReturn' },
  'SV-16': { letters: 'ST', enName: 'SuspectTransfer' },
  'SV-17': { letters: 'FR', enName: 'FamilyReconcile' },
  'SV-18': { letters: 'MA', enName: 'MinorAffairs' },
  'SV-19': { letters: 'HI', enName: 'HospitalInquiry' },
  'SV-20': { letters: 'MV', enName: 'MoralVetting' },
  'SV-21': { letters: 'MC', enName: 'MentalCare' },
  'SV-22': { letters: 'GC', enName: 'GuardianshipCheck' },
  'SV-23': { letters: 'FV', enName: 'FosterVetting' },
  'SV-24': { letters: 'JS', enName: 'JudicialSummons' },
  'SV-25': { letters: 'TR', enName: 'TrafficCrash' },
  'SV-26': { letters: 'SZ', enName: 'SeizureOrder' },
  'SV-27': { letters: 'AW', enName: 'ArrestWarrant' },
  'SV-28': { letters: 'PE', enName: 'PropertyEviction' },
  'SV-29': { letters: 'PV', enName: 'PhotoVerify' },
  'SV-30': { letters: 'LD', enName: 'LostDocument' },
  'SV-31': { letters: 'LI', enName: 'LostIdentity' },
  'SV-32': { letters: 'LG', enName: 'LostGadget' },
  'SV-33': { letters: 'OI', enName: 'OfficialInquiry' },
  'SV-35': { letters: 'CT', enName: 'CaseCert' },
  'SV-36': { letters: 'CV', enName: 'CourtVacate' },
  'SV-37': { letters: 'MP', enName: 'MissingPerson' },
  'SV-38': { letters: 'FI', enName: 'FoundItem' },
};

const TITLE_KEYWORD_FALLBACKS: Array<{ keywords: string[]; def: CaseDossierPrefixDef }> = [
  { keywords: ['لوازم', 'داخل خودرو', 'ضبط', 'باتری'], def: { letters: 'TA', enName: 'ThiefAutoParts' } },
  { keywords: ['موتورسیکلت', 'موتور'], def: { letters: 'TM', enName: 'ThiefMotor' } },
  { keywords: ['ترخیص'], def: { letters: 'VR', enName: 'VehicleRelease' } },
  { keywords: ['خودرو', 'ماشین'], def: { letters: 'TC', enName: 'ThiefCar' } },
  { keywords: ['گوشی', 'موبایل', 'دیجیتال'], def: { letters: 'TD', enName: 'ThiefDevice' } },
  { keywords: ['منزل', 'خانه'], def: { letters: 'TH', enName: 'ThiefHome' } },
  { keywords: ['ضرب و جرح', 'کتک', 'درگیری', '۱۱۰', '110'], def: { letters: 'PA', enName: 'PhysicalAssault' } },
  { keywords: ['فضای مجازی', 'آبروریزی'], def: { letters: 'CH', enName: 'CyberHarassment' } },
  { keywords: ['تلفنی', 'پیامکی', 'مزاحمت'], def: { letters: 'PH', enName: 'PhoneHarassment' } },
  { keywords: ['اثاثیه'], def: { letters: 'HT', enName: 'HomeTransport' } },
  { keywords: ['پلاک'], def: { letters: 'LP', enName: 'LostPlate' } },
  { keywords: ['حکم جلب'], def: { letters: 'AW', enName: 'ArrestWarrant' } },
  { keywords: ['بازگشت به زندگی', 'سازش'], def: { letters: 'FR', enName: 'FamilyReconcile' } },
  { keywords: ['گم شدن شخص', 'گمشده'], def: { letters: 'MP', enName: 'MissingPerson' } },
  { keywords: ['پیداشده'], def: { letters: 'FI', enName: 'FoundItem' } },
];

export function getCaseDossierPrefixInfo(
  caseTypeCode?: string,
  title?: string
): { fullPrefix: string; letters: string; enName: string } {
  if (caseTypeCode && CASE_DOSSIER_PREFIX_MAP[caseTypeCode]) {
    const def = CASE_DOSSIER_PREFIX_MAP[caseTypeCode];
    return {
      fullPrefix: `S${def.letters}`,
      letters: def.letters,
      enName: def.enName,
    };
  }

  const normalizedTitle = (title || '').trim();
  if (normalizedTitle) {
    for (const rule of TITLE_KEYWORD_FALLBACKS) {
      if (rule.keywords.some((kw) => normalizedTitle.includes(kw))) {
        return {
          fullPrefix: `S${rule.def.letters}`,
          letters: rule.def.letters,
          enName: rule.def.enName,
        };
      }
    }
  }

  return {
    fullPrefix: 'SGN',
    letters: 'GN',
    enName: 'GeneralCase',
  };
}

/**
 * تبدیل تاریخ شمسی (مثلاً ۱۴۰۵/۰۸/۲۵) به قالب فشرده ۸ رقمی تاریخ ثبت پرونده (14050825)
 */
export function formatCompactCaseDate(persianOrAsciiDate?: string): string {
  const source = toEnglishDigits((persianOrAsciiDate || '').trim());
  const digitsOnly = source.replace(/\D/g, '');
  if (digitsOnly.length >= 8) {
    return digitsOnly.slice(0, 8);
  }
  const todayDigits = toEnglishDigits(getSystemDatePersian()).replace(/\D/g, '');
  return todayDigits.length >= 8 ? todayDigits.slice(0, 8) : '14050825';
}

/**
 * استخراج کد عددی پرونده از کدهای قدیمی یا تولید کد عددی ۶ رقمی جدید
 */
export function extractOrGenerateCaseSeq(existingCode?: string): string {
  if (existingCode) {
    const en = toEnglishDigits(existingCode).trim();
    // جدید: SXX-430012-14050825
    const modernMatch = en.match(/^S[A-Z]{2}-(\d{5,8})-\d{8}$/);
    if (modernMatch) return modernMatch[1];
    // قدیمی: SPR-1405-430012 یا KL-1405-430012
    const legacyMatch = en.match(/^[A-Z]{2,4}-\d{4}-(\d{5,8})$/);
    if (legacyMatch) return legacyMatch[1];
    // سایر کدها
    const trailingDigits = en.match(/(\d{5,8})$/);
    if (trailingDigits) return trailingDigits[1];
  }
  return String(Math.floor(100000 + Math.random() * 899999));
}

/**
 * تولید شماره کلاسه پرونده به صورت استاندارد:
 * S + دو حرف اول نام انگلیسی پرونده (مثلاً ThiefCar -> TC => STC) - کد عددی پرونده - تاریخ ثبت پرونده
 * مثال: STC-431280-14050825
 */
export function generateCaseDossierCode(params: {
  caseTypeCode?: string;
  title?: string;
  createdAt?: string;
  numericSeq?: string | number;
}): string {
  const { fullPrefix } = getCaseDossierPrefixInfo(params.caseTypeCode, params.title);
  const seqStr =
    params.numericSeq !== undefined
      ? toEnglishDigits(String(params.numericSeq)).replace(/\D/g, '') || extractOrGenerateCaseSeq()
      : extractOrGenerateCaseSeq();
  const compactDate = formatCompactCaseDate(params.createdAt);
  return `${fullPrefix}-${seqStr}-${compactDate}`;
}

/**
 * بررسی استاندارد بودن شماره کلاسه جدید (S[A-Z]{2}-XXXXXX-YYYYMMDD)
 */
export function isStructuredDossierCode(code?: string): boolean {
  if (!code) return false;
  return /^S[A-Z]{2}-\d{5,8}-\d{8}$/.test(code.trim());
}

/**
 * ارتقای کدهای قدیمی (SPR-۱۴۰۵-...) به شماره کلاسه جدید با حفظ کد عددی و تاریخ ثبت
 */
export function upgradeLegacyDossierCode(params: {
  trackingCode?: string;
  caseTypeCode?: string;
  title?: string;
  createdAt?: string;
}): string {
  if (isStructuredDossierCode(params.trackingCode)) {
    return params.trackingCode!.trim();
  }
  const numericSeq = extractOrGenerateCaseSeq(params.trackingCode);
  return generateCaseDossierCode({
    caseTypeCode: params.caseTypeCode,
    title: params.title,
    createdAt: params.createdAt,
    numericSeq,
  });
}

/**
 * به‌روزرسانی پیشوند شماره کلاسه هنگام اصلاح موضوع پرونده (مرجوع موضوع اشتباه)
 * مثال: تغییر STC-431280-14050825 (سرقت خودرو) به STA-431280-14050825 (سرقت لوازم خودرو)
 */
export function remapDossierCodeForSubject(params: {
  currentTrackingCode: string;
  newCaseTypeCode?: string;
  newTitle?: string;
  createdAt?: string;
}): string {
  const numericSeq = extractOrGenerateCaseSeq(params.currentTrackingCode);
  return generateCaseDossierCode({
    caseTypeCode: params.newCaseTypeCode,
    title: params.newTitle,
    createdAt: params.createdAt,
    numericSeq,
  });
}
