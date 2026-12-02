import {
  autoConvertDigitsToEN,
  digitsEnToFa,
  halfSpace,
  numberToWords,
  toPersianChars,
} from '@persian-tools/persian-tools';

const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const PERSIAN_DIGIT_WORDS = ['صفر', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نُه'];

const ORDINAL_OVERRIDES: Record<number, string> = {
  1: 'یکم',
  2: 'دوم',
  3: 'سوم',
  4: 'چهارم',
  5: 'پنجم',
  6: 'ششم',
  7: 'هفتم',
  8: 'هشتم',
  9: 'نهم',
  10: 'دهم',
  11: 'یازدهم',
  12: 'دوازدهم',
  13: 'سیزدهم',
  14: 'چهاردهم',
  15: 'پانزدهم',
  16: 'شانزدهم',
  17: 'هفدهم',
  18: 'هجدهم',
  19: 'نوزدهم',
  20: 'بیستم',
  21: 'بیست و یکم',
  22: 'بیست و دوم',
  23: 'بیست و سوم',
  24: 'بیست و چهارم',
  25: 'بیست و پنجم',
  26: 'بیست و ششم',
  27: 'بیست و هفتم',
  28: 'بیست و هشتم',
  29: 'بیست و نهم',
  30: 'سی‌ام',
  31: 'سی و یکم',
};

const LATIN_LETTER_NAMES: Record<string, string> = {
  A: 'اِی',
  B: 'بی',
  C: 'سی',
  D: 'دی',
  E: 'ای',
  F: 'اِف',
  G: 'جی',
  H: 'اِچ',
  I: 'آی',
  J: 'جِی',
  K: 'کِی',
  L: 'اِل',
  M: 'اِم',
  N: 'اِن',
  O: 'اُ',
  P: 'پی',
  Q: 'کیو',
  R: 'آر',
  S: 'اِس',
  T: 'تی',
  U: 'یو',
  V: 'وی',
  W: 'دَبلیو',
  X: 'ایکس',
  Y: 'وای',
  Z: 'زِد',
};

const DOMAIN_ACRONYM_MAP: Record<string, string> = {
  SPR: 'اِس‌پی‌آر',
  KL: 'کِی‌اِل',
  CR: 'سی‌آر',
  SRV: 'اِس‌آروی',
  CNS: 'سی‌اِن‌اِس',
  QST: 'کیواِس‌تی',
  SLA: 'اِس‌اِل‌اِی',
  BTS: 'بی‌تی‌اِس',
  GPS: 'جی‌پی‌اِس',
  SMS: 'پیامَک',
  OTP: 'رَمزِ یِک‌بارمَصرَف',
  IMEI: 'شُماره‌یِ آی‌اِم‌ای‌آی',
  VIN: 'شُماره‌یِ شاسی',
  PDF: 'پی‌دی‌اِف',
  API: 'اِی‌پی‌آی',
  AI: 'هوشِ مَصنوعی',
  SIM: 'سیم‌کارت',
};

/**
 * واژه‌نامه تلفظ صحیح اصطلاحات انتظامی، قضایی و اداری ایران
 * با اعراب‌گذاری استاندارد فارسی معیار تهرانی برای موتور گفتار
 */
const PERSIAN_POLICE_PRONUNCIATION_LEXICON: ReadonlyArray<[RegExp, string]> = [
  [/سپهری/g, 'سِپِهری'],
  [/سپهر/g, 'سِپِهر'],
  [/سروان/g, 'سَروان'],
  [/کلانتری/g, 'کَلانتَری'],
  [/کلانتری‌های/g, 'کَلانتَری‌هایِ'],
  [/فراجا/g, 'فَراجا'],
  [/ناجا/g, 'ناجا'],
  [/فتا/g, 'فَتا'],
  [/سخا/g, 'سَخا'],
  [/ثنا/g, 'ثَنا'],
  [/راهور/g, 'رَهوَر'],
  [/سنهاب/g, 'سَنهاب'],
  [/سیماک/g, 'سیماک'],
  [/شاهکار/g, 'شاهکار'],
  [/سامانه\u200c?ی?/g, 'سامانِه‌یِ'],
  [/پلیس من/g, 'پُلیسِ مَن'],
  [/پلیس/g, 'پُلیس'],
  [/پرونده\u200c?های/g, 'پَروَندِه‌هایِ'],
  [/پرونده\u200c?ای/g, 'پَروَندِه‌ای'],
  [/پرونده/g, 'پَروَندِه'],
  [/تجسس/g, 'تَجَسُّس'],
  [/ارجاع/g, 'اِرجاع'],
  [/افسر/g, 'اَفسَر'],
  [/دایره\u200c?ی?/g, 'دایِرِه‌یِ'],
  [/دوایر/g, 'دَوایِر'],
  [/عودت/g, 'عُودَت'],
  [/مختومه/g, 'مَختومِه'],
  [/غیرجرمی/g, 'غِیرِجُرمی'],
  [/مشمول/g, 'مَشمول'],
  [/مرجوعه/g, 'مَرجوعِه'],
  [/مرجوع/g, 'مَرجوع'],
  [/احراز هویت/g, 'اِحرازِ هُویَّت'],
  [/احراز/g, 'اِحراز'],
  [/هویت/g, 'هُویَّت'],
  [/استعلامات/g, 'اِستِعلامات'],
  [/استعلام/g, 'اِستِعلام'],
  [/بیمه\u200c?نامه\u200c?ی?/g, 'بیمِه‌نامِه‌یِ'],
  [/بیمه مرکزی/g, 'بیمِه‌یِ مَرکَزی'],
  [/بیمه/g, 'بیمِه'],
  [/تعهد/g, 'تَعَهُّد'],
  [/نافرجام/g, 'نافَرجام'],
  [/سرقت/g, 'سِرقَت'],
  [/مسروقه/g, 'مَسروقِه'],
  [/مفقودی/g, 'مَفقودی'],
  [/کلاهبرداری/g, 'کُلاهبَرداری'],
  [/نزاع/g, 'نِزاع'],
  [/درگیری/g, 'دَرگیری'],
  [/تهدید/g, 'تَهدید'],
  [/توهین/g, 'تَوهین'],
  [/فحاشی/g, 'فَحّاشی'],
  [/مظنون/g, 'مَظنون'],
  [/متهم/g, 'مُتَّهَم'],
  [/متقاضی/g, 'مُتَقاضی'],
  [/شهروند/g, 'شَهرْوَند'],
  [/مأمور/g, 'مَأمور'],
  [/مامور/g, 'مَأمور'],
  [/پشتیبانی/g, 'پُشتیبانِی'],
  [/اطلاعات/g, 'اِطِّلاعات'],
  [/پیشگیری/g, 'پیشگیری'],
  [/انتظامی/g, 'اِنتِظامی'],
  [/قضایی/g, 'قَضایی'],
  [/دادسرا/g, 'دادسَرا'],
  [/دادیاری/g, 'دادیاری'],
  [/پزشکی قانونی/g, 'پِزِشکیِ قانونی'],
  [/ثبت احوال/g, 'ثَبتِ اَحوال'],
  [/گواهی/g, 'گَواهی'],
  [/معرفی\u200c?نامه/g, 'مُعَرِّفی‌نامِه'],
  [/توقیف/g, 'تَوقیف'],
  [/رفع اثر/g, 'رَفعِ اَثَر'],
  [/قیم/g, 'قَیِّم'],
  [/مطلع/g, 'مُطَّلِع'],
  [/تبصره/g, 'تَبصِرِه'],
  [/کارتابل/g, 'کارتابل'],
  [/مجازی/g, 'مَجازی'],
  [/مربوطه/g, 'مَربوطِه'],
  [/ذی\u200c?ربط/g, 'ذی‌رَبط'],
  [/گرامی/g, 'گِرامی'],
  [/وضعیت/g, 'وَضعیَّت'],
  [/اقدام/g, 'اِقدام'],
  [/ذی\u200c?صلاح/g, 'ذی‌صَلاح'],
];

function spellDigitsForSpeech(rawDigits: string): string {
  const en = autoConvertDigitsToEN(rawDigits).replace(/\D/g, '');
  if (!en) return '';
  return en
    .split('')
    .map((ch) => PERSIAN_DIGIT_WORDS[Number(ch)] ?? ch)
    .join(' ');
}

function safeNumberToPersianWords(rawNum: string): string {
  const clean = autoConvertDigitsToEN(rawNum).replace(/,/g, '').trim();
  if (!clean) return rawNum;
  if (clean.length >= 10) {
    return spellDigitsForSpeech(clean);
  }
  const num = Number(clean);
  if (!Number.isFinite(num)) return spellDigitsForSpeech(clean);
  try {
    const words = String(numberToWords(num)).trim();
    return words || rawNum;
  } catch {
    return rawNum;
  }
}

function formatPersianDateForSpeech(yearRaw: string, monthRaw: string, dayRaw: string): string {
  const year = Number(autoConvertDigitsToEN(yearRaw));
  const month = Number(autoConvertDigitsToEN(monthRaw));
  const day = Number(autoConvertDigitsToEN(dayRaw));

  if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
    const dayWord = ORDINAL_OVERRIDES[day] || safeNumberToPersianWords(String(day));
    const monthWord = PERSIAN_MONTHS[month - 1];
    const yearWord = safeNumberToPersianWords(String(year));
    return `${dayWord}ِ ${monthWord}‌ماهِ سالِ ${yearWord}`;
  }
  return `${safeNumberToPersianWords(yearRaw)}، ${safeNumberToPersianWords(monthRaw)}، ${safeNumberToPersianWords(dayRaw)}`;
}

