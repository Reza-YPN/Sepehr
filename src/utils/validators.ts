const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toEnglishDigits(input: string): string {
  if (!input) return '';
  let out = input;
  for (let i = 0; i < 10; i++) {
    out = out.replaceAll(PERSIAN_DIGITS[i], String(i));
    out = out.replaceAll(ARABIC_DIGITS[i], String(i));
  }
  return out;
}

export function toPersianDigits(input: string | number): string {
  const str = String(input);
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatNumberWithCommas(raw: string): string {
  const digits = toEnglishDigits(raw).replace(/\D/g, '');
  if (!digits) return '';
  return toPersianDigits(digits.replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));
}

export function validateIranNationalId(raw: string): { valid: boolean; message?: string } {
  const code = toEnglishDigits(raw).replace(/\D/g, '');
  if (!code) return { valid: false };
  if (code.length !== 10) return { valid: false, message: 'کد ملی باید دقیقاً ۱۰ رقم باشد.' };
  if (/^(\d)\1{9}$/.test(code)) return { valid: false, message: 'کد ملی واردشده معتبر نیست.' };
  const check = Number(code[9]);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(code[i]) * (10 - i);
  }
  const rem = sum % 11;
  const ok = rem < 2 ? check === rem : check === 11 - rem;
  return ok ? { valid: true } : { valid: false, message: 'رقم کنترل کد ملی درست نیست.' };
}

export function validateIranMobile(raw: string): { valid: boolean; message?: string } {
  const num = toEnglishDigits(raw).replace(/\D/g, '');
  if (!num) return { valid: false };
  if (!/^09\d{9}$/.test(num)) {
    return { valid: false, message: 'شماره همراه باید ۱۱ رقم و با ۰۹ شروع شود.' };
  }
  return { valid: true };
}

export function validatePostalCode(raw: string): { valid: boolean; message?: string } {
  const code = toEnglishDigits(raw).replace(/\D/g, '');
  if (!code) return { valid: false };
  if (!/^\d{10}$/.test(code)) {
    return { valid: false, message: 'کد پستی باید ۱۰ رقم باشد.' };
  }
  return { valid: true };
}

