import { LOCATION_TYPES } from '../data/sepehrCatalog';
import {
  BlockId,
  CaseCertificateRecord,
  CaseDocDef,
  CaseFieldDef,
  SepehrCaseDef,
} from '../types/sepehr';
import { formatNumberWithCommas, toPersianDigits } from './validators';

export interface FieldContext {
  locationType: string;
  fieldValues: Record<string, any>;
  keyPrefix?: string;
}

export function getAvailableLocationTypes(cases: SepehrCaseDef[]): string[] {
  const primary = cases[0];
  if (!primary?.allowedLocationTypes || primary.allowedLocationTypes.length === 0) {
    return LOCATION_TYPES;
  }
  const set = new Set<string>(primary.allowedLocationTypes);
  for (let i = 1; i < cases.length; i++) {
    const extra = cases[i].allowedLocationTypes;
    if (extra) {
      extra.forEach((loc) => set.add(loc));
    }
  }
  set.add('سایر');
  return LOCATION_TYPES.filter((loc) => set.has(loc));
}

export function getDefaultLocationType(caseDef: SepehrCaseDef): string {
  if (caseDef.defaultLocationType) return caseDef.defaultLocationType;
  if (caseDef.allowedLocationTypes && caseDef.allowedLocationTypes.length > 0) {
    return caseDef.allowedLocationTypes[0];
  }
  return LOCATION_TYPES[2]; // خیابان و کوچه
}

export function isFieldContextuallyVisible(field: CaseFieldDef, ctx: FieldContext): boolean {
  const { locationType, fieldValues, keyPrefix = '' } = ctx;

  if (field.visibleWhenLocation && field.visibleWhenLocation.length > 0) {
    if (!field.visibleWhenLocation.includes(locationType)) {
      return false;
    }
  }

  if (field.hiddenWhenLocation && field.hiddenWhenLocation.length > 0) {
    if (field.hiddenWhenLocation.includes(locationType)) {
      return false;
    }
  }

  const rule = field.visibleWhen;
  if (!rule) return true;

  const depKey = keyPrefix ? `${keyPrefix}_${rule.fieldId}` : rule.fieldId;
  const depVal = fieldValues[depKey];

  if (rule.notEmpty) {
    if (Array.isArray(depVal)) return depVal.length > 0;
    return depVal !== undefined && String(depVal).trim() !== '';
  }
  if (rule.equalsAny) {
    return rule.equalsAny.includes(String(depVal || ''));
  }
  if (rule.includesAny) {
    if (Array.isArray(depVal)) {
      return rule.includesAny.some((target) => depVal.includes(target));
    }
    return rule.includesAny.includes(String(depVal || ''));
  }
  return true;
}

export function getFilteredFieldOptions(field: CaseFieldDef, ctx: FieldContext): string[] {
  const base = field.options || [];
  if (!field.optionRules || field.optionRules.length === 0) return base;

  let current = [...base];
  const { locationType, fieldValues, keyPrefix = '' } = ctx;

  for (const rule of field.optionRules) {
    let matches = true;
    if (rule.whenLocationAny && rule.whenLocationAny.length > 0) {
      if (!rule.whenLocationAny.includes(locationType)) {
        matches = false;
      }
    }
    if (matches && rule.whenField) {
      const depKey = keyPrefix ? `${keyPrefix}_${rule.whenField.fieldId}` : rule.whenField.fieldId;
      const depVal = fieldValues[depKey];
      if (rule.whenField.equalsAny) {
        matches = rule.whenField.equalsAny.includes(String(depVal || ''));
      } else if (rule.whenField.includesAny) {
        matches = Array.isArray(depVal)
          ? rule.whenField.includesAny.some((t) => depVal.includes(t))
          : rule.whenField.includesAny.includes(String(depVal || ''));
      }
    }

    if (matches) {
      if (rule.onlyOptions) {
        const allow = new Set(rule.onlyOptions);
        current = current.filter((opt) => allow.has(opt));
      }
      if (rule.hideOptions) {
        const deny = new Set(rule.hideOptions);
        current = current.filter((opt) => !deny.has(opt));
      }
    }
  }

  return current;
}

export interface ContextualDocItem extends CaseDocDef {
  caseLabel: string;
}

