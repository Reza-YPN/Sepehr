import {
  CaseCertificateRecord,
  CaseTimelineEvent,
  SepehrCaseDef,
  SmartVehicleLookupResult,
} from '../types/sepehr';
import { toEnglishDigits, toPersianDigits } from './validators';
import { getSystemDatePersian, getSystemTimePersian } from './dateTime';

export interface RegisteredVehiclePreset {
  id: string;
  label: string;
  vehicleCategory: 'car' | 'moto';
  plateValue: Record<string, string>;
  brandModel: string;
  color: string;
  year: string;
  vin: string;
  engineNo: string;
  ownerName: string;
  hasInsurance: boolean;
  companyName?: string;
  policyNumber?: string;
  expiryDate?: string;
  coverageType?: string;
}

/**
 * [API_INTEGRATION_POINT: RAHVAR_MY_VEHICLES + SANHAB_INSURANCE_INQUIRY]
 * فهرست خودروها و موتورسیکلت‌های ثبت‌شده به نام شهروند.
 * در نسخه عملیاتی به جای این آرایه ثابت، از تابع زیر استفاده شود:
 *   fetchMyRegisteredVehiclesApi() -> GET /api/v1/rahvar/vehicles/me
 * و وضعیت بیمه‌نامه هر خودرو از سامانه بیمه مرکزی (سنهاب) دریافت می‌شود:
 *   fetchInsuranceByPlateApi(plate) -> POST /api/v1/sanhab/insurance-inquiry
 * مرجع کامل: src/services/apiIntegrations.ts
 */
export const USER_REGISTERED_VEHICLES: RegisteredVehiclePreset[] = [
  {
    id: 'veh-peugeot',
    label: 'پژو ۲۰۶ سواری (سفید · ۱۴۰۰) — ۸۴ م ۱۶۳ | ایران ۴۰',
    vehicleCategory: 'car',
    plateValue: {
      vehicleCategory: 'car',
      carKind: 'national',
      part1: '84',
      letter: 'م',
      part2: '163',
      iranCode: '40',
    },
    brandModel: 'پژو ۲۰۶ تیپ ۵ سواری',
    color: 'سفید',
    year: '۱۴۰۰',
    vin: 'IRNA92P206008412',
    engineNo: 'TU5-4419082',
    ownerName: 'محمدرضا یزدان پناه نامقی',
    hasInsurance: true,
    companyName: 'بیمه ایران',
    policyNumber: '۱۴۰۵/۰۲/۹۹۱/۴۸۱۲۰۹',
    expiryDate: '۱۴۰۶/۰۴/۱۲',
    coverageType: 'بیمه‌نامه شخص ثالث + بیمه بدنه (پوشش سرقت و خسارت)',
  },
  {
    id: 'veh-pride',
    label: 'پراید ۱۳۱ (نقره‌ای · ۱۳۹۸) — ۴۵ ج ۷۱۲ | ایران ۱۱ (فاقد بیمه)',
    vehicleCategory: 'car',
    plateValue: {
      vehicleCategory: 'car',
      carKind: 'national',
      part1: '45',
      letter: 'ج',
      part2: '712',
      iranCode: '11',
    },
    brandModel: 'سایپا پراید ۱۳۱ SE',
    color: 'نقره‌ای متالیک',
    year: '۱۳۹۸',
    vin: 'NAS411P131045712',
    engineNo: 'M13-8820145',
    ownerName: 'محمدرضا یزدان پناه نامقی',
    hasInsurance: false,
  },
  {
    id: 'veh-moto',
    label: 'موتورسیکلت هوندا ۱۲۵ (مشکی · ۱۴۰۱) — ۳۸۴ / ۹۱۲۰۵',
    vehicleCategory: 'moto',
    plateValue: {
      vehicleCategory: 'moto',
      motoTop: '384',
      motoBottom: '91205',
    },
    brandModel: 'موتورسیکلت هوندا ۱۲۵ سی‌سی انژکتور',
    color: 'مشکی',
    year: '۱۴۰۱',
    vin: 'IRMC125HN0038491',
    engineNo: 'CG125-774190',
    ownerName: 'محمدرضا یزدان پناه نامقی',
    hasInsurance: true,
    companyName: 'بیمه آسیا',
    policyNumber: '۱۴۰۵/۱۱/۳۰۴/۸۱۷۲۲',
    expiryDate: '۱۴۰۶/۰۲/۲۰',
    coverageType: 'بیمه شخص ثالث معتبر (فاقد پوشش سرقت)',
  },
];

