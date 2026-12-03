import { useEffect, useMemo, useRef, useState } from 'react';
import { PoliceManHome } from './components/PoliceManHome';
import { PoliceManLogin } from './components/PoliceManLogin';
import { SepehrHub, SepehrSection } from './components/SepehrHub';
import { SepehrWizard } from './components/SepehrWizard';
import {
  OfficerNotePayload,
  OfficerPortal,
} from './components/OfficerPortal';
import { OfficerAiChatbot } from './components/OfficerAiChatbot';
import {
  AssistantContextPayload,
  CaseAttendanceRecord,
  CaseCertificateRecord,
  CaseClassificationType,
  CaseSurveyResponse,
  CaseTimelineEvent,
  OfficerNoteRecord,
  OfficerSession,
  SepehrCaseDef,
  SepehrNotification,
  SepehrTrackedCase,
  StationAdminSettings,
  StationDepartmentId,
  StationNewsItem,
} from './types/sepehr';
import {
  fetchStationNewsApi,
  fetchStationSettingsApi,
  recordAttendanceEventApi,
  saveStationNewsApi,
  saveStationSettingsApi,
  syncCasesBulkApi,
  syncCaseToServerApi,
} from './services/apiIntegrations';
import { getCaseByCode } from './data/sepehrCatalog';
import { toPersianDigits } from './utils/validators';
import { getSystemDatePersian, getSystemTimePersian } from './utils/dateTime';
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_CITIZEN_SESSION,
  buildQuickSwitchOfficerSession,
  getDepartmentDef,
  getRoleDisplayLabel,
  inferDefaultDepartmentForCase,
  resolveSessionByNationalId,
} from './utils/officerAccess';
import { isTheftInsuranceCase } from './utils/sepehrRules';
import {
  generateCaseDossierCode,
  remapDossierCodeForSubject,
  upgradeLegacyDossierCode,
} from './utils/caseDossierCode';

type AppScreen = 'home' | 'login' | 'sepehr' | 'wizard' | 'officer';
export type SepehrUiMode = 'classic' | 'simple';

const STORAGE_KEY = 'sepehr_tracked_cases_v5';
const PREV_STORAGE_KEY = 'sepehr_tracked_cases_v4';
const NOTIF_STORAGE_KEY = 'sepehr_notifications_v2';
const UI_MODE_STORAGE_KEY = 'sepehr_ui_mode_v1';
const ADMIN_SETTINGS_STORAGE_KEY = 'sepehr_station_admin_settings_v1';
const STATION_NEWS_STORAGE_KEY = 'sepehr_station_news_v1';

const INITIAL_STATION_NEWS: StationNewsItem[] = [
  {
    id: 'news-imp-1',
    kind: 'important',
    title: 'آتش‌سوزی انبار مصالح و لوازم تجاری در خیابان جشنواره',
    summary:
      'گزارش حریق گسترده در انبار خیابان جشنواره واصل شد؛ عوامل گشت کلانتری و آتش‌نشانی در محل مستقر شده و نیاز به هماهنگی قضایی و بررسی علت حادثه است.',
    location: 'تهرانپارس، خیابان جشنواره، نبش کوچه ۱۲ متری',
    reportedBy: 'واحد گشت و افسر ۱۱٠ کلانتری ۱۲۶',
    createdAt: '۱۴۰۵/۰۸/۲۵ · ۱۲:۱۵',
    status: 'new_chief',
  },
  {
    id: 'news-norm-1',
    kind: 'normal',
    title: 'گزارش گشت شبانه و پیشگیری از سرقت در بلوار پروین',
    summary:
      'در گشت‌زنی هدفمند شبانه واحد پیشگیری، سه مورد رهاسازی خودروی باز تذکر داده شد و وضعیت معابر فرعی ایمن‌سازی گردید.',
    location: 'بلوار پروین، محدوده کلانتری ۱۲۶ تهرانپارس',
    reportedBy: 'واحد گشت انتظامی کلانتری ۱۲۶',
    createdAt: '۱۴۰۵/۰۸/۲۵ · ۰۴:۳۰',
    status: 'new_chief',
  },
];