export function getContextualDocuments(params: {
  cases: SepehrCaseDef[];
  enabledBlocks: BlockId[];
  locationType: string;
  fieldValues: Record<string, any>;
  cctvChoice: 'yes' | 'no' | 'unsure';
}): ContextualDocItem[] {
  const { cases, enabledBlocks, locationType, fieldValues, cctvChoice } = params;
  const seen = new Set<string>();
  const docs: ContextualDocItem[] = [];

  for (const c of cases) {
    for (const d of c.documents) {
      if (!seen.has(d.id)) {
        seen.add(d.id);
        docs.push({ ...d, caseLabel: c.shortTitle });
      }
    }
  }

  const codes = new Set(cases.map((c) => c.code));
  const hasInjury =
    codes.has('CR-19') ||
    codes.has('CR-20') ||
    codes.has('SV-25') ||
    enabledBlocks.includes('injury') ||
    fieldValues['has_injury'] === 'بله' ||
    (codes.has('CR-34') &&
      Array.isArray(fieldValues['abuse_type']) &&
      fieldValues['abuse_type'].includes('آزار جسمی (کتک و آسیب)'));

  const wentHospital =
    fieldValues['went_hospital'] === 'بله' ||
    fieldValues['CR-19_went_hospital'] === 'بله' ||
    Boolean(String(fieldValues['blk_inj_hospital'] || '').trim());

  if (wentHospital && !seen.has('doc_medical') && !seen.has('doc_brawl_med')) {
    seen.add('doc_hospital_summary');
    docs.unshift({
      id: 'doc_hospital_summary',
      title: 'گواهی پزشک، برگه اورژانس یا خلاصه پرونده بیمارستان',
      helper: 'چون مراجعه به مرکز درمانی را ثبت کرده‌اید، پیوست کردن مدرک درمانی پرونده را کامل‌تر می‌کند.',
      level: 'required',
      caseLabel: 'مدرک درمانی / بیمارستان',
    });
  }

  if (
    (cctvChoice === 'yes' ||
      (Array.isArray(fieldValues['home_security']) && fieldValues['home_security'].includes('دوربین مداربسته')) ||
      (Array.isArray(fieldValues['work_security']) && fieldValues['work_security'].includes('دوربین مداربسته'))) &&
    !seen.has('doc_cctv') &&
    !seen.has('doc_work_cctv')
  ) {
    seen.add('doc_cctv_clip');
    docs.push({
      id: 'doc_cctv_clip',
      title: 'فایل یا تصویر دوربین مداربسته (در صورت در اختیار داشتن)',
      helper: 'اگر به فیلم دسترسی ندارید، در گام ۵ درخواست نامه کلانتری برای دریافت فیلم از مالک دوربین را ثبت کنید.',
      level: 'optional',
      caseLabel: 'دوربین مداربسته',
    });
  }

  if (
    locationType === 'پارکینگ یا حیاط منزل' &&
    String(fieldValues['parking_gate_damaged'] || '').includes('بله') &&
    !seen.has('doc_parking_damage')
  ) {
    seen.add('doc_parking_damage');
    docs.push({
      id: 'doc_parking_damage',
      title: 'عکس از قفل، جک یا درب تخریب‌شده پارکینگ منزل',
      helper: 'برای تطبیق آثار ورود به پارکینگ منزل توسط مأمور کلانتری.',
      level: 'conditional',
      conditionLabel: 'در صورت شکستن قفل پارکینگ',
      caseLabel: 'آثار پارکینگ منزل',
    });
  }

  if (codes.has('CR-29') && !seen.has('doc_fire_dept_report')) {
    seen.add('doc_fire_dept_report');
    docs.unshift({
      id: 'doc_fire_dept_report',
      title: 'گزارش اولیه سازمان آتش‌نشانی (۱۲۵)',
      helper: 'در پرونده‌های آتش‌سوزی، نظر کارشناسی و گزارش ۱۲۵ به پرونده ضمیمه می‌شود.',
      level: 'conditional',
      conditionLabel: 'در صورت حضور آتش‌نشانی',
      caseLabel: 'آتش‌سوزی عمدی',
    });
  }

  if (
    (codes.has('CR-04') || codes.has('SV-32') || enabledBlocks.includes('phone')) &&
    !seen.has('doc_phone_box') &&
    !seen.has('doc_lost_box')
  ) {
    seen.add('doc_phone_box');
    docs.push({
      id: 'doc_phone_box',
      title: 'عکس جعبه گوشی یا فاکتور خرید دارای شماره IMEI',
      level: 'conditional',
      conditionLabel: 'برای تایید مالکیت در همتا',
      caseLabel: 'گوشی / همتا',
    });
  }

  if (
    (codes.has('CR-13') || enabledBlocks.includes('bank_card')) &&
    !seen.has('doc_bank_statement')
  ) {
    seen.add('doc_bank_statement');
    docs.push({
      id: 'doc_bank_statement',
      title: 'پرینت گردش حساب یا پیامک برداشت غیرمجاز بانکی',
      level: 'conditional',
      conditionLabel: 'در صورت برداشت وجه',
      caseLabel: 'کارت بانکی / تراکنش',
    });
  }

  return docs;
}

export interface CertificateQuestionDef {
  key: string;
  label: string;
  type: 'select' | 'text' | 'textarea';
  options?: string[];
  placeholder?: string;
  defaultValue?: string;
  visibleWhen?: {
    key: string;
    equalsAny: string[];
  };
}

export interface CertificateFormSpec {
  id: string;
  title: string;
  reason: string;
  badgeText: string;
  badgeTone: 'rose' | 'blue' | 'amber' | 'emerald';
  prefilledHighlights: { label: string; value: string }[];
  linkedDocId?: string;
  linkedDocLabel?: string;
  linkedDocRequired?: boolean;
  checkboxLabel?: string;
  lockedUntilJudicial?: boolean;
  lockedMessage?: string;
  questions: CertificateQuestionDef[];
}

export const THEFT_INSURANCE_CASE_CODES = new Set([
  'CR-01',
  'CR-02',
  'CR-03',
  'CR-07',
  'CR-08',
]);

export function isTheftInsuranceCase(
  caseTypeCode?: string,
  relatedCaseCodes?: string[]
): boolean {
  if (caseTypeCode && THEFT_INSURANCE_CASE_CODES.has(caseTypeCode)) return true;
  return Boolean(relatedCaseCodes?.some((code) => THEFT_INSURANCE_CASE_CODES.has(code)));
}

