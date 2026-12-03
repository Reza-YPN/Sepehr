import { SepehrTrackedCase } from '../types/sepehr';
import { OfficerCaseAnalysis } from './officerCaseMeta';
import { toPersianDigits } from './validators';

export type InquiryScopeGroup = 'internal_faraja' | 'external_instant' | 'external_judicial';

export interface SystemInquiryDef {
  id: string;
  title: string;
  orgLabel: string;
  group: InquiryScopeGroup;
  requiresJudicialOrder: boolean;
  defaultFetched: boolean;
  sampleSummary: (item: SepehrTrackedCase) => string;
  detailText: (item: SepehrTrackedCase) => string;
}

export interface TaskStepDef {
  step: number;
  title: string;
  shortTitle: string;
  summary: string;
}

export const TASK_PROCESSING_STEPS: TaskStepDef[] = [
  {
    step: 1,
    title: 'ثبت اولیه و کلاسه',
    shortTitle: '۱. ثبت کلاسه',
    summary: 'تعیین مبدأ ورود (۱۱۰، حضوری، اپلیکیشن سپهر، مرجوعه قضایی، گزارش مأمور یا مردمی)',
  },
  {
    step: 2,
    title: 'تشخیص صلاحیت',
    shortTitle: '۲. صلاحیت',
    summary: 'تفکیک پرونده تخصصی (فتا / آگاهی) با تگ ارجاع فوری و رصد نتیجه در کلانتری مبدأ',
  },
  {
    step: 3,
    title: 'تزریق خودکار اقلام',
    shortTitle: '۳. اقلام خودکار',
    summary: 'فراخوانی هوشمند اقلام و استعلامات پایه متناسب با موضوع پیش از میز افسر',
  },
  {
    step: 4,
    title: 'احراز هویت و سوابق',
    shortTitle: '۴. احراز افراد',
    summary: 'هویت، سوابق کیفری، تکرار جرم، وضعیت تحت تعقیب (محرم) و پابند الکترونیک',
  },
  {
    step: 5,
    title: 'اخذ و تایید اظهارات',
    shortTitle: '۵. اظهارات',
    summary: 'شاکی، متشاکی، شهود و وکیل + اصالت‌سنجی و مصاحبه حضوری یا آنلاین',
  },
  {
    step: 6,
    title: 'مستندات و تحلیل تقرب',
    shortTitle: '۶. مستندات و تقرب',
    summary: 'استعلامات فنی/برون‌سازمانی، ادله دیجیتال و تحلیل مستقل تقرب با دستیار هوشمند',
  },
  {
    step: 7,
    title: 'تحقیق محلی و انتظامی',
    shortTitle: '۷. میدانی و انتظامی',
    summary: 'معاینه محلی، کروکی، بازبینی دوربین، دستگیری و کشف اموال با گشت هوشمند',
  },
  {
    step: 8,
    title: 'گزارش نهایی و قضایی',
    shortTitle: '۸. گزارش قاضی',
    summary: 'تجمیع جامع ماجرا، اظهارات، مستندات و تحقیقات در گزارش نهایی و ارسال قضایی',
  },
  {
    step: 9,
    title: 'عودت و اقدام قضایی',
    shortTitle: '۹. عودت و اقدام',
    summary: 'اجرای دستورات تکمیلی مقام قضایی در همان کلاسه تا مختومه شدن نهایی پرونده',
  },
];

export interface CasePersonProfile {
  id: string;
  roleLabel: string;
  fullName: string;
  nationalId: string;
  contact: string;
  address: string;
  criminalHistory: string;
  wantedStatus: string;
  repeatPattern: string;
  ankleMonitorStatus: string;
  riskFlag: 'clear' | 'attention' | 'alert';
}

export interface TagharobAxis {
  id: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  finding: string;
  matchLevel: 'high' | 'medium' | 'pending';
}

export interface SlaCaseDiagnostic {
  goldenTimeWindow: string;
  remainingTimeLabel: string;
  ruleApplied: string;
  delayClassification: 'on_track' | 'infra_bottleneck' | 'officer_action_needed';
  delayTitle: string;
  delayReason: string;
  sharedStationBottleneck?: string;
}

export interface OfficerCaseIntelligence {
  intakeChannel: string;
  hasPriorJudicialOrder: boolean;
  judicialFlowBadge: string;
  jurisdictionDecision: {
    inStationCompetence: boolean;
    targetSpecializedUnit: string;
    originTrackingStatus: string;
    canOneClickRoute: boolean;
  };
  currentTaskStep: number;
  sla: SlaCaseDiagnostic;
  matchedItems: { label: string; category: string; detail: string }[];
  persons: CasePersonProfile[];
  statementsSummary: {
    party: string;
    channel: string;
    authenticityStatus: string;
    excerpt: string;
  }[];
  tagharobAxes: TagharobAxis[];
  biologicalClock: {
    sleepPoint: string;
    movementCycle: string;
    analysisWindow: string;
  };
  digitalEvidence: {
    id: string;
    kind: 'گزارش اولیه' | 'معاینه و کروکی' | 'تصویر و فیلم' | 'صوت' | 'متن و متادیتا';
    title: string;
    source: string;
    available: boolean;
  }[];
  fieldInvestigationSteps: {
    id: string;
    label: string;
    detail: string;
    defaultDone: boolean;
  }[];
  enforcementActions: {
    id: string;
    label: string;
    detail: string;
    defaultDone: boolean;
  }[];
  smartPatrolStatus: string;
  returnCycleHistory: {
    cycleNo: number;
    authority: string;
    directive: string;
    status: string;
    date: string;
  }[];
}

