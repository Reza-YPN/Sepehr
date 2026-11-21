import { useEffect, useState } from 'react';
import { PoliceManHome } from './components/PoliceManHome';
import { PoliceManLogin } from './components/PoliceManLogin';
import { SepehrHub, SepehrSection } from './components/SepehrHub';
import { SepehrWizard } from './components/SepehrWizard';
import {
  CaseSurveyResponse,
  CaseTimelineEvent,
  SepehrCaseDef,
  SepehrNotification,
  SepehrTrackedCase,
} from './types/sepehr';
import { toPersianDigits } from './utils/validators';
import { getSystemDatePersian, getSystemTimePersian } from './utils/dateTime';

type AppScreen = 'home' | 'login' | 'sepehr' | 'wizard';

const STORAGE_KEY = 'sepehr_tracked_cases_v4';
const PREV_STORAGE_KEY = 'sepehr_tracked_cases_v3';
const NOTIF_STORAGE_KEY = 'sepehr_notifications_v2';

const INITIAL_SAMPLE_CASES: SepehrTrackedCase[] = [
  {
    id: 'sample-active-pending',
    trackingCode: 'SPR-۱۴۰۵-۴۳۰۰۱۲',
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
          { label: 'وضعیت صدور', value: 'در انتظار تایید افسر نگهبان کلانتری ۱۲۶ تهرانپارس' },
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
          'پرونده در صف تایید اولیه کلانتری ۱۲۶ تهرانپارس قرار گرفت؛ پس از تایید، معرفی‌نامه درخواستی زیر پرونده فعال می‌شود.',
      },
    ],
  },
  {
    id: 'sample-active-service',
    trackingCode: 'SPR-۱۴۰۵-۴۲۶۸۱۰',
    caseTypeCode: 'SV-02',
    title: 'برگه حمل اثاثیه منزل',
    station: 'کلانتری ۱۲۶ تهرانپارس',
    currentUnit: 'کلانتری ۱۲۶ تهرانپارس (صدور مجوز)',
    targetReferralUnit: 'کلانتری ونک (مقصد) و ایست‌های بازرسی مسیر',
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'تایید کلانتری انجام شد · مجوز حمل اثاثیه صادر گردید',
    createdAt: '۱۴۰۵/۰۸/۲۵',
    createdAtTimestamp: 1763210000000,
    source: 'app',
    note: 'درخواست مجوز حمل اثاثیه منزل از محدوده تهرانپارس به محدوده ونک تایید و گواهی حمل صادر شد.',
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
    trackingCode: 'SPR-۱۴۰۵-۴۲۱۵۹۰',
    caseTypeCode: 'SV-27',
    title: 'اجرای حکم جلب و دستور قضایی',
    station: 'کلانتری ۱۰۷ فلسطین',
    currentUnit: 'دایره اجرای احکام کلانتری ۱۰۷ فلسطین',
    targetReferralUnit: 'شعبه ۴ دادیاری دادسرای عمومی و انقلاب تهران',
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'دستور قضایی تطبیق داده شد · تخصیص مأمور اجرا در کلانتری',
    createdAt: '۱۴۰۵/۰۸/۲۴',
    createdAtTimestamp: 1763150000000,
    source: 'app',
    note: 'تصویر حکم جلب سیار صادره از شعبه ۴ دادیاری در کلانتری تطبیق و ثبت قضایی انجام شد.',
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
    trackingCode: 'SPR-۱۴۰۵-۴۱۷۸۹۰',
    caseTypeCode: 'CR-19',
    title: 'درگیری و آسیب بدنی (ضرب و جرح)',
    station: 'کلانتری ونک',
    currentUnit: 'کلانتری ونک (منتظر پاسخ شهروند)',
    targetReferralUnit: 'رئیس محترم سازمان پزشکی قانونی شهرستان',
    status: 'active',
    preliminaryStatus: 'returned_to_citizen',
    stageLabel: 'برگشت پرونده به شهروند جهت تکمیل سوالات پیش از صدور معرفی‌نامه پزشکی قانونی',
    returnedQuestion:
      'لطفاً نام مرکز درمانی یا بیمارستانی که شب حادثه مراجعه کردید و ساعت دقیق معاینه اولیه را بنویسید تا معرفی‌نامه پزشکی قانونی صادر شود.',
    createdAt: '۱۴۰۵/۰۸/۲۴',
    createdAtTimestamp: 1763125000000,
    source: 'app',
    note: 'پرونده با درخواست معرفی‌نامه پزشکی قانونی ثبت شده و منتظر پاسخ تکمیلی شهروند است.',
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
    trackingCode: 'SPR-۱۴۰۵-۴۰۹۳۲۰',
    caseTypeCode: 'SV-17',
    title: 'تحقیق بازگشت به زندگی مشترک (مرجوعه دادگاه)',
    station: 'کلانتری ۱۱۸ ستارخان',
    currentUnit: 'دایره تحقیقات محلی کلانتری ۱۱۸ ستارخان (مرجوعه دادگاه خانواده)',
    targetReferralUnit: 'شعبه ۲۶۴ دادگاه خانواده تهران',
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'مرجوعه قضایی ثبت شد · در دست تحقیق محلی و تنظیم گزارش برای دادگاه',
    createdAt: '۱۴۰۵/۰۸/۲۳',
    createdAtTimestamp: 1763060000000,
    source: 'manual',
    note: 'نامه مرجوعه قضایی از دادگاه خانواده در کلانتری ۱۱۸ ستارخان ثبت و به مأمور تحقیق ارجاع گردید.',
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
    trackingCode: 'SPR-۱۴۰۵-۳۹۱۲۰۴',
    caseTypeCode: 'CR-03',
    relatedCaseCodes: ['CR-28'],
    relatedCaseTitles: ['خسارت و تخریب اموال'],
    title: 'لوازم و داخل خودرو (ضبط و باتری)',
    station: 'کلانتری ۱۰۷ فلسطین',
    currentUnit: 'پلیس تخصصی آگاهی (شعبه سرقت لوازم خودرو)',
    targetReferralUnit: 'ریاست محترم پلیس آگاهی و شرکت بیمه ایران',
    status: 'active',
    preliminaryStatus: 'approved',
    stageLabel: 'انتقال از کلانتری ۱۰۷ فلسطین به پلیس تخصصی آگاهی و صدور گواهی بیمه',
    createdAt: '۱۴۰۵/۰۸/۲۳',
    createdAtTimestamp: 1763020000000,
    source: 'app',
    note: 'پلاک خودرو ثبت و از راهور و بیمه مرکزی استعلام شد. هم‌زمان خسارت شکستن شیشه هم در پرونده لحاظ شده است.',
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
        title: 'تایید اولیه کلانتری ۱۰۷ فلسطین و ثبت نهایی',
        unit: 'کلانتری ۱۰۷ فلسطین',
        actionStatus: 'approved',
        description: 'پرونده توسط افسر نگهبان کلانتری بررسی و تایید اولیه انجام و ثبت نهایی شد.',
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
    trackingCode: 'SPR-۱۴۰۵-۱۰۴۸۱۲',
    caseTypeCode: 'SV-01',
    title: 'گم شدن یک پلاک خودرو',
    station: 'کلانتری ۱۱۸ ستارخان',
    currentUnit: 'کلانتری ۱۱۸ ستارخان (مختومه)',
    targetReferralUnit: 'مرکز تعویض پلاک راهور',
    status: 'closed',
    preliminaryStatus: 'approved',
    stageLabel: 'مختومه · گواهی مفقودی پلاک صادر شد',
    createdAt: '۱۴۰۵/۰۷/۱۵',
    createdAtTimestamp: 1760500000000,
    source: 'manual',
    note: 'کد پرونده حضوری کلانتری ثبت و گواهی تعویض پلاک دریافت شد.',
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
          { label: 'کد پیگیری', value: 'SPR-۱۴۰۵-۱۰۴۸۱۲' },
          { label: 'نتیجه', value: 'صدور گواهی مفقودی تک‌پلاک' },
        ],
      },
    ],
  },
];

