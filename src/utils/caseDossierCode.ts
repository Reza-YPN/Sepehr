import { toEnglishDigits, toPersianDigits } from './validators';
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
  'SV-09': { letters: 'NR', enName: 'NoiseReport' },
  'SV-10': { letters: 'CS', enName: 'CivicSupport' },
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
  'SV-34': { letters: 'PR', enName: 'PoliceRecord' },
  'SV-35': { letters: 'CT', enName: 'CaseCert' },
  'SV-36': { letters: 'CV', enName: 'CourtVacate' },
  'SV-37': { letters: 'MP', enName: 'MissingPerson' },
  'SV-38': { letters: 'FI', enName: 'FoundItem' },
  'SV-39': { letters: 'JR', enName: 'JudicialRequest' },
  'SV-40': { letters: 'JT', enName: 'JudicialTurn' },
};

const TITLE_KEYWORD_FALLBACKS: Array<{
  keywords: string[];
  def: CaseDossierPrefixDef;
  topicDigits: string;
}> = [
  {
    keywords: ['لوازم', 'داخل خودرو', 'ضبط', 'باتری'],
    def: { letters: 'TA', enName: 'ThiefAutoParts' },
    topicDigits: '03',
  },
  { keywords: ['موتورسیکلت', 'موتور'], def: { letters: 'TM', enName: 'ThiefMotor' }, topicDigits: '02' },
  { keywords: ['ترخیص'], def: { letters: 'VR', enName: 'VehicleRelease' }, topicDigits: '05' },
  { keywords: ['خودرو', 'ماشین'], def: { letters: 'TC', enName: 'ThiefCar' }, topicDigits: '01' },
  { keywords: ['گوشی', 'موبایل', 'دیجیتال'], def: { letters: 'TD', enName: 'ThiefDevice' }, topicDigits: '04' },
  { keywords: ['منزل', 'خانه'], def: { letters: 'TH', enName: 'ThiefHome' }, topicDigits: '07' },
  {
    keywords: ['ضرب و جرح', 'کتک', 'درگیری', '۱۱۰', '110'],
    def: { letters: 'PA', enName: 'PhysicalAssault' },
    topicDigits: '19',
  },
  { keywords: ['فضای مجازی', 'آبروریزی'], def: { letters: 'CH', enName: 'CyberHarassment' }, topicDigits: '26' },
  { keywords: ['تلفنی', 'پیامکی', 'مزاحمت'], def: { letters: 'PH', enName: 'PhoneHarassment' }, topicDigits: '24' },
  { keywords: ['اثاثیه'], def: { letters: 'HT', enName: 'HomeTransport' }, topicDigits: '02' },
  { keywords: ['پلاک'], def: { letters: 'LP', enName: 'LostPlate' }, topicDigits: '01' },
  { keywords: ['حکم جلب'], def: { letters: 'AW', enName: 'ArrestWarrant' }, topicDigits: '27' },
  { keywords: ['بازگشت به زندگی', 'سازش'], def: { letters: 'FR', enName: 'FamilyReconcile' }, topicDigits: '17' },
  { keywords: ['گم شدن شخص', 'گمشده'], def: { letters: 'MP', enName: 'MissingPerson' }, topicDigits: '37' },
  { keywords: ['پیداشده'], def: { letters: 'FI', enName: 'FoundItem' }, topicDigits: '38' },
];

export const DOSSIER_TRACK_DIGIT_LABELS: Record<string, string> = {
  '1': 'پرونده جرم و شکایت (ثبت در سامانه سپهر)',
  '2': 'خدمات انتظامی و اداری کلانتری',
  '3': 'احکام و مرجوعات قضایی',
  '4': 'گزارش فوریتی مرکز پیام ۱۱۰',
  '5': 'ثبت حضوری / اتصال دستی پرونده',
};

const STATION_CODE_LABELS: Record<string, string> = {
  '107': 'کلانتری ۱۰۷ فلسطین (مرکز)',
  '145': 'کلانتری ۱۴۵ ونک (شمال)',
  '126': 'کلانتری ۱۲۶ تهرانپارس (شرق)',
  '118': 'کلانتری ۱۱۸ ستارخان (غرب)',
  '115': 'کلانتری ۱۱۵ راه‌آهن / رازی (جنوب)',
  '127': 'کلانتری ۱۲۷ نارمک',
  '144': 'کلانتری ۱۴۴ جوادیه تهرانپارس',
  '100': 'کلانتری حوزه استحفاظی',
};