const INITIAL_SAMPLE_CASES: SepehrTrackedCase[] = [
  {
    id: 'sample-active-pending',
    trackingCode: 'SPH-12612401-14050825',
    caseTypeCode: 'CR-24',
    title: 'مزاحمت تلفنی یا پیامکی',
    station: 'کلانتری ۱۲۶ تهرانپارس',
    currentUnit: 'کلانتری ۱۲۶ تهرانپارس',
    targetReferralUnit: 'پلیس تخصصی فتا (فضای تولید و تبادل اطلاعات)',
    status: 'active',
    preliminaryStatus: 'pending_station',
    stageLabel: 'ثبت اولیه در کلانتری مجازی (سپهر) · در انتظار تایید کلانتری',
    createdAt: '۱۴۰۵/۰۸/۲۵',
    createdAtTimestamp: 1763218000000,
    source: 'app',
    note: 'گزارش مزاحمت مکرر تلفنی در کلانتری مجازی (سپهر) ثبت و در صف تایید کلانتری ۱۲۶ تهرانپارس است.',
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    certificates: [
      {
        id: 'CERT-BANK-FATA',
        title: 'فرم ارجاع پلیس فتا و استعلام خط مزاحم',
        reason: 'برای پیگیری سیم‌کارت و پیامک‌های مزاحم، پس از تایید کلانتری معرفی‌نامه صادر می‌شود.',
        statusLabel: 'درخواست گواهی ثبت شد · پس از تایید کلانتری زیر پرونده فعال می‌شود',
        requested: true,
        issued: false,
        recipientAuthority: 'پلیس تخصصی فتا و اپراتور مربوطه',
        summaryLines: [
          { label: 'نوع مزاحمت', value: 'تماس و پیامک مکرر شبانه' },
          { label: 'وضعیت صدور', value: 'در انتظار بررسی افسر ارجاع کلانتری ۱۲۶ تهرانپارس' },
        ],
      },
    ],
    timeline: [
      {
        id: 'ev-s3-1',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۱۱:۳۰',
        title: 'ثبت اولیه پرونده در کلانتری مجازی (سپهر)',
        unit: 'کلانتری مجازی (سپهر)',
        actionStatus: 'preliminary',
        description:
          'پرونده در صف بررسی و ارجاع اولیه کلانتری ۱۲۶ تهرانپارس قرار گرفت؛ پس از ارجاع به دایره ذی‌ربط بررسی تکمیل می‌شود.',
      },
    ],
  },
  {
    id: 'sample-active-service',
    trackingCode: 'SHT-12620201-14050825',
    caseTypeCode: 'SV-02',
    title: 'برگه حمل اثاثیه منزل',
    station: 'کلانتری ۱۲۶ تهرانپارس',
    currentUnit: 'معاونت پیشگیری کلانتری ۱۲۶ تهرانپارس',
    targetReferralUnit: 'کلانتری ونک (مقصد) و ایست‌های بازرسی مسیر',
    assignedDepartmentId: 'prevention',
    assignedDepartmentLabel: 'معاونت پیشگیری',
    referredByName: 'ستوان‌یکم علیرضا محمدی (افسر ارجاع کلانتری)',
    referredAt: '۱۴۰۵/۰۸/۲۵ · ۰۹:۲۰',
    referralNote: 'درخواست مجوز حمل اثاثیه جهت بررسی و تایید به معاونت پیشگیری ارجاع شد.',
    viewedByRoles: ['referral_officer'],
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'تایید و ارجاع به معاونت پیشگیری انجام شد · مجوز حمل اثاثیه صادر گردید',
    createdAt: '۱۴۰۵/۰۸/۲۵',
    createdAtTimestamp: 1763210000000,
    source: 'app',
    note: 'درخواست مجوز حمل اثاثیه منزل از محدوده تهرانپارس به محدوده ونک ثبت و به معاونت پیشگیری ارجاع شد.',
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    certificates: [
      {
        id: 'CERT-TRANSPORT-PERMIT',
        title: 'گواهی و مجوز رسمی حمل اثاثیه منزل',
        reason: 'جهت ارائه به گشت‌های انتظامی و ایست‌های بازرسی در مسیر اسباب‌کشی.',
        statusLabel: 'صادر و تایید شد توسط کلانتری',
        requested: true,
        issued: true,
        issuedAt: '۱۴۰۵/۰۸/۲۵',
        certificateCode: 'CRT-۱۴۰۵-۷۲۹۱۰',
        recipientAuthority: 'کلانتری ونک (مقصد)، گشت‌های انتظامی و ایست‌های بازرسی مسیر',
        summaryLines: [
          { label: 'مبدأ اسباب‌کشی', value: 'کلانتری ۱۲۶ تهرانپارس (خیابان باقری، کوچه ۱۶۴)' },
          { label: 'مقصد اسباب‌کشی', value: 'کلانتری ونک (خیابان شریفی، پلاک ۱۸)' },
          { label: 'تاریخ جابه‌جایی', value: '۱۴۰۵/۰۸/۲۶ — ساعت ۰۹:۰۰ تا ۱۴:۰۰' },
        ],
      },
    ],
    timeline: [
      {
        id: 'ev-sv2-1',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۰۹:۱۰',
        title: 'ثبت درخواست برگه حمل اثاثیه در کلانتری مجازی (سپهر)',
        unit: 'کلانتری مجازی (سپهر)',
        actionStatus: 'preliminary',
        description: 'مشخصات مبدأ، مقصد و خودروی حمل بار ثبت گردید.',
      },
      {
        id: 'ev-sv2-2',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۰۹:۳۵',
        title: 'تایید کلانتری ۱۲۶ تهرانپارس و صدور مجوز الکترونیکی',
        unit: 'کلانتری ۱۲۶ تهرانپارس',
        actionStatus: 'certificate_issued',
        description: 'مجوز رسمی حمل اثاثیه منزل صادر شد و هم‌اکنون در بخش گواهی‌های پرونده قابل دریافت است.',
      },
    ],
    filledDetails: [
      {
        section: 'مبدأ، مقصد و زمان جابه‌جایی',
        items: [
          { label: 'کلانتری مبدأ', value: 'کلانتری ۱۲۶ تهرانپارس' },
          { label: 'کلانتری مقصد', value: 'کلانتری ونک' },
          { label: 'تاریخ حمل', value: '۱۴۰۵/۰۸/۲۶ — ساعت ۰۹:۰۰' },
        ],
      },
    ],
  },
  {
    id: 'sample-active-judicial-order',
    trackingCode: 'SAW-10732701-14050824',
    caseTypeCode: 'SV-27',
    title: 'اجرای حکم جلب و دستور قضایی',
    station: 'کلانتری ۱۰۷ فلسطین',
    currentUnit: 'دایره خدمات قضایی کلانتری',
    targetReferralUnit: 'شعبه ۴ دادیاری دادسرای عمومی و انقلاب تهران',
    assignedDepartmentId: 'judicial',
    assignedDepartmentLabel: 'دایره خدمات قضایی',
    referredByName: 'افسر ارجاع کلانتری',
    referredAt: '۱۴۰۵/۰۸/۲۴ · ۱۲:۳۰',
    referralNote: 'حکم جلب سیار جهت اقدام فوری به رئیس دایره خدمات قضایی ارجاع شد.',
    viewedByRoles: ['referral_officer'],
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'ارجاع به دایره خدمات قضایی انجام شد · در انتظار اقدام دایره',
    createdAt: '۱۴۰۵/۰۸/۲۴',
    createdAtTimestamp: 1763150000000,
    source: 'app',
    note: 'تصویر حکم جلب سیار صادره از شعبه ۴ دادیاری در کلانتری ثبت و به دایره خدمات قضایی ارجاع شد.',
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    timeline: [
      {
        id: 'ev-jo-1',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۱۲:۱۵',
        title: 'ثبت حکم قضایی در کلانتری مجازی (سپهر)',
        unit: 'کلانتری مجازی (سپهر)',
        actionStatus: 'preliminary',
        description: 'شماره پرونده قضایی و تصویر برگ جلب بارگذاری شد.',
      },
      {
        id: 'ev-jo-2',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۱۳:۴۰',
        title: 'تایید اصالت دستور قضایی و ثبت در دایره اجرا',
        unit: 'کلانتری ۱۰۷ فلسطین',
        actionStatus: 'approved',
        description: 'اصالت حکم از سامانه قضایی استعلام و مأمور اجرای احکام تعیین شد.',
      },
    ],
    filledDetails: [
      {
        section: 'مشخصات حکم قضایی',
        items: [
          { label: 'شعبه صادرکننده', value: 'شعبه ۴ دادیاری دادسرای عمومی و انقلاب' },
          { label: 'نوع دستور', value: 'حکم جلب سیار (با مجوز ورود در ساعات مقرر)' },
        ],
      },
    ],
  },
  {
    id: 'sample-active-returned',
    trackingCode: 'SPA-14511901-14050824',
    caseTypeCode: 'CR-19',
    title: 'درگیری و آسیب بدنی (ضرب و جرح)',
    station: 'کلانتری ونک',
    currentUnit: 'دایره تجسس کلانتری (منتظر پاسخ شهروند)',
    targetReferralUnit: 'رئیس محترم سازمان پزشکی قانونی شهرستان',
    assignedDepartmentId: 'investigation',
    assignedDepartmentLabel: 'دایره تجسس',
    viewedByRoles: ['referral_officer', 'dept_investigation'],
    status: 'active',
    preliminaryStatus: 'returned_to_citizen',
    stageLabel: 'برگشت پرونده به شهروند جهت تکمیل سوالات پیش از صدور معرفی‌نامه پزشکی قانونی',
    returnedQuestion:
      'لطفاً نام مرکز درمانی یا بیمارستانی که شب حادثه مراجعه کردید و ساعت دقیق معاینه اولیه را بنویسید تا معرفی‌نامه پزشکی قانونی صادر شود.',
    createdAt: '۱۴۰۵/۰۸/۲۴',
    createdAtTimestamp: 1763125000000,
    source: 'app',
    note: 'پرونده با درخواست معرفی‌نامه پزشکی قانونی ثبت شده و منتظر پاسخ تکمیلی شهروند است.',
    attendanceRecords: [
      {
        id: 'att-init-call-venak',
        caseId: 'sample-active-returned',
        trackingCode: 'SPA-14511901-14050824',
        stationName: 'کلانتری ونک',
        eventType: 'officer_phone_call',
        reasonCategory: 'تماس تلفنی مأمور جهت پیگیری مدارک درمانی و پزشکی قانونی',
        reasonDetail: 'تماس تلفنی با شاکی ثبت شد (بدون ثبت دعوت مراجعه حضوری توسط مأمور).',
        recordedByRole: 'dept_investigation',
        recordedByName: 'سروان ابوالفضل قاسمی (دایره تجسس)',
        recordedByUnit: 'دایره تجسس کلانتری ونک',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۱۰:۱۵',
        timestamp: 1763205000000,
      },
    ],
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    certificates: [
      {
        id: 'CERT-FORENSIC',
        title: 'گواهی و معرفی‌نامه سازمان پزشکی قانونی',
        reason: 'برای معاینه آثار آسیب بدنی و ثبت طول درمان رسمی.',
        statusLabel: 'در انتظار پاسخ شما و تایید نهایی کلانتری ونک',
        requested: true,
        issued: false,
        recipientAuthority: 'ریاست محترم سازمان پزشکی قانونی شهرستان',
        summaryLines: [
          { label: 'درخواست', value: 'صدور معرفی‌نامه الکترونیکی به پزشکی قانونی' },
          { label: 'اولویت', value: 'معاینه فوری (آثار کبودی تازه)' },
        ],
      },
    ],
    timeline: [
      {
        id: 'ev-s2-1',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۱۸:۱۰',
        title: 'ثبت اولیه پرونده ضرب و جرح در کلانتری مجازی (سپهر)',
        unit: 'کلانتری مجازی (سپهر)',
        actionStatus: 'preliminary',
        description: 'شکایت ضرب و جرح در محدوده ونک ثبت و به کلانتری ونک ارسال شد.',
      },
      {
        id: 'ev-s2-2',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۱۸:۴۰',
        title: 'بررسی اولیه پرونده در دبیرخانه کلانتری',
        unit: 'کلانتری ونک',
        actionStatus: 'approved',
        description: 'گزارش اولیه در دبیرخانه کلانتری ونک بررسی شد.',
      },
      {
        id: 'ev-s2-3',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۱۰:۰۵',
        title: 'برگشت پرونده برای سوالات بیشتر به شهروند',
        unit: 'کلانتری ونک',
        actionStatus: 'returned_question',
        description: 'افسر پرونده جهت صدور معرفی‌نامه پزشکی قانونی نیاز به تکمیل اطلاعات درمانی شما دارد.',
        questionFromStation:
          'لطفاً نام مرکز درمانی یا بیمارستانی که شب حادثه مراجعه کردید و ساعت دقیق معاینه اولیه را بنویسید.',
      },
    ],
    filledDetails: [
      {
        section: 'زمان و مکان وقوع',
        items: [
          { label: 'کلانتری رسیدگی‌کننده', value: 'کلانتری ونک' },
          { label: 'محل وقوع', value: 'خیابان و کوچه' },
        ],
      },
    ],
  },
  {
    id: 'sample-active-judicial-ref',
    trackingCode: 'SFR-11851701-14050823',
    caseTypeCode: 'SV-17',
    title: 'تحقیق بازگشت به زندگی مشترک (مرجوعه دادگاه)',
    station: 'کلانتری ۱۱۸ ستارخان',
    currentUnit: 'دایره اجتماعی کلانتری ۱۱۸ ستارخان',
    targetReferralUnit: 'شعبه ۲۶۴ دادگاه خانواده تهران',
    assignedDepartmentId: 'social',
    assignedDepartmentLabel: 'دایره اجتماعی',
    referredByName: 'افسر ارجاع کلانتری',
    referredAt: '۱۴۰۵/۰۸/۲۳ · ۱۰:۴۰',
    referralNote: 'پرونده مرجوعه دادگاه خانواده جهت صلح و سازش و تحقیق اجتماعی به دایره اجتماعی ارجاع شد.',
    viewedByRoles: ['referral_officer'],
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'ارجاع به دایره اجتماعی انجام شد · در دست بررسی و صلح و سازش',
    createdAt: '۱۴۰۵/۰۸/۲۳',
    createdAtTimestamp: 1763060000000,
    source: 'manual',
    note: 'نامه مرجوعه قضایی از دادگاه خانواده در کلانتری ثبت و به دایره اجتماعی ارجاع گردید.',
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    timeline: [
      {
        id: 'ev-jr-1',
        date: '۱۴۰۵/۰۸/۲۳',
        time: '۱۰:۳۰',
        title: 'ثبت مرجوعه قضایی در کلانتری ۱۱۸ ستارخان',
        unit: 'کلانتری ۱۱۸ ستارخان',
        actionStatus: 'approved',
        description: 'نامه مرجوعه شعبه ۲۶۴ دادگاه خانواده در دبیرخانه کلانتری ثبت شد.',
      },
      {
        id: 'ev-jr-2',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۰۹:۱۵',
        title: 'ارجاع به افسر تحقیق محلی جهت اعاده به دادگاه',
        unit: 'دایره تحقیقات محلی کلانتری ۱۱۸ ستارخان',
        actionStatus: 'judicial_referral',
        description: 'بررسی محلی در جریان است و گزارش پس از تکمیل به مرجع قضایی ارسال خواهد شد.',
      },
    ],
  },
  {
    id: 'sample-active-1',
    trackingCode: 'STA-10710301-14050823',
    caseTypeCode: 'CR-03',
    relatedCaseCodes: ['CR-28'],
    relatedCaseTitles: ['خسارت و تخریب اموال'],
    title: 'لوازم و داخل خودرو (ضبط و باتری)',
    station: 'کلانتری ۱۰۷ فلسطین',
    currentUnit: 'دایره تجسس کلانتری',
    targetReferralUnit: 'ریاست محترم پلیس آگاهی و شرکت بیمه ایران',
    assignedDepartmentId: 'investigation',
    assignedDepartmentLabel: 'دایره تجسس',
    referredByName: 'افسر ارجاع کلانتری',
    referredAt: '۱۴۰۵/۰۸/۲۳ · ۰۹:۴۵',
    viewedByRoles: ['referral_officer', 'dept_investigation'],
    status: 'active',
    preliminaryStatus: 'approved',
    judicialConfirmed: true,
    judicialConfirmedAt: '۱۴۰۵/۰۸/۲۴',
    judicialConfirmedBy: 'شعبه بازپرسی دادسرا / عودت و اقدام',
    stageLabel: 'تایید مرجوعه قضایی و عودت و اقدام · صدور گواهی بیمه',
    createdAt: '۱۴۰۵/۰۸/۲۳',
    createdAtTimestamp: 1763020000000,
    source: 'app',
    note: 'پلاک خودرو ثبت و از راهور و بیمه مرکزی استعلام شد. هم‌زمان خسارت شکستن شیشه هم در پرونده لحاظ شده است.',
    attendanceRecords: [
      {
        id: 'att-init-visit-107',
        caseId: 'sample-active-1',
        trackingCode: 'STA-10710301-14050823',
        stationName: 'کلانتری ۱۰۷ فلسطین',
        eventType: 'officer_in_person_request',
        reasonCategory: 'اخذ امضا و تکمیل برگ اظهارات رسمی',
        reasonDetail: 'دعوت حضوری جهت امضای برگ اظهارات و تطبیق مدارک خودرو برای گواهی ۱۵ روزه بیمه ایران.',
        recordedByRole: 'dept_investigation',
        recordedByName: 'رئیس دایره تجسس کلانتری ۱۰۷ فلسطین',
        recordedByUnit: 'دایره تجسس کلانتری ۱۰۷ فلسطین',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۱۰:۳۰',
        timestamp: 1763110000000,
      },
    ],
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    vehicleSmartInfo: {
      plateText: '۸۴ م ۱۶۳ | ایران ۴۰',
      vehicleCategory: 'car',
      brandModel: 'پژو ۲۰۶ تیپ ۵ سواری',
      color: 'سفید',
      year: '۱۴۰۰',
      vin: 'IRNA92P206008412',
      engineNo: 'TU5-4419082',
      ownerName: 'محمدرضا یزدان پناه نامقی',
      ownerMatch: true,
      fromRegisteredList: true,
      insurance: {
        hasInsurance: true,
        companyName: 'بیمه ایران',
        policyNumber: '۱۴۰۵/۰۲/۹۹۱/۴۸۱۲۰۹',
        expiryDate: '۱۴۰۶/۰۴/۱۲',
        coverageType: 'بیمه‌نامه شخص ثالث + بیمه بدنه',
        alertMessage: 'بیمه‌نامه معتبر از سامانه بیمه مرکزی دریافت شد (بیمه ایران).',
      },
    },
    certificates: [
      {
        id: 'CERT-INSURANCE',
        title: 'گواهی رسمی سرقت قطعات جهت شرکت بیمه (اعتبار ۱۵ روزه)',
        reason: 'جهت ارائه به شعبه پرداخت خسارت بیمه بدنه و سرقت قطعات خودرو.',
        statusLabel: 'صادر و تایید شد توسط کلانتری',
        requested: true,
        issued: true,
        issuedAt: '۱۴۰۵/۰۸/۲۵',
        certificateCode: 'CRT-۱۴۰۵-۶۸۰۲۴',
        recipientAuthority: 'مدیریت محترم خسارت بیمه ایران',
        summaryLines: [
          { label: 'پلاک خودرو', value: '۸۴ م ۱۶۳ | ایران ۴۰' },
          { label: 'شرکت بیمه', value: 'بیمه ایران (شماره ۱۴۰۵/۰۲/۹۹۱/۴۸۱۲۰۹)' },
          { label: 'اقلام سرقت‌شده', value: 'ضبط و سیستم صوتی، باتری' },
        ],
      },
    ],
    timeline: [
      {
        id: 'ev-s1-1',
        date: '۱۴۰۵/۰۸/۲۳',
        time: '۰۹:۱۰',
        title: 'ثبت اولیه پرونده در کلانتری مجازی (سپهر)',
        unit: 'کلانتری مجازی (سپهر)',
        actionStatus: 'preliminary',
        description: 'مشخصات سرقت و استعلام پلاک ۸۴ م ۱۶۳ | ایران ۴۰ از راهور و بیمه ایران ثبت شد.',
      },
      {
        id: 'ev-s1-2',
        date: '۱۴۰۵/۰۸/۲۳',
        time: '۰۹:۴۵',
        title: 'تایید اولیه کلانتری و ارجاع به دایره تجسس',
        unit: 'کلانتری ۱۰۷ فلسطین',
        actionStatus: 'approved',
        description: 'پرونده توسط افسر ارجاع کلانتری بررسی و به دایره تجسس ارجاع شد.',
      },
      {
        id: 'ev-s1-3',
        date: '۱۴۰۵/۰۸/۲۴',
        time: '۱۱:۲۰',
        title: 'انتقال پرونده به پلیس تخصصی آگاهی',
        unit: 'پلیس تخصصی آگاهی (شعبه سرقت لوازم خودرو)',
        actionStatus: 'transferred',
        description: 'به دلیل کشف باند مشابه سرقت لوازم، پرونده از کلانتری ۱۰۷ به پلیس آگاهی انتقال یافت.',
      },
      {
        id: 'ev-s1-4',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۰۸:۵۰',
        title: 'پذیرش پرونده در یگان مقصد و صدور گواهی بیمه',
        unit: 'پلیس تخصصی آگاهی (شعبه سرقت لوازم خودرو)',
        actionStatus: 'certificate_issued',
        description: 'پرونده در پلیس آگاهی پذیرفته شد و گواهی ۱۵ روزه بیمه زیر پرونده فعال گردید.',
      },
    ],
    filledDetails: [
      {
        section: 'زمان و مکان وقوع',
        items: [
          { label: 'کلانتری رسیدگی‌کننده', value: 'کلانتری ۱۰۷ فلسطین' },
          { label: 'محل وقوع', value: 'خیابان و کوچه' },
        ],
      },
      {
        section: 'مشخصات لوازم و داخل خودرو',
        items: [
          { label: 'پلاک خودرو', value: 'پلاک خودرو: ۸۴ م ۱۶۳ | ایران ۴۰' },
          { label: 'اقلام سرقت‌شده', value: 'ضبط و سیستم صوتی، باتری' },
        ],
      },
    ],
  },
  {
    id: 'sample-closed-1',
    trackingCode: 'SLP-11850101-14050715',
    caseTypeCode: 'SV-01',
    title: 'گم شدن یک پلاک خودرو',
    station: 'کلانتری ۱۱۸ ستارخان',
    currentUnit: 'دایره اداری و پشتیبانی کلانتری',
    targetReferralUnit: 'مرکز تعویض پلاک راهور',
    assignedDepartmentId: 'admin_support',
    assignedDepartmentLabel: 'دایره اداری و پشتیبانی',
    viewedByRoles: ['referral_officer', 'dept_admin_support'],
    status: 'closed',
    preliminaryStatus: 'approved',
    stageLabel: 'مختومه · گواهی مفقودی پلاک صادر شد',
    createdAt: '۱۴۰۵/۰۷/۱۵',
    createdAtTimestamp: 1760500000000,
    source: 'manual',
    note: 'کد پرونده حضوری کلانتری ثبت و گواهی تعویض پلاک در دایره اداری و پشتیبانی صادر شد.',
    certificates: [
      {
        id: 'CERT-LOST-DOC',
        title: 'گواهی ثبت مفقودی تک‌پلاک خودرو',
        reason: 'جهت ارائه به مرکز تعویض پلاک و دفاتر پلیس+۱۰.',
        statusLabel: 'صادر و تایید شد توسط کلانتری',
        requested: true,
        issued: true,
        issuedAt: '۱۴۰۵/۰۷/۱۶',
        certificateCode: 'CRT-۱۴۰۵-۱۰۴۸۱',
        recipientAuthority: 'مرکز تعویض پلاک راهور و دفاتر پلیس+۱۰',
        summaryLines: [
          { label: 'پلاک خودرو', value: '۸۴ م ۱۶۳ | ایران ۴۰' },
          { label: 'وضعیت', value: 'مفقودی پلاک جلو ثبت و تایید شد' },
        ],
      },
    ],
    timeline: [
      {
        id: 'ev-c1-1',
        date: '۱۴۰۵/۰۷/۱۵',
        time: '۱۰:۰۰',
        title: 'ثبت پرونده مفقودی پلاک در کلانتری',
        unit: 'کلانتری ۱۱۸ ستارخان',
        actionStatus: 'approved',
        description: 'کد پرونده حضوری ثبت و احراز مالکیت پلاک انجام شد.',
      },
      {
        id: 'ev-c1-2',
        date: '۱۴۰۵/۰۷/۱۶',
        time: '۱۲:۱۵',
        title: 'صدور گواهی و مختومه شدن پرونده',
        unit: 'کلانتری ۱۱۸ ستارخان',
        actionStatus: 'closed',
        description: 'گواهی رسمی مفقودی تک‌پلاک جهت ارائه به مرکز تعویض پلاک صادر شد.',
      },
    ],
    filledDetails: [
      {
        section: 'اطلاعات پرونده',
        items: [
          { label: 'شماره کلاسه', value: 'SLP-11850101-14050715' },
          { label: 'نتیجه', value: 'صدور گواهی مفقودی تک‌پلاک' },
        ],
      },
    ],
  },
  {
    id: 'sample-active-intel',
    trackingCode: 'SCH-12612601-14050825',
    caseTypeCode: 'CR-26',
    title: 'تهدید و مزاحمت در فضای مجازی',
    station: 'کلانتری ۱۲۶ تهرانپارس',
    currentUnit: 'معاونت اطلاعات کلانتری ۱۲۶ تهرانپارس',
    targetReferralUnit: 'معاونت اطلاعات کلانتری',
    assignedDepartmentId: 'intelligence',
    assignedDepartmentLabel: 'معاونت اطلاعات',
    referredByName: 'ستوان‌یکم علیرضا محمدی (افسر ارجاع کلانتری)',
    referredAt: '۱۴۰۵/۰۸/۲۵ · ۱۰:۱۵',
    referralNote: 'به دلیل ارتباط موضوع با خطوط مخابراتی و فضای مجازی به معاونت اطلاعات ارجاع شد.',
    viewedByRoles: ['referral_officer'],
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'ارجاع به معاونت اطلاعات انجام شد · در صف بررسی معاون اطلاعات',
    createdAt: '۱۴۰۵/۰۸/۲۵',
    createdAtTimestamp: 1763213000000,
    source: 'app',
    note: 'گزارش ارسال پیام‌های تهدیدآمیز از شناسه ناشناس ثبت و توسط افسر ارجاع به معاونت اطلاعات فرستاده شد.',
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    filledDetails: [
      {
        section: 'اطلاعات اولیه مزاحمت',
        items: [
          { label: 'بستر وقوع', value: 'پیام‌رسان و خط ناشناس' },
          { label: 'مستندات پیوست', value: 'تصویر پیام‌ها و شناسه خط ارسال‌کننده' },
        ],
      },
    ],
  },
  {
    id: 'sample-active-theft-lock',
    trackingCode: 'STC-10710101-14050825',
    caseTypeCode: 'CR-01',
    title: 'سرقت خودرو',
    station: 'کلانتری ۱۰۷ فلسطین',
    currentUnit: 'دایره تجسس کلانتری ۱۰۷ فلسطین',
    targetReferralUnit: 'پلیس تخصصی آگاهی و سامانه استعلام کشف خودرو',
    assignedDepartmentId: 'investigation',
    assignedDepartmentLabel: 'دایره تجسس',
    referredByName: 'افسر ارجاع کلانتری',
    referredAt: '۱۴۰۵/۰۸/۲۵ · ۰۹:۰۰',
    referralNote: 'پرونده سرقت خودرو جهت انجام تحقیقات اولیه و پیگیری دستور قضایی به دایره تجسس ارجاع شد.',
    viewedByRoles: ['referral_officer', 'dept_investigation'],
    status: 'active',
    preliminaryStatus: 'approved',
    judicialConfirmed: false,
    stageLabel: 'در حال بررسی و انجام تحقیقات اولیه در دایره تجسس',
    createdAt: '۱۴۰۵/۰۸/۲۵',
    createdAtTimestamp: 1763216500000,
    source: 'app',
    note: 'سرقت سواری پژو پارس از پارکینگ محدوده فلسطین ثبت و استعلام سنهاب وضعیت بیمه‌نامه منقضی را گزارش کرد.',
    submitter: {
      fullName: 'محمدرضا یزدان پناه نامقی',
      mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      fatherName: 'حسین',
    },
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    vehicleSmartInfo: {
      plateText: '۲۲ د ۷۱۴ | ایران ۱۱',
      vehicleCategory: 'car',
      brandModel: 'پژو پارس سال',
      color: 'خاکستری',
      year: '۱۳۹۹',
      vin: 'IRNA405PARS99214',
      engineNo: 'XU7-8821490',
      ownerName: 'محمدرضا یزدان پناه نامقی',
      ownerMatch: true,
      fromRegisteredList: false,
      insurance: {
        hasInsurance: false,
        companyName: 'بیمه آسیا (منقضی‌شده)',
        policyNumber: '۱۴۰۴/۰۵/۴۱۲/۸۸۱۹۰۲',
        expiryDate: '۱۴۰۵/۰۶/۲۰',
        previousExpiryDate: '۱۴۰۵/۰۶/۲۰',
        coverageType: 'بیمه‌نامه قبلی منقضی‌شده',
        alertMessage: 'هشدار سامانه سنهاب: بیمه‌نامه خودرو منقضی شده و تاریخ بیمه‌نامه قبلی ثبت گردید.',
      },
    },
    certificates: [],
    timeline: [
      {
        id: 'ev-tl-1',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۰۸:۴۰',
        title: 'ثبت اولیه سرقت خودرو در سامانه سپهر',
        unit: 'کلانتری مجازی (سپهر)',
        actionStatus: 'preliminary',
        description: 'مشخصات سرقت و تاریخ انقضای بیمه‌نامه قبلی (۱۴۰۵/۰۶/۲۰) در سامانه سپهر ثبت شد.',
      },
      {
        id: 'ev-tl-2',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۰۸:۵۵',
        title: 'تایید اولیه افسر ارجاع کلانتری',
        unit: 'کلانتری ۱۰۷ فلسطین',
        actionStatus: 'approved',
        description: 'پرونده توسط افسر ارجاع بررسی و تایید اولیه انجام شد.',
      },
      {
        id: 'ev-tl-3',
        date: '۱۴۰۵/۰۸/۲۵',
        time: '۰۹:۰۰',
        title: 'ارجاع به دایره تجسس کلانتری',
        unit: 'دایره تجسس کلانتری ۱۰۷ فلسطین',
        actionStatus: 'transferred',
        description: 'جهت تحقیقات اولیه و اخذ دستور مرجع قضایی به دایره تجسس منتقل گردید.',
      },
    ],
    filledDetails: [
      {
        section: 'مشخصات خودرو و سرقت',
        items: [
          { label: 'پلاک خودرو', value: '۲۲ د ۷۱۴ | ایران ۱۱' },
          { label: 'تاریخ انقضای بیمه‌نامه قبلی', value: '۱۴۰۵/۰۶/۲۰' },
          { label: 'کلانتری رسیدگی‌کننده', value: 'کلانتری ۱۰۷ فلسطین' },
        ],
      },
    ],
  },
];