export function formatPlateDisplay(pv: Record<string, string>): string {
  if (pv.vehicleCategory === 'moto' || pv.motoTop || pv.motoBottom) {
    return `${toPersianDigits(pv.motoTop || '---')} / ${toPersianDigits(pv.motoBottom || '-----')}`;
  }
  if (pv.carKind && pv.carKind !== 'national') {
    return pv.freeZoneText || '';
  }
  return `${toPersianDigits(pv.part1 || '--')} ${pv.letter || 'ب'} ${toPersianDigits(pv.part2 || '---')} | ایران ${toPersianDigits(pv.iranCode || '--')}`;
}

export function isPlateInputComplete(
  pv: Record<string, string>,
  activeCategory: 'car' | 'moto',
  carKind: 'national' | 'free_zone' | 'temporary'
): boolean {
  if (activeCategory === 'moto') {
    return (pv.motoTop?.length || 0) === 3 && (pv.motoBottom?.length || 0) === 5;
  }
  if (carKind === 'national') {
    return (
      (pv.part1?.length || 0) === 2 &&
      Boolean(pv.letter) &&
      (pv.part2?.length || 0) === 3 &&
      (pv.iranCode?.length || 0) === 2
    );
  }
  return (pv.freeZoneText?.trim().length || 0) >= 4;
}

/**
 * [API_INTEGRATION_POINT: RAHVAR_PLATE_INQUIRY + SANHAB_INSURANCE_INQUIRY]
 * استعلام هم‌زمان مشخصات وسیله نقلیه از پلیس راهور (نوع، رنگ، مدل، شماره شاسی و موتور، مالک)
 * و استعلام بیمه‌نامه شخص ثالث/بدنه از سامانه بیمه مرکزی (سنهاب) بر اساس پلاک.
 *
 * در نسخه عملیاتی به جای شبیه‌سازی محلی زیر، این تابع async شده و فراخوانی شود:
 *   await fetchVehicleAndInsuranceByPlateApi({ vehicleCategory: activeCategory, ...pv, forOther })
 *   -> POST /api/v1/rahvar/plate-inquiry  +  POST /api/v1/sanhab/insurance-inquiry
 * مرجع کامل: src/services/apiIntegrations.ts
 */