export function luhnCheck(digitsOnly: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let digit = Number(digitsOnly[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateIMEI(raw: string): { valid: boolean; message?: string } {
  const code = toEnglishDigits(raw).replace(/\D/g, '');
  if (!code) return { valid: false };
  if (code.length !== 15) {
    return { valid: false, message: 'کد IMEI گوشی باید دقیقاً ۱۵ رقم باشد.' };
  }
  if (!luhnCheck(code)) {
    return { valid: false, message: 'کد IMEI واردشده صحیح نیست (خطای رقم کنترل).' };
  }
  return { valid: true };
}

export function validateBankCard(raw: string): { valid: boolean; message?: string; bankName?: string } {
  const code = toEnglishDigits(raw).replace(/\D/g, '');
  if (!code) return { valid: false };
  if (code.length !== 16) {
    return { valid: false, message: 'شماره کارت بانکی باید ۱۶ رقم باشد.' };
  }
  if (!luhnCheck(code)) {
    return { valid: false, message: 'شماره کارت واردشده معتبر نیست.' };
  }
  const prefix = code.slice(0, 6);
  const bankMap: Record<string, string> = {
    '603799': 'بانک ملی ایران',
    '589210': 'بانک سپه',
    '627648': 'بانک توسعه صادرات',
    '627961': 'بانک صنعت و معدن',
    '603770': 'بانک کشاورزی',
    '628023': 'بانک مسکن',
    '627760': 'پست بانک ایران',
    '502908': 'بانک توسعه تعاون',
    '627412': 'بانک اقتصاد نوین',
    '622106': 'بانک پارسیان',
    '502229': 'بانک پاسارگاد',
    '627488': 'بانک کارآفرین',
    '621986': 'بانک سامان',
    '639346': 'بانک سینا',
    '639607': 'بانک سرمایه',
    '502806': 'بانک شهر',
    '502938': 'بانک دی',
    '603769': 'بانک صادرات',
    '610433': 'بانک ملت',
    '627353': 'بانک تجارت',
    '589463': 'بانک رفاه کارگران',
    '639599': 'بانک قوامین',
    '636214': 'بانک آینده',
    '504172': 'بانک رسالت',
    '606373': 'بانک قرض‌الحسنه مهر ایران',
  };
  return { valid: true, bankName: bankMap[prefix] };
}

export function validateShaba(raw: string): { valid: boolean; message?: string } {
  const cleaned = toEnglishDigits(raw).replace(/\s+/g, '').toUpperCase();
  if (!cleaned) return { valid: false };
  const normalized = cleaned.startsWith('IR') ? cleaned : `IR${cleaned}`;
  if (!/^IR\d{24}$/.test(normalized)) {
    return { valid: false, message: 'شماره شبا باید با IR شروع شود و ۲۴ رقم داشته باشد.' };
  }
  return { valid: true };
}

export function validateSayadi(raw: string): { valid: boolean; message?: string } {
  const code = toEnglishDigits(raw).replace(/\D/g, '');
  if (!code) return { valid: false };
  if (code.length !== 16) {
    return { valid: false, message: 'شناسه صیادی چک باید دقیقاً ۱۶ رقم باشد.' };
  }
  return { valid: true };
}

export function validatePersianDateInput(raw: string): { valid: boolean; message?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, message: 'وارد کردن تاریخ دقیق شمسی (مثلاً ۱۴۰۵/۰۹/۰۸) اجباری است.' };
  }

  const normalized = toEnglishDigits(trimmed);
  const match = normalized.match(/(1[34]\d{2})[/\-](0?[1-9]|1[0-2])[/\-](0?[1-9]|[12]\d|3[01])/);

  if (!match) {
    if (trimmed.includes('امروز') || trimmed.includes('دیروز') || trimmed.includes('پریروز')) {
      return {
        valid: false,
        message: 'به جای عبارات کلی مثل «امروز» یا «دیروز»، تاریخ دقیق شمسی را وارد کنید (مثلاً ۱۴۰۵/۰۹/۰۸).',
      };
    }
    return {
      valid: false,
      message: 'لطفاً تاریخ دقیق شمسی را با قالب سال/ماه/روز وارد کنید (مثلاً ۱۴۰۵/۰۹/۰۸).',
    };
  }

  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month > 6 && day > 30) {
    return { valid: false, message: 'روز واردشده برای نیمه دوم سال معتبر نیست.' };
  }
  if (month === 12 && day > 30) {
    return { valid: false, message: 'روز واردشده برای ماه اسفند معتبر نیست.' };
  }

  return { valid: true };
}

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = [
  'ده',
  'یازده',
  'دوازده',
  'سیزده',
  'چهارده',
  'پانزده',
  'شانزده',
  'هفده',
  'هجده',
  'نوزده',
];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = [
  '',
  'صد',
  'دویست',
  'سیصد',
  'چهارصد',
  'پانصد',
  'ششصد',
  'هفتصد',
  'هشتصد',
  'نهصد',
];
const SCALE = ['', 'هزار', 'میلیون', 'میلیارد', 'هزار میلیارد'];

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) parts.push(HUNDREDS[h]);
  if (rem >= 10 && rem < 20) {
    parts.push(TEENS[rem - 10]);
  } else {
    const t = Math.floor(rem / 10);
    const o = rem % 10;
    if (t > 0) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }
  return parts.join(' و ');
}

export function numberToPersianWords(raw: string): string {
  const clean = toEnglishDigits(raw).replace(/\D/g, '');
  if (!clean) return '';
  if (clean === '0') return 'صفر ریال';
  if (clean.length > 15) return 'مبلغ بسیار بزرگ است';

  let num = Number(clean);
  if (!Number.isFinite(num) || num === 0) return '';

  const chunks: string[] = [];
  let scaleIdx = 0;
  while (num > 0) {
    const group = num % 1000;
    if (group > 0) {
      const words = threeDigitsToWords(group);
      chunks.unshift(SCALE[scaleIdx] ? `${words} ${SCALE[scaleIdx]}` : words);
    }
    num = Math.floor(num / 1000);
    scaleIdx++;
  }
  return `${chunks.join(' و ')} ریال`;
}

export const CAR_PLATE_LETTERS = [
  'الف',
  'ب',
  'پ',
  'ت',
  'ث',
  'ج',
  'د',
  'ز',
  'س',
  'ش',
  'ص',
  'ط',
  'ع',
  'ف',
  'ق',
  'ک',
  'گ',
  'ل',
  'م',
  'ن',
  'و',
  'هـ',
  'ی',
];