const INITIAL_NOTIFICATIONS: SepehrNotification[] = [
  {
    id: 'notif-init-1',
    caseId: 'sample-active-returned',
    trackingCode: 'SPA-14511901-14050824',
    caseTitle: 'درگیری و آسیب بدنی (ضرب و جرح)',
    title: 'برگشت پرونده جهت پاسخ به سوال تکمیلی',
    message:
      'کلانتری ونک برای صدور معرفی‌نامه پزشکی قانونی، نام مرکز درمانی مراجعه‌شده را از شما استعلام کرده است.',
    createdAt: '۱۴۰۵/۰۸/۲۵ · ۱۰:۰۵',
    read: false,
    kind: 'question',
  },
  {
    id: 'notif-init-2',
    caseId: 'sample-active-1',
    trackingCode: 'STA-10710301-14050823',
    caseTitle: 'لوازم و داخل خودرو (ضبط و باتری)',
    title: 'پذیرش پرونده در پلیس آگاهی و صدور گواهی بیمه',
    message:
      'پرونده از کلانتری ۱۰۷ فلسطین به پلیس آگاهی منتقل و گواهی ۱۵ روزه بیمه ایران زیر پرونده فعال شد.',
    createdAt: '۱۴۰۵/۰۸/۲۵ · ۰۸:۵۰',
    read: false,
    kind: 'transferred',
  },
  {
    id: 'notif-init-3',
    caseId: 'sample-active-pending',
    trackingCode: 'SPH-12612401-14050825',
    caseTitle: 'مزاحمت تلفنی یا پیامکی',
    title: 'پرونده در انتظار تایید کلانتری است',
    message:
      'ثبت اولیه شما در کلانتری مجازی (سپهر) انجام شد؛ پس از تایید کلانتری ۱۲۶ تهرانپارس، ثبت نهایی و صدور گواهی انجام می‌شود.',
    createdAt: '۱۴۰۵/۰۸/۲۵ · ۱۱:۳۰',
    read: true,
    kind: 'preliminary',
  },
];