export function lookupVehicleByPlate(
  pv: Record<string, string>,
  activeCategory: 'car' | 'moto',
  forOther = false
): SmartVehicleLookupResult {
  const cleanPart1 = toEnglishDigits(pv.part1 || '');
  const cleanPart2 = toEnglishDigits(pv.part2 || '');
  const cleanIran = toEnglishDigits(pv.iranCode || '');
  const cleanMotoTop = toEnglishDigits(pv.motoTop || '');
  const cleanMotoBottom = toEnglishDigits(pv.motoBottom || '');

  // Check if matches any of citizen's registered vehicles
  const presetMatch = USER_REGISTERED_VEHICLES.find((preset) => {
    if (preset.vehicleCategory !== activeCategory) return false;
    if (activeCategory === 'moto') {
      return (
        preset.plateValue.motoTop === cleanMotoTop &&
        preset.plateValue.motoBottom === cleanMotoBottom
      );
    }
    return (
      preset.plateValue.part1 === cleanPart1 &&
      preset.plateValue.letter === (pv.letter || 'ب') &&
      preset.plateValue.part2 === cleanPart2 &&
      preset.plateValue.iranCode === cleanIran
    );
  });

  if (presetMatch) {
    return {
      plateText: formatPlateDisplay(pv),
      vehicleCategory: presetMatch.vehicleCategory,
      brandModel: presetMatch.brandModel,
      color: presetMatch.color,
      year: presetMatch.year,
      vin: presetMatch.vin,
      engineNo: presetMatch.engineNo,
      ownerName: presetMatch.ownerName,
      ownerMatch: !forOther,
      fromRegisteredList: true,
      insurance: presetMatch.hasInsurance
        ? {
            hasInsurance: true,
            companyName: presetMatch.companyName,
            policyNumber: presetMatch.policyNumber,
            expiryDate: presetMatch.expiryDate,
            coverageType: presetMatch.coverageType,
            alertMessage: `بیمه‌نامه معتبر از سامانه بیمه مرکزی دریافت شد (${presetMatch.companyName} · تا ${presetMatch.expiryDate}).`,
          }
        : {
            hasInsurance: false,
            alertMessage:
              'هشدار سامانه بیمه مرکزی: برای این پلاک هیچ بیمه‌نامه فعالی ثبت نشده یا بیمه منقضی شده است (فاقد بیمه).',
          },
    };
  }

  // Deterministic smart synthesis for another person's or manually typed plate
  const seedStr = `${cleanPart1}${cleanPart2}${cleanIran}${cleanMotoTop}${cleanMotoBottom}${pv.freeZoneText || ''}`;
  const hash = seedStr.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const carModels = ['پژو پارس سال', 'سمند سورن پلاس', 'دنا پلاس', 'کوییک R', 'تیبا ۲ هاچ‌بک'];
  const motoModels = ['موتورسیکلت کویر ۱۵۰', 'موتورسیکلت باجاج پالس ۱۸۰', 'موتورسیکلت کلیک ۱۵۰'];
  const colors = ['سفید', 'مشکی', 'نقره‌ای', 'نوک‌مدادی', 'سرمه‌ای'];
  const years = ['۱۳۹۹', '۱۴۰۰', '۱۴۰۱', '۱۴۰۲', '۱۴۰۳'];
  const insurers = ['بیمه ایران', 'بیمه آسیا', 'بیمه البرز', 'بیمه دانا', 'بیمه پارسیان'];

  // Even/odd rule: plates ending in 0 or 5 or divisible by 4 simulate "uninsured" so users can test both!
  const lastDigit = Number(seedStr.slice(-1) || '1');
  const hasInsurance = lastDigit % 4 !== 0;

  const brandModel =
    activeCategory === 'moto'
      ? motoModels[hash % motoModels.length]
      : carModels[hash % carModels.length];
  const color = colors[hash % colors.length];
  const year = years[hash % years.length];
  const insurer = insurers[hash % insurers.length];
  const vinSuffix = String(100000 + (hash % 899999));

  return {
    plateText: formatPlateDisplay(pv),
    vehicleCategory: activeCategory,
    brandModel,
    color,
    year,
    vin: `IRNA${toEnglishDigits(year)}X${vinSuffix}`,
    engineNo: `ENG-${vinSuffix.slice(0, 5)}`,
    ownerName: forOther ? 'مطابق استعلام مالکیت پلاک در راهور (ثبت به نیابت)' : 'ثبت‌شده در سامانه راهور',
    ownerMatch: false,
    fromRegisteredList: false,
    insurance: hasInsurance
      ? {
          hasInsurance: true,
          companyName: insurer,
          policyNumber: toPersianDigits(`1405/${10 + (hash % 80)}/${vinSuffix}`),
          expiryDate: '۱۴۰۶/۰۷/۱۸',
          coverageType:
            activeCategory === 'car'
              ? 'بیمه‌نامه شخص ثالث و بدنه فعال'
              : 'بیمه‌نامه شخص ثالث معتبر',
          alertMessage: `بیمه‌نامه فعال از سامانه بیمه مرکزی دریافت شد (${insurer}).`,
        }
      : {
          hasInsurance: false,
          alertMessage:
            'توجه: در استعلام خودکار از سامانه بیمه مرکزی، بیمه‌نامه معتبری برای این پلاک یافت نشد (فاقد بیمه فعال).',
        },
  };
}

/**
 * [API_INTEGRATION_POINT: HAMTA_IMEI_INQUIRY]
 * استعلام اصالت، رجیستری و وضعیت سرقتی/مفقودی شناسه ۱۵ رقمی IMEI از سامانه همتا.
 * در نسخه عملیاتی جایگزین شود با:
 *   await fetchHamtaByImeiApi(clean) -> POST /api/v1/hamta/imei-inquiry
 * مرجع کامل: src/services/apiIntegrations.ts
 */
