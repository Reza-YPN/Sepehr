import { SepehrTrackedCase } from '../types/sepehr';
import { getCaseByCode } from '../data/sepehrCatalog';
import { getDepartmentDef, inferDefaultDepartmentForCase } from './officerAccess';
import { toEnglishDigits, toPersianDigits } from './validators';

export type SakhaRecordKind = 'شکایت انتظامی' | 'مرجوعه قضایی' | 'خدمت انتظامی';
export type SakhaStatusTone = 'active' | 'closed' | 'judicial_sana' | 'withdrawn';

export interface SakhaPriorComplaintItem {
  id: string;
  sourceLabel: 'ثبت‌شده در سپهر / کلانتری' | 'آرشیو سامانه سخا (پلیس پیشگیری)';
  caseCode: string;
  title: string;
  recordKind: SakhaRecordKind;
  sakhaSection: string;
  stationName: string;
  departmentLabel: string;
  filedDate: string;
  statusLabel: string;
  statusTone: SakhaStatusTone;
  sanaNote?: string;
  isSimilarTopic: boolean;
}

export interface SakhaCitizenHistoryReport {
  citizenName: string;
  nationalId: string;
  sakhaResidenceStatus: string;
  totalRecordsCount: number;
  priorComplaintsCount: number;
  priorServicesCount: number;
  activeCount: number;
  closedCount: number;
  sanaReferredCount: number;
  similarTopicCount: number;
  items: SakhaPriorComplaintItem[];
}

function classifySakhaKindAndSection(item: SepehrTrackedCase): {
  recordKind: SakhaRecordKind;
  sakhaSection: string;
} {
  const code = (item.caseTypeCode || '').toUpperCase();
  const def = code ? getCaseByCode(code) : undefined;
  const text = `${item.title} ${item.note || ''}`;

  if (
    code.startsWith('SV-17') ||
    code.startsWith('SV-27') ||
    text.includes('مرجوعه') ||
    text.includes('حکم جلب') ||
    text.includes('دستور قضایی')
  ) {
    return {
      recordKind: 'مرجوعه قضایی',
      sakhaSection: 'خدمات پلیس پیشگیری · پرونده‌های قضایی (مرتبط با ثنا)',
    };
  }

  if (def?.kind === 'service' || code.startsWith('SV-')) {
    return {
      recordKind: 'خدمت انتظامی',
      sakhaSection: 'خدمات پلیس پیشگیری · امور انتظامی و گواهی کلانتری',
    };
  }

  if (
    code === 'CR-24' ||
    code === 'CR-26' ||
    text.includes('فتا') ||
    text.includes('فضای مجازی') ||
    text.includes('پیامک')
  ) {
    return {
      recordKind: 'شکایت انتظامی',
      sakhaSection: 'خدمات پلیس پیشگیری و هماهنگی پلیس فتا',
    };
  }

  if (
    code.startsWith('CR-0') ||
    text.includes('سرقت') ||
    text.includes('آگاهی')
  ) {
    return {
      recordKind: 'شکایت انتظامی',
      sakhaSection: 'خدمات پلیس پیشگیری و پلیس آگاهی',
    };
  }

  return {
    recordKind: 'شکایت انتظامی',
    sakhaSection: 'خدمات پلیس پیشگیری · استعلام وضعیت پرونده انتظامی',
  };
}