export function getContextualCertificateSpecs(params: {
  cases: SepehrCaseDef[];
  enabledBlocks: BlockId[];
  locationType: string;
  timeStart: string;
  timeEnd: string;
  fieldValues: Record<string, any>;
  cctvChoice: 'yes' | 'no' | 'unsure';
  cctvPlace: string;
  beneficiaryName: string;
  beneficiaryNationalId: string;
  plateSummary?: string;
  routeOriginLabel?: string;
  routeDestLabel?: string;
  routeDate?: string;
}): CertificateFormSpec[] {
  const {
    cases,
    enabledBlocks,
    locationType,
    timeStart,
    timeEnd,
    fieldValues,
    cctvChoice,
    cctvPlace,
    beneficiaryName,
    beneficiaryNationalId,
    plateSummary,
    routeOriginLabel,
    routeDestLabel,
    routeDate,
  } = params;

  const codes = new Set(cases.map((c) => c.code));
  const specs: CertificateFormSpec[] = [];

  // 1. پزشکی قانونی (Forensic Medicine Referral / Certificate)
  const needsForensic =
    codes.has('CR-19') ||
    codes.has('CR-20') ||
    codes.has('SV-25') ||
    enabledBlocks.includes('injury') ||
    fieldValues['has_injury'] === 'بله' ||
    (codes.has('CR-34') &&
      Array.isArray(fieldValues['abuse_type']) &&
      fieldValues['abuse_type'].includes('آزار جسمی (کتک و آسیب)'));

  if (needsForensic) {
    const injTypes =
      fieldValues['inj_type'] ||
      fieldValues['CR-19_inj_type'] ||
      fieldValues['blk_inj_type'] ||
      [];
    const injTool =
      fieldValues['inj_tool'] ||
      fieldValues['CR-19_inj_tool'] ||
      fieldValues['blk_inj_tool'] ||
      '';
    const hospitalNote =
      fieldValues['treatment_info'] ||
      fieldValues['CR-19_treatment_info'] ||
      fieldValues['blk_inj_hospital'] ||
      '';
    const wentHospital =
      fieldValues['went_hospital'] === 'بله' ||
      fieldValues['CR-19_went_hospital'] === 'بله' ||
      Boolean(String(hospitalNote).trim());

    const highlights: { label: string; value: string }[] = [
      {
        label: 'فرد آسیب‌دیده',
        value: `${beneficiaryName} (کد ملی: ${toPersianDigits(beneficiaryNationalId)})`,
      },
    ];
    if (Array.isArray(injTypes) && injTypes.length > 0) {
      highlights.push({ label: 'آسیب‌های ثبت‌شده', value: injTypes.join('، ') });
    }
    if (injTool) {
      highlights.push({ label: 'وسیله ضربه', value: String(injTool) });
    }
    if (wentHospital) {
      highlights.push({
        label: 'مراجعه به بیمارستان',
        value: hospitalNote ? `بله (${hospitalNote})` : 'بله',
      });
    }

    specs.push({
      id: 'CERT-FORENSIC',
      title: 'درخواست حضور و معرفی‌نامه پزشکی قانونی',
      reason: 'در صورت آسیب بدنی یا ضرب و جرح، بدون نیاز به بارگذاری تصویر، با تیک زیر درخواست حضور و معرفی‌نامه پزشکی قانونی را ثبت کنید.',
      badgeText: 'درخواست حضور پزشکی قانونی',
      badgeTone: 'rose',
      checkboxLabel: 'درخواست حضور و صدور معرفی‌نامه الکترونیکی پزشکی قانونی برای این پرونده ثبت شود',
      prefilledHighlights: highlights,
      questions: [
        {
          key: 'forensic_urgency',
          label: 'وضعیت جراحت و فوریت حضور در پزشکی قانونی',
          type: 'select',
          defaultValue: 'معاینه فوری (آثار کبودی/زخم تازه است)',
          options: [
            'معاینه فوری (آثار کبودی/زخم تازه است)',
            'معاینه در نوبت عادی کلانتری',
            'بستری در بیمارستان (درخواست اعزام کارشناس/استعلام پرونده درمان)',
          ],
        },
      ],
    });
  }

  // 2. گواهی بیمه (سرقت خودرو، موتور، لوازم خودرو، منزل، مغازه، تخریب خودرو/ملک، آتش‌سوزی)
  const dmgSubject = String(fieldValues['dmg_subject'] || fieldValues['CR-28_dmg_subject'] || '');
  const arsonSubject = String(fieldValues['arson_subj'] || fieldValues['CR-29_arson_subj'] || '');
  const hasTheftInsuranceSubject =
    codes.has('CR-01') ||
    codes.has('CR-02') ||
    codes.has('CR-03') ||
    codes.has('CR-07') ||
    codes.has('CR-08');
  const needsInsuranceCert =
    hasTheftInsuranceSubject ||
    codes.has('CR-29') ||
    codes.has('SV-35') ||
    (codes.has('CR-28') && ['خودرو', 'موتورسیکلت', 'ساختمان، منزل یا مغازه'].includes(dmgSubject));

  if (needsInsuranceCert) {
    const highlights: { label: string; value: string }[] = [];
    if (plateSummary) highlights.push({ label: 'پلاک ثبت‌شده', value: plateSummary });
    if (codes.has('CR-03')) {
      highlights.push({
        label: 'اعتبار گواهی بیمه',
        value: 'گواهی سرقت قطعات خودرو با اعتبار ۱۵ روزه جهت ارائه به بیمه (پس از تایید مرجع قضایی)',
      });
    }
    if (dmgSubject) highlights.push({ label: 'موضوع خسارت', value: dmgSubject });
    if (arsonSubject) highlights.push({ label: 'موضوع آتش‌سوزی', value: arsonSubject });

    specs.push({
      id: 'CERT-INSURANCE',
      title: hasTheftInsuranceSubject
        ? 'درخواست گواهی بیمه سرقت (منوط به تایید مرجع قضایی)'
        : 'فرم درخواست گواهی رسمی برای شرکت بیمه',
      reason: hasTheftInsuranceSubject
        ? 'بر اساس ضوابط بیمه سرقت، امکان ثبت درخواست گواهی بیمه پس از مرجوعه قضایی و تایید قوه قضاییه فعال می‌شود.'
        : 'برای دریافت خسارت از بیمه بدنه، خسارت یا بیمه آتش‌سوزی منازل و مغازه، گواهی کلانتری لازم است.',
      badgeText: hasTheftInsuranceSubject ? 'قفل تا تایید قضایی' : 'مرتبط با بیمه و خسارت',
      badgeTone: hasTheftInsuranceSubject ? 'amber' : 'blue',
      lockedUntilJudicial: hasTheftInsuranceSubject,
      lockedMessage: hasTheftInsuranceSubject
        ? 'درخواست گواهی بیمه سرقت در زمان ثبت اولیه قفل است. پس از بررسی کلانتری، ارسال به مرجع قضایی و تایید پرونده توسط قوه قضاییه (مرجوعه قضایی)، دکمه ثبت درخواست بیمه سرقت در بخش «پرونده‌های من» برای شما فعال خواهد شد.'
        : undefined,
      prefilledHighlights: highlights,
      questions: hasTheftInsuranceSubject
        ? []
        : [
            {
              key: 'ins_needed',
              label: 'آیا به گواهی کلانتری برای ارائه به شرکت بیمه نیاز دارید؟',
              type: 'select',
              defaultValue: 'بله، صدور گواهی برای بیمه همراه پرونده ثبت شود',
              options: [
                'بله، صدور گواهی برای بیمه همراه پرونده ثبت شود',
                'خیر، بیمه بدنه/سرقت ندارم و نیازی نیست',
              ],
            },
            {
              key: 'ins_company',
              label: 'نام شرکت بیمه',
              type: 'select',
              defaultValue: 'بیمه ایران',
              options: ['بیمه ایران', 'بیمه آسیا', 'بیمه البرز', 'بیمه دانا', 'بیمه پارسیان', 'بیمه پاسارگاد', 'بیمه سامان', 'سایر'],
              visibleWhen: {
                key: 'ins_needed',
                equalsAny: ['بله، صدور گواهی برای بیمه همراه پرونده ثبت شود'],
              },
            },
            {
              key: 'ins_policy_no',
              label: 'شماره بیمه‌نامه (اختیاری)',
              type: 'text',
              placeholder: 'مثلاً ۹۹۱۲/۰۴/۱۴۰۵/۰۰۰۱۲۳',
              visibleWhen: {
                key: 'ins_needed',
                equalsAny: ['بله، صدور گواهی برای بیمه همراه پرونده ثبت شود'],
              },
            },
          ],
    });
  }

  // 3. فرم ثبت و مسدودی سامانه همتا (گوشی و تبلت)
  const deviceKind = String(fieldValues['device_kind'] || fieldValues['CR-04_device_kind'] || '');
  const hasPhoneCase =
    codes.has('CR-04') || codes.has('SV-32') || enabledBlocks.includes('phone');
  if (hasPhoneCase && (!deviceKind || ['گوشی موبایل', 'تبلت'].includes(deviceKind) || enabledBlocks.includes('phone'))) {
    const imei =
      fieldValues['imei_1'] ||
      fieldValues['lost_imei1'] ||
      fieldValues['blk_phone_imei1'] ||
      'ثبت‌نشده در مرحله قبل';
    const brand =
      fieldValues['device_brand'] ||
      fieldValues['lost_brand'] ||
      fieldValues['blk_phone_brand'] ||
      'تلفن همراه';
    specs.push({
      id: 'CERT-HAMTA',
      title: 'فرم اعلام سرقت/مفقودی در سامانه همتا و ردیابی IMEI',
      reason: 'برای جلوگیری از رجیستر شدن مجدد گوشی و اعلام به اپراتورها هنگام روشن شدن سیم‌کارت جدید.',
      badgeText: 'خودکار به سامانه همتا',
      badgeTone: 'blue',
      prefilledHighlights: [
        { label: 'دستگاه', value: String(brand) },
        { label: 'شناسه IMEI', value: toPersianDigits(String(imei)) },
      ],
      linkedDocId: 'doc_phone_box',
      linkedDocLabel: 'عکس جعبه یا فاکتور دارای IMEI',
      questions: [
        {
          key: 'hamta_action',
          label: 'درخواست شما در سامانه همتا چیست؟',
          type: 'select',
          defaultValue: codes.has('SV-32')
            ? 'ثبت مفقودی گوشی و صدور گواهی همتا'
            : 'مسدودسازی سرقتی و استعلام سیم‌کارت روشن‌شده (با دستور قضایی)',
          options: [
            'مسدودسازی سرقتی و استعلام سیم‌کارت روشن‌شده (با دستور قضایی)',
            'ثبت مفقودی گوشی و صدور گواهی همتا',
          ],
        },
      ],
    });
  }

  // 4. فرم استعلام قضایی و بازبینی دوربین مداربسته
  const hasCctvSelected =
    cctvChoice === 'yes' ||
    (Array.isArray(fieldValues['home_security']) && fieldValues['home_security'].includes('دوربین مداربسته')) ||
    (Array.isArray(fieldValues['work_security']) && fieldValues['work_security'].includes('دوربین مداربسته'));

  if (hasCctvSelected) {
    specs.push({
      id: 'CERT-CCTV',
      title: 'فرم درخواست بازبینی فیلم دوربین مداربسته',
      reason: 'در پرونده ثبت شده که در محل یا مسیر وقوع، دوربین مداربسته وجود داشته است.',
      badgeText: 'مرتبط با مدارک تصویری',
      badgeTone: 'amber',
      prefilledHighlights: [
        { label: 'موقعیت دوربین', value: cctvPlace || locationType },
        {
          label: 'بازه زمانی بازبینی',
          value: timeStart || timeEnd ? `از ${timeStart || '---'} تا ${timeEnd || '---'}` : 'مطابق زمان اعلام‌شده',
        },
      ],
      linkedDocId: 'doc_cctv_clip',
      linkedDocLabel: 'فایل فیلم دوربین (اگر از مالک گرفته‌اید)',
      questions: [
        {
          key: 'cctv_owner_type',
          label: 'فیلم دوربین در اختیار چه کسی است؟',
          type: 'select',
          defaultValue: 'دوربین مغازه یا ساختمان همسایه (نیازمند معرفی‌نامه کلانتری)',
          options: [
            'دوربین ساختمان/محل خودمان است و فیلم را تهیه می‌کنم',
            'دوربین مغازه یا ساختمان همسایه (نیازمند معرفی‌نامه کلانتری)',
            'دوربین شهری / ترافیکی و پلاک‌خوان معابر',
          ],
        },
      ],
    });
  }

  // 5. صورت‌جلسه بازدید محل / آثار تخریب / تشخیص هویت / آتش‌نشانی
  const needsSceneVisit =
    codes.has('CR-07') ||
    codes.has('CR-08') ||
    codes.has('CR-28') ||
    codes.has('CR-29') ||
    codes.has('CR-30') ||
    (codes.has('CR-35') && fieldValues['damage_caused'] === 'بله') ||
    (locationType === 'پارکینگ یا حیاط منزل' &&
      String(fieldValues['parking_gate_damaged'] || '').includes('بله'));

  if (needsSceneVisit) {
    const highlights: { label: string; value: string }[] = [
      { label: 'محل وقوع', value: locationType },
    ];
    if (fieldValues['entry_way']) {
      highlights.push({ label: 'نحوه ورود', value: String(fieldValues['entry_way']) });
    }
    if (fieldValues['parking_gate_damaged']) {
      highlights.push({ label: 'وضعیت درب پارکینگ', value: String(fieldValues['parking_gate_damaged']) });
    }

    specs.push({
      id: 'CERT-DAMAGE-VISIT',
      title: codes.has('CR-29')
        ? 'فرم گزارش آتش‌نشانی (۱۲۵) و کارشناس علت حریق'
        : 'فرم صورت‌جلسه بازدید محل و برآورد خسارت / انگشت‌نگاری',
      reason: codes.has('CR-29')
        ? 'برای تایید عمدی بودن آتش‌سوزی، پیوند گزارش ۱۲۵ و کارشناس رسمی ضروری است.'
        : 'با توجه به ورود به محل یا تخریب قفل/اموال، صورت‌جلسه بازدید کلانتری تنظیم می‌شود.',
      badgeText: 'هماهنگی بازدید و کارشناسی',
      badgeTone: 'amber',
      prefilledHighlights: highlights,
      linkedDocId: codes.has('CR-29') ? 'doc_fire_dept_report' : 'doc_dmg_photos',
      linkedDocLabel: codes.has('CR-29') ? 'تصویر گزارش سازمان آتش‌نشانی (۱۲۵)' : 'عکس آثار تخریب یا محل وقوع',
      questions: codes.has('CR-29')
        ? [
            {
              key: 'fire_report_status',
              label: 'وضعیت گزارش آتش‌نشانی (۱۲۵)',
              type: 'select',
              defaultValue: 'آتش‌نشانی حضور داشت و کد/گزارش ثبت شده است',
              options: [
                'آتش‌نشانی حضور داشت و کد/گزارش ثبت شده است',
                'آتش توسط مردم خاموش شد و نیاز به کارشناس علت حریق هست',
              ],
            },
            {
              key: 'fire_station_code',
              label: 'شماره حادثه یا ایستگاه آتش‌نشانی (در صورت اطلاع)',
              type: 'text',
              placeholder: 'مثلاً ایستگاه شماره ۱۲ — کد حادثه ۴۸۲',
            },
          ]
        : [
            {
              key: 'visit_preserve',
              label: 'وضعیت آثار صحنه (جای پا، قفل شکسته یا اثر انگشت)',
              type: 'select',
              defaultValue: 'آثار شکستگی یا دستکاری دست‌نخورده باقی مانده است',
              options: [
                'آثار شکستگی یا دستکاری دست‌نخورده باقی مانده است',
                'فقط نیاز به بازدید و ثبت خسارت برای کلانتری است',
                'به محل دست خورده ولی عکس‌برداری کرده‌ام',
              ],
            },
          ],
    });
  }

  // 6. استعلام بانکی و مسدودی کارت / پلیس فتا
  if (
    codes.has('CR-13') ||
    codes.has('CR-12') ||
    codes.has('CR-26') ||
    codes.has('CR-27') ||
    enabledBlocks.includes('bank_card')
  ) {
    const amountRaw =
      fieldValues['unauth_amount'] || fieldValues['lost_amount'] || fieldValues['paid_amount'] || '';
    const highlights: { label: string; value: string }[] = [];
    if (fieldValues['fraud_bank'] || fieldValues['blk_card_bank']) {
      highlights.push({
        label: 'بانک',
        value: String(fieldValues['fraud_bank'] || fieldValues['blk_card_bank']),
      });
    }
    if (amountRaw) {
      highlights.push({
        label: 'مبلغ خسارت',
        value: `${formatNumberWithCommas(String(amountRaw))} ریال`,
      });
    }

    specs.push({
      id: 'CERT-BANK-FATA',
      title: 'فرم ارجاع پلیس فتا و استعلام تراکنش بانکی',
      reason: 'پرونده شامل تراکنش مالی غیرمجاز یا رخداد فضای مجازی است و نیازمند دستور قضایی استعلام است.',
      badgeText: 'ارجاع تخصصی پلیس فتا',
      badgeTone: 'blue',
      prefilledHighlights: highlights,
      linkedDocId: codes.has('CR-26') ? 'doc_cyber_proof' : 'doc_bank_statement',
      linkedDocLabel: codes.has('CR-26')
        ? 'اسکرین‌شات صفحه یا محتوای منتشرشده'
        : 'پرینت گردش حساب مُهرشده بانک',
      questions: [
        {
          key: 'bank_seal_ready',
          label: 'وضعیت پرینت گردش حساب یا مستندات صفحه مجازی',
          type: 'select',
          defaultValue: 'مدارک آماده یا پیوست شده است',
          options: [
            'مدارک آماده یا پیوست شده است',
            'در حال گرفتن پرینت مهرشده از شعبه بانک هستم',
            'نیاز به دستور مسدودی فوری حساب مقصد دارم',
          ],
        },
      ],
    });
  }

  // 7. گواهی عدم پرداخت چک برگشتی (CR-16)
  if (codes.has('CR-16')) {
    specs.push({
      id: 'CERT-BOUNCE-CHECK',
      title: 'تاییدیه چک صیادی و گواهی عدم پرداخت بانک',
      reason: 'برای پیگیری چک برگشتی، پیوست تصویر گواهی عدم پرداخت دارای کد رهگیری الزامی است.',
      badgeText: 'الزامی برای چک برگشتی',
      badgeTone: 'rose',
      prefilledHighlights: [
        ...(fieldValues['sayadi_id']
          ? [{ label: 'شناسه صیادی', value: toPersianDigits(String(fieldValues['sayadi_id'])) }]
          : []),
        ...(fieldValues['check_amount']
          ? [
              {
                label: 'مبلغ چک',
                value: `${formatNumberWithCommas(String(fieldValues['check_amount']))} ریال`,
              },
            ]
          : []),
      ],
      linkedDocId: 'doc_bounce_cert',
      linkedDocLabel: 'تصویر گواهی عدم پرداخت صادره از بانک',
      linkedDocRequired: true,
      questions: [
        {
          key: 'bounce_cert_code',
          label: 'کد رهگیری گواهی عدم پرداخت بانک',
          type: 'text',
          placeholder: 'کد رهگیری مندرج روی برگه گواهی عدم پرداخت بانک',
        },
      ],
    });
  }

  // 8. گواهی مفقودی پلاک و مدارک (SV-01, SV-30, SV-31, lost_docs)
  if (
    codes.has('SV-01') ||
    codes.has('SV-30') ||
    codes.has('SV-31') ||
    enabledBlocks.includes('lost_docs')
  ) {
    specs.push({
      id: 'CERT-LOST-DOC',
      title: 'گواهی ثبت مفقودی برای دریافت المثنی / تعویض پلاک',
      reason: 'این گواهی پس از ثبت برای ارائه به پلیس+۱۰، تعویض پلاک راهور یا ثبت احوال صادر می‌شود.',
      badgeText: 'آماده صدور با پرونده',
      badgeTone: 'emerald',
      prefilledHighlights: [
        ...(plateSummary ? [{ label: 'پلاک ثبت‌شده', value: plateSummary }] : []),
        ...(fieldValues['frj_doc_type']
          ? [{ label: 'مدرک مفقودی', value: String(fieldValues['frj_doc_type']) }]
          : []),
        ...(fieldValues['other_doc_type']
          ? [{ label: 'سند مفقودی', value: String(fieldValues['other_doc_type']) }]
          : []),
      ],
      questions: [
        {
          key: 'lost_cert_delivery',
          label: 'شیوه دریافت گواهی مفقودی',
          type: 'select',
          defaultValue: 'دریافت برگه الکترونیکی با QR کد در همین سامانه و ارائه به پلیس+۱۰',
          options: [
            'دریافت برگه الکترونیکی با QR کد در همین سامانه و ارائه به پلیس+۱۰',
            'مراجعه حضوری به دفتر پلیس+۱۰ جهت چاپ مهرشده',
          ],
        },
      ],
    });
  }

  // 9. برگه معرفی‌نامه ترخیص پارکینگ خودرو و موتورسیکلت (SV-05)
  if (codes.has('SV-05')) {
    specs.push({
      id: 'CERT-VEHICLE-RELEASE',
      title: 'فرم تکمیلی پرونده ترخیص خودرو و موتورسیکلت از پارکینگ',
      reason: 'هدف این بخش تشکیل و تکمیل پرونده وسیله نقلیه (خودرو یا موتورسیکلت) جهت ترخیص از پارکینگ است.',
      badgeText: 'تکمیل پرونده ترخیص',
      badgeTone: 'blue',
      prefilledHighlights: [
        ...(fieldValues['release_vehicle_kind']
          ? [{ label: 'نوع وسیله', value: String(fieldValues['release_vehicle_kind']) }]
          : []),
        ...(fieldValues['release_impound_reason']
          ? [{ label: 'علت توقیف', value: String(fieldValues['release_impound_reason']) }]
          : []),
        ...(plateSummary ? [{ label: 'پلاک خودرو/موتور', value: plateSummary }] : []),
      ],
      linkedDocId: 'doc_court_release',
      linkedDocLabel: 'تصویر نامه قضایی رفع توقیف / قبض پارکینگ',
      linkedDocRequired: true,
      questions: [
        {
          key: 'release_court_no',
          label: 'شماره نامه رفع توقیف یا قبض پارکینگ (جهت تکمیل پرونده ترخیص)',
          type: 'text',
          placeholder: 'مثلاً ۱۴۰۵/۹۱۰۳۴ — شعبه ...',
        },
        {
          key: 'release_parking_name',
          label: 'نام پارکینگ محل نگهداری خودرو یا موتورسیکلت',
          type: 'text',
          placeholder: 'مثلاً پارکینگ شماره ۳ راهور',
        },
      ],
    });
  }

  // 10. ارجاع محرمانه به دایره مددکاری / اورژانس اجتماعی ۱۲۳
  if (codes.has('CR-32') || codes.has('CR-33') || codes.has('CR-34')) {
    specs.push({
      id: 'CERT-SOCIAL-REFERRAL',
      title: 'فرم ارجاع محرمانه به دایره مددکاری اجتماعی / بهزیستی (۱۲۳)',
      reason: 'در پرونده‌های خانواده و حمایت از کودک، نسخه حمایتی جدا از سوابق انتظامی تنظیم می‌شود.',
      badgeText: 'محرمانه · مددکاری کلانتری',
      badgeTone: 'emerald',
      prefilledHighlights: [
        { label: 'حفاظت اطلاعات', value: 'اطلاعات گزارش‌دهنده و پرونده مشاوره محرمانه نگهداری می‌شود' },
      ],
      questions: [
        {
          key: 'social_counsel_opt',
          label: 'آیا تمایل به هماهنگی جلسه صلح و سازش یا مشاوره دایره مددکاری دارید؟',
          type: 'select',
          defaultValue: 'بله، پیش از ارجاع قضایی با دایره مددکاری هماهنگ شود',
          options: [
            'بله، پیش از ارجاع قضایی با دایره مددکاری هماهنگ شود',
            'خیر، فقط ثبت قانونی / حمایت فوری انجام شود',
          ],
        },
      ],
    });
  }

  // 11. مجوز حمل اثاثیه یا دام (SV-02, SV-03)
  if (codes.has('SV-02') || codes.has('SV-03')) {
    const originText = routeOriginLabel || String(fieldValues['move_origin'] || fieldValues['ls_origin'] || '');
    const destText = routeDestLabel || String(fieldValues['move_dest'] || fieldValues['ls_dest'] || '');
    const dateText = routeDate || String(fieldValues['move_date'] || fieldValues['ls_date'] || '');
    specs.push({
      id: 'CERT-TRANSPORT-PERMIT',
      title: codes.has('SV-02') ? 'پیش‌نویس گواهی حمل اثاثیه منزل' : 'پیش‌نویس مجوز حمل احشام',
      reason: 'اطلاعات مبدأ، مقصد و تاریخ جابه‌جایی مستقیماً روی برگه مجوز چاپ و با QR کد صادر می‌شود.',
      badgeText: 'صدور برگه مجوز',
      badgeTone: 'emerald',
      prefilledHighlights: [
        ...(originText ? [{ label: 'مبدأ', value: originText }] : []),
        ...(destText ? [{ label: 'مقصد', value: destText }] : []),
        ...(dateText ? [{ label: 'تاریخ حمل', value: toPersianDigits(dateText) }] : []),
      ],
      questions: [
        {
          key: 'permit_checkpoint_note',
          label: 'آیا مسیر جابه‌جایی شامل عبور از جاده بین‌شهری یا ایست بازرسی است؟',
          type: 'select',
          defaultValue: 'بله، مسیر بین‌شهری / دارای ایست بازرسی است',
          options: [
            'بله، مسیر بین‌شهری / دارای ایست بازرسی است',
            'خیر، جابه‌جایی درون‌شهری است',
          ],
        },
      ],
    });
  }

  // 12. گواهی تایید عکس و هویت (SV-29)
  if (codes.has('SV-29')) {
    specs.push({
      id: 'CERT-PHOTO-VERIFY',
      title: 'گواهی تایید عکس و تطبیق هویت',
      reason: 'پس از تایید کلانتری، گواهی رسمی تایید عکس شما با مهر الکترونیکی زیر پرونده فعال می‌شود.',
      badgeText: 'صدور گواهی رسمی',
      badgeTone: 'emerald',
      prefilledHighlights: [
        {
          label: 'متقاضی',
          value: `${beneficiaryName} (کد ملی: ${toPersianDigits(beneficiaryNationalId)})`,
        },
        ...(fieldValues['photo_target_org']
          ? [{ label: 'ارگان یا مرجع درخواست‌کننده', value: String(fieldValues['photo_target_org']) }]
          : []),
      ],
      questions: [
        {
          key: 'photo_cert_copies',
          label: 'تعداد نسخه یا نوع دریافت گواهی تایید عکس',
          type: 'select',
          defaultValue: 'دریافت نسخه الکترونیکی تاییدشده در کلانتری مجازی (سپهر)',
          options: [
            'دریافت نسخه الکترونیکی تاییدشده در کلانتری مجازی (سپهر)',
            'دریافت نسخه الکترونیکی + مهر فیزیکی در کلانتری',
          ],
        },
      ],
    });
  }

  return specs;
}