export function lookupHamtaByImei(rawImei: string): {
  statusLabel: string;
  brandHint: string;
  registryState: string;
} {
  const clean = toEnglishDigits(rawImei).replace(/\D/g, '');
  const tac = clean.slice(0, 2);
  const brandHint =
    tac === '35'
      ? 'سامسونگ / شیائومی (رجیسترشده در همتا)'
      : tac === '86'
      ? 'شیائومی / هواوی (رجیسترشده در همتا)'
      : 'تلفن همراه دارای شناسه معتبر همتا';
  return {
    statusLabel: 'شناسه در شبکه مخابرات و همتا شناسایی شد',
    brandHint,
    registryState: 'آماده ثبت وضعیت سرقتی / مفقودی در همتا پس از تایید کلانتری',
  };
}

export function getOfficialReferralDestination(
  caseDef: SepehrCaseDef | undefined,
  certificates: CaseCertificateRecord[] = []
): string {
  const certIds = new Set(certificates.map((c) => c.id));
  if (caseDef?.code === 'SV-02' || caseDef?.code === 'SV-03') {
    return 'متصدیان محترم ایست‌های بازرسی، عوامل انتظامی مسیر و نگهبانی مجتمع';
  }
  if (['SV-06', 'SV-07', 'SV-08', 'SV-09', 'SV-10', 'SV-11', 'SV-12', 'SV-13'].includes(caseDef?.code || '')) {
    return caseDef?.handlingUnit || 'مرجع و سازمان متولی ذی‌صلاح';
  }
  if (['SV-14', 'SV-15', 'SV-16', 'SV-17', 'SV-24', 'SV-26', 'SV-27', 'SV-28', 'SV-36'].includes(caseDef?.code || '')) {
    return 'مرجع محترم قضایی و شعبه اجرای احکام ذی‌صلاح';
  }
  if (certIds.has('CERT-FORENSIC') || caseDef?.categoryId === 'assault') {
    return 'رئیس محترم سازمان پزشکی قانونی شهرستان';
  }
  if (certIds.has('CERT-BANK-FATA') || caseDef?.code === 'CR-13' || caseDef?.code === 'CR-26') {
    return 'رئیس محترم پلیس تخصصی فتا (فضای تولید و تبادل اطلاعات)';
  }
  if (certIds.has('CERT-VEHICLE-RELEASE') || caseDef?.code === 'SV-05') {
    return 'مدیریت محترم پارکینگ و واحد ترخیص پلیس راهور';
  }
  if (certIds.has('CERT-INSURANCE') && caseDef?.code === 'CR-03') {
    return 'ریاست محترم پلیس آگاهی و شرکت بیمه مربوطه';
  }
  if (caseDef?.categoryId === 'theft') {
    return 'رئیس محترم پلیس تخصصی آگاهی';
  }
  if (caseDef?.categoryId === 'services') {
    return 'مسئول محترم دفتر خدمات الکترونیک انتظامی (پلیس+۱۰) / واحد ذی‌صلاح کلانتری';
  }
  if (caseDef?.categoryId === 'family') {
    return 'ریاست محترم دایره مددکاری اجتماعی و مرجع قضایی ذی‌صلاح';
  }
  return 'دادستان محترم عمومی و انقلاب / مرجع تخصصی رسیدگی‌کننده';
}

export function buildInitialTimeline(params: {
  station: string;
  targetUnit: string;
  caseTitle: string;
  preliminaryStatus: 'pending_station' | 'approved';
}): CaseTimelineEvent[] {
  const sysDate = getSystemDatePersian();
  const sysTime = getSystemTimePersian();
  const baseEvent: CaseTimelineEvent = {
    id: `ev-${Date.now()}-1`,
    date: sysDate,
    time: sysTime,
    title: `ثبت اولیه پرونده «${params.caseTitle}» در سپهر`,
    unit: 'درگاه شهروندی سپهر',
    actionStatus: 'preliminary',
    description: `اطلاعات پرونده ثبت، مدارک و استعلام‌های خودکار سامانه‌ای دریافت و برای تایید اولیه به ${params.station} ارسال شد.`,
  };

  if (params.preliminaryStatus === 'approved') {
    return [
      baseEvent,
      {
        id: `ev-${Date.now()}-2`,
        date: sysDate,
        time: sysTime,
        title: `تایید اولیه کلانتری و ثبت نهایی پرونده`,
        unit: params.station,
        actionStatus: 'approved',
        description: `پرونده توسط افسر نگهبان ${params.station} تایید اولیه شد، ثبت نهایی گردید و به ${params.targetUnit} ارجاع شد.`,
      },
    ];
  }

  return [baseEvent];
}