export const SYSTEM_INQUIRY_CATALOG: SystemInquiryDef[] = [
  // 1. درونسازمانی فراجا (آنی و برخط)
  {
    id: 'inq-rahvar',
    title: 'گواهینامه و شماره‌گذاری (راهور)',
    orgLabel: 'پلیس راهور فراجا',
    group: 'internal_faraja',
    requiresJudicialOrder: false,
    defaultFetched: true,
    sampleSummary: (item) =>
      item.vehicleSmartInfo
        ? `پلاک ${item.vehicleSmartInfo.plateText} · ${item.vehicleSmartInfo.brandModel} (مالک تطبیق‌شده)`
        : 'استعلام وضعیت گواهینامه و مالکیت خودروی طرفین برخط',
    detailText: (item) =>
      item.vehicleSmartInfo
        ? `شماره شاسی ${item.vehicleSmartInfo.vin} و پلاک ${item.vehicleSmartInfo.plateText} با مالکیت شاکی تطبیق یافت؛ وضعیت توقیف: فاقد دستور قبلی.`
        : 'اطلاعات گواهینامه معتبر و فهرست وسایل نقلیه منتسب به کد ملی از بانک راهور دریافت شد.',
  },
  {
    id: 'inq-mahram',
    title: 'سامانه محرم (افراد و خودروهای تحت تعقیب)',
    orgLabel: 'سامانه محرم فراجا',
    group: 'internal_faraja',
    requiresJudicialOrder: false,
    defaultFetched: true,
    sampleSummary: (item) =>
      item.caseTypeCode === 'SV-27'
        ? 'دارای سابقه دستور جلب سیار فعال در سامانه محرم'
        : 'تطبیق هویتی شاکی و پلاک‌های مرتبط در فهرست تحت تعقیب',
    detailText: (item) =>
      item.caseTypeCode === 'SV-27'
        ? 'پرونده در لیست هشدار گشت‌های پلاک‌خوان و چهره‌زن آنلاین واحدهای گشتی ثبت و فعال شد.'
        : 'شاکی فاقد سوابق تحت تعقیب است؛ بررسی متشاکی یا پلاک مظنون جهت هشدار به خودروهای گشتی هوشمند آماده شد.',
  },
  {
    id: 'inq-event-bank',
    title: 'بانک رخدادهای سامانه (سوابق کلانتری‌ها)',
    orgLabel: 'بانک رخداد فراجا',
    group: 'internal_faraja',
    requiresJudicialOrder: false,
    defaultFetched: true,
    sampleSummary: () => 'بررسی پرونده‌های مشابه ۷ روز اخیر در حوزه استحفاظی',
    detailText: (item) =>
      `۲ رخداد هم‌محدوده در شعاع ۶۰۰ متری ${item.station} شناسایی شد؛ امکان تطبیق الگوی جرم وجود دارد.`,
  },
  {
    id: 'inq-passport',
    title: 'گذرنامه و تردد مرزی',
    orgLabel: 'پلیس مهاجرت و گذرنامه',
    group: 'internal_faraja',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'وضعیت اعتبار گذرنامه، خروج از کشور و ممنوع‌الخروجی',
    detailText: () =>
      'گذرنامه معتبر و بدون سابقه خروج در ۷۲ ساعت گذشته؛ درخواست ثبت مراقبت مرزی نیاز به دستور قضایی دارد.',
  },
  {
    id: 'inq-conscription',
    title: 'نظام وظیفه عمومی',
    orgLabel: 'سازمان وظیفه عمومی',
    group: 'internal_faraja',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'احراز وضعیت مشمولیت، غیبت یا معافیت افراد پرونده',
    detailText: () => 'وضعیت نظام وظیفه: دارای کارت پایان خدمت / فاقد غیبت ثبت‌شده.',
  },

  // 2. برونسازمانی — سیستمی / آنی
  {
    id: 'inq-sabt-ahval',
    title: 'ثبت احوال و وابستگان درجه یک',
    orgLabel: 'سازمان ثبت احوال کشور',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: true,
    sampleSummary: (item) =>
      `تطبیق هویت ${item.beneficiary?.fullName || 'شاکی'} (زنده، تصویر بیومتریک و بستگان)`,
    detailText: (item) =>
      `کد ملی ${toPersianDigits(item.beneficiary?.nationalId || '0081234567')} تایید شد؛ مشخصات پدر (${item.submitter?.fatherName || 'حسین'}) و بستگان درجه یک جهت نیاز در پرونده آماده است.`,
  },
  {
    id: 'inq-sanhab',
    title: 'بیمه مرکزی (سنهاب) و سوابق خسارت',
    orgLabel: 'بیمه مرکزی ج.ا.ا',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: (item) =>
      item.vehicleSmartInfo
        ? `${item.vehicleSmartInfo.insurance.companyName || 'بیمه معتبر'} · بررسی سابقه خسارت تکراری`
        : 'استعلام سوابق بیمه‌نامه شخص ثالث، بدنه و خسارت‌های قبلی',
    detailText: (item) =>
      item.vehicleSmartInfo
        ? `${item.vehicleSmartInfo.insurance.alertMessage} (شماره بیمه‌نامه ${item.vehicleSmartInfo.insurance.policyNumber || 'ثبت‌شده'})؛ فاقد تعدد خسارت مشکوک.`
        : 'بیمه‌نامه فعال و بدون پرونده خسارت تکراری در ۶ ماه اخیر استعلام شد.',
  },
  {
    id: 'inq-post',
    title: 'شرکت ملی پست (کد پستی و اصالت نشانی)',
    orgLabel: 'شرکت ملی پست',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'انطباق کد پستی ۱۰ رقمی با مختصات مکانی محل وقوع / اقامت',
    detailText: (item) =>
      `نشانی محل در محدوده استحفاظی ${item.station} با مختصات جغرافیایی شبکه ملی پست تطبیق داده شد.`,
  },
  {
    id: 'inq-municipality',
    title: 'شهرداری (دوربین‌های شهری و اطلاعات محیطی)',
    orgLabel: 'شهرداری / کنترل ترافیک',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'موقعیت دوربین‌های تقاطع، لاین‌ها و پلاک‌خوان‌های محیطی پیرامون صحنه',
    detailText: () =>
      '۳ دوربین نظارتی و پلاک‌خوان شهرداری در فاصله ۵۰ تا ۲۲۰ متری صحنه شناسایی و برش زمانی ذخیره شد.',
  },
  {
    id: 'inq-power',
    title: 'اداره برق (وضعیت روشنایی معابر زمان حادثه)',
    orgLabel: 'شرکت توزیع نیروی برق',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'گزارش خاموشی، افت ولتاژ یا روشنایی چراغ‌های معبر در زمان وقوع',
    detailText: () =>
      'در بازه وقوع حادثه هیچ قطعی شبکه ثبت نشده؛ ۲ پایه روشنایی ضلع شرقی معبر نیاز به بررسی میدانی دارد.',
  },
  {
    id: 'inq-guild-cctv',
    title: 'اصناف و اماکن (دوربین‌های مداربسته مغازه و مجتمع)',
    orgLabel: 'اتاق اصناف / اماکن',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'شناسایی واحدهای صنفی دارای دوربین مداربسته مشرف به مسیر فرار',
    detailText: () =>
      '۴ واحد صنفی مشرف به معبر دارای دوربین دید در شب با ذخیره ۱۴ روزه ثبت و جهت بازبینی مشخص شد.',
  },
  {
    id: 'inq-hospital',
    title: 'بیمارستان و مراکز درمانی (پذیرش اورژانس)',
    orgLabel: 'اورژانس / دانشگاه علوم پزشکی',
    group: 'external_instant',
    requiresJudicialOrder: false,
    defaultFetched: false,
    sampleSummary: () => 'استعلام زمان مراجعه مصدوم و ثبت اولیه تریاژ اورژانس',
    detailText: () =>
      'پذیرش اورژانس با کد تریاژ مربوط به زمان حادثه تطبیق یافت و خلاصه برگ معاینه اولیه استعلام شد.',
  },

  // 3. برونسازمانی — نیازمند دستور قضایی
  {
    id: 'inq-judiciary',
    title: 'قوه قضائیه (ساما، ثنا، زندان‌ها و بانک پابند)',
    orgLabel: 'مرکز آمار و فناوری قوه قضائیه',
    group: 'external_judicial',
    requiresJudicialOrder: true,
    defaultFetched: false,
    sampleSummary: () => 'استعلام پرونده‌های باز، نشانی ثنا، سابقه زندان و پابند الکترونیک',
    detailText: (item) =>
      item.judicialDirectiveNumber
        ? `مکاتبه با کد دستور ${item.judicialDirectiveNumber} ثبت شد: وضعیت ثنا فعال، فاقد مرخصی زندان؛ بررسی تقرب پابند در محدوده انجام شد.`
        : 'درخواست مکاتبه سیستمی با ساما/ثنا و بانک پابندهای الکترونیک آماده ارسال با دستور مقام قضایی است.',
  },
  {
    id: 'inq-forensic',
    title: 'پزشکی قانونی (معاینات بالینی و محلی)',
    orgLabel: 'سازمان پزشکی قانونی',
    group: 'external_judicial',
    requiresJudicialOrder: true,
    defaultFetched: false,
    sampleSummary: () => 'ارجاع و دریافت نظریه تخصصی صدمات، طول درمان و معاینه صحنه',
    detailText: () =>
      'معرفی‌نامه الکترونیکی به پزشکی قانونی ارسال و پرونده در صف دریافت پاسخ نظریه بالینی قرار گرفت.',
  },
  {
    id: 'inq-operators',
    title: 'اپراتورهای همراه (همراه اول / ایرانسل / رایتل)',
    orgLabel: 'اپراتورهای تلفن همراه',
    group: 'external_judicial',
    requiresJudicialOrder: true,
    defaultFetched: false,
    sampleSummary: () => 'دکل‌های BTS، موقعیت مکانی-زمانی، پرینت تماس/پیامک و گوشی اطرافیان',
    detailText: () =>
      'استعلام آنتن‌دهی BTS محدوده و هم‌مسیرهای موبایل در بازه ±۴۵ دقیقه حادثه با دستور قضایی ثبت شد.',
  },
  {
    id: 'inq-ridehailing',
    title: 'اسنپ، تپسی و پلتفرم‌های خدمات‌رسان',
    orgLabel: 'پلتفرم‌های حمل‌ونقل آنلاین',
    group: 'external_judicial',
    requiresJudicialOrder: true,
    defaultFetched: false,
    sampleSummary: () => 'سفرهای ثبت‌شده، مشخصات راننده و مسیر GPS در مبدا/مقصد حادثه',
    detailText: () =>
      'فهرست سفرهای اینترنتی پایان‌یافته یا آغازشده در شعاع ۲۰۰ متری صحنه در بازه جرم استعلام شد.',
  },
  {
    id: 'inq-bank-deed',
    title: 'شبکه بانکی و ثبت اسناد و املاک',
    orgLabel: 'بانک مرکزی (شاپرک) و ثبت اسناد',
    group: 'external_judicial',
    requiresJudicialOrder: true,
    defaultFetched: false,
    sampleSummary: () => 'ردیابی تراکنش مشکوک، مسدودسازی حساب مقصد و اصالت اسناد ملکی',
    detailText: () =>
      'مسیر تراکنش کارت/شبا و سوابق پلاک ثبتی ملک جهت انعکاس در گزارش قضایی استعلام شد.',
  },
  {
    id: 'inq-education',
    title: 'آموزش و پرورش و دانشگاه‌ها',
    orgLabel: 'وزارت آموزش و پرورش / علوم',
    group: 'external_judicial',
    requiresJudicialOrder: true,
    defaultFetched: false,
    sampleSummary: () => 'استعلام حضور یا سوابق دانش‌آموزی/دانشجویی در پرونده‌های مرتبط',
    detailText: () => 'گواهی اشتغال به تحصیل و ساعت حضور/غیاب در بازه زمانی استعلام شد.',
  },
];