const INITIAL_NOTIFICATIONS: SepehrNotification[] = [
  {
    id: 'notif-init-1',
    caseId: 'sample-active-returned',
    trackingCode: 'SPR-۱۴۰۵-۴۱۷۸۹۰',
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
    trackingCode: 'SPR-۱۴۰۵-۳۹۱۲۰۴',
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
    trackingCode: 'SPR-۱۴۰۵-۴۳۰۰۱۲',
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

  // [API_INTEGRATION_POINT: SEPEHR_CASES_LIST]
  // در نسخه عملیاتی به جای localStorage و داده نمونه، فهرست پرونده‌ها از سرور دریافت شود:
  // await fetchSepehrCasesApi() -> GET /api/v1/sepehr/cases (مرجع: src/services/apiIntegrations.ts)
  const [cases, setCases] = useState<SepehrTrackedCase[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      // Preserve any user-created cases from v3 seamlessly alongside upgraded samples
      const prevRaw = localStorage.getItem(PREV_STORAGE_KEY);
      if (prevRaw) {
        const prevParsed = JSON.parse(prevRaw);
        if (Array.isArray(prevParsed)) {
          const userCreated = prevParsed.filter(
            (c: SepehrTrackedCase) =>
              typeof c?.id === 'string' && (c.id.startsWith('app-') || c.id.startsWith('manual-'))
          );
          if (userCreated.length > 0) {
            return [...userCreated, ...INITIAL_SAMPLE_CASES];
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
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_NOTIFICATIONS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      // ignore storage write error
    }
  }, [cases]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // ignore storage write error
    }
  }, [notifications]);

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

  const handleApprovePreliminary = (id: string) => {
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

        const newEvents: CaseTimelineEvent[] = [
          {
            id: `ev-appr-${Date.now()}`,
            date: todayPersian,
            time: nowTime,
            title: 'تایید کلانتری و ثبت نهایی پرونده',
            unit: item.station,
            actionStatus: 'approved',
            description: `پرونده توسط افسر نگهبان ${item.station} تایید و ثبت نهایی شد و به ${nextUnit} ارجاع گردید.`,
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

        return {
          ...item,
          preliminaryStatus: 'approved',
          currentUnit: nextUnit,
          stageLabel:
            issuedCertCount > 0
              ? `تایید کلانتری انجام شد · ${toPersianDigits(issuedCertCount)} گواهی رسمی زیر پرونده صادر شد`
              : `تایید کلانتری انجام شد · ثبت نهایی و ارجاع به ${nextUnit}`,
          certificates: updatedCerts,
          timeline: [...(item.timeline || []), ...newEvents],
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

        return {
          ...item,
          preliminaryStatus: 'approved',
          returnedQuestion: undefined,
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

  return (
    <div dir="rtl" className="min-h-screen w-full bg-[#F5F7FA]">
      {screen === 'login' && (
        <PoliceManLogin
          onLogin={() => setScreen('home')}
          onCancel={() => setScreen('home')}
        />
      )}

      {screen === 'home' && (
        <PoliceManHome
          onOpenSepehr={() => {
            setHubDefaultTab('home');
            setScreen('sepehr');
          }}
          onOpenLogin={() => setScreen('login')}
        />
      )}

      {screen === 'sepehr' && (
        <SepehrHub
          key={hubDefaultTab}
          initialTab={hubDefaultTab}
          onBackToHome={() => setScreen('home')}
          onStartWizard={(caseDef, options) => {
            setWizardCase(caseDef);
            setWizardForOther(Boolean(options?.forOther));
            setWizardResumeDraft(Boolean(options?.resumeDraft));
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
        />
      )}

      {screen === 'wizard' && wizardCase && (
        <SepehrWizard
          initialCase={wizardCase}
          initialForOther={wizardForOther}
          resumeDraft={wizardResumeDraft}
          onExit={() => {
            setWizardCase(null);
            setWizardResumeDraft(false);
            setHubDefaultTab('home');
            setScreen('sepehr');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onGoToCases={() => {
            setWizardCase(null);
            setHubDefaultTab('cases');
            setScreen('sepehr');
          }}
          onCaseSubmitted={handleAddCase}
          onApprovePreliminary={handleApprovePreliminary}
          onWithdrawCase={handleWithdrawCase}
          onSubmitCaseSurvey={handleSubmitCaseSurvey}
        />
      )}
    </div>
  );
}