function getCertificateRecipientAuthority(
  specId: string,
  certFormValues: Record<string, any>
): string {
  switch (specId) {
    case 'CERT-FORENSIC':
      return 'ریاست محترم سازمان پزشکی قانونی';
    case 'CERT-INSURANCE':
      return `مدیریت محترم خسارت ${String(certFormValues['ins_company'] || 'شرکت بیمه')}`;
    case 'CERT-HAMTA':
      return 'سامانه همتا و اپراتورهای تلفن همراه کشور';
    case 'CERT-CCTV':
      return 'مسئول محترم دوربین مداربسته و مراجع ذی‌ربط';
    case 'CERT-DAMAGE-VISIT':
      return 'دایره تجسس کلانتری / سازمان آتش‌نشانی و کارشناس رسمی';
    case 'CERT-BANK-FATA':
      return 'پلیس تخصصی فتا و مدیریت محترم حراست بانک';
    case 'CERT-BOUNCE-CHECK':
      return 'شعبه محترم بانک صادرکننده گواهی عدم پرداخت و مرجع قضایی';
    case 'CERT-LOST-DOC':
      return 'دفاتر خدمات الکترونیک انتظامی (پلیس+۱۰) و مرکز تعویض پلاک';
    case 'CERT-VEHICLE-RELEASE':
      return 'مسئول محترم پارکینگ راهور و ستاد ترخیص خودرو';
    case 'CERT-SOCIAL-REFERRAL':
      return 'دایره مددکاری اجتماعی کلانتری / سازمان بهزیستی (۱۲۳)';
    case 'CERT-TRANSPORT-PERMIT':
      return 'ایست‌های بازرسی، یگان‌های انتظامی و گشت‌های مسیر';
    case 'CERT-PHOTO-VERIFY':
      return 'مرجع یا سازمان درخواست‌کننده تایید عکس';
    default:
      return 'مراجع ذی‌صلاح و سازمان‌های مرتبط';
  }
}