const JUDICIAL_SV_CODES = new Set([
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
 * استخراج کد ۳ رقمی کلانتری حوزه استحفاظی برای فرمول شماره کلاسه
 */
export function extractStationNumericCode(stationName?: string): string {
  const raw = toEnglishDigits((stationName || '').trim());
  const numMatch = raw.match(/\b(\d{2,3})\b/);
  if (numMatch) {
    return numMatch[1].padStart(3, '0').slice(-3);
  }
  if (raw.includes('ونک')) return '145';
  if (raw.includes('راه') || raw.includes('رازی')) return '115';
  if (raw.includes('فلسطین')) return '107';
  if (raw.includes('تهرانپارس')) return '126';
  if (raw.includes('ستارخان')) return '118';
  return '100';
}

/**
 * تعیین رقم ۱ رقمی رده و کانال تشکیل پرونده:
 * 1: شکایت/جرم سپهر | 2: خدمات انتظامی | 3: احکام و مرجوعه قضایی | 4: فوریتی 110 | 5: ثبت دستی/حضوری
 */
export function inferCaseTrackDigit(params: {
  caseTypeCode?: string;
  is110Report?: boolean;
  source?: 'app' | 'manual';
  title?: string;
}): string {
  if (params.is110Report) return '4';
  if (params.source === 'manual') return '5';
  if (params.caseTypeCode && JUDICIAL_SV_CODES.has(params.caseTypeCode)) return '3';
  if (params.caseTypeCode?.startsWith('SV-')) return '2';
  const t = params.title || '';
  if (t.includes('حکم جلب') || t.includes('قضایی') || t.includes('مرجوعه')) return '3';
  return '1';
}

/**
 * استخراج کد ۲ رقمی موضوع از کد کاتالوگ (مثال: CR-01 -> 01، SV-05 -> 05)
 */
export function extractTopicTwoDigits(caseTypeCode?: string, title?: string): string {
  if (caseTypeCode) {
    const en = toEnglishDigits(caseTypeCode);
    const m = en.match(/(\d{1,2})$/);
    if (m) return m[1].padStart(2, '0');
  }
  const normalizedTitle = (title || '').trim();
  if (normalizedTitle) {
    for (const rule of TITLE_KEYWORD_FALLBACKS) {
      if (rule.keywords.some((kw) => normalizedTitle.includes(kw))) {
        return rule.topicDigits;
      }
    }
  }
  return '99';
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
 * محاسبه ۲ رقم نوبت روزانه (01..99) بر اساس پرونده‌های هم‌خانواده یا حفظ ردیف قبلی
 */
function resolveDailySequenceDigits(params: {
  baseSevenDigits: string;
  compactDate: string;
  fullPrefix: string;
  existingCodes?: string[];
  dailyOrder?: number;
}): string {
  if (typeof params.dailyOrder === 'number' && params.dailyOrder >= 1) {
    return String(Math.min(99, Math.floor(params.dailyOrder))).padStart(2, '0');
  }
  if (params.existingCodes && params.existingCodes.length > 0) {
    const usedSeqs = new Set<number>();
    const targetPrefix = `${params.fullPrefix}-${params.baseSevenDigits.slice(0, 6)}`;
    for (const raw of params.existingCodes) {
      const en = toEnglishDigits(raw).trim();
      if (en.startsWith(targetPrefix) && en.endsWith(`-${params.compactDate}`)) {
        const middle = en.split('-')[1] || '';
        if (middle.length === 8) {
          const seq = parseInt(middle.slice(6, 8), 10);
          if (!Number.isNaN(seq)) usedSeqs.add(seq);
        }
      }
    }
    let candidate = 1;
    while (usedSeqs.has(candidate) && candidate < 99) {
      candidate += 1;
    }
    return String(candidate).padStart(2, '0');
  }
  return '01';
}

/**
 * تولید شماره کلاسه پرونده بر اساس فرمول معنادار پلیسی:
 * [S + دو حرف موضوع]-[کلانتری ۳ رقمی + نوع ۱ رقمی + موضوع ۲ رقمی + نوبت ۲ رقمی]-[تاریخ ۸ رقمی]
 * مثال: STC-10710101-14050825
 */
export function generateCaseDossierCode(params: {
  caseTypeCode?: string;
  title?: string;
  station?: string;
  is110Report?: boolean;
  source?: 'app' | 'manual';
  createdAt?: string;
  dailyOrder?: number;
  existingCodes?: string[];
}): string {
  const { fullPrefix } = getCaseDossierPrefixInfo(params.caseTypeCode, params.title);
  const stationDigits = extractStationNumericCode(params.station);
  const trackDigit = inferCaseTrackDigit({
    caseTypeCode: params.caseTypeCode,
    is110Report: params.is110Report,
    source: params.source,
    title: params.title,
  });
  const topicDigits = extractTopicTwoDigits(params.caseTypeCode, params.title);
  const compactDate = formatCompactCaseDate(params.createdAt);

  const sixBase = `${stationDigits}${trackDigit}${topicDigits}`;
  const dailyDigits = resolveDailySequenceDigits({
    baseSevenDigits: sixBase,
    compactDate,
    fullPrefix,
    existingCodes: params.existingCodes,
    dailyOrder: params.dailyOrder,
  });

  return `${fullPrefix}-${sixBase}${dailyDigits}-${compactDate}`;
}

/**
 * بررسی استاندارد بودن شماره کلاسه فرمول‌دار (S[A-Z]{2}-SSSTCCNN-YYYYMMDD)
 */
export function isStructuredDossierCode(code?: string): boolean {
  if (!code) return false;
  return /^S[A-Z]{2}-\d{8}-\d{8}$/.test(code.trim());
}

/**
 * ارتقای کدهای قدیمی به فرمول ۸ رقمی معنادار شماره کلاسه پرونده
 */
export function upgradeLegacyDossierCode(params: {
  trackingCode?: string;
  caseTypeCode?: string;
  title?: string;
  station?: string;
  is110Report?: boolean;
  source?: 'app' | 'manual';
  createdAt?: string;
}): string {
  if (isStructuredDossierCode(params.trackingCode)) {
    return params.trackingCode!.trim();
  }
  return generateCaseDossierCode({
    caseTypeCode: params.caseTypeCode,
    title: params.title,
    station: params.station,
    is110Report: params.is110Report,
    source: params.source,
    createdAt: params.createdAt,
    dailyOrder: 1,
  });
}

/**
 * به‌روزرسانی فرمول شماره کلاسه هنگام اصلاح موضوع پرونده (مرجوع موضوع اشتباه)
 * پیشوند انگلیسی و ۲ رقم موضوع با حفظ کد کلانتری، کانال، نوبت و تاریخ به‌روز می‌شوند.
 */
export function remapDossierCodeForSubject(params: {
  currentTrackingCode: string;
  newCaseTypeCode?: string;
  newTitle?: string;
  station?: string;
  is110Report?: boolean;
  source?: 'app' | 'manual';
  createdAt?: string;
}): string {
  const en = toEnglishDigits(params.currentTrackingCode || '').trim();
  const match = en.match(/^S[A-Z]{2}-(\d{8})-(\d{8})$/);
  if (match) {
    const prevMid = match[1];
    const datePart = match[2];
    const stationDigits = prevMid.slice(0, 3);
    const trackDigit = inferCaseTrackDigit({
      caseTypeCode: params.newCaseTypeCode,
      is110Report: params.is110Report,
      source: params.source,
      title: params.newTitle,
    });
    const nextTopic = extractTopicTwoDigits(params.newCaseTypeCode, params.newTitle);
    const dailyDigits = prevMid.slice(6, 8);
    const { fullPrefix } = getCaseDossierPrefixInfo(params.newCaseTypeCode, params.newTitle);
    return `${fullPrefix}-${stationDigits}${trackDigit}${nextTopic}${dailyDigits}-${datePart}`;
  }

  return generateCaseDossierCode({
    caseTypeCode: params.newCaseTypeCode,
    title: params.newTitle,
    station: params.station,
    is110Report: params.is110Report,
    source: params.source,
    createdAt: params.createdAt,
  });
}

export interface DecodedDossierCode {
  valid: boolean;
  raw: string;
  fullPrefix: string;
  letters: string;
  enName: string;
  stationDigits: string;
  stationLabel: string;
  trackDigit: string;
  trackLabel: string;
  topicDigits: string;
  matchedCaseCode?: string;
  dailyDigits: string;
  compactDate: string;
  formattedDatePersian: string;
}

/**
 * رمزگشای اجزای فرمول شماره کلاسه پرونده جهت نمایش در راهنمای سامانه و کارتابل
 */
export function decodeCaseDossierCode(rawCode: string): DecodedDossierCode {
  const cleaned = toEnglishDigits((rawCode || '').trim()).toUpperCase();
  const match = cleaned.match(/^(S([A-Z]{2}))-(\d{8})-(\d{8})$/);
  if (!match) {
    return {
      valid: false,
      raw: rawCode,
      fullPrefix: '',
      letters: '',
      enName: '',
      stationDigits: '',
      stationLabel: '',
      trackDigit: '',
      trackLabel: '',
      topicDigits: '',
      dailyDigits: '',
      compactDate: '',
      formattedDatePersian: '',
    };
  }

  const fullPrefix = match[1];
  const letters = match[2];
  const mid = match[3];
  const datePart = match[4];

  const stationDigits = mid.slice(0, 3);
  const trackDigit = mid.slice(3, 4);
  const topicDigits = mid.slice(4, 6);
  const dailyDigits = mid.slice(6, 8);

  const prefixEntry = Object.entries(CASE_DOSSIER_PREFIX_MAP).find(
    ([, val]) => val.letters === letters
  );
  const matchedCatalogEntries = Object.entries(CASE_DOSSIER_PREFIX_MAP).filter(
    ([code, val]) => val.letters === letters && code.endsWith(topicDigits)
  );
  const matchedCaseCode =
    matchedCatalogEntries[0]?.[0] || prefixEntry?.[0];

  const y = datePart.slice(0, 4);
  const m = datePart.slice(4, 6);
  const d = datePart.slice(6, 8);

  return {
    valid: true,
    raw: cleaned,
    fullPrefix,
    letters,
    enName: prefixEntry?.[1].enName || 'PoliceCase',
    stationDigits,
    stationLabel: STATION_CODE_LABELS[stationDigits] || `کلانتری کد ${toPersianDigits(stationDigits)}`,
    trackDigit,
    trackLabel: DOSSIER_TRACK_DIGIT_LABELS[trackDigit] || 'پرونده ثبت‌شده کلانتری',
    topicDigits,
    matchedCaseCode,
    dailyDigits,
    compactDate: datePart,
    formattedDatePersian: toPersianDigits(`${y}/${m}/${d}`),
  };
}