export const STATION_SLA_OVERVIEW = {
  stationGoldenCompliance: '۹۱٪',
  avgTriageMinutes: '۱۸ دقیقه',
  activeInfrastructuralBottlenecks: [
    {
      id: 'bn-operators',
      title: 'کندی پاسخ سرویس متادیتای اپراتورهای همراه',
      affectedStations: 'کلانتری ۱۲۶ تهرانپارس · کلانتری ۱۰۷ فلسطین · کلانتری ونک',
      classification: 'نقص زیرساختی مشترک (غیرمرتبط با عملکرد افسر)',
      recommendation: 'ثبت خودکار عذر موجه در کارنامه SLA مأمورین ۳ کلانتری و پیگیری فنی ستادی',
    },
    {
      id: 'bn-judiciary-return',
      title: 'تاخیر همگام‌سازی عودت ابلاغیه از ثنا در ساعات اوج',
      affectedStations: 'کلانتری ۱۱۸ ستارخان · کلانتری ۱۰۷ فلسطین',
      classification: 'تاخیر سرویس برون‌سازمانی',
      recommendation: 'بازبینی زمان طلایی پرونده‌های مرجوعه با محاسبه خودکار زمان قطعی سرویس',
    },
  ],
};

export function buildOfficerCaseIntelligence(
  item: SepehrTrackedCase,
  meta: OfficerCaseAnalysis
): OfficerCaseIntelligence {
  const code = item.caseTypeCode || '';
  const isJudicialCode =
    meta.outsourceCategory === 'judicial' ||
    Boolean(item.judicialDirectiveNumber) ||
    code === 'SV-27' ||
    code === 'SV-17';
  const isCyber = meta.outsourceCategory === 'fata';
  const isMajorAgahi = meta.outsourceCategory === 'agahi';

  // 1. Entry source & judicial directive split
  let intakeChannel = 'خوداظهاری شهروند در سامانه سپهر (پیش از مراجعه حضوری)';
  let hasPriorJudicialOrder = false;
  if (isJudicialCode || item.source === 'manual') {
    intakeChannel = 'مرجوعه و دستور قضایی قبلی (ثبت سیستمی / دبیرخانه)';
    hasPriorJudicialOrder = true;
  } else if (meta.priority === 'urgent') {
    intakeChannel = 'گزارش فوری ۱۱0 و ثبت تکمیلی در کلانتری مجازی';
  } else if (code === 'SV-40' || code === 'SV-29') {
    intakeChannel = 'مراجعه حضوری / دفتر خدمات الکترونیک (پلیس+۱۰)';
  }

  const judicialFlowBadge = hasPriorJudicialOrder
    ? 'دارای دستور قضایی قبلی (مرجوعه / حکم اجرا)'
    : 'فاقد دستور قضایی قبلی · نیازمند اخذ دستور قضایی در صورت استعلام فنی یا جلب';

  // 2. Specialized jurisdiction routing & origin visibility
  const inStationCompetence = !isCyber && !isMajorAgahi;
  const targetSpecializedUnit = isCyber
    ? 'پلیس تخصصی فتا (جرایم سایبری و فضای مجازی)'
    : isMajorAgahi
    ? 'پلیس تخصصی آگاهی (سرقت کلان / جرایم تخصصی)'
    : item.station;

  let originTrackingStatus = 'پرونده در صلاحیت مستقیم کلانتری است';
  if (isCyber || isMajorAgahi) {
    if (item.preliminaryStatus === 'pending_station') {
      originTrackingStatus =
        'آماده ارجاع فوری با تگ تخصصی — نتیجه پذیرش یا رد توسط پلیس تخصصی برای کلانتری مبدأ قابل رصد است';
    } else if (item.outsourcedAuthorityLabel) {
      originTrackingStatus = `ارجاع‌شده به ${targetSpecializedUnit} · وضعیت فعلی: پذیرش‌شده در صف تخصصی (قابل رصد توسط ${item.station})`;
    } else {
      originTrackingStatus = `نیازمند تگ ارجاع تخصصی به ${targetSpecializedUnit} با حفظ ردیابی نتیجه`;
    }
  }

  // 3. Task Processing step calculation (1..9)
  let currentTaskStep = 3;
  if (item.status === 'closed' || item.status === 'withdrawn') {
    currentTaskStep = 9;
  } else if ((item.judicialRecords && item.judicialRecords.length > 0) || item.judicialDirectiveNumber) {
    currentTaskStep = 9;
  } else if (item.outsourceRefCode) {
    currentTaskStep = 8;
  } else if (item.preliminaryStatus === 'approved' && meta.handlingScope === 'outsourced') {
    currentTaskStep = 6;
  } else if (item.preliminaryStatus === 'approved') {
    currentTaskStep = 5;
  } else if (item.preliminaryStatus === 'returned_to_citizen') {
    currentTaskStep = 5;
  } else if (item.preliminaryStatus === 'pending_station') {
    currentTaskStep = isCyber || isMajorAgahi ? 2 : 3;
  }

  // 4. SLA Golden Time & Infrastructure Delay Diagnostics
  let sla: SlaCaseDiagnostic = {
    goldenTimeWindow: '۴۸ ساعت (فرآیند عادی کلانتری)',
    remainingTimeLabel: '۳۱ ساعت و ۲۰ دقیقه باقی‌مانده',
    ruleApplied: 'پایش زمان‌بندی استاندارد کلانتری',
    delayClassification: 'on_track',
    delayTitle: 'در مهلت طلایی رسیدگی',
    delayReason: 'تمامی استعلامات پایه بدون خطا دریافت شده و پرونده در نوبت طبیعی افسر قرار دارد.',
  };

  if (meta.priority === 'urgent' || code === 'CR-19') {
    sla = {
      goldenTimeWindow: 'زمان طلایی ۶ ساعته (پنجره محو آثار و ادله)',
      remainingTimeLabel:
        item.preliminaryStatus === 'returned_to_citizen' ? '۰۱:۴۵ تا پایان مهلت طلایی' : '۰۳:۱۰ باقی‌مانده',
      ruleApplied: 'قاعده زمان طلایی (Golden Time) · فوریت ادله',
      delayClassification: 'officer_action_needed',
      delayTitle: 'نیازمند اقدام سریع افسر / تکمیل شاکی',
      delayReason: 'پرونده جراحت بدنی یا فوریت میدانی مشمول زمان طلایی حفظ ادله است.',
    };
  } else if (isCyber || code === 'CR-24') {
    sla = {
      goldenTimeWindow: 'زمان طلایی ۱۲ ساعته (انسداد و ردپای سایبری)',
      remainingTimeLabel: '۰۸:۱۵ تا پایان مهلت طلایی',
      ruleApplied: 'قاعده پنجره شکسته و زمان طلایی فتا',
      delayClassification: 'infra_bottleneck',
      delayTitle: 'تاخیر غیرعملیاتی: کندی پاسخ استعلام اپراتور',
      delayReason:
        'استعلام دکل/سیم‌کارت از سرویس برون‌سازمانی با تاخیر مواجه شده است؛ تاخیر متوجه افسر کلانتری نیست.',
      sharedStationBottleneck: 'گره مشترک با کلانتری ۱۰۷ و ونک در سرویس اپراتور — ثبت خودکار گزارش فنی',
    };
  } else if (item.status === 'closed' || item.status === 'withdrawn') {
    sla = {
      goldenTimeWindow: 'مختومه درون مهلت SLA',
      remainingTimeLabel: 'تکمیل‌شده',
      ruleApplied: 'بایگانی مطابق استاندارد زمانی',
      delayClassification: 'on_track',
      delayTitle: 'تکمیل در زمان مقرر',
      delayReason: 'پرونده بدون عبور از سقف مجاز زمانی مختومه شده است.',
    };
  }

  // 5. Case-matched items (اقلام متناسب با موضوع)
  const matchedItems: OfficerCaseIntelligence['matchedItems'] = [];
  if (item.vehicleSmartInfo) {
    matchedItems.push({
      label: 'خودروی موضوع پرونده',
      category: 'خودرو (راهور و سنهاب)',
      detail: `${item.vehicleSmartInfo.brandModel} (${item.vehicleSmartInfo.color}) · پلاک ${item.vehicleSmartInfo.plateText}`,
    });
  }
  if (code === 'CR-03' || item.title.includes('سرقت') || item.title.includes('لوازم')) {
    matchedItems.push(
      {
        label: 'اموال مسروقه ثبت‌شده',
        category: 'اموال مسروقه',
        detail: 'ضبط و سیستم صوتی خودرو + باتری و متعلقات شیشه شکسته',
      },
      {
        label: 'آلات و ادوات احتمالی جرم',
        category: 'آلات و ادوات جرم',
        detail: 'ابزار تخریب قفل/شیشه — نیازمند بررسی اثر انگشت در معاینه محلی',
      }
    );
  } else if (code === 'CR-24') {
    matchedItems.push({
      label: 'ابزار و ادله ارتباطی',
      category: 'ادوات ارتباطی',
      detail: 'سیم‌کارت مزاحم، لاگ تماس‌ها و اسکرین‌شات پیامک‌های تهدیدآمیز',
    });
  } else if (code === 'CR-19') {
    matchedItems.push({
      label: 'وضعیت صدمات و البسه',
      category: 'آثار بدنی و ادله',
        detail: 'معاینه آثار کبودی، برگ تریاژ بیمارستان و احتمال وجود آلت جرح',
    });
  } else if (code === 'SV-02') {
    matchedItems.push({
      label: 'اقلام جابه‌جایی مجاز',
      category: 'بار و اثاثیه منزل',
      detail: 'لوازم خانگی مندرج در بارنامه از تهرانپارس به ونک با پلاک حامل ثبت‌شده',
    });
  } else {
    matchedItems.push({
      label: 'موضوع و اقلام پایه پرونده',
      category: 'اقلام متناسب با کلاسه',
      detail: item.note || item.title,
    });
  }

  // 6. Persons & automatic criminal/warrant/ankle-monitor/repeat profiling
  const complainantName = item.beneficiary?.fullName || item.submitter?.fullName || 'شاکی احرازشده';
  const complainantId = toPersianDigits(item.beneficiary?.nationalId || '0081234567');
  const persons: CasePersonProfile[] = [
    {
      id: 'per-complainant',
      roleLabel: 'شاکی / متقاضی',
      fullName: complainantName,
      nationalId: complainantId,
      contact: item.submitter?.mobile || '۰۹۹۳۴۸۳۰۳۱۷',
      address: `محدوده استحفاظی ${item.station}`,
      criminalHistory: 'فاقد سابقه کیفری موثر',
      wantedStatus: 'عدم شمول در سامانه محرم',
      repeatPattern: 'شاکی عادی (فاقد الگوی شکایت‌های تکراری/حرفه‌ای)',
      ankleMonitorStatus: 'ندارد',
      riskFlag: 'clear',
    },
  ];

  if (item.beneficiary?.isSelf === false && item.submitter) {
    persons.push({
      id: 'per-rep',
      roleLabel: 'نماینده حقوقی / وکیل',
      fullName: item.submitter.fullName,
      nationalId: 'تطبیق‌شده با وکالت‌نامه / شاهکار',
      contact: item.submitter.mobile,
      address: 'ثبت‌شده در سامانه ثنا',
      criminalHistory: 'احراز صلاحیت وکالت / نمایندگی',
      wantedStatus: 'فاقد سوابق منفی',
      repeatPattern: 'نماینده قانونی پرونده',
      ankleMonitorStatus: 'ندارد',
      riskFlag: 'clear',
    });
  }

  if (item.caseTypeCode?.startsWith('CR-') || code === 'SV-27') {
    persons.push({
      id: 'per-suspect',
      roleLabel: code === 'SV-27' ? 'محکوم‌علیه / متهم تحت جلب' : 'متشاکی / مظنون اولیه',
      fullName:
        code === 'SV-27'
          ? 'فرد دارای حکم جلب سیار (مطابق برگ جلب پیوست)'
          : 'مظنون در دست شناسایی (از طریق تقرب دوربین و BTS)',
      nationalId: code === 'SV-27' ? '۰۰۹۴۱۲۸۷۶۳' : 'در حال تطبیق تقرب',
      contact: code === 'CR-24' ? 'خط مزاحم ۰۹۱۲***۴۸۲۱' : 'نامشخص / استعلام اپراتور',
      address: 'محدوده تردد شبانه استخراجی در ساعت بیولوژیکی',
      criminalHistory:
        code === 'SV-27'
          ? 'دارای سابقه کیفری قبلی و رای قطعی شعبه ۴ دادیاری'
          : '۱ سابقه مرتبط سرقت/مزاحمت در بانک رخداد کلانتری‌ها',
      wantedStatus:
        code === 'SV-27'
          ? 'ثبت‌شده در سامانه محرم (فعال روی گشت‌های پلاک‌خوان و چهره‌زن)'
          : 'در حال بررسی تطبیق در سامانه محرم',
      repeatPattern:
        code === 'CR-03'
          ? 'هشدار احتمالی متهم حرفه‌ای (تکرار وقوع مشابه در منطقه)'
          : 'بررسی تکرار جرم در ۴ کلانتری هم‌جوار',
      ankleMonitorStatus:
        code === 'CR-03'
          ? 'پایش تقرب: ۱ فرد دارای پابند الکترونیک در شعاع ۳۰۰ متری زمان سرقت شناسایی شد'
          : 'پابند فعال ثبت نشده است',
      riskFlag: code === 'SV-27' || code === 'CR-03' ? 'alert' : 'attention',
    });

    const enteredWitnesses = (item.witnesses || []).filter(
      (w) =>
        Boolean(w?.fullName?.trim()) ||
        Boolean(w?.nationalId?.trim()) ||
        Boolean(w?.mobile?.trim()) ||
        Boolean(w?.relationOrDesc?.trim())
    );

    if (enteredWitnesses.length > 0) {
      enteredWitnesses.forEach((w, idx) => {
        persons.push({
          id: `per-witness-${idx + 1}`,
          roleLabel: idx === 0 ? 'شاهد اول معرفی‌شده' : 'شاهد دوم معرفی‌شده',
          fullName: w.fullName?.trim() || 'ثبت‌نشده',
          nationalId: w.nationalId?.trim()
            ? toPersianDigits(w.nationalId.trim())
            : 'درج‌نشده توسط متقاضی',
          contact: w.mobile?.trim()
            ? toPersianDigits(w.mobile.trim())
            : 'درج‌نشده توسط متقاضی',
          address: `معرفی‌شده در پرونده — حوزه ${item.station}`,
          criminalHistory: 'استعلام عادی گواه/شاهد در سامانه',
          wantedStatus: 'فاقد سوابق منفی',
          repeatPattern: w.relationOrDesc?.trim() || 'شاهد عینی معرفی‌شده توسط شاکی',
          ankleMonitorStatus: 'ندارد',
          riskFlag: 'clear',
        });
      });
    } else {
      persons.push({
        id: 'per-witness',
        roleLabel: 'شاهد / مطلع محلی',
        fullName: 'کسبه یا همسایه مشرف به محل وقوع',
        nationalId: 'در انتظار ثبت اطلاعات شاهد در تحقیق محلی',
        contact: 'ثبت از طریق فرم تحقیق میدانی',
        address: `مجاور صحنه حادثه — حوزه ${item.station}`,
        criminalHistory: 'مطلع محل',
        wantedStatus: 'عادی',
        repeatPattern: 'شاهد عینی',
        ankleMonitorStatus: 'ندارد',
        riskFlag: 'clear',
      });
    }
  } else {
    const enteredWitnesses = (item.witnesses || []).filter(
      (w) =>
        Boolean(w?.fullName?.trim()) ||
        Boolean(w?.nationalId?.trim()) ||
        Boolean(w?.mobile?.trim()) ||
        Boolean(w?.relationOrDesc?.trim())
    );
    enteredWitnesses.forEach((w, idx) => {
      persons.push({
        id: `per-witness-${idx + 1}`,
        roleLabel: idx === 0 ? 'شاهد اول معرفی‌شده' : 'شاهد دوم معرفی‌شده',
        fullName: w.fullName?.trim() || 'ثبت‌نشده',
        nationalId: w.nationalId?.trim()
          ? toPersianDigits(w.nationalId.trim())
          : 'درج‌نشده توسط متقاضی',
        contact: w.mobile?.trim()
          ? toPersianDigits(w.mobile.trim())
          : 'درج‌نشده توسط متقاضی',
        address: `معرفی‌شده در پرونده — حوزه ${item.station}`,
        criminalHistory: 'استعلام عادی گواه/شاهد در سامانه',
        wantedStatus: 'فاقد سوابق منفی',
        repeatPattern: w.relationOrDesc?.trim() || 'شاهد معرفی‌شده توسط متقاضی',
        ankleMonitorStatus: 'ندارد',
        riskFlag: 'clear',
      });
    });
  }

  // 7. Independent Tagharob (Proximity) & Biological Clock
  const tagharobAxes: TagharobAxis[] = [
    {
      id: 'tagh-ankle',
      title: 'تقرب افراد و پابند الکترونیک با محل وقوع',
      subtitle: 'تطبیق موقعیت لحظه‌ای محکومین دارای پابند با صحنه جرم',
      statusLabel: code === 'CR-03' ? '۱ همپوشانی مکانی-زمانی' : 'پایش‌شده',
      finding:
        code === 'CR-03'
          ? 'تلاقی مختصات ۱ فرد دارای پابند الکترونیک (سابقه سرقت لوازم خودرو) در فاصله ۲۸۰ متری ساعت ۰۲:۱۰ تا ۰۲:۳۵ شب.'
          : 'تقاطع‌گیری با بانک سازمان زندان‌ها انجام شد؛ همپوشانی پابند در شعاع ۳۰۰ متری صحنه در بازه وقوع دیده نشد.',
      matchLevel: code === 'CR-03' ? 'high' : 'medium',
    },
    {
      id: 'tagh-mobile',
      title: 'تقرب موبایل‌ها (BTS، هم‌مسیر و شبکه اطرافیان)',
      subtitle: 'شناسایی سیم‌کارت‌های هم‌مکان و ردیابی از طریق اطرافیان در صورت خاموشی گوشی متهم',
      statusLabel: code === 'CR-24' || code === 'CR-03' ? 'تقاطع آماده تحلیل' : 'در انتظار دستور BTS',
      finding:
        code === 'CR-24'
          ? 'تلاقی ۲ آنتن BTS خط مزاحم با محدوده شرق تهران؛ در صورت خاموشی خط اصلی، آنتن‌دهی گوشی‌های هم‌مسیر درجه یک قابل ردیابی است.'
          : 'امکان استخراج خطوط هم‌زمان در دکل BTS صحنه و ردیابی از طریق گوشی اطرافیان در صورت خاموش شدن دستگاه متهم.',
      matchLevel: code === 'CR-24' ? 'high' : 'pending',
    },
    {
      id: 'tagh-plate',
      title: 'تقرب خودرو و دوربین‌های پلاک‌خوان',
      subtitle: 'تطبیق تردد خودروها در لاین‌ها و دوربین‌های شهری با ساعت وقوع',
      statusLabel: item.vehicleSmartInfo || code === 'CR-03' ? 'تطبیق لاین تردد' : 'پایش پیرامونی',
      finding: item.vehicleSmartInfo
        ? `ثبت تردد خودروی ${item.vehicleSmartInfo.plateText} و ۲ خودروی عبوری مشکوک در لاین کندرو محدوده ${item.station} در بازه حادثه.`
        : `دوربین‌های پلاک‌خوان تقاطع‌های خروجی محدوده ${item.station} برای تطبیق با ساعت وقوع مشخص شده‌اند.`,
      matchLevel: item.vehicleSmartInfo ? 'high' : 'medium',
    },
    {
      id: 'tagh-arrest',
      title: 'تقرب دستگیری (پاتوق‌ها و شبکه همدستان)',
      subtitle: 'تخمین نقاط تجمع و مسیرهای تردد جهت عملیات دستگیری',
      statusLabel: code === 'SV-27' ? 'نقاط پاتوق استخراج‌شده' : 'تکمیل‌پس از احراز مظنون',
      finding:
        code === 'SV-27'
          ? 'تحلیل تلاقی تماس‌های قبلی و نشانی‌های ثبت‌شده نشان‌دهنده ۲ محدوده پاتوق محتمل در شرق و مرکز تهران جهت اعزام واحد دستگیری است.'
          : 'با تلفیق گره‌های BTS و سوابق بانک رخداد، شبکه همدستان و پاتوق‌های محتمل برای گشت عملیات ترسیم می‌شود.',
      matchLevel: code === 'SV-27' ? 'high' : 'pending',
    },
  ];

  const biologicalClock = {
    sleepPoint:
      code === 'SV-27'
        ? 'محل استراحت شبانه متواتر ۷ شب اخیر: محدوده شرق تهران (بازه ۰۱:۰۰ تا ۰۶:۴۵ بامداد)'
        : 'بازه ۲۳:۳۰ تا ۰۶:۳۰ صبح (الگوی استراحت شبانه بر مبنای آخرین دکل و تردد ثبت‌شده)',
    movementCycle:
      code === 'SV-27'
        ? 'خروج منظم ساعت ۰۸:۱۵ از محدوده سکونت، تردد میانه روز در محور انقلاب و بازگشت ۲۰:۳۰'
        : 'چرخه فعالیت روزانه قابل استخراج از ترکیب تردد پلاک‌خوان، تراکنش و آنتن‌دهی ۷ روز گذشته',
    analysisWindow: 'تحلیل جامع زمان، مکان، افراد و اموال در بازه ۷ روز منتهی به رخداد',
  };

  // 8. Digital Evidence (with صوت fixed properly)
  const digitalEvidence: OfficerCaseIntelligence['digitalEvidence'] = [
    {
      id: 'ev-init',
      kind: 'گزارش اولیه',
      title: 'برگ گزارش اولیه ثبت کلاسه و مشخصات مبدأ',
      source: 'سامانه سپهر / کلانتری',
      available: true,
    },
    {
      id: 'ev-scene',
      kind: 'معاینه و کروکی',
      title: 'گزارش معاینه محلی و کروکی صحنه وقوع',
      source: 'افسر تحقیق کلانتری',
      available: code !== 'CR-24' && code !== 'SV-02',
    },
    {
      id: 'ev-video',
      kind: 'تصویر و فیلم',
      title: 'فیلم دوربین مداربسته شهرداری، اصناف و دوربین شخصی',
      source: 'شهرداری / کسبه / شاکی',
      available: code === 'CR-03' || code === 'CR-19',
    },
    {
      id: 'ev-audio',
      kind: 'صوت',
      title: 'فایل صوتی مکالمات، اظهارات ضبط‌شده یا گزارش تماس ۱۱۰',
      source: 'مرکز فوریت ۱۱0 / شاکی',
      available: code === 'CR-24' || code === 'CR-19',
    },
    {
      id: 'ev-meta',
      kind: 'متن و متادیتا',
      title: 'متادیتای پیامک‌ها، اسناد دیجیتال و هدر تماس‌ها',
      source: 'فایل پیوست شاکی / اپراتور',
      available: code === 'CR-24' || Boolean(item.vehicleSmartInfo),
    },
  ];

  // 9. Field Investigation & Enforcement checklist
  const fieldInvestigationSteps: OfficerCaseIntelligence['fieldInvestigationSteps'] = [
    {
      id: 'fld-visit',
      label: 'حضور در صحنه و تنظیم گزارش معاینه محلی',
      detail: `بررسی فیزیکی محدوده ${item.station} و ثبت آثار مشهود`,
      defaultDone: item.preliminaryStatus === 'approved' && code === 'SV-17',
    },
    {
      id: 'fld-croquis',
      label: 'ترسیم کروکی صحنه و زوایای دید',
      detail: 'تعیین جهت فرار، محل توقف خودرو یا نقطه درگیری',
      defaultDone: false,
    },
    {
      id: 'fld-cctv',
      label: 'بازبینی و جمع‌آوری دوربین مداربسته (شهرداری، مغازه، منزل)',
      detail: 'تحویل حافظه یا برش زمانی پیش از بازنویسی (Overwrite)',
      defaultDone: false,
    },
    {
      id: 'fld-neighbors',
      label: 'تحقیق از همسایگان، کسبه و مطلعین محلی',
      detail: 'ثبت مشخصات و اظهارات شاهدان عینی پیرامون صحنه',
      defaultDone: code === 'SV-17',
    },
    {
      id: 'fld-env',
      label: 'بررسی شرایط محیطی (نقاط کور و وضعیت روشنایی معبر)',
      detail: 'انطباق با گزارش اداره برق و شناسایی نقاط فاقد پوشش دوربین',
      defaultDone: false,
    },
  ];

  const enforcementActions: OfficerCaseIntelligence['enforcementActions'] = [
    {
      id: 'enf-arrest',
      label: 'دستگیری متهم (مبتنی بر تقرب، نقطه خواب و ساعت بیولوژیکی)',
      detail:
        code === 'SV-27'
          ? 'اعزام اکیپ اجرا بر اساس حکم جلب سیار و پاتوق استخراج‌شده'
          : 'اعزام تیم عملیاتی پس از تثبیت موقعیت و اخذ دستور قضایی',
      defaultDone: false,
    },
    {
      id: 'enf-seize-goods',
      label: 'کشف اموال مسروقه و ضبط آلات و ادوات جرم',
      detail: 'تنظیم صورت‌جلسه کشف و الصاق به اقلام پرونده',
      defaultDone: false,
    },
    {
      id: 'enf-seize-car',
      label: 'توقیف خودرو یا اموال مرتبط در سامانه راهور و محرم',
      detail: item.vehicleSmartInfo
        ? `آماده ثبت وضعیت برای پلاک ${item.vehicleSmartInfo.plateText}`
        : 'درج مشخصات وسیله نقلیه در لیست هشدار گشت‌ها',
      defaultDone: false,
    },
    {
      id: 'enf-escort',
      label: 'اعزام و بدرقه متهم به مرجع قضایی / زندان',
      detail: 'ثبت تحویل رسمی و اخذ رسید مرجع قضایی',
      defaultDone: false,
    },
  ];

  const smartPatrolStatus =
    code === 'SV-27' || Boolean(item.vehicleSmartInfo)
      ? 'متصل به گشت خودرویی و موتورسیکلت پلاک‌خوان و چهره‌زن آنلاین (هشدار خودکار سامانه محرم فعال)'
      : 'آماده ارسال مشخصات پلاک و تصویر متهم به واحدهای گشتی مجهز به دوربین پلاک‌خوان/چهره‌زن';

  const returnCycleHistory: OfficerCaseIntelligence['returnCycleHistory'] = [];
  if (isJudicialCode || (item.judicialRecords && item.judicialRecords.length > 0)) {
    returnCycleHistory.push({
      cycleNo: 1,
      authority: item.targetReferralUnit || 'شعبه دادیاری / دادگاه صالح',
      directive:
        item.judicialDirectiveNumber
          ? `دستور قضایی شماره ${item.judicialDirectiveNumber}: تکمیل تحقیق محلی، جلب یا ابلاغ و اعاده نتیجه`
          : 'اجرای دستور قضایی اولیه و گزارش نتیجه به مرجع صادرکننده در همین کلاسه',
      status: item.status === 'closed' ? 'اجرا و مختومه شد' : 'در حال اجرا و پیگیری کلانتری',
      date: item.createdAt,
    });
  }

  return {
    intakeChannel,
    hasPriorJudicialOrder,
    judicialFlowBadge,
    jurisdictionDecision: {
      inStationCompetence,
      targetSpecializedUnit,
      originTrackingStatus,
      canOneClickRoute: !inStationCompetence && item.status === 'active',
    },
    currentTaskStep,
    sla,
    matchedItems,
    persons,
    statementsSummary: [
      {
        party: `شاکی (${complainantName})`,
        channel: 'خوداظهاری سامانه سپهر · تکمیل در کلانتری',
        authenticityStatus:
          item.preliminaryStatus === 'returned_to_citizen'
            ? 'نیازمند رفع ابهام (سوال ارسال شده)'
            : 'احراز و تطبیق اولیه شده',
        excerpt: item.note || item.title,
      },
      ...(code.startsWith('CR-')
        ? [
            {
              party: 'متشاکی / مطلعین',
              channel: 'در انتظار اخذ اظهارات حضوری یا مصاحبه آنلاین/وبیناری',
              authenticityStatus: 'در جریان تکمیل',
              excerpt: 'پس از ابلاغ و احراز هویت، اظهارات با مستندات اولیه تطبیق داده می‌شود.',
            },
          ]
        : []),
    ],
    tagharobAxes,
    biologicalClock,
    digitalEvidence,
    fieldInvestigationSteps,
    enforcementActions,
    smartPatrolStatus,
    returnCycleHistory,
  };
}