export function buildCertificateRecords(
  specs: CertificateFormSpec[],
  certFormValues: Record<string, any>,
  uploadedDocs: Record<string, string>,
  requestedMap?: Record<string, boolean>
): CaseCertificateRecord[] {
  return specs
    .filter((spec) => {
      if (spec.lockedUntilJudicial) return false;
      if (requestedMap && requestedMap[spec.id] === false) return false;
      const insMode = String(certFormValues['ins_needed'] ?? '');
      if (spec.id === 'CERT-INSURANCE' && insMode.includes('خیر')) return false;
      return true;
    })
    .map((spec) => {
      const summaryLines: { label: string; value: string }[] = [...spec.prefilledHighlights];

      for (const q of spec.questions) {
        if (q.visibleWhen) {
          const parentVal = String(
            certFormValues[q.visibleWhen.key] ??
              spec.questions.find((pq) => pq.key === q.visibleWhen?.key)?.defaultValue ??
              ''
          );
          if (!q.visibleWhen.equalsAny.includes(parentVal)) continue;
        }
        const raw = certFormValues[q.key] ?? q.defaultValue ?? '';
        if (String(raw).trim()) {
          summaryLines.push({ label: q.label, value: toPersianDigits(String(raw).trim()) });
        }
      }

      const attached = spec.linkedDocId ? uploadedDocs[spec.linkedDocId] : undefined;
      if (attached) {
        summaryLines.push({
          label: spec.linkedDocLabel || 'فایل پیوست',
          value: `ضمیمه شد (${attached})`,
        });
      }

      const statusLabel =
        spec.linkedDocRequired && !attached
          ? 'درخواست ثبت شد · پس از تایید کلانتری و ارائه مدرک صادر می‌شود'
          : 'درخواست گواهی ثبت شد · پس از تایید کلانتری زیر پرونده فعال می‌شود';

      return {
        id: spec.id,
        title: spec.title,
        reason: spec.reason,
        statusLabel,
        summaryLines,
        attachedFileName: attached,
        requested: true,
        issued: false,
        recipientAuthority: getCertificateRecipientAuthority(spec.id, certFormValues),
      };
    });
}