function getNowPersianTime(): string {
  return getSystemTimePersian();
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [wizardCase, setWizardCase] = useState<SepehrCaseDef | null>(null);
  const [wizardForOther, setWizardForOther] = useState<boolean>(false);
  const [wizardResumeDraft, setWizardResumeDraft] = useState<boolean>(false);
  const [hubDefaultTab, setHubDefaultTab] = useState<SepehrSection>('home');
  const [officerSession, setOfficerSession] = useState<OfficerSession>(DEFAULT_CITIZEN_SESSION);
  const [activeSectionForAssistant, setActiveSectionForAssistant] = useState<SepehrSection>('home');
  const [wizardStepForAssistant, setWizardStepForAssistant] = useState<number>(1);
  const [officerSelectedCase, setOfficerSelectedCase] = useState<SepehrTrackedCase | null>(null);
  const [uiMode, setUiMode] = useState<SepehrUiMode>(() => {
    try {
      const saved = localStorage.getItem(UI_MODE_STORAGE_KEY);
      if (saved === 'simple' || saved === 'classic') return saved;
    } catch {
      // ignore storage read error
    }
    return 'classic';
  });

  useEffect(() => {
    try {
      localStorage.setItem(UI_MODE_STORAGE_KEY, uiMode);
    } catch {
      // ignore storage write error
    }
  }, [uiMode]);

  const handleToggleUiMode = () => {
    setUiMode((prev) => (prev === 'classic' ? 'simple' : 'classic'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [adminSettings, setAdminSettings] = useState<StationAdminSettings>(() => {
    try {
      const saved = localStorage.getItem(ADMIN_SETTINGS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StationAdminSettings>;
        return {
          ...DEFAULT_ADMIN_SETTINGS,
          ...parsed,
          caseClassLabels: {
            ...DEFAULT_ADMIN_SETTINGS.caseClassLabels,
            ...(parsed.caseClassLabels || {}),
          },
          newsSectionTitles: {
            ...DEFAULT_ADMIN_SETTINGS.newsSectionTitles,
            ...(parsed.newsSectionTitles || {}),
          },
        };
      }
    } catch {
      // ignore storage read error
    }
    return DEFAULT_ADMIN_SETTINGS;
  });

  const [stationNews, setStationNews] = useState<StationNewsItem[]>(() => {
    try {
      const saved = localStorage.getItem(STATION_NEWS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_STATION_NEWS;
  });

  const adminSettingsMountedRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_SETTINGS_STORAGE_KEY, JSON.stringify(adminSettings));
    } catch {
      // ignore storage write error
    }
    if (adminSettingsMountedRef.current) {
      void saveStationSettingsApi(adminSettings);
    } else {
      adminSettingsMountedRef.current = true;
    }
  }, [adminSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STATION_NEWS_STORAGE_KEY, JSON.stringify(stationNews));
    } catch {
      // ignore storage write error
    }
  }, [stationNews]);

  // [API_INTEGRATION_POINT: SEPEHR_CASES_LIST]
  // در نسخه عملیاتی به جای localStorage و داده نمونه، فهرست پرونده‌ها از سرور دریافت شود:
  // await fetchSepehrCasesApi() -> GET /api/v1/sepehr/cases (مرجع: src/services/apiIntegrations.ts)
  const [cases, setCases] = useState<SepehrTrackedCase[]>(() => {
    const sanitizeLegacy = (list: SepehrTrackedCase[]): SepehrTrackedCase[] =>
      list.map((c) => {
        const nextTrackingCode = upgradeLegacyDossierCode({
          trackingCode: c.trackingCode,
          caseTypeCode: c.caseTypeCode,
          title: c.title,
          station: c.station,
          is110Report: c.is110Report,
          source: c.source,
          createdAt: c.createdAt,
        });
        const upgraded =
          nextTrackingCode !== c.trackingCode
            ? { ...c, trackingCode: nextTrackingCode }
            : c;

        const seedSample = INITIAL_SAMPLE_CASES.find((s) => s.id === upgraded.id);
        const withAttendance =
          seedSample &&
          (!upgraded.attendanceRecords || upgraded.attendanceRecords.length === 0) &&
          !upgraded.citizenAttendanceSurveyStatus &&
          seedSample.attendanceRecords
            ? { ...upgraded, attendanceRecords: seedSample.attendanceRecords }
            : upgraded;

        if (
          withAttendance.preliminaryStatus !== 'pending_station' &&
          !withAttendance.assignedDepartmentId
        ) {
          const deptId = inferDefaultDepartmentForCase(withAttendance);
          const dept = getDepartmentDef(deptId);
          return {
            ...withAttendance,
            assignedDepartmentId: deptId,
            assignedDepartmentLabel: dept?.title,
          };
        }
        return withAttendance;
      });

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return sanitizeLegacy(parsed);
      }
      const prevRaw = localStorage.getItem(PREV_STORAGE_KEY);
      if (prevRaw) {
        const prevParsed = JSON.parse(prevRaw);
        if (Array.isArray(prevParsed)) {
          const userCreated = prevParsed.filter(
            (c: SepehrTrackedCase) =>
              typeof c?.id === 'string' && (c.id.startsWith('app-') || c.id.startsWith('manual-'))
          );
          if (userCreated.length > 0) {
            return [...sanitizeLegacy(userCreated), ...INITIAL_SAMPLE_CASES];
          }
        }
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_SAMPLE_CASES;
  });

  const [notifications, setNotifications] = useState<SepehrNotification[]>(() => {
    try {
      const saved = localStorage.getItem(NOTIF_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((n: SepehrNotification) => {
            const matchedCase = cases.find((c) => c.id === n.caseId);
            if (matchedCase && matchedCase.trackingCode !== n.trackingCode) {
              return { ...n, trackingCode: matchedCase.trackingCode };
            }
            return n;
          });
        }
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_NOTIFICATIONS;
  });

  const casesSyncMountedRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      try {
        const compacted = cases.map((c) => ({
          ...c,
          beneficiary: c.beneficiary
            ? { ...c.beneficiary, faceVideoDataUrl: undefined }
            : undefined,
        }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(compacted));
      } catch {
        // ignore storage write error if browser storage is unavailable
      }
    }

    if (casesSyncMountedRef.current) {
      const timer = window.setTimeout(() => {
        void syncCasesBulkApi(cases);
      }, 450);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [cases]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // ignore storage write error
    }
  }, [notifications]);

  // همگام‌سازی اولیه پرونده‌ها، اخبار و تنظیمات کلانتری با سرور بک‌اند (/api/v1)
  useEffect(() => {
    casesSyncMountedRef.current = true;
    void syncCasesBulkApi(cases);
    void (async () => {
      const [serverSettings, serverNews] = await Promise.all([
        fetchStationSettingsApi(),
        fetchStationNewsApi(),
      ]);
      if (serverSettings) {
        adminSettingsMountedRef.current = false;
        setAdminSettings(serverSettings);
      } else {
        void saveStationSettingsApi(adminSettings);
      }
      if (serverNews && serverNews.length > 0) {
        setStationNews((prev) => {
          const map = new Map<string, StationNewsItem>();
          for (const n of prev) map.set(n.id, n);
          for (const n of serverNews) map.set(n.id, n);
          return Array.from(map.values());
        });
      } else {
        for (const item of stationNews) {
          void saveStationNewsApi(item);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pushNotification = (notif: Omit<SepehrNotification, 'id' | 'createdAt' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...notif,
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: `${getSystemDatePersian()} · ${getNowPersianTime()}`,
        read: false,
      },
      ...prev,
    ]);
  };

  // [API_INTEGRATION_POINT: SEPEHR_CASE_CREATE]
  // ثبت پرونده جدید یا افزودن دستی پرونده در بک‌اند: POST /api/v1/sepehr/cases
  const handleAddCase = (newCase: SepehrTrackedCase) => {
    const stamped: SepehrTrackedCase = {
      ...newCase,
      createdAtTimestamp: newCase.createdAtTimestamp || Date.now(),
    };
    setCases((prev) => [stamped, ...prev]);
    void syncCaseToServerApi(stamped);
    pushNotification({
      caseId: stamped.id,
      trackingCode: stamped.trackingCode,
      caseTitle: stamped.title,
      title:
        stamped.preliminaryStatus === 'pending_station'
          ? 'ثبت اولیه در کلانتری مجازی (سپهر) انجام شد'
          : 'پرونده کلانتری به فهرست پرونده‌های من اضافه شد',
      message:
        stamped.preliminaryStatus === 'pending_station'
          ? `پرونده در ${stamped.station} در انتظار تایید کلانتری جهت ثبت نهایی و صدور گواهی‌های درخواستی است.`
          : `پرونده با کد ${stamped.trackingCode} در ${stamped.station} ثبت شد.`,
      kind: stamped.preliminaryStatus === 'pending_station' ? 'preliminary' : 'approved',
    });
  };

  const handleApprovePreliminary = (id: string, officerNote?: string) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;
    let issuedCertCount = 0;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        const nextUnit = item.targetReferralUnit || item.station;

        const updatedCerts = (item.certificates || []).map((cert, idx) => {
          if (cert.requested === false) return cert;
          issuedCertCount += 1;
          const seq = Math.floor(10000 + Math.random() * 89999) + idx;
          return {
            ...cert,
            issued: true,
            issuedAt: todayPersian,
            certificateCode: cert.certificateCode || `CRT-۱۴۰۵-${toPersianDigits(seq)}`,
            statusLabel: 'صادر و تایید شد توسط کلانتری',
          };
        });

        const cleanNote = officerNote?.trim();
        const newEvents: CaseTimelineEvent[] = [
          {
            id: `ev-appr-${Date.now()}`,
            date: todayPersian,
            time: nowTime,
            title: 'تایید کلانتری و ثبت نهایی پرونده',
            unit: officerSession.isAuthorizedOfficer ? officerSession.assignedUnit : item.station,
            actionStatus: 'approved',
            description: cleanNote
              ? `پرونده توسط ${officerSession.isAuthorizedOfficer ? `${officerSession.rankTitle} ${officerSession.fullName}` : `افسر ارجاع ${item.station}`} تایید و ثبت نهایی شد (دستور: ${cleanNote}).`
              : `پرونده توسط افسر ارجاع ${item.station} تایید و ثبت نهایی شد و به ${nextUnit} ارجاع گردید.`,
          },
        ];

        if (issuedCertCount > 0) {
          newEvents.push({
            id: `ev-cert-${Date.now() + 1}`,
            date: todayPersian,
            time: nowTime,
            title: `صدور ${toPersianDigits(issuedCertCount)} گواهی رسمی درخواستی`,
            unit: item.station,
            actionStatus: 'certificate_issued',
            description:
              'گواهی(های) درخواستی شما با تایید کلانتری صادر شد و هم‌اکنون زیر پرونده در بخش «پرونده‌های من» قابل مشاهده و دانلود است.',
          });
        }

        const extraNotes: OfficerNoteRecord[] = cleanNote
          ? [
              {
                id: `note-appr-${Date.now()}`,
                author: `${officerSession.rankTitle} ${officerSession.fullName}`,
                unit: officerSession.assignedUnit,
                date: todayPersian,
                time: nowTime,
                text: cleanNote,
                kind: 'note',
              },
              ...(item.officerNotes || []),
            ]
          : item.officerNotes || [];

        const nextDeptId = item.assignedDepartmentId || inferDefaultDepartmentForCase(item);
        const nextDeptDef = getDepartmentDef(nextDeptId);

        return {
          ...item,
          preliminaryStatus: 'approved',
          assignedDepartmentId: nextDeptId,
          assignedDepartmentLabel: item.assignedDepartmentLabel || nextDeptDef?.title,
          currentUnit: nextUnit,
          stageLabel:
            issuedCertCount > 0
              ? `تایید کلانتری انجام شد · ${toPersianDigits(issuedCertCount)} گواهی رسمی زیر پرونده صادر شد`
              : `تایید کلانتری انجام شد · ثبت نهایی و ارجاع به ${nextUnit}`,
          certificates: updatedCerts,
          timeline: [...(item.timeline || []), ...newEvents],
          officerNotes: extraNotes,
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title:
          issuedCertCount > 0
            ? 'تایید کلانتری انجام و گواهی درخواستی صادر شد'
            : 'تایید اولیه کلانتری و ثبت نهایی انجام شد',
        message:
          issuedCertCount > 0
            ? `پرونده در ${targetCase.station} تایید شد و ${toPersianDigits(issuedCertCount)} گواهی درخواستی زیر پرونده شما فعال گردید.`
            : `پرونده در ${targetCase.station} تایید نهایی شد و نامه رسمی کلانتری آماده است.`,
        kind: 'approved',
      });
    }
  };

  const handleWithdrawCase = (id: string, reason: string) => {
    const nowTime = getNowPersianTime();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        const withdrawEv: CaseTimelineEvent = {
          id: `ev-wd-${Date.now()}`,
          date: getSystemDatePersian(),
          time: nowTime,
          title: 'انصراف شهروند از ادامه پرونده',
          unit: 'کلانتری مجازی (سپهر)',
          actionStatus: 'withdrawn',
          description: reason
            ? `شهروند با ذکر دلیل «${reason}» از ادامه پیگیری پرونده انصراف داد.`
            : 'شهروند درخواست انصراف قطعی از ادامه پرونده را ثبت کرد.',
        };
        return {
          ...item,
          status: 'withdrawn',
          preliminaryStatus: 'withdrawn',
          withdrawalReason: reason || 'انصراف ثبت‌شده توسط شهروند در کلانتری مجازی (سپهر)',
          stageLabel: 'انصراف از پرونده ثبت شد',
          timeline: [...(item.timeline || []), withdrawEv],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'انصراف از پرونده ثبت شد',
        message: 'پرونده به بخش «پرونده‌های انصرافی» در پرونده‌های من منتقل گردید.',
        kind: 'withdrawn',
      });
    }
  };

  const handleReplyToQuestion = (id: string, replyText: string) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        let issuedCount = 0;
        const updatedCerts = (item.certificates || []).map((cert, idx) => {
          if (cert.requested === false) return cert;
          issuedCount += 1;
          const seq = Math.floor(10000 + Math.random() * 89999) + idx;
          return {
            ...cert,
            issued: true,
            issuedAt: todayPersian,
            certificateCode: cert.certificateCode || `CRT-۱۴۰۵-${toPersianDigits(seq)}`,
            statusLabel: 'صادر و تایید شد توسط کلانتری',
          };
        });

        const replyEv: CaseTimelineEvent = {
          id: `ev-rep-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'پاسخ شهروند ارسال و تایید کلانتری تکمیل شد',
          unit: item.station,
          actionStatus: 'citizen_replied',
          description: `توضیح تکمیلی شهروند به ${item.station} ارسال شد و پرونده در جریان بررسی قرار گرفت.`,
          citizenReply: replyText,
        };

        const extraEvents: CaseTimelineEvent[] = [replyEv];
        if (issuedCount > 0) {
          extraEvents.push({
            id: `ev-rep-cert-${Date.now() + 1}`,
            date: todayPersian,
            time: nowTime,
            title: 'صدور گواهی / معرفی‌نامه پس از تکمیل پاسخ',
            unit: item.station,
            actionStatus: 'certificate_issued',
            description: 'معرفی‌نامه درخواستی شما صادر و زیر پرونده فعال گردید.',
          });
        }

        const hasAssignedDept = Boolean(item.assignedDepartmentId);
        const assignedDeptDef = getDepartmentDef(item.assignedDepartmentId);
        const nextViewedByRoles = (item.viewedByRoles || []).filter((roleKey) =>
          hasAssignedDept ? roleKey !== assignedDeptDef?.role : roleKey !== 'referral_officer'
        );

        return {
          ...item,
          preliminaryStatus: hasAssignedDept ? 'approved' : 'pending_station',
          returnedQuestion: undefined,
          viewedByRoles: nextViewedByRoles,
          currentUnit: `${item.station} (دریافت پاسخ شهروند)`,
          stageLabel:
            issuedCount > 0
              ? `پاسخ شما ثبت شد · گواهی درخواستی توسط ${item.station} صادر گردید`
              : `پاسخ شما به ${item.station} ارسال شد و در حال بررسی است`,
          certificates: updatedCerts,
          timeline: [...(item.timeline || []), ...extraEvents],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'پاسخ تکمیلی شما ارسال شد',
        message: `توضیحات شما برای ${targetCase.station} ثبت شد و پرونده به جریان رسیدگی بازگشت.`,
        kind: 'approved',
      });
    }
  };

  // [API_INTEGRATION_POINT: SEPEHR_CASE_SURVEY]
  // ذخیره نظرسنجی پایان پرونده، انصراف یا بازخورد در حین روند در سرور:
  // await submitCaseSurveyApi(caseId, survey, target) -> POST /api/v1/sepehr/cases/:id/survey
  const handleSubmitCaseSurvey = (
    caseId: string,
    survey: CaseSurveyResponse,
    target: 'final' | 'in_progress' = 'final'
  ) => {
    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        if (target === 'in_progress') {
          return { ...item, inProgressSurvey: survey };
        }
        return { ...item, survey };
      })
    );
  };

  // [API_INTEGRATION_POINT: SEPEHR_CERT_SURVEY]
  // ذخیره نظرسنجی رضایت از صدور گواهی در سرور:
  // POST /api/v1/sepehr/cases/:id/certificates/:certId/survey
  const handleSubmitCertificateSurvey = (
    caseId: string,
    certificateId: string,
    survey: CaseSurveyResponse
  ) => {
    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        return {
          ...item,
          certificates: (item.certificates || []).map((cert) =>
            cert.id === certificateId ? { ...cert, survey } : cert
          ),
        };
      })
    );
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // [API_INTEGRATION_POINT: OFFICER_RBAC_AUTH]
  // در نسخه عملیاتی، احراز هویت کد ملی سمت سرور انجام و سشن مأمور از /api/v1/auth/officer-profile خوانده می‌شود
  const handleLoginSubmit = (payload?: { nationalId: string; mobile: string }) => {
    const resolved = resolveSessionByNationalId(payload?.nationalId || '', payload?.mobile);
    setOfficerSession(resolved);
    if (resolved.isAuthorizedOfficer) {
      setScreen('officer');
    } else {
      setScreen('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOfficerPortal = () => {
    if (!officerSession.isAuthorizedOfficer) {
      setOfficerSession(buildQuickSwitchOfficerSession());
    }
    setScreen('officer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOfficerPreset = (presetId: string) => {
    setOfficerSession(buildQuickSwitchOfficerSession(presetId));
  };

  // [API_INTEGRATION_POINT: OFFICER_CASE_RETURN_QUESTION]
  const handleOfficerReturnQuestion = (id: string, questionText: string) => {
    const cleanQ = questionText.trim();
    if (!cleanQ) return;
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        const ev: CaseTimelineEvent = {
          id: `ev-off-q-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'اعلام نقص و برگشت پرونده جهت اخذ توضیح از شاکی',
          unit: officerSession.assignedUnit,
          actionStatus: 'returned_question',
          description: `${officerSession.rankTitle} ${officerSession.fullName} پرونده را جهت تکمیل اطلاعات به شاکی ارجاع داد.`,
          questionFromStation: cleanQ,
        };
        const noteRec: OfficerNoteRecord = {
          id: `note-q-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: `سوال ارسالی به شاکی: ${cleanQ}`,
          kind: 'note',
        };
        return {
          ...item,
          preliminaryStatus: 'returned_to_citizen',
          returnedQuestion: cleanQ,
          currentUnit: `${item.station} (منتظر پاسخ تکمیلی شهروند)`,
          stageLabel: 'برگشت پرونده به شهروند جهت تکمیل اطلاعات و پاسخ به سوال مأمور',
          timeline: [...(item.timeline || []), ev],
          officerNotes: [noteRec, ...(item.officerNotes || [])],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'استعلام و سوال تکمیلی مأمور کلانتری',
        message: `${targetCase.station}: ${cleanQ}`,
        kind: 'question',
      });
    }
  };

  // [API_INTEGRATION_POINT: OFFICER_CASE_REFER_TO_DEPT]
  const handleReferToDepartment = (
    id: string,
    deptId: StationDepartmentId,
    referralNote?: string
  ) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const dept = getDepartmentDef(deptId);
    if (!dept) return;

    let targetCase: SepehrTrackedCase | undefined;
    const cleanNote = referralNote?.trim();

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;

        const existingViewed = item.viewedByRoles || [];
        // Keep referral_officer as viewed, remove target department role so it arrives as "جدید"
        const nextViewed = Array.from(
          new Set(existingViewed.filter((r) => r !== dept.role).concat('referral_officer'))
        );

        const ev: CaseTimelineEvent = {
          id: `ev-ref-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: `ثبت اولیه و ارجاع به ${dept.headTitle}`,
          unit: officerSession.assignedUnit,
          actionStatus: 'transferred',
          description: cleanNote
            ? `پرونده پس از بررسی خلاصه توسط ${officerSession.fullName} به ${dept.title} ارجاع شد (${cleanNote}).`
            : `پرونده توسط افسر ارجاع کلانتری تایید اولیه شد و برای رسیدگی در کارتابل ${dept.headTitle} قرار گرفت.`,
        };

        const noteRec: OfficerNoteRecord[] = cleanNote
          ? [
              {
                id: `note-ref-${Date.now()}`,
                author: `${officerSession.rankTitle} ${officerSession.fullName}`,
                unit: officerSession.assignedUnit,
                date: todayPersian,
                time: nowTime,
                text: `ارجاع به ${dept.title}: ${cleanNote}`,
                kind: 'note',
              },
              ...(item.officerNotes || []),
            ]
          : item.officerNotes || [];

        return {
          ...item,
          preliminaryStatus: 'approved',
          assignedDepartmentId: dept.id,
          assignedDepartmentLabel: dept.title,
          assignedOfficerRole: dept.role,
          referredByName: `${officerSession.rankTitle} ${officerSession.fullName}`,
          referredAt: `${todayPersian} · ${nowTime}`,
          referralNote: cleanNote || item.referralNote,
          returnedToReferral: false,
          returnFromDeptReason: undefined,
          viewedByRoles: nextViewed,
          targetReferralUnit: dept.title,
          currentUnit: `${dept.title} (${item.station})`,
          stageLabel: `ثبت اولیه و ارجاع به ${dept.headTitle} انجام شد`,
          timeline: [...(item.timeline || []), ev],
          officerNotes: noteRec,
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: `تایید اولیه و ارجاع به ${dept.title}`,
        message: `پرونده شما پس از بررسی افسر ارجاع، برای اقدام تخصصی به ${dept.headTitle} در ${targetCase.station} ارجاع شد.`,
        kind: 'approved',
      });
    }
  };

  const handleMarkCaseViewed = (id: string, roleKey: string) => {
    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const current = item.viewedByRoles || [];
        if (current.includes(roleKey)) return item;
        return {
          ...item,
          viewedByRoles: [...current, roleKey],
        };
      })
    );
  };

  const handleReturnFromDepartmentToReferral = (id: string, reason: string) => {
    const cleanReason = reason.trim();
    if (!cleanReason) return;
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const ev: CaseTimelineEvent = {
          id: `ev-ret-ref-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'عودت پرونده به افسر ارجاع جهت اصلاح دایره',
          unit: officerSession.assignedUnit,
          actionStatus: 'returned_question',
          description: `${officerSession.rankTitle} پرونده را با توضیح «${cleanReason}» به افسر ارجاع برگرداند.`,
        };
        const noteRec: OfficerNoteRecord = {
          id: `note-ret-ref-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: `عودت به افسر ارجاع: ${cleanReason}`,
          kind: 'note',
        };
        return {
          ...item,
          returnedToReferral: true,
          returnFromDeptReason: cleanReason,
          stageLabel: `عودت از دایره به افسر ارجاع کلانتری`,
          timeline: [...(item.timeline || []), ev],
          officerNotes: [noteRec, ...(item.officerNotes || [])],
        };
      })
    );
  };

  // [API_INTEGRATION_POINT: OFFICER_CASE_ISSUE_CERTIFICATE]
  const handleOfficerIssueCertificates = (id: string) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;
    let newlyIssuedCount = 0;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        const existingCerts = item.certificates || [];
        let updatedCerts: CaseCertificateRecord[] = existingCerts.map((cert, idx) => {
          if (cert.issued) return cert;
          newlyIssuedCount += 1;
          const seq = Math.floor(10000 + Math.random() * 89999) + idx;
          return {
            ...cert,
            requested: true,
            issued: true,
            issuedAt: todayPersian,
            certificateCode: cert.certificateCode || `CRT-۱۴۰۵-${toPersianDigits(seq)}`,
            statusLabel: 'صادر و تایید شد توسط مأمور کلانتری',
          };
        });

        if (updatedCerts.length === 0) {
          newlyIssuedCount = 1;
          const seq = Math.floor(10000 + Math.random() * 89999);
          updatedCerts = [
            {
              id: `CERT-OFF-${Date.now()}`,
              title: `گواهی و معرفی‌نامه رسمی (${item.title})`,
              reason: 'صادره توسط مأمور بررسی‌کننده جهت ارائه به مرجع ذی‌صلاح یا استفاده قانونی شهروند.',
              statusLabel: 'صادر و تایید شد توسط مأمور کلانتری',
              requested: true,
              issued: true,
              issuedAt: todayPersian,
              certificateCode: `CRT-۱۴۰۵-${toPersianDigits(seq)}`,
              recipientAuthority: item.targetReferralUnit || 'مرجع ذی‌صلاح قانونی',
              summaryLines: [
                { label: 'کد پرونده', value: item.trackingCode },
                { label: 'واحد صادرکننده', value: officerSession.assignedUnit },
              ],
            },
          ];
        }

        const ev: CaseTimelineEvent = {
          id: `ev-off-cert-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: `صدور ${toPersianDigits(Math.max(1, newlyIssuedCount))} گواهی / معرفی‌نامه رسمی`,
          unit: officerSession.assignedUnit,
          actionStatus: 'certificate_issued',
          description: `گواهی رسمی پرونده توسط ${officerSession.rankTitle} ${officerSession.fullName} تایید و در پرونده شهروند صادر شد.`,
        };

        return {
          ...item,
          preliminaryStatus:
            item.preliminaryStatus === 'pending_station' ? 'approved' : item.preliminaryStatus,
          stageLabel: 'گواهی / معرفی‌نامه رسمی صادر شد و در کارتابل شهروند فعال است',
          certificates: updatedCerts,
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'صدور گواهی / معرفی‌نامه رسمی پرونده',
        message: `گواهی رسمی پرونده ${targetCase.trackingCode} توسط ${officerSession.assignedUnit} صادر و هم‌اکنون قابل دریافت است.`,
        kind: 'approved',
      });
    }
  };

  // [API_INTEGRATION_POINT: OFFICER_CASE_NOTE]
  const handleOfficerAddNote = (id: string, payload: OfficerNotePayload) => {
    const cleanText = payload.text.trim();
    if (!cleanText) return;
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const directiveNumber = payload.directiveNumber?.trim();

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const noteRec: OfficerNoteRecord = {
          id: `note-off-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: cleanText,
          kind: payload.kind,
          refCode: directiveNumber,
        };
        const ev: CaseTimelineEvent = {
          id: `ev-off-note-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title:
            payload.kind === 'judicial_order'
              ? `ثبت دستور / مکاتبه قضایی${directiveNumber ? ` (${directiveNumber})` : ''}`
              : 'ثبت گزارش اقدام و یادداشت مأمور',
          unit: officerSession.assignedUnit,
          actionStatus: payload.kind === 'judicial_order' ? 'judicial_referral' : 'accepted',
          description: cleanText,
        };
        return {
          ...item,
          judicialDirectiveNumber:
            payload.kind === 'judicial_order' && directiveNumber
              ? directiveNumber
              : item.judicialDirectiveNumber,
          officerNotes: [noteRec, ...(item.officerNotes || [])],
          timeline: [...(item.timeline || []), ev],
        };
      })
    );
  };

  // [API_INTEGRATION_POINT: OFFICER_CASE_CLOSE]
  const handleOfficerCloseCase = (id: string, closingSummary: string) => {
    const cleanSummary = closingSummary.trim();
    if (!cleanSummary) return;
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        const ev: CaseTimelineEvent = {
          id: `ev-off-close-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'اختتام پرونده در کارتابل مأمور',
          unit: officerSession.assignedUnit,
          actionStatus: 'closed',
          description: cleanSummary,
        };
        const noteRec: OfficerNoteRecord = {
          id: `note-close-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: `نتیجه اختتام: ${cleanSummary}`,
          kind: 'note',
        };
        return {
          ...item,
          status: 'closed',
          preliminaryStatus: 'approved',
          returnedToReferral: false,
          closingSummary: cleanSummary,
          currentUnit: `${item.station} (مختومه شده)`,
          stageLabel: `مختومه · ${cleanSummary}`,
          officerNotes: [noteRec, ...(item.officerNotes || [])],
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'اختتام پرونده کلانتری',
        message: `پرونده ${targetCase.trackingCode} با ثبت نتیجه «${cleanSummary}» مختومه گردید.`,
        kind: 'closed',
      });
    }
  };

  // [API_INTEGRATION_POINT: OFFICER_WORKFLOW_STAGE]
  const handleAdvanceWorkflowStage = (
    id: string,
    stage: 'investigation' | 'judicial_order' | 'return_and_action',
    options?: { directiveNumber?: string; note?: string }
  ) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const directiveNumber = options?.directiveNumber?.trim();
    const cleanNote = options?.note?.trim();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;

        const titleMap = {
          investigation: 'انجام تحقیقات اولیه و تکمیل مستندات',
          judicial_order: `استعلام و اخذ دستور از مرجع قضایی / دادسرا${
            directiveNumber ? ` (شماره ${directiveNumber})` : ''
          }`,
          return_and_action: `تایید مرجوعه قضایی و عودت و اقدام (اجرای دستور قضایی)${
            directiveNumber ? ` · شماره ${directiveNumber}` : ''
          }`,
        };

        const descMap = {
          investigation:
            cleanNote ||
            `تحقیقات اولیه، بررسی میدانی و مستندسازی پرونده توسط ${officerSession.assignedUnit} انجام شد.`,
          judicial_order:
            cleanNote ||
            `مکاتبه و اخذ دستور مرجع قضایی / دادسرا${
              directiveNumber ? ` با شماره ${directiveNumber}` : ''
            } ثبت گردید.`,
          return_and_action:
            cleanNote ||
            `پرونده پس از تایید مرجوعه قضایی در وضعیت «عودت و اقدام» قرار گرفت و دستور قضایی توسط ${officerSession.stationName} اجرا شد.`,
        };

        const stageLabelMap = {
          investigation: `تحقیقات اولیه در حال انجام توسط ${officerSession.assignedUnit}`,
          judicial_order: `دستور مرجع قضایی اخذ شد${
            directiveNumber ? ` (${directiveNumber})` : ''
          }`,
          return_and_action: 'تایید مرجوعه قضایی و عودت و اقدام (اجرای دستور قضایی)',
        };

        const ev: CaseTimelineEvent = {
          id: `ev-wf-${stage}-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: titleMap[stage],
          unit: officerSession.assignedUnit,
          actionStatus: stage,
          description: descMap[stage],
        };

        const noteRec: OfficerNoteRecord = {
          id: `note-wf-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: `${titleMap[stage]}${cleanNote ? ` — ${cleanNote}` : ''}`,
          kind: stage === 'investigation' ? 'note' : 'judicial_order',
          refCode: directiveNumber,
        };

        return {
          ...item,
          preliminaryStatus:
            item.preliminaryStatus === 'pending_station' ? 'approved' : item.preliminaryStatus,
          judicialDirectiveNumber: directiveNumber || item.judicialDirectiveNumber,
          judicialConfirmed: stage === 'return_and_action' ? true : item.judicialConfirmed,
          judicialConfirmedAt:
            stage === 'return_and_action' ? todayPersian : item.judicialConfirmedAt,
          judicialConfirmedBy:
            stage === 'return_and_action'
              ? `${officerSession.rankTitle} ${officerSession.fullName}`
              : item.judicialConfirmedBy,
          stageLabel: stageLabelMap[stage],
          officerNotes: [noteRec, ...(item.officerNotes || [])],
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase) {
      const notifTitle =
        stage === 'return_and_action'
          ? 'تایید مرجوعه قضایی و عودت و اقدام'
          : stage === 'judicial_order'
          ? 'اخذ دستور مرجع قضایی'
          : 'ثبت تحقیقات اولیه پرونده';

      const isTheftIns = isTheftInsuranceCase(
        targetCase.caseTypeCode,
        targetCase.relatedCaseCodes
      );
      const extraMsg =
        stage === 'return_and_action' && isTheftIns
          ? ' هم‌اکنون امکان ثبت درخواست گواهی بیمه سرقت در پرونده شما فعال شده است.'
          : '';

      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: notifTitle,
        message: `پرونده ${targetCase.trackingCode} به مرحله «${notifTitle}» رسید.${extraMsg}`,
        kind: stage === 'return_and_action' ? 'approved' : 'transferred',
      });
    }
  };

  // [API_INTEGRATION_POINT: CITIZEN_REQUEST_THEFT_INSURANCE_CERT]
  const handleRequestTheftInsuranceCertificate = (caseId: string, companyName: string) => {
    const cleanCompany = companyName.trim() || 'شرکت بیمه ذی‌ربط';
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId || !item.judicialConfirmed) return item;
        targetCase = item;
        const already = (item.certificates || []).some(
          (c) => c.id === 'CERT-INSURANCE' && c.requested !== false
        );
        if (already) return item;

        const summaryLines: Array<{ label: string; value: string }> = [
          { label: 'شرکت بیمه', value: cleanCompany },
        ];
        if (item.vehicleSmartInfo?.plateText) {
          summaryLines.push({ label: 'پلاک خودرو', value: item.vehicleSmartInfo.plateText });
        }
        if (item.vehicleSmartInfo && !item.vehicleSmartInfo.insurance.hasInsurance && item.vehicleSmartInfo.insurance.previousExpiryDate) {
          summaryLines.push({
            label: 'انقضای بیمه‌نامه قبلی',
            value: toPersianDigits(item.vehicleSmartInfo.insurance.previousExpiryDate),
          });
        }

        const newCert: CaseCertificateRecord = {
          id: 'CERT-INSURANCE',
          title: 'گواهی رسمی سرقت جهت شرکت بیمه (پس از تایید مرجع قضایی)',
          reason: 'جهت ارائه به شعبه پرداخت خسارت شرکت بیمه پس از تایید مرجوعه قضایی.',
          statusLabel: `در انتظار صدور توسط ${item.station}`,
          requested: true,
          issued: false,
          recipientAuthority: `مدیریت محترم خسارت ${cleanCompany}`,
          summaryLines,
        };

        const ev: CaseTimelineEvent = {
          id: `ev-ins-req-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: `ثبت درخواست گواهی بیمه سرقت (${cleanCompany})`,
          unit: 'کلانتری مجازی (سپهر)',
          actionStatus: 'accepted',
          description: `پس از تایید مرجوعه قضایی، درخواست گواهی بیمه سرقت به مقصد ${cleanCompany} توسط متقاضی ثبت و به ${item.station} ارسال شد.`,
        };

        return {
          ...item,
          certificates: [...(item.certificates || []), newCert],
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'ثبت درخواست گواهی بیمه سرقت',
        message: `درخواست گواهی بیمه سرقت (${cleanCompany}) برای پرونده ${targetCase.trackingCode} ثبت و جهت صدور به کلانتری ارسال شد.`,
        kind: 'approved',
      });
    }
  };

  // === جدید: کلاسه‌بندی سه‌گانه پرونده (۲۱ کلاسه / ۷ کلاسه / پلیس تخصصی) ===
  const handleSetCaseClassification = (id: string, caseClass: CaseClassificationType) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const classLabel = adminSettings.caseClassLabels[caseClass];

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const ev: CaseTimelineEvent = {
          id: `ev-cls-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: `تعیین نوع کلاسه‌بندی: ${classLabel}`,
          unit: officerSession.assignedUnit,
          actionStatus: caseClass === 'specialized_police' ? 'transferred' : 'accepted',
          description:
            caseClass === 'class_21'
              ? `پرونده در طبقه ${classLabel} ثبت و گزارش آن مستقیماً در کلانتری بایگانی شد.`
              : caseClass === 'class_7'
              ? `پرونده در طبقه ${classLabel} جهت رسیدگی و حل‌وفصل داخلی کلانتری قرار گرفت.`
              : `پرونده جهت ارجاع مستقیم به پلیس تخصصی در طبقه ${classLabel} ثبت گردید.`,
        };
        return {
          ...item,
          caseClass,
          targetReferralUnit:
            caseClass === 'specialized_police'
              ? item.targetReferralUnit || 'پلیس تخصصی آگاهی / فتا (ارجاع مستقیم)'
              : item.targetReferralUnit,
          timeline: [...(item.timeline || []), ev],
        };
      })
    );
  };

  // === جدید: ارجاع پرونده به افسر تحقیق کلانتری (از سوی رئیس کلانتری / افسر ارجاع / افسر نگهبان) ===
  const handleAssignToInvestigator = (id: string, note?: string) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const cleanNote = note?.trim();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        targetCase = item;
        const nextViewed = Array.from(
          new Set(
            (item.viewedByRoles || [])
              .filter((r) => r !== 'investigation_officer')
              .concat(officerSession.role)
          )
        );
        const ev: CaseTimelineEvent = {
          id: `ev-inv-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'ارجاع پرونده به افسر تحقیق کلانتری',
          unit: officerSession.assignedUnit,
          actionStatus: 'investigation',
          description: cleanNote
            ? `پرونده توسط ${officerSession.rankTitle} ${officerSession.fullName} به افسر تحقیق کلانتری ارجاع شد (${cleanNote}).`
            : `پرونده توسط ${officerSession.rankTitle} ${officerSession.fullName} برای انجام تحقیقات به افسر تحقیق کلانتری ارجاع گردید.`,
        };
        const noteRec: OfficerNoteRecord[] = cleanNote
          ? [
              {
                id: `note-inv-${Date.now()}`,
                author: `${officerSession.rankTitle} ${officerSession.fullName}`,
                unit: officerSession.assignedUnit,
                date: todayPersian,
                time: nowTime,
                text: `ارجاع به افسر تحقیق: ${cleanNote}`,
                kind: 'note',
              },
              ...(item.officerNotes || []),
            ]
          : item.officerNotes || [];

        return {
          ...item,
          preliminaryStatus: 'approved',
          assignedDepartmentId: 'investigation',
          assignedDepartmentLabel: 'واحد تحقیقات کلانتری',
          assignedOfficerRole: 'investigation_officer',
          assignedInvestigatorName: 'سروان ابوالفضل قاسمی (افسر تحقیق کلانتری)',
          referredByName: `${officerSession.rankTitle} ${officerSession.fullName}`,
          referredAt: `${todayPersian} · ${nowTime}`,
          referralNote: cleanNote || item.referralNote,
          returnedToReferral: false,
          viewedByRoles: nextViewed,
          currentUnit: `واحد تحقیقات کلانتری (${item.station})`,
          stageLabel: 'ارجاع به افسر تحقیق کلانتری جهت بررسی و تکمیل تحقیقات',
          timeline: [...(item.timeline || []), ev],
          officerNotes: noteRec,
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'ارجاع پرونده به افسر تحقیق کلانتری',
        message: `پرونده ${targetCase.trackingCode} توسط افسر ارجاع جهت تحقیقات تکمیلی در کارتابل افسر تحقیق قرار گرفت.`,
        kind: 'transferred',
      });
    }
  };

  // === جدید: ثبت سیستمی شکایت ۱۱۰ با تولید کد خبر، پیامک به شاکی و ارسال مستقیم به افسر ارجاع ===
  const handleCreate110Report = (payload: {
    citizenName: string;
    nationalId: string;
    mobile: string;
    title: string;
    location: string;
    description: string;
  }): SepehrTrackedCase => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const seq = Math.floor(100000 + Math.random() * 899999);
    const newsCode = `۱۱٠-${toPersianDigits(seq)}`;
    const caseTitleText = payload.title.trim() || 'گزارش فوریتی ۱۱٠';
    const stationName = officerSession.stationName || 'کلانتری ۱۲۶ تهرانپارس';
    const trackingCode = generateCaseDossierCode({
      caseTypeCode: 'CR-19',
      title: caseTitleText,
      station: stationName,
      is110Report: true,
      source: 'app',
      createdAt: todayPersian,
      existingCodes: cases.map((c) => c.trackingCode),
    });
    const smsTimestamp = `${todayPersian} · ${nowTime}`;

    const created: SepehrTrackedCase = {
      id: `app-110-${Date.now()}`,
      trackingCode,
      caseTypeCode: 'CR-19',
      title: payload.title.trim() || 'گزارش فوریتی ۱۱٠',
      station: officerSession.stationName || 'کلانتری ۱۲۶ تهرانپارس',
      currentUnit: 'واحد ۱۱٠ کلانتری ← ارجاع مستقیم به افسر ارجاع',
      targetReferralUnit: 'افسر ارجاع و افسر تحقیق کلانتری (پیگیری پزشکی قانونی و دادسرا)',
      assignedOfficerRole: 'referral_officer',
      caseClass: 'class_7',
      is110Report: true,
      case110NewsCode: newsCode,
      sms110SentAt: smsTimestamp,
      forensicStage: 'code_sms_sent',
      status: 'active',
      preliminaryStatus: 'pending_station',
      stageLabel: `ثبت سیستمی ۱۱٠ (کد خبر: ${newsCode}) · پیامک ارسال و به افسر ارجاع فرستاده شد`,
      createdAt: todayPersian,
      createdAtTimestamp: Date.now(),
      source: 'app',
      note: payload.description.trim(),
      submitter: {
        fullName: payload.citizenName.trim() || 'شاکی ۱۱۰',
        mobile: payload.mobile.trim() || '۰۹۱۲۰۰۰۰۰۰۰',
      },
      beneficiary: {
        isSelf: true,
        fullName: payload.citizenName.trim() || 'شاکی ۱۱۰',
        nationalId: payload.nationalId.trim() || '0081234567',
        birthDate: '۱۳۷۴/۰۵/۱۲',
        verified: true,
      },
      filledDetails: [
        {
          section: 'اطلاعات گزارش فوریتی ۱۱٠',
          items: [
            { label: 'کد خبر ۱۱٠ (ارسالی با پیامک)', value: newsCode },
            { label: 'محل وقوع گزارش‌شده', value: payload.location.trim() || 'محدوده استحفاظی کلانتری' },
            { label: 'ثبت‌کننده سیستمی', value: `${officerSession.rankTitle} ${officerSession.fullName}` },
          ],
        },
      ],
      timeline: [
        {
          id: `ev-110-reg-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: `ثبت سیستمی شکایت ۱۱٠ و صدور کد خبر (${newsCode})`,
          unit: officerSession.assignedUnit,
          actionStatus: 'preliminary',
          description: `کد خبر ${newsCode} جهت مراجعه شهروند به پزشکی قانونی پیامک شد و گزارش مستقیماً به کارتابل افسر ارجاع ارسال گردید.`,
        },
      ],
    };

    setCases((prev) => [created, ...prev]);
    void syncCaseToServerApi(created);
    pushNotification({
      caseId: created.id,
      trackingCode: created.trackingCode,
      caseTitle: created.title,
      title: `پیامک کد خبر ۱۱٠ (${newsCode}) برای مراجعه به پزشکی قانونی`,
      message: `گزارش ۱۱٠ شما با کد خبر ${newsCode} ثبت و برای افسر ارجاع ارسال شد. با این کد خبر می‌توانید به پزشکی قانونی مراجعه و گواهی را در کارتابل بارگذاری کنید.`,
      kind: 'preliminary',
    });

    return created;
  };

  // === جدید: بارگذاری گواهی پزشکی قانونی توسط شهروند بر اساس کد خبر ۱۱۰ ===
  const handleUploadForensicCertificate = (caseId: string, fileName: string) => {
    const cleanFile = fileName.trim() || 'گواهی-پزشکی-قانونی.pdf';
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        targetCase = item;
        const nextViewed = (item.viewedByRoles || []).filter(
          (r) => !['investigation_officer', 'deputy_judicial', 'station_chief'].includes(r)
        );
        const ev: CaseTimelineEvent = {
          id: `ev-for-up-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'بارگذاری گواهی پزشکی قانونی توسط شهروند',
          unit: 'کلانتری مجازی (سپهر)',
          actionStatus: 'accepted',
          description: `گواهی پزشکی قانونی (${cleanFile}) با استناد به کد خبر ${item.case110NewsCode || item.trackingCode} ثبت شد و آماده ارسال به دادسرا است.`,
        };
        return {
          ...item,
          forensicStage: 'citizen_uploaded_cert',
          forensicCertFileName: cleanFile,
          forensicUploadedAt: `${todayPersian} · ${nowTime}`,
          viewedByRoles: nextViewed,
          stageLabel: 'گواهی پزشکی قانونی ارائه شد · آماده ارسال پرونده به دادسرا',
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'ثبت گواهی پزشکی قانونی در پرونده ۱۱٠',
        message: `گواهی پزشکی قانونی برای پرونده ${targetCase.trackingCode} دریافت شد و برای افسر تحقیق و معاون قضایی جهت ارسال به دادسرا ارسال گردید.`,
        kind: 'approved',
      });
    }
  };

  // === جدید: ارسال پرونده ۱۱٠ و گواهی پزشکی قانونی به دادسرا ===
  const handleSendToProsecutor = (caseId: string, note?: string) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const cleanNote = note?.trim();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        targetCase = item;
        const ev: CaseTimelineEvent = {
          id: `ev-pros-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: 'ارسال پرونده و گواهی پزشکی قانونی به دادسرا',
          unit: officerSession.assignedUnit,
          actionStatus: 'judicial_referral',
          description: cleanNote
            ? `پرونده به همراه گواهی پزشکی قانونی (${item.forensicCertFileName || 'پیوست‌شده'}) به دادسرا ارسال شد (${cleanNote}).`
            : `پرونده ۱۱٠ به همراه گواهی پزشکی قانونی به دادسرای عمومی و انقلاب ارسال گردید.`,
        };
        const noteRec: OfficerNoteRecord = {
          id: `note-pros-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: `ارسال پرونده به دادسرا${cleanNote ? `: ${cleanNote}` : ''}`,
          kind: 'judicial_order',
        };
        return {
          ...item,
          preliminaryStatus: 'approved',
          forensicStage: 'sent_to_prosecutor',
          prosecutorSentAt: `${todayPersian} · ${nowTime}`,
          currentUnit: 'دادسرای عمومی و انقلاب (ارسال‌شده از کلانتری)',
          stageLabel: 'پرونده به همراه گواهی پزشکی قانونی به دادسرا ارسال شد',
          timeline: [...(item.timeline || []), ev],
          officerNotes: [noteRec, ...(item.officerNotes || [])],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'ارسال پرونده به دادسرا انجام شد',
        message: `پرونده ${targetCase.trackingCode} پس از تکمیل گواهی پزشکی قانونی، توسط کلانتری به دادسرا ارسال گردید.`,
        kind: 'transferred',
      });
    }
  };

  // === جدید: مرجوع مکرر پرونده به دلیل موضوع اشتباه (مثلاً ثبت سرقت خودرو به جای سرقت داخل خودرو) ===
  const handleRemandSubjectMismatch = (
    caseId: string,
    suggestedCaseCode: string,
    suggestedCaseTitle: string,
    reason: string
  ) => {
    const cleanReason =
      reason.trim() ||
      `موضوع انتخاب‌شده با شرح واقعه مطابقت ندارد؛ لطفاً به موضوع «${suggestedCaseTitle}» تغییر دهید.`;
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        targetCase = item;
        const ev: CaseTimelineEvent = {
          id: `ev-subj-remand-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: `مرجوع بابت موضوع اشتباه (پیشنهاد اصلاح به ${suggestedCaseTitle})`,
          unit: officerSession.assignedUnit,
          actionStatus: 'returned_question',
          description: `${officerSession.rankTitle} ${officerSession.fullName} پرونده را به دلیل انتخاب موضوع نادرست مرجوع کرد: ${cleanReason}`,
          questionFromStation: cleanReason,
        };
        const noteRec: OfficerNoteRecord = {
          id: `note-subj-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: `مرجوع بابت موضوع اشتباه (پیشنهاد: ${suggestedCaseTitle} [${suggestedCaseCode}]): ${cleanReason}`,
          kind: 'note',
        };
        return {
          ...item,
          preliminaryStatus: 'returned_to_citizen',
          returnedQuestion: cleanReason,
          subjectMismatchReturn: {
            reason: cleanReason,
            suggestedCaseCode,
            suggestedCaseTitle,
            returnedBy: `${officerSession.rankTitle} ${officerSession.fullName}`,
            returnedAt: `${todayPersian} · ${nowTime}`,
          },
          currentUnit: `${item.station} (مرجوع به شهروند بابت اصلاح موضوع)`,
          stageLabel: `مرجوع بابت موضوع اشتباه · پیشنهاد اصلاح به «${suggestedCaseTitle}»`,
          timeline: [...(item.timeline || []), ev],
          officerNotes: [noteRec, ...(item.officerNotes || [])],
        };
      })
    );

    if (targetCase) {
      pushNotification({
        caseId: targetCase.id,
        trackingCode: targetCase.trackingCode,
        caseTitle: targetCase.title,
        title: 'مرجوع پرونده به علت انتخاب موضوع اشتباه',
        message: `${officerSession.assignedUnit}: لطفاً موضوع پرونده را به «${suggestedCaseTitle}» تغییر دهید. توضیح: ${cleanReason}`,
        kind: 'question',
      });
    }
  };

  // === جدید: تعیین تکلیف مرجوعه موضوع اشتباه توسط شهروند (پذیرش موضوع پیشنهادی یا ارسال پاسخ) ===
  const handleResolveSubjectMismatch = (
    caseId: string,
    acceptSuggested: boolean,
    citizenReply?: string
  ) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let targetCase: SepehrTrackedCase | undefined;
    let updatedTrackingCode = '';

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        targetCase = item;
        const mismatch = item.subjectMismatchReturn;
        const nextCode =
          acceptSuggested && mismatch?.suggestedCaseCode
            ? mismatch.suggestedCaseCode
            : item.caseTypeCode;
        const nextTitle =
          acceptSuggested && mismatch?.suggestedCaseTitle
            ? mismatch.suggestedCaseTitle
            : item.title;
        const nextTrackingCode =
          acceptSuggested && mismatch?.suggestedCaseCode
            ? remapDossierCodeForSubject({
                currentTrackingCode: item.trackingCode,
                newCaseTypeCode: nextCode,
                newTitle: nextTitle,
                station: item.station,
                is110Report: item.is110Report,
                source: item.source,
                createdAt: item.createdAt,
              })
            : item.trackingCode;
        updatedTrackingCode = nextTrackingCode;

        const cleanReply =
          citizenReply?.trim() ||
          (acceptSuggested && mismatch?.suggestedCaseTitle
            ? `موضوع پرونده توسط شهروند به «${mismatch.suggestedCaseTitle}» تغییر یافت و شماره کلاسه به ${nextTrackingCode} اصلاح و ارسال شد.`
            : 'توضیح تکمیلی شهروند جهت بررسی مجدد ارسال گردید.');

        const ev: CaseTimelineEvent = {
          id: `ev-subj-res-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: acceptSuggested
            ? `اصلاح موضوع پرونده به «${nextTitle}» (کلاسه جدید: ${nextTrackingCode})`
            : 'ارسال پاسخ شهروند درباره موضوع پرونده',
          unit: 'کلانتری مجازی (سپهر)',
          actionStatus: 'citizen_replied',
          description: cleanReply,
          citizenReply: cleanReply,
        };

        // Mark unread again for station routing / assigned officer
        const nextViewed = (item.viewedByRoles || []).filter(
          (r) =>
            r !== 'station_chief' &&
            r !== 'referral_officer' &&
            r !== item.assignedOfficerRole
        );

        return {
          ...item,
          trackingCode: nextTrackingCode,
          caseTypeCode: nextCode,
          title: nextTitle,
          preliminaryStatus: item.assignedDepartmentId ? 'approved' : 'pending_station',
          returnedQuestion: undefined,
          subjectMismatchReturn: undefined,
          viewedByRoles: nextViewed,
          currentUnit: `${item.station} (اصلاح و ارسال مجدد توسط شهروند)`,
          stageLabel: `موضوع اصلاح و مجدداً به کلانتری ارسال شد (${nextTitle})`,
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase) {
      const finalTrackingCode = updatedTrackingCode || targetCase.trackingCode;
      pushNotification({
        caseId: targetCase.id,
        trackingCode: finalTrackingCode,
        caseTitle:
          acceptSuggested && targetCase.subjectMismatchReturn?.suggestedCaseTitle
            ? targetCase.subjectMismatchReturn.suggestedCaseTitle
            : targetCase.title,
        title: 'اصلاح موضوع و ارسال مجدد پرونده انجام شد',
        message: `پرونده با شماره کلاسه ${finalTrackingCode} جهت بررسی مجدد به کلانتری ارسال شد.`,
        kind: 'approved',
      });
    }
  };

  // === جدید: افزودن خبر جدید کلانتری و ارجاع خبر مهم به معاون قضایی ===
  const handleAddStationNews = (payload: {
    kind: 'normal' | 'important';
    title: string;
    summary: string;
    location?: string;
  }) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const item: StationNewsItem = {
      id: `news-${Date.now()}`,
      kind: payload.kind,
      title: payload.title.trim(),
      summary: payload.summary.trim(),
      location: payload.location?.trim() || undefined,
      reportedBy: `${officerSession.rankTitle} ${officerSession.fullName}`,
      createdAt: `${todayPersian} · ${nowTime}`,
      status: 'new_chief',
    };
    setStationNews((prev) => [item, ...prev]);
    void saveStationNewsApi(item);
  };

  const handleReferNewsToJudicial = (newsId: string, judicialNote?: string) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    let updatedNewsItem: StationNewsItem | undefined;
    setStationNews((prev) =>
      prev.map((n) => {
        if (n.id !== newsId) return n;
        updatedNewsItem = {
          ...n,
          status: 'referred_judicial',
          referredToJudicialAt: `${todayPersian} · ${nowTime}`,
          referredBy: `${officerSession.rankTitle} ${officerSession.fullName}`,
          judicialNote: judicialNote?.trim() || 'جهت بررسی فوری قضایی و هماهنگی دادسرا ارجاع شد.',
        };
        return updatedNewsItem;
      })
    );
    if (updatedNewsItem) {
      void saveStationNewsApi(updatedNewsItem);
    }
  };

  // === جدید: باز کردن سریع فرم ترخیص خودرو / موتورسیکلت (SV-05) از کارتابل شهروند ===
  const handleOpenVehicleRelease = () => {
    const sv05 = getCaseByCode('SV-05');
    if (sv05) {
      setWizardCase(sv05);
      setWizardForOther(false);
      setWizardResumeDraft(false);
      setWizardStepForAssistant(1);
      setScreen('wizard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // === جدید: ثبت درخواست مراجعه حضوری شهروند یا تماس تلفنی مأمور (آماده اتصال به پایگاه داده) ===
  const handleRecordAttendanceOrCall = (
    caseId: string,
    payload: {
      eventType: 'officer_in_person_request' | 'officer_phone_call';
      reasonCategory: string;
      reasonDetail?: string;
    }
  ) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const cleanReason = payload.reasonCategory.trim() || 'سایر';
    const cleanDetail = payload.reasonDetail?.trim();
    let targetCase: SepehrTrackedCase | undefined;
    let createdRecord: CaseAttendanceRecord | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        targetCase = item;
        const rec: CaseAttendanceRecord = {
          id: `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          caseId: item.id,
          trackingCode: item.trackingCode,
          stationName: item.station,
          eventType: payload.eventType,
          reasonCategory: cleanReason,
          reasonDetail: cleanDetail || undefined,
          recordedByRole: officerSession.role,
          recordedByName: `${officerSession.rankTitle} ${officerSession.fullName}`,
          recordedByUnit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          timestamp: Date.now(),
        };
        createdRecord = rec;

        const isVisitInvite = payload.eventType === 'officer_in_person_request';
        const ev: CaseTimelineEvent = {
          id: `ev-att-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: isVisitInvite
            ? `ثبت درخواست مراجعه حضوری به کلانتری (${cleanReason})`
            : 'ثبت تماس تلفنی مأمور با شهروند',
          unit: officerSession.assignedUnit,
          actionStatus: 'accepted',
          description: isVisitInvite
            ? `مأمور پرونده مراجعه حضوری شهروند به ${item.station} را به علت «${cleanReason}» ثبت کرد.${
                cleanDetail ? ` (${cleanDetail})` : ''
              }`
            : `تماس تلفنی مأمور با شهروند درباره پرونده ثبت شد (${cleanReason}).${
                cleanDetail ? ` ${cleanDetail}` : ''
              }`,
        };

        const noteRec: OfficerNoteRecord = {
          id: `note-att-${Date.now()}`,
          author: `${officerSession.rankTitle} ${officerSession.fullName}`,
          unit: officerSession.assignedUnit,
          date: todayPersian,
          time: nowTime,
          text: isVisitInvite
            ? `دعوت مراجعه حضوری ثبت شد — علت: ${cleanReason}${cleanDetail ? ` (${cleanDetail})` : ''}`
            : `تماس تلفنی با شاکی ثبت شد — موضوع: ${cleanReason}${cleanDetail ? ` (${cleanDetail})` : ''}`,
          kind: 'note',
        };

        return {
          ...item,
          attendanceRecords: [rec, ...(item.attendanceRecords || [])],
          officerNotes: [noteRec, ...(item.officerNotes || [])],
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (targetCase && createdRecord) {
      void recordAttendanceEventApi(createdRecord);
      if (payload.eventType === 'officer_in_person_request') {
        pushNotification({
          caseId: targetCase.id,
          trackingCode: targetCase.trackingCode,
          caseTitle: targetCase.title,
          title: 'دعوت به مراجعه حضوری در کلانتری',
          message: `${targetCase.station}: جهت «${cleanReason}» مراجعه حضوری شما در پرونده ${targetCase.trackingCode} ثبت گردید.`,
          kind: 'question',
        });
      }
    }
  };

  // === جدید: پاسخ شهروند به نظرسنجی بالای پرونده («آیا به صورت حضوری مراجعه کردید؟» + علت) ===
  const handleRespondCitizenAttendanceSurvey = (
    caseId: string,
    payload: {
      visitedInPerson: boolean;
      reasonCategory?: string;
      reasonDetail?: string;
    }
  ) => {
    const nowTime = getNowPersianTime();
    const todayPersian = getSystemDatePersian();
    const cleanReason =
      payload.reasonCategory?.trim() ||
      (payload.visitedInPerson
        ? 'تماس تلفنی مأمور و درخواست حضور در کلانتری'
        : 'پیگیری غیرحضوری از طریق تماس تلفنی و سامانه سپهر');
    const cleanDetail = payload.reasonDetail?.trim();
    let createdRecord: CaseAttendanceRecord | undefined;

    setCases((prev) =>
      prev.map((item) => {
        if (item.id !== caseId) return item;
        const rec: CaseAttendanceRecord = {
          id: `att-cit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          caseId: item.id,
          trackingCode: item.trackingCode,
          stationName: item.station,
          eventType: payload.visitedInPerson
            ? 'citizen_reported_visit'
            : 'citizen_confirmed_remote',
          reasonCategory: cleanReason,
          reasonDetail: cleanDetail || undefined,
          recordedByRole: 'citizen',
          recordedByName: item.submitter?.fullName || item.beneficiary?.fullName || 'شهروند',
          recordedByUnit: 'کارتابل شهروندی سپهر',
          date: todayPersian,
          time: nowTime,
          timestamp: Date.now(),
        };
        createdRecord = rec;

        const ev: CaseTimelineEvent = {
          id: `ev-cit-att-${Date.now()}`,
          date: todayPersian,
          time: nowTime,
          title: payload.visitedInPerson
            ? `تایید مراجعه حضوری توسط شهروند (${cleanReason})`
            : 'اعلام پیگیری غیرحضوری در نظرسنجی مراجعه',
          unit: 'کلانتری مجازی (سپهر)',
          actionStatus: 'citizen_replied',
          description: payload.visitedInPerson
            ? `شهروند در نظرسنجی بالای پرونده اعلام کرد به علت «${cleanReason}» به کلانتری مراجعه حضوری داشته است.${
                cleanDetail ? ` (${cleanDetail})` : ''
              }`
            : 'شهروند تایید کرد پرونده تنها به‌صورت تلفنی/غیرحضوری پیگیری شده و مراجعه حضوری نداشته است.',
        };

        return {
          ...item,
          citizenAttendanceSurveyStatus: payload.visitedInPerson
            ? 'confirmed_visit'
            : 'confirmed_remote',
          attendanceRecords: [rec, ...(item.attendanceRecords || [])],
          timeline: [...(item.timeline || []), ev],
        };
      })
    );

    if (createdRecord) {
      void recordAttendanceEventApi({
        ...createdRecord,
        surveyStatusUpdate: payload.visitedInPerson ? 'confirmed_visit' : 'confirmed_remote',
      });
    }
  };

  const liveSelectedOfficerCase = useMemo(() => {
    if (!officerSelectedCase) return null;
    return cases.find((c) => c.id === officerSelectedCase.id) || officerSelectedCase;
  }, [cases, officerSelectedCase]);

  const assistantContext = useMemo<AssistantContextPayload>(() => {
    const isReferral = officerSession.role === 'referral_officer';
    return {
      portalMode: screen === 'officer' ? 'officer' : 'citizen',
      screen,
      section: screen === 'sepehr' ? activeSectionForAssistant : undefined,
      uiMode,
      officerRole: screen === 'officer' ? getRoleDisplayLabel(officerSession.role) : undefined,
      officerUnit: screen === 'officer' ? officerSession.assignedUnit : undefined,
      officerStation: screen === 'officer' ? officerSession.stationName : undefined,
      activeCaseCode:
        screen === 'wizard'
          ? wizardCase?.code
          : screen === 'officer'
          ? liveSelectedOfficerCase?.caseTypeCode
          : undefined,
      activeCaseTitle:
        screen === 'wizard'
          ? wizardCase?.shortTitle
          : screen === 'officer'
          ? liveSelectedOfficerCase?.title
          : undefined,
      selectedCaseTrackingCode:
        screen === 'officer' ? liveSelectedOfficerCase?.trackingCode : undefined,
      selectedCaseSummary:
        screen === 'officer' && liveSelectedOfficerCase
          ? isReferral
            ? `موضوع: ${liveSelectedOfficerCase.title} | وضعیت: ${liveSelectedOfficerCase.stageLabel}`
            : `${liveSelectedOfficerCase.stageLabel}${liveSelectedOfficerCase.note ? ` | شرح: ${liveSelectedOfficerCase.note}` : ''}`
          : undefined,
      wizardStep: screen === 'wizard' ? wizardStepForAssistant : undefined,
    };
  }, [
    screen,
    activeSectionForAssistant,
    uiMode,
    officerSession,
    wizardCase,
    wizardStepForAssistant,
    liveSelectedOfficerCase,
  ]);

  return (
    <div dir="rtl" className="min-h-screen w-full bg-[#F5F7FA]">
      {screen === 'login' && (
        <PoliceManLogin
          onLogin={handleLoginSubmit}
          onCancel={() => setScreen('home')}
        />
      )}

      {screen === 'home' && (
        <PoliceManHome
          onOpenSepehr={() => {
            setHubDefaultTab('home');
            setActiveSectionForAssistant('home');
            setScreen('sepehr');
          }}
          onOpenLogin={() => setScreen('login')}
          onOpenOfficerPortal={handleOpenOfficerPortal}
        />
      )}

      {screen === 'sepehr' && (
        <SepehrHub
          key={hubDefaultTab}
          initialTab={hubDefaultTab}
          uiMode={uiMode}
          onToggleUiMode={handleToggleUiMode}
          onOpenOfficerPortal={handleOpenOfficerPortal}
          onSectionChange={setActiveSectionForAssistant}
          onBackToHome={() => setScreen('home')}
          onStartWizard={(caseDef, options) => {
            setWizardCase(caseDef);
            setWizardForOther(Boolean(options?.forOther));
            setWizardResumeDraft(Boolean(options?.resumeDraft));
            setWizardStepForAssistant(1);
            setScreen('wizard');
          }}
          cases={cases}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onAddManualCase={handleAddCase}
          onApprovePreliminary={handleApprovePreliminary}
          onWithdrawCase={handleWithdrawCase}
          onReplyToQuestion={handleReplyToQuestion}
          onSubmitCaseSurvey={handleSubmitCaseSurvey}
          onSubmitCertificateSurvey={handleSubmitCertificateSurvey}
          onRequestTheftInsuranceCertificate={handleRequestTheftInsuranceCertificate}
          onOpenVehicleRelease={handleOpenVehicleRelease}
          onUploadForensicCertificate={handleUploadForensicCertificate}
          onResolveSubjectMismatch={handleResolveSubjectMismatch}
          onRespondCitizenAttendanceSurvey={handleRespondCitizenAttendanceSurvey}
        />
      )}

      {screen === 'wizard' && wizardCase && (
        <SepehrWizard
          initialCase={wizardCase}
          initialForOther={wizardForOther}
          resumeDraft={wizardResumeDraft}
          uiMode={uiMode}
          onToggleUiMode={handleToggleUiMode}
          onWizardStepChange={setWizardStepForAssistant}
          onExit={() => {
            setWizardCase(null);
            setWizardResumeDraft(false);
            setHubDefaultTab('home');
            setActiveSectionForAssistant('home');
            setScreen('sepehr');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onGoToCases={() => {
            setWizardCase(null);
            setHubDefaultTab('cases');
            setActiveSectionForAssistant('cases');
            setScreen('sepehr');
          }}
          onCaseSubmitted={handleAddCase}
          onApprovePreliminary={handleApprovePreliminary}
          onWithdrawCase={handleWithdrawCase}
          onSubmitCaseSurvey={handleSubmitCaseSurvey}
          existingCaseCodes={cases.map((c) => c.trackingCode)}
        />
      )}

      {screen === 'officer' && (
        <OfficerPortal
          uiMode={uiMode}
          onToggleUiMode={handleToggleUiMode}
          session={officerSession}
          onSelectOfficerPreset={handleSelectOfficerPreset}
          onSwitchToCitizen={() => {
            setHubDefaultTab('cases');
            setActiveSectionForAssistant('cases');
            setScreen('sepehr');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackToHome={() => setScreen('home')}
          cases={cases}
          adminSettings={adminSettings}
          onUpdateAdminSettings={setAdminSettings}
          stationNews={stationNews}
          onAddStationNews={handleAddStationNews}
          onReferNewsToJudicial={handleReferNewsToJudicial}
          onReferToDepartment={handleReferToDepartment}
          onSetCaseClassification={handleSetCaseClassification}
          onAssignToInvestigator={handleAssignToInvestigator}
          onCreate110Report={handleCreate110Report}
          onSendToProsecutor={handleSendToProsecutor}
          onRemandSubjectMismatch={handleRemandSubjectMismatch}
          onMarkCaseViewed={handleMarkCaseViewed}
          onReturnToReferral={handleReturnFromDepartmentToReferral}
          onReturnQuestion={handleOfficerReturnQuestion}
          onIssueCertificates={handleOfficerIssueCertificates}
          onAddOfficerNote={handleOfficerAddNote}
          onCloseCase={handleOfficerCloseCase}
          onAdvanceWorkflowStage={handleAdvanceWorkflowStage}
          onRecordAttendanceOrCall={handleRecordAttendanceOrCall}
          onSelectedCaseChange={setOfficerSelectedCase}
        />
      )}

      <OfficerAiChatbot context={assistantContext} />
    </div>
  );
}