export interface SakhaRegisteredAddress {
  id: string;
  title: string;
  postalCode: string;
  fullAddress: string;
  provinceCity: string;
  verifiedSource: string;
}

/**
 * [API_INTEGRATION_POINT: SAKHA_MY_ADDRESSES]
 * کدهای پستی و نشانی‌های محل سکونت ثبت‌شده شهروند در سامانه سخا.
 * در نسخه عملیاتی جایگزین شود با:
 *   await fetchMySakhaAddressesApi() -> GET /api/v1/sakha/addresses/me
 * مرجع کامل: src/services/apiIntegrations.ts
 */
export const USER_SAKHA_ADDRESSES: SakhaRegisteredAddress[] = [
  {
    id: 'sakha-home-1',
    title: 'نشانی محل سکونت اصلی (ثبت‌شده در سخا)',
    postalCode: '1587634211',
    fullAddress: 'تهران، منطقه ۶، خیابان شهید مطهری، خیابان میرزای شیرازی، پلاک ۴۲، طبقه سوم، واحد ۶',
    provinceCity: 'تهران — تهران',
    verifiedSource: 'استعلام برخط سامانه سخا و شرکت ملی پست',
  },
  {
    id: 'sakha-home-2',
    title: 'نشانی محل سکونت دوم (ثبت‌شده در سخا)',
    postalCode: '1653948123',
    fullAddress: 'تهران، منطقه ۴، تهرانپارس، بزرگراه شهید باقری، خیابان ۱۶۴ غربی، پلاک ۱۸، واحد ۲',
    provinceCity: 'تهران — تهران',
    verifiedSource: 'استعلام برخط سامانه سخا و شرکت ملی پست',
  },
];

/**
 * [API_INTEGRATION_POINT: SAKHA_POSTAL_LOOKUP]
 * استعلام نشانی کامل پستی از سامانه سخا و شرکت ملی پست با کد پستی ۱۰ رقمی.
 * در نسخه عملیاتی جایگزین شود با:
 *   await fetchSakhaAddressByPostalCodeApi(clean) -> POST /api/v1/sakha/postal-lookup
 * مرجع کامل: src/services/apiIntegrations.ts
 */
export function lookupSakhaByPostalCode(rawPostal: string): SakhaRegisteredAddress | null {
  const clean = toEnglishDigits(rawPostal).replace(/\D/g, '');
  if (clean.length !== 10) return null;

  const matched = USER_SAKHA_ADDRESSES.find((a) => a.postalCode === clean);
  if (matched) return matched;

  const prefix = clean.slice(0, 2);
  const block = Number(clean.slice(2, 5)) || 120;
  const plaque = (Number(clean.slice(5, 7)) % 85) + 4;
  const unit = (Number(clean.slice(7, 9)) % 12) + 1;

  const districtMap: Record<string, { area: string; street: string }> = {
    '14': { area: 'منطقه ۲ (ستارخان)', street: 'خیابان ستارخان، خیابان حبیب‌اللهی' },
    '15': { area: 'منطقه ۶ (ولیعصر / مطهری)', street: 'خیابان ولیعصر، خیابان طالقانی' },
    '16': { area: 'منطقه ۴ (تهرانپارس)', street: 'بلوار پروین، خیابان ۱۹۶ غربی' },
    '19': { area: 'منطقه ۳ (ونک)', street: 'میدان ونک، خیابان ملاصدرا، خیابان شریفی' },
    '11': { area: 'منطقه ۱۱ (راه‌آهن)', street: 'خیابان ولیعصر جنوبی، محدوده میدان راه‌آهن' },
  };
  const info = districtMap[prefix] || {
    area: 'منطقه مرکزی تهران',
    street: 'خیابان انقلاب اسلامی، خیابان فلسطین',
  };

  return {
    id: `sakha-lookup-${clean}`,
    title: 'نشانی استعلام‌شده از سامانه سخا',
    postalCode: clean,
    fullAddress: `تهران، ${info.area}، ${info.street}، کوچه ${toPersianDigits(
      (block % 40) + 1
    )}، پلاک ${toPersianDigits(plaque)}، واحد ${toPersianDigits(unit)}`,
    provinceCity: 'تهران — تهران',
    verifiedSource: 'استعلام برخط سامانه سخا و شرکت ملی پست',
  };
}