function expandLatinToken(token: string): string {
  const upper = token.toUpperCase();
  if (DOMAIN_ACRONYM_MAP[upper]) {
    return DOMAIN_ACRONYM_MAP[upper];
  }
  if (upper.length <= 5 && /^[A-Z]+$/.test(upper)) {
    return upper
      .split('')
      .map((ch) => LATIN_LETTER_NAMES[ch] || ch)
      .join('‌');
  }
  return token;
}

/**
 * پاک‌سازی متن برای نمایش روان روی زیرنویس صفحه (بدون اعراب مزاحم)
 */
export function cleanPersianDisplayText(rawText: string, maxChars = 520): string {
  const normalized = toPersianChars(rawText)
    .replace(/[*_`#>]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return '';
  const spaced = halfSpace(normalized).replace(/\s+/g, ' ').trim();
  const displayReady = digitsEnToFa(spaced);

  if (displayReady.length <= maxChars) return displayReady;
  const sliced = displayReady.slice(0, maxChars);
  const lastStop = Math.max(
    sliced.lastIndexOf('.'),
    sliced.lastIndexOf('۔'),
    sliced.lastIndexOf('،'),
    sliced.lastIndexOf(' ')
  );
  return lastStop > Math.floor(maxChars * 0.4) ? sliced.slice(0, lastStop + 1).trim() : sliced.trim();
}

/**
 * تبدیل قطعی و پکیج‌محور متن فارسی (با @persian-tools/persian-tools)
 * برای تلفظ دقیق اعداد، تاریخ، ساعت، کد پیگیری، موبایل، اختصارات و واژگان کلانتری
 */
export function preparePersianTextForSpeech(cleanDisplayText: string): string {
  if (!cleanDisplayText.trim()) return '';

  // 1. Convert all characters & digits uniformly so regexes parse cleanly
  let text = autoConvertDigitsToEN(toPersianChars(cleanDisplayText));
  text = halfSpace(text);

  // Strip stray punctuation that trips up TTS prosody, preserve commas/periods/colons
  text = text
    .replace(/[·•|]/g, '، ')
    .replace(/[«»"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 2. Tracking / Case dossier codes like STC-431280-14050825 or SPR-1405-123456
  text = text.replace(
    /\b([A-Za-z]{2,4})-(\d{5,8})-(\d{4})(\d{2})(\d{2})\b/g,
    (_m, prefix: string, seq: string, y: string, mo: string, d: string) =>
      `${expandLatinToken(prefix)}، شُماره‌یِ ${spellDigitsForSpeech(seq)}، تاریخِ ${formatPersianDateForSpeech(y, mo, d)}`
  );
  text = text.replace(
    /\b([A-Za-z]{2,4})-(\d{4})-(\d{3,8})\b/g,
    (_m, prefix: string, year: string, seq: string) =>
      `${expandLatinToken(prefix)}، سالِ ${safeNumberToPersianWords(year)}، شُماره‌یِ ${spellDigitsForSpeech(seq)}`
  );
  text = text.replace(
    /\b([A-Za-z]{2,4})-(\d{1,4})\b/g,
    (_m, prefix: string, num: string) =>
      `${expandLatinToken(prefix)} ${safeNumberToPersianWords(num)}`
  );

  // 3. Persian Jalali dates like 1405/09/07
  text = text.replace(
    /\b(1[34]\d{2})\/(\d{1,2})\/(\d{1,2})\b/g,
    (_m, y: string, mo: string, d: string) => formatPersianDateForSpeech(y, mo, d)
  );

  // 4. Time expressions like 08:30 or ساعت 14:05 (consume optional preceding ساعت)
  text = text.replace(
    /(?:ساعت\s+)?\b(\d{1,2}):(\d{2})\b/g,
    (_m, hStr: string, mStr: string) => {
      const h = Number(hStr);
      const min = Number(mStr);
      if (h > 23 || min > 59) return `${safeNumberToPersianWords(hStr)} و ${safeNumberToPersianWords(mStr)}`;
      const hWord = safeNumberToPersianWords(String(h));
      if (min === 0) return `ساعَتِ ${hWord}`;
      return `ساعَتِ ${hWord} و ${safeNumberToPersianWords(String(min))} دَقیقِه`;
    }
  );

  // 5. Iranian mobile numbers (09xxxxxxxxx) -> read in natural blocks
  text = text.replace(/\b(09\d{9})\b/g, (_m, phone: string) => {
    const p1 = phone.slice(0, 4);
    const p2 = phone.slice(4, 7);
    const p3 = phone.slice(7, 9);
    const p4 = phone.slice(9, 11);
    return `صِفر ${safeNumberToPersianWords(p1.slice(1))}، ${safeNumberToPersianWords(p2)}، ${safeNumberToPersianWords(p3)}، ${safeNumberToPersianWords(p4)}`;
  });

  // 6. Percentages (e.g. 85% or 85٪)
  text = text.replace(/(\d+)\s*[%٪]/g, (_m, n: string) => `${safeNumberToPersianWords(n)} دَرصَد`);

  // 7. Formatted numbers with commas or plain numbers (1,200,000 or 110 or 6)
  text = text.replace(/\b\d{1,3}(?:,\d{3})+\b|\b\d+\b/g, (numToken) =>
    safeNumberToPersianWords(numToken)
  );

  // 8. Latin acronyms & abbreviations (SLA, BTS, GPS, SMS, etc.)
  text = text.replace(/\b[A-Za-z]{2,8}\b/g, (latin) => expandLatinToken(latin));

  // 9. Apply curated Iranian Police & Legal pronunciation lexicon
  for (const [pattern, replacement] of PERSIAN_POLICE_PRONUNCIATION_LEXICON) {
    text = text.replace(pattern, replacement);
  }

  return text.replace(/\s+/g, ' ').trim();
}
