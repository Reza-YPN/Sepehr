export interface TehranStation {
  id: string;
  directionLabel: 'مرکز' | 'شمال' | 'شرق' | 'غرب' | 'جنوب';
  zoneTitle: string;
  label: string;
  station: string;
  shortStation: string;
  socialUnit: string;
  guideLabel: string;
  mapImage: string;
  areaHint: string;
  keywords: string[];
}

export const TEHRAN_STATIONS: TehranStation[] = [
  {
    id: 'z1',
    directionLabel: 'مرکز',
    zoneTitle: 'مرکز تهران',
    label: 'مرکز تهران (فلسطین - طالقانی)',
    station: 'کلانتری ۱۰۷ فلسطین',
    shortStation: 'کلانتری فلسطین',
    socialUnit: 'دایره مددکاری کلانتری فلسطین (مرکز)',
    guideLabel: 'کلانتری ۱۰۷ فلسطین (مرکز)',
    mapImage: '/assets/aistudio/image_16e5aae8.png',
    areaHint: 'خیابان طالقانی، چهارراه ولیعصر، محدوده فلسطین و انقلاب',
    keywords: [
      'مرکز',
      'فلسطین',
      'طالقانی',
      'انقلاب',
      'ولیعصر',
      'فردوسی',
      'تئاتر شهر',
      'کریمخان',
      'یوسف آباد',
      'یوسف‌آباد',
      'میدان امام',
      'جمهوری',
      'بلوار کشاورز',
      'کشاورز',
    ],
  },
  {
    id: 'z2',
    directionLabel: 'شمال',
    zoneTitle: 'شمال تهران',
    label: 'شمال تهران (ونک - شریفی)',
    station: 'کلانتری ونک',
    shortStation: 'کلانتری ونک',
    socialUnit: 'دایره مددکاری کلانتری ونک (شمال)',
    guideLabel: 'کلانتری ونک (شمال)',
    mapImage: '/assets/aistudio/image_d8ff0c62.png',
    areaHint: 'میدان ونک، خیابان شریفی، گاندی شمالی و محدوده شمال تهران',
    keywords: [
      'شمال',
      'ونک',
      'شریفی',
      'گاندی',
      'جردن',
      'آفریقا',
      'میرداماد',
      'ملاصدرا',
      'سعادت آباد',
      'سعادت‌آباد',
      'تجریش',
      'نیاوران',
      'زعفرانیه',
      'پاسداران',
      'الهیه',
      'شریعتی',
    ],
  },
  {
    id: 'z3',
    directionLabel: 'شرق',
    zoneTitle: 'شرق تهران',
    label: 'شرق تهران (تهرانپارس - باقری)',
    station: 'کلانتری ۱۲۶ تهرانپارس',
    shortStation: 'کلانتری تهرانپارس',
    socialUnit: 'دایره مددکاری کلانتری تهرانپارس (شرق)',
    guideLabel: 'کلانتری ۱۲۶ تهرانپارس (شرق)',
    mapImage: '/assets/aistudio/image_6503e53a.png',
    areaHint: 'تهرانپارس، خیابان باغدارنیا، بزرگراه باقری و محدوده شرق تهران',
    keywords: [
      'شرق',
      'تهرانپارس',
      'باغدارنیا',
      'باقری',
      'رسالت',
      'فرجام',
      'نارمک',
      'حکیمیه',
      'تهران نو',
      'تهران‌نو',
      'پیروزی',
      'دماوند',
      'فلکه اول',
      'فلکه دوم',
      'فلکه سوم',
      'سلیمانی',
    ],
  },
  {
    id: 'z4',
    directionLabel: 'غرب',
    zoneTitle: 'غرب تهران',
    label: 'غرب تهران (ستارخان - حبیب‌الله)',
    station: 'کلانتری ۱۱۸ ستارخان',
    shortStation: 'کلانتری ستارخان',
    socialUnit: 'دایره مددکاری کلانتری ستارخان (غرب)',
    guideLabel: 'کلانتری ۱۱۸ ستارخان (غرب)',
    mapImage: '/assets/aistudio/image_b73a375a.png',
    areaHint: 'ستارخان، خیابان حبیب‌الله، صادقیه و محدوده غرب تهران',
    keywords: [
      'غرب',
      'ستارخان',
      'حبیب الله',
      'حبیب‌الله',
      'صادقیه',
      'آریاشهر',
      'طرشت',
      'آزادی',
      'اکباتان',
      'پونک',
      'جنت آباد',
      'جنت‌آباد',
      'مرزداران',
      'گیشا',
      'چیتگر',
      'شهران',
    ],
  },
  {
    id: 'z5',
    directionLabel: 'جنوب',
    zoneTitle: 'جنوب تهران',
    label: 'جنوب تهران (راه‌آهن - رازی)',
    station: 'کلانتری راه‌آهن',
    shortStation: 'کلانتری راه‌آهن',
    socialUnit: 'دایره مددکاری کلانتری راه‌آهن (جنوب)',
    guideLabel: 'کلانتری راه‌آهن (جنوب)',
    mapImage: '/assets/aistudio/image_6aa5db63.png',
    areaHint: 'میدان راه‌آهن، میدان بهداری، محدوده رازی و جنوب تهران',
    keywords: [
      'جنوب',
      'راه آهن',
      'راه‌آهن',
      'رازی',
      'بهداری',
      'شوش',
      'نازی آباد',
      'نازی‌آباد',
      'جوادیه',
      'خزانه',
      'مولوی',
      'خانی آباد',
      'خانی‌آباد',
      'یافت آباد',
      'یافت‌آباد',
      'عبدل آباد',
      'شهرری',
      'ری',
    ],
  },
];

export function getStationById(id?: string): TehranStation {
  return TEHRAN_STATIONS.find((s) => s.id === id) || TEHRAN_STATIONS[0];
}

/**
 * [API_INTEGRATION_POINT: GIS_JURISDICTION_STATION]
 * تشخیص خودکار کلانتری حوزه استحفاظی بر اساس نشانی یا مختصات جغرافیایی.
 * در نسخه عملیاتی با سرویس نقشه و مرز استحفاظی فراجا جایگزین شود:
 *   POST /api/v1/gis/jurisdiction-station { addressText, lat, lng }
 * مرجع کامل: src/services/apiIntegrations.ts
 */
export function detectStationByAddress(addressText: string): TehranStation | null {
  const normalized = addressText.trim().replace(/ي/g, 'ی').replace(/ك/g, 'ک');
  if (normalized.length < 2) return null;
  for (const st of TEHRAN_STATIONS) {
    if (st.keywords.some((kw) => normalized.includes(kw))) {
      return st;
    }
  }
  return null;
}