function getSakhaArchiveTemplates(
  normalizedNid: string,
  currentStation: string
): Array<Omit<SakhaPriorComplaintItem, 'isSimilarTopic'> & { categoryKeywords: string[] }> {
  let seed = 0;
  for (let i = 0; i < normalizedNid.length; i++) {
    seed = (seed * 31 + normalizedNid.charCodeAt(i)) >>> 0;
  }

  const primaryArchive: Array<
    Omit<SakhaPriorComplaintItem, 'isSimilarTopic'> & { categoryKeywords: string[] }
  > = [
    {
      id: `sakha-arch-${normalizedNid}-1`,
      sourceLabel: 'آرشیو سامانه سخا (پلیس پیشگیری)',
      caseCode: `SKH-۱۴۰۴-${toPersianDigits(310400 + (seed % 89000))}`,
      title: 'شکایت سرقت تلفن همراه (موبایل‌قاپی)',
      recordKind: 'شکایت انتظامی',
      sakhaSection: 'خدمات پلیس پیشگیری و پلیس آگاهی',
      stationName: 'کلانتری ۱۱۸ ستارخان',
      departmentLabel: 'دایره تجسس کلانتری',
      filedDate: '۱۴۰۴/۰۹/۱۲',
      statusLabel: 'ارسال به دادسرا (پیگیری در سامانه ثنا)',
      statusTone: 'judicial_sana',
      sanaNote: 'پرونده پس از ثبت در کلانتری و استعلام همتا به شعبه دادیاری ارسال شده است.',
      categoryKeywords: ['سرقت', 'تلفن', 'موبایل', 'گوشی', 'کیف', 'CR-0'],
    },
    {
      id: `sakha-arch-${normalizedNid}-2`,
      sourceLabel: 'آرشیو سامانه سخا (پلیس پیشگیری)',
      caseCode: `SKH-۱۴۰۴-${toPersianDigits(204100 + ((seed * 3) % 79000))}`,
      title: 'اختلاف ملکی و مزاحمت همسایگی',
      recordKind: 'شکایت انتظامی',
      sakhaSection: 'خدمات پلیس پیشگیری · پرونده‌های اجتماعی و صلح و سازش',
      stationName: currentStation || 'کلانتری ۱۲۶ تهرانپارس',
      departmentLabel: 'دایره اجتماعی و مددکاری',
      filedDate: '۱۴۰۴/۰۵/۱۸',
      statusLabel: 'مختومه · منجر به صلح و سازش در کلانتری',
      statusTone: 'closed',
      sanaNote: 'با تنظیم صورت‌جلسه سازش در دایره اجتماعی مختومه گردیده است.',
      categoryKeywords: ['مزاحمت', 'تهدید', 'توهین', 'همسایه', 'خانواده', 'CR-2'],
    },
    {
      id: `sakha-arch-${normalizedNid}-3`,
      sourceLabel: 'آرشیو سامانه سخا (پلیس پیشگیری)',
      caseCode: `SKH-۱۴۰۳-${toPersianDigits(812300 + ((seed * 7) % 85000))}`,
      title: 'خرید و فروش اینترنتی و برداشت غیرمجاز (کلاهبرداری)',
      recordKind: 'شکایت انتظامی',
      sakhaSection: 'خدمات پلیس پیشگیری و هماهنگی پلیس فتا',
      stationName: 'کلانتری ۱۰۷ فلسطین',
      departmentLabel: 'معاونت اطلاعات / ارجاع فتا',
      filedDate: '۱۴۰۳/۱۱/۲۷',
      statusLabel: 'مختومه · ارجاع تکمیلی به دادسرای جرایم رایانه‌ای (ثنا)',
      statusTone: 'judicial_sana',
      sanaNote: 'گزارش اولیه کلانتری تنظیم و به مرجع قضایی ذی‌ربط ارسال شد.',
      categoryKeywords: ['کلاهبرداری', 'اینترنتی', 'بانک', 'حساب', 'فتا', 'مجازی'],
    },
  ];

  // For demo consistency, return 2 records for default citizen (who already has live cases) and 3 for other test IDs
  if (normalizedNid === '0081234567') {
    return primaryArchive.slice(0, 2);
  }
  return seed % 2 === 0 ? primaryArchive : primaryArchive.slice(0, 2);
}

export function buildCitizenSakhaPriorHistory(
  currentCase: SepehrTrackedCase,
  allCases: SepehrTrackedCase[]
): SakhaCitizenHistoryReport {
  const rawNid = currentCase.beneficiary?.nationalId || '';
  const targetNid = toEnglishDigits(rawNid.trim());
  const targetName = (
    currentCase.beneficiary?.fullName ||
    currentCase.submitter?.fullName ||
    'متقاضی پرونده'
  ).trim();

  const currentTitleAndCode = `${currentCase.title} ${currentCase.caseTypeCode || ''}`;
  const isSimilarText = (otherTitle: string, otherCode?: string) => {
    const curDef = currentCase.caseTypeCode ? getCaseByCode(currentCase.caseTypeCode) : undefined;
    const othDef = otherCode ? getCaseByCode(otherCode) : undefined;
    if (curDef && othDef && curDef.categoryId === othDef.categoryId) {
      return true;
    }
    const keywords = ['سرقت', 'مزاحمت', 'ضرب و جرح', 'کلاهبرداری', 'تهدید', 'تخریب', 'پلاک', 'مفقودی'];
    return keywords.some(
      (kw) => currentTitleAndCode.includes(kw) && otherTitle.includes(kw)
    );
  };

  // 1. Live / Stored prior cases for the same citizen in Sepehr / Station Registry
  const matchingSystemCases = allCases.filter((c) => {
    if (c.id === currentCase.id) return false;
    const cNid = toEnglishDigits((c.beneficiary?.nationalId || '').trim());
    if (targetNid && cNid) {
      return cNid === targetNid;
    }
    const cName = (c.beneficiary?.fullName || c.submitter?.fullName || '').trim();
    if (targetName && cName) {
      return cName === targetName;
    }
    return false;
  });

  const liveItems: SakhaPriorComplaintItem[] = matchingSystemCases.map((c) => {
    const { recordKind, sakhaSection } = classifySakhaKindAndSection(c);
    const deptId = c.assignedDepartmentId || inferDefaultDepartmentForCase(c);
    const deptDef = getDepartmentDef(deptId);

    let statusTone: SakhaStatusTone = 'active';
    let statusLabel = c.stageLabel || 'جاری · در حال رسیدگی';
    if (c.status === 'closed') {
      statusTone = 'closed';
      statusLabel = c.stageLabel || 'مختومه · رسیدگی تکمیل شد';
    } else if (c.status === 'withdrawn') {
      statusTone = 'withdrawn';
      statusLabel = 'انصرافی · مختومه با درخواست شاکی';
    } else if (c.judicialConfirmed || c.targetReferralUnit?.includes('دادسرا') || c.targetReferralUnit?.includes('دادگاه')) {
      statusTone = 'judicial_sana';
      statusLabel = c.stageLabel;
    }

    return {
      id: `live-${c.id}`,
      sourceLabel: 'ثبت‌شده در سپهر / کلانتری',
      caseCode: c.trackingCode,
      title: c.title,
      recordKind,
      sakhaSection,
      stationName: c.station,
      departmentLabel: c.assignedDepartmentLabel || deptDef?.title || c.currentUnit || 'دبیرخانه کلانتری',
      filedDate: c.createdAt,
      statusLabel,
      statusTone,
      sanaNote: c.targetReferralUnit ? `مرجع مرتبط: ${c.targetReferralUnit}` : undefined,
      isSimilarTopic: isSimilarText(c.title, c.caseTypeCode),
    };
  });

  // 2. Historical records from Sakha (خدمات الکترونیک انتظامی — بخش خدمات پلیس پیشگیری)
  const effectiveNid = targetNid || '0081234567';
  const archiveTemplates = targetNid
    ? getSakhaArchiveTemplates(effectiveNid, currentCase.station)
    : [];

  const archiveItems: SakhaPriorComplaintItem[] = archiveTemplates.map((tpl) => {
    const similar =
      tpl.categoryKeywords.some((kw) => currentTitleAndCode.includes(kw)) ||
      isSimilarText(tpl.title);
    return {
      id: tpl.id,
      sourceLabel: tpl.sourceLabel,
      caseCode: tpl.caseCode,
      title: tpl.title,
      recordKind: tpl.recordKind,
      sakhaSection: tpl.sakhaSection,
      stationName: tpl.stationName,
      departmentLabel: tpl.departmentLabel,
      filedDate: tpl.filedDate,
      statusLabel: tpl.statusLabel,
      statusTone: tpl.statusTone,
      sanaNote: tpl.sanaNote,
      isSimilarTopic: similar,
    };
  });

  const combinedItems = [...liveItems, ...archiveItems];

  const priorComplaintsCount = combinedItems.filter(
    (x) => x.recordKind === 'شکایت انتظامی' || x.recordKind === 'مرجوعه قضایی'
  ).length;
  const priorServicesCount = combinedItems.filter(
    (x) => x.recordKind === 'خدمت انتظامی'
  ).length;
  const activeCount = combinedItems.filter((x) => x.statusTone === 'active').length;
  const closedCount = combinedItems.filter(
    (x) => x.statusTone === 'closed' || x.statusTone === 'withdrawn'
  ).length;
  const sanaReferredCount = combinedItems.filter(
    (x) => x.statusTone === 'judicial_sana'
  ).length;
  const similarTopicCount = combinedItems.filter((x) => x.isSimilarTopic).length;

  return {
    citizenName: targetName,
    nationalId: targetNid ? toPersianDigits(targetNid) : 'ثبت‌نشده (تستی)',
    sakhaResidenceStatus: targetNid
      ? 'نشانی محل سکونت در سامانه سخا احراز و تایید شده است'
      : 'در انتظار تکمیل کد ملی جهت استعلام نشانی سخا',
    totalRecordsCount: combinedItems.length,
    priorComplaintsCount,
    priorServicesCount,
    activeCount,
    closedCount,
    sanaReferredCount,
    similarTopicCount,
    items: combinedItems,
  };
}
