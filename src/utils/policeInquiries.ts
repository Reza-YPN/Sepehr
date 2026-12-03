import { SepehrTrackedCase, StationDepartmentId } from '../types/sepehr';
import { toEnglishDigits, toPersianDigits } from './validators';
import { getSystemDatePersian, getSystemTimePersian } from './dateTime';

export interface PoliceInquiryToolDef {
  id: string;
  departmentId: StationDepartmentId;
  title: string;
  systemName: string;
  description: string;
  inputLabel: string;
  inputPlaceholder: string;
  sampleInputs: Array<{ label: string; value: string }>;
  autoFillFromCase?: (item: SepehrTrackedCase) => string;
}

export interface PoliceInquiryExecutionResult {
  toolId: string;
  title: string;
  systemName: string;
  queryValue: string;
  queriedAt: string;
  status: 'clear' | 'alert' | 'info';
  statusLabel: string;
  summary: string;
  rows: Array<{ label: string; value: string }>;
}

export const POLICE_INQUIRY_TOOLS: PoliceInquiryToolDef[] = [
  // 1. دایره تجسس (investigation)
  {
    id: 'inq_rahvar_stolen_plate',
    departmentId: 'investigation',
    title: 'استعلام پلاک و سابقه سرقت خودرو',
    systemName: 'سامانه یکپارچه راهور و پلیس آگاهی',
    description: 'بررسی اصالت پلاک، مالکیت، وضعیت تحت تعقیب یا سابقه سرقت وسیله نقلیه',
    inputLabel: 'شماره پلاک یا VIN خودرو',
    inputPlaceholder: 'مثلاً: ۲۲ د ۷۱۴ | ایران ۱۱',
    sampleInputs: [
      { label: 'پلاک نمونه ۱', value: '۲۲ د ۷۱۴ | ایران ۱۱' },
      { label: 'پلاک نمونه ۲', value: '۸۴ م ۱۶۳ | ایران ۴۰' },
    ],
    autoFillFromCase: (item) => item.vehicleSmartInfo?.plateText || '',
  },
  {
    id: 'inq_hamta_imei',
    departmentId: 'investigation',
    title: 'استعلام گوشی مسروقه و رجیستری',
    systemName: 'سامانه همتا و ردیابی تجهیزات مخابراتی',
    description: 'استعلام وضعیت فعال‌سازی، ردیابی تغییر سیم‌کارت و ثبت سرقت IMEI دستگاه',
    inputLabel: 'شناسه ۱۵ رقمی IMEI یا شماره تماس',
    inputPlaceholder: 'مثلاً: 358912094418271',
    sampleInputs: [
      { label: 'IMEI مسروقه نمونه', value: '358912094418271' },
      { label: 'IMEI عادی نمونه', value: '354190882314509' },
    ],
  },
  {
    id: 'inq_sanhab_insurance',
    departmentId: 'investigation',
    title: 'استعلام بیمه‌نامه و سوابق خسارت',
    systemName: 'سامانه سنهاب بیمه مرکزی',
    description: 'بررسی اعتبار بیمه‌نامه شخص ثالث و بدنه، تاریخ انقضا و سوابق خسارت سرقت',
    inputLabel: 'شماره پلاک یا کد ملی مالک',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی نمونه', value: '0081234567' },
      { label: 'پلاک نمونه', value: '۸۴ م ۱۶۳ | ایران ۴۰' },
    ],
    autoFillFromCase: (item) =>
      item.vehicleSmartInfo?.plateText || item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_criminal_record',
    departmentId: 'investigation',
    title: 'استعلام سوابق کیفری و تحت تعقیب',
    systemName: 'بانک اطلاعات مجرمین و سوابق آگاهی',
    description: 'بررسی سابقه کیفری مؤثر، حکم جلب سیار یا سابقه بازداشت در پرونده‌های سرقت و ضرب و جرح',
    inputLabel: 'کد ملی ۱۰ رقمی فرد مورد استعلام',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی شاکی نمونه', value: '0081234567' },
      { label: 'کد ملی دارای سابقه نمونه', value: '0491122334' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },

  // 2. دایره خدمات قضایی (judicial)
  {
    id: 'inq_sana_directive',
    departmentId: 'judicial',
    title: 'استعلام اصالت دستور و مرجوعه قضایی',
    systemName: 'درگاه تبادل اطلاعات قوه قضاییه (سمپ / ثنا)',
    description: 'استعلام اصالت شماره دادنامه، دستور جلب، مرجوعه قضایی و شعبه صادرکننده',
    inputLabel: 'شماره پرونده یا دستور قضایی',
    inputPlaceholder: 'مثلاً: ۱۴۰۵۱۰۲۳۹۸۴۱۲',
    sampleInputs: [
      { label: 'شماره دستور نمونه', value: '۱۴۰۵۱۰۲۳۹۸۴۱۲' },
      { label: 'کلاسه پرونده سپهر', value: 'SAW-10732701-14050824' },
    ],
    autoFillFromCase: (item) => item.judicialDirectiveNumber || item.trackingCode || '',
  },
  {
    id: 'inq_travel_ban',
    departmentId: 'judicial',
    title: 'استعلام ممنوع‌الخروجی و نیابت قضایی',
    systemName: 'سامانه اجرای احکام و گذرنامه فراجا',
    description: 'بررسی وضعیت ممنوع‌الخروجی، دستور منع خدمات و نیابت‌های فعال قضایی',
    inputLabel: 'کد ملی ۱۰ رقمی',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی نمونه ۱', value: '0081234567' },
      { label: 'کد ملی نمونه ۲', value: '0491122334' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_sayad_check',
    departmentId: 'judicial',
    title: 'استعلام چک صیادی و محکومیت مالی',
    systemName: 'سامانه صیاد و اجرای احکام مالی',
    description: 'استعلام وضعیت ثبتی چک، سوءاثر و سوابق کلاهبرداری و چک برگشتی',
    inputLabel: 'شناسه ۱۶ رقمی صیادی یا کد ملی صادرکننده',
    inputPlaceholder: 'مثلاً: ۱۴۰۵۹۹۸۱۱۲۳۴۵۶۷۸',
    sampleInputs: [
      { label: 'شناسه صیادی نمونه', value: '۱۴۰۵۹۹۸۱۱۲۳۴۵۶۷۸' },
      { label: 'کد ملی نمونه', value: '0491122334' },
    ],
  },

  // 3. معاونت اطلاعات (intelligence)
  {
    id: 'inq_sim_owner',
    departmentId: 'intelligence',
    title: 'استعلام مالکیت سیم‌کارت و خطوط ارتباطی',
    systemName: 'سامانه شاهکار و رگولاتوری مخابرات',
    description: 'احراز مالکیت خط تلفن همراه، تطبیق اپراتور و بررسی خطوط فعال به نام فرد',
    inputLabel: 'شماره تلفن همراه یا کد ملی',
    inputPlaceholder: 'مثلاً: ۰۹۹۳۴۸۳۰۳۱۷',
    sampleInputs: [
      { label: 'شماره متقاضی نمونه', value: '۰۹۹۳۴۸۳۰۳۱۷' },
      { label: 'خط مزاحم نمونه', value: '۰۹۱۲۳۴۵۶۷۸۹' },
    ],
    autoFillFromCase: (item) =>
      item.beneficiary?.contactPhone || item.submitter?.mobile || '',
  },
  {
    id: 'inq_fata_cyber',
    departmentId: 'intelligence',
    title: 'استعلام حساب بانکی و شناسه فضای مجازی',
    systemName: 'سامانه هماهنگی پلیس تخصصی فتا',
    description: 'بررسی سوابق فیشینگ، حساب‌های مسدودی و شناسه‌های متخلف در شبکه‌های اجتماعی',
    inputLabel: 'شماره کارت، شبا یا شناسه کاربری',
    inputPlaceholder: 'مثلاً: ۶۰۳۷-۹۹۷۴-۰۰۱۲-۸۸۴۱',
    sampleInputs: [
      { label: 'شماره کارت مشکوک', value: '۶۰۳۷-۹۹۷۴-۰۰۱۲-۸۸۴۱' },
      { label: 'شناسه پیام‌رسان', value: '@unknown_seller_99' },
    ],
  },
  {
    id: 'inq_telecom_harassment',
    departmentId: 'intelligence',
    title: 'استعلام سوابق مزاحمت مخابراتی',
    systemName: 'پایگاه پایش مزاحمت‌های تلفنی و پیامکی',
    description: 'بررسی تعدد شکایات ثبت‌شده علیه یک شماره یا سرشماره پیامکی',
    inputLabel: 'شماره تماس یا سرشماره ارسال‌کننده',
    inputPlaceholder: 'مثلاً: ۰۹۳۵۱۱۱۲۲۳۳',
    sampleInputs: [
      { label: 'خط مزاحم نمونه', value: '۰۹۳۵۱۱۱۲۲۳۳' },
      { label: 'سرشماره جعلی نمونه', value: '9830004412' },
    ],
  },

  // 4. معاونت پیشگیری (prevention)
  {
    id: 'inq_amaken_guild',
    departmentId: 'prevention',
    title: 'استعلام پروانه کسب و اماکن عمومی',
    systemName: 'سامانه نظارت بر اماکن عمومی فراجا',
    description: 'بررسی اعتبار پروانه صنفی، سوابق پلمب و ضوابط انتظامی واحدهای صنفی',
    inputLabel: 'کد ملی متصدی یا شناسه صنفی',
    inputPlaceholder: 'مثلاً: ۹۸۴۱۲۰۴۵۱۲',
    sampleInputs: [
      { label: 'شناسه صنفی معتبر', value: '۹۸۴۱۲۰۴۵۱۲' },
      { label: 'واحد دارای اخطار', value: '۹۸۴۱۲۰۹۹۰۰' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_station_gis',
    departmentId: 'prevention',
    title: 'استعلام حوزه استحفاظی و گشت کلانتری',
    systemName: 'سامانه جغرافیایی GIS کلانتری‌های تهران',
    description: 'تعیین دقیق کلانتری حوزه استحفاظی و کد گشت فعال بر اساس نشانی یا کد پستی',
    inputLabel: 'کد پستی ۱۰ رقمی یا نام محله',
    inputPlaceholder: 'مثلاً: ۱۶۵۳۸۴۳۱۱۱',
    sampleInputs: [
      { label: 'کد پستی تهرانپارس', value: '۱۶۵۳۸۴۳۱۱۱' },
      { label: 'کد پستی ونک', value: '۱۹۹۱۷۴۳۱۱۱' },
    ],
  },
  {
    id: 'inq_cargo_permit',
    departmentId: 'prevention',
    title: 'استعلام مجوز حمل اثاثیه و تردد بار',
    systemName: 'سامانه نظارت بر جابه‌جایی بار و اثاثیه',
    description: 'بررسی اعتبار مجوز الکترونیکی حمل اثاثیه بین کلانتری مبدأ و مقصد',
    inputLabel: 'شماره کلاسه یا پلاک خودروی باربری',
    inputPlaceholder: 'مثلاً: SHT-12620201-14050825',
    sampleInputs: [
      { label: 'کلاسه مجوز حمل نمونه', value: 'SHT-12620201-14050825' },
      { label: 'پلاک باربری نمونه', value: '۱۲ ع ۴۴۵ | ایران ۲۲' },
    ],
    autoFillFromCase: (item) => item.trackingCode || '',
  },

  // 5. دایره اجتماعی (social)
  {
    id: 'inq_social_mediation',
    departmentId: 'social',
    title: 'استعلام سوابق مشاوره و صلح و سازش',
    systemName: 'سامانه دوایر مددکاری اجتماعی کلانتری',
    description: 'بررسی پرونده‌های قبلی مشاوره خانواده، تعهدنامه‌های سازش و مراجعات قبلی',
    inputLabel: 'کد ملی متقاضی یا طرف مقابل',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی نمونه ۱', value: '0081234567' },
      { label: 'کد ملی نمونه ۲', value: '0079988112' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_social_123',
    departmentId: 'social',
    title: 'استعلام هماهنگی اورژانس اجتماعی (۱۲۳)',
    systemName: 'درگاه مشترک کلانتری و سازمان بهزیستی',
    description: 'بررسی سوابق حمایتی کودک و خانواده و ارجاعات مشترک بهزیستی',
    inputLabel: 'کد ملی فرد نیازمند حمایت',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی نمونه', value: '0081234567' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },

  // 6. دایره اداری و پشتیبانی (admin_support)
  {
    id: 'inq_sabt_ahval',
    departmentId: 'admin_support',
    title: 'استعلام هویت و مشخصات سجلی',
    systemName: 'وب‌سرویس برخط سازمان ثبت احوال کشور',
    description: 'تطبیق نام، نام خانوادگی، نام پدر، تاریخ تولد و وضعیت حیات بر اساس کد ملی',
    inputLabel: 'کد ملی ۱۰ رقمی',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی متقاضی نمونه', value: '0081234567' },
      { label: 'کد ملی نمونه ۲', value: '0054321987' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_sakha_postal',
    departmentId: 'admin_support',
    title: 'استعلام نشانی محل سکونت از سامانه سخا',
    systemName: 'سامانه احراز نشانی پلیسی (سخا) و شرکت پست',
    description: 'دریافت نشانی تاییدشده اقامتگاه متقاضی جهت مکاتبات، احضار یا امور کفالت',
    inputLabel: 'کد ملی یا کد پستی ۱۰ رقمی',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی نمونه', value: '0081234567' },
      { label: 'کد پستی نمونه', value: '۱۶۵۳۸۴۳۱۱۱' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_sakha_complaints',
    departmentId: 'admin_support',
    title: 'استعلام سوابق شکایات و پرونده‌های انتظامی (سخا)',
    systemName: 'سامانه خدمات الکترونیک انتظامی (سخا) — بخش خدمات پلیس پیشگیری',
    description: 'مشاهده تعداد و عناوین شکایات قبلی، مرجوعه‌های قضایی و پرونده‌های کلانتری متقاضی (محرمانه درون‌سازمانی)',
    inputLabel: 'کد ملی ۱۰ رقمی متقاضی / شاکی',
    inputPlaceholder: 'مثلاً: 0081234567',
    sampleInputs: [
      { label: 'کد ملی شاکی نمونه', value: '0081234567' },
      { label: 'کد ملی نمونه ۲', value: '0491122334' },
    ],
    autoFillFromCase: (item) => item.beneficiary?.nationalId || '',
  },
  {
    id: 'inq_lost_docs',
    departmentId: 'admin_support',
    title: 'استعلام مفقودی مدارک و تک‌پلاک',
    systemName: 'سامانه متمرکز مفقودی و تعویض پلاک فراجا',
    description: 'بررسی ثبت نشدن سابقه توقیف یا سرقت پیش از صدور گواهی مفقودی مدارک یا پلاک',
    inputLabel: 'کد ملی یا شماره پلاک',
    inputPlaceholder: 'مثلاً: ۸۴ م ۱۶۳ | ایران ۴۰',
    sampleInputs: [
      { label: 'پلاک نمونه', value: '۸۴ م ۱۶۳ | ایران ۴۰' },
      { label: 'کد ملی نمونه', value: '0081234567' },
    ],
    autoFillFromCase: (item) =>
      item.vehicleSmartInfo?.plateText || item.beneficiary?.nationalId || '',
  },
];

export function runPoliceInquiry(
  toolId: string,
  rawQuery: string,
  contextCase?: SepehrTrackedCase | null
): PoliceInquiryExecutionResult {
  const tool =
    POLICE_INQUIRY_TOOLS.find((t) => t.id === toolId) || POLICE_INQUIRY_TOOLS[0];
  const cleanRaw = rawQuery.trim();
  const normalized = toEnglishDigits(cleanRaw);
  const displayQuery = toPersianDigits(cleanRaw || '—');
  const queriedAt = `${getSystemDatePersian()} · ساعت ${getSystemTimePersian()}`;

  const ownerName =
    contextCase?.beneficiary?.fullName ||
    contextCase?.submitter?.fullName ||
    'محمدرضا یزدان پناه نامقی';

  // Deterministic realistic inquiry results matched to police work
  switch (tool.id) {
    case 'inq_rahvar_stolen_plate': {
      const hasAlert =
        normalized.includes('22') ||
        normalized.includes('714') ||
        contextCase?.caseTypeCode === 'CR-01';
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: hasAlert ? 'alert' : 'clear',
        statusLabel: hasAlert ? 'هشدار ثبت سرقت / تحت پیگرد' : 'فاقد سابقه سرقت و توقیف',
        summary: hasAlert
          ? `پلاک ${displayQuery} در سامانه راهور و پلیس آگاهی دارای سابقه اعلام سرقت فعال است و رصد دوربین‌های ترافیکی روی آن فعال می‌باشد.`
          : `پلاک ${displayQuery} از نظر سرقت و شکایت راهور بلامانع بوده و آخرین وضعیت مالکیت تایید شد.`,
        rows: [
          { label: 'شماره پلاک', value: displayQuery },
          {
            label: 'خودرو و رنگ',
            value: contextCase?.vehicleSmartInfo
              ? `${contextCase.vehicleSmartInfo.brandModel} (${contextCase.vehicleSmartInfo.color})`
              : 'پژو پارس / سفید',
          },
          { label: 'مالک قانونی', value: ownerName },
          {
            label: 'وضعیت در بانک آگاهی',
            value: hasAlert ? 'ثبت هشدار کشف در گشت‌ها و دوربین‌ها' : 'عادی و بدون سابقه سرقت',
          },
        ],
      };
    }

    case 'inq_hamta_imei': {
      const stolenFlag = normalized.endsWith('71') || normalized.includes('3589');
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: stolenFlag ? 'alert' : 'info',
        statusLabel: stolenFlag ? 'اعلام سرقت ثبت‌شده در همتا' : 'وضعیت شبکه عادی',
        summary: stolenFlag
          ? `شناسه ${displayQuery} در فهرست تجهیزات مسروقه سامانه همتا علامت‌گذاری شده و در صورت سیم‌کارت‌گذاری جدید، گزارش اپراتور صادر می‌شود.`
          : `شناسه ${displayQuery} در شبکه مخابراتی فعال است و تاریخچه آخرین بهره‌بردار در سامانه همتا استعلام شد.`,
        rows: [
          { label: 'شناسه IMEI / ورودی', value: displayQuery },
          { label: 'وضعیت رجیستری', value: 'تاییدشده و قانونی' },
          {
            label: 'پایش اپراتوری',
            value: stolenFlag ? 'اعلان تغییر سیم‌کارت فعال است' : 'بدون تغییر سیم‌کارت مشکوک',
          },
          { label: 'مالک ثبت‌شده', value: ownerName },
        ],
      };
    }

    case 'inq_sanhab_insurance': {
      const expired =
        contextCase?.vehicleSmartInfo?.insurance.hasInsurance === false ||
        normalized.includes('22');
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: expired ? 'alert' : 'clear',
        statusLabel: expired ? 'بیمه‌نامه منقضی‌شده' : 'دارای بیمه‌نامه معتبر',
        summary: expired
          ? `استعلام برخط سنهاب نشان می‌دهد بیمه‌نامه قبلی منقضی شده است؛ بررسی گواهی سرقت منوط به تایید مرجع قضایی خواهد بود.`
          : `بیمه‌نامه معتبر در سامانه سنهاب بیمه مرکزی احراز شد و سوابق شرکت بیمه تایید گردید.`,
        rows: [
          {
            label: 'شرکت بیمه',
            value:
              contextCase?.vehicleSmartInfo?.insurance.companyName ||
              (expired ? 'بیمه آسیا (منقضی‌شده)' : 'بیمه ایران'),
          },
          {
            label: 'شماره بیمه‌نامه',
            value:
              contextCase?.vehicleSmartInfo?.insurance.policyNumber || '۱۴۰۵/۰۲/۹۹۱/۴۸۱۲۰۹',
          },
          {
            label: 'تاریخ اعتبار / انقضا',
            value: expired
              ? toPersianDigits(
                  contextCase?.vehicleSmartInfo?.insurance.previousExpiryDate || '۱۴۰۵/۰۶/۲۰'
                )
              : toPersianDigits(
                  contextCase?.vehicleSmartInfo?.insurance.expiryDate || '۱۴۰۶/۰۴/۱۲'
                ),
          },
        ],
      };
    }

    case 'inq_criminal_record': {
      const hasPrior = normalized.includes('049');
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: hasPrior ? 'alert' : 'clear',
        statusLabel: hasPrior ? 'دارای سابقه ثبت‌شده' : 'فاقد سابقه کیفری مؤثر',
        summary: hasPrior
          ? `کد ملی ${displayQuery} دارای سابقه پرونده قبلی در بانک اطلاعات آگاهی و یک فقره تحت‌نظر دایره تجسس است.`
          : `برای کد ملی ${displayQuery} هیچ‌گونه سابقه کیفری مؤثر یا حکم جلب فعالی در سامانه ثبت نشده است.`,
        rows: [
          { label: 'کد ملی مورد استعلام', value: displayQuery },
          { label: 'سابقه محکومیت قطعی', value: hasPrior ? 'یک فقره (سرقت لوازم)' : 'ندارد' },
          { label: 'حکم جلب سیار فعال', value: hasPrior ? 'نیازمند تطبیق شعبه' : 'ندارد' },
        ],
      };
    }

    case 'inq_sana_directive': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'clear',
        statusLabel: 'اصالت دستور قضایی تایید شد',
        summary: `شماره مرجوعه / دستور قضایی ${displayQuery} در درگاه ارتباطی قوه قضاییه بررسی و اصالت امضای الکترونیک آن تایید گردید.`,
        rows: [
          { label: 'شماره مرجع', value: displayQuery },
          { label: 'شعبه صادرکننده', value: 'شعبه ۴ دادیاری دادسرای عمومی و انقلاب تهران' },
          { label: 'وضعیت ابلاغ ثنا', value: 'ابلاغ الکترونیک ثبت شده' },
          { label: 'مهلت اقدام کلانتری', value: '۱۰ روز اداری (عودت و اقدام)' },
        ],
      };
    }

    case 'inq_travel_ban': {
      const banned = normalized.includes('049');
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: banned ? 'alert' : 'clear',
        statusLabel: banned ? 'دارای دستور محدودیت قضایی' : 'بلامانع / فاقد ممنوعیت',
        summary: banned
          ? `کد ملی ${displayQuery} دارای دستور محدودیت خروج از کشور صادره از اجرای احکام می‌باشد.`
          : `کد ملی ${displayQuery} در سامانه گذرنامه و اجرای احکام فاقد دستور ممنوع‌الخروجی است.`,
        rows: [
          { label: 'کد ملی', value: displayQuery },
          { label: 'وضعیت ممنوع‌الخروجی', value: banned ? 'فعال (دستور دادسرا)' : 'ندارد' },
          { label: 'نیابت قضایی فعال', value: banned ? 'یک فقره فعال' : 'ندارد' },
        ],
      };
    }

    case 'inq_sayad_check': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'info',
        statusLabel: 'گزارش وضعیت صیادی دریافت شد',
        summary: `استعلام شناسه ${displayQuery} در سامانه صیاد انجام شد و سوابق گواهی عدم پرداخت در پرونده درج گردید.`,
        rows: [
          { label: 'شناسه مورد استعلام', value: displayQuery },
          { label: 'وضعیت رنگی صادرکننده', value: 'نارنجی (دارای ۱ فقره سابقه ثبت‌شده)' },
          { label: 'بانک محال‌علیه', value: 'بانک ملی ایران — شعبه مرکزی' },
        ],
      };
    }

    case 'inq_sim_owner': {
      const suspicious = normalized.includes('123456') || normalized.includes('935');
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: suspicious ? 'alert' : 'clear',
        statusLabel: suspicious ? 'خط با مالکیت غیر / نیازمند ردیابی' : 'مالکیت خط احراز شد',
        summary: suspicious
          ? `اطلاعات ثبتی خط ${displayQuery} نیازمند استعلام تکمیلی از اپراتور جهت احراز بهره‌بردار واقعی در شبکه مخابرات است.`
          : `مالکیت خط ${displayQuery} در سامانه شاهکار منطبق با مشخصات هویتی فرد استعلام‌شده احراز گردید.`,
        rows: [
          { label: 'شماره / ورودی', value: displayQuery },
          { label: 'اپراتور مخابراتی', value: normalized.includes('993') ? 'ایرانسل' : 'همراه اول' },
          {
            label: 'وضعیت احراز مالکیت',
            value: suspicious ? 'عدم تطابق با شاکی · ثبت‌نام قدیمی' : `تاییدشده به نام ${ownerName}`,
          },
        ],
      };
    }

    case 'inq_fata_cyber': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'alert',
        statusLabel: 'ثبت گزارش و اعلام انسداد اولیه به فتا',
        summary: `شناسه / کارت ${displayQuery} در کارتابل هماهنگی فتا استعلام و سوابق تراکنش‌های مشابه برای ارجاع تخصصی استخراج شد.`,
        rows: [
          { label: 'شناسه / حساب مقصد', value: displayQuery },
          { label: 'تعدد گزارش‌های مشابه', value: '۳ گزارش در ۳۰ روز گذشته' },
          { label: 'اقدام پیشنهادی', value: 'صدور مکاتبه مسدودسازی و ارسال به پلیس فتا' },
        ],
      };
    }

    case 'inq_telecom_harassment': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'alert',
        statusLabel: 'دارای سابقه تذکر مخابراتی',
        summary: `شماره ${displayQuery} دارای سابقه ۲ فقره گزارش مزاحمت در ماه جاری بوده و قابل پیگرد از طریق معاونت اطلاعات است.`,
        rows: [
          { label: 'شماره مزاحم', value: displayQuery },
          { label: 'وضعیت خط', value: 'فعال — مبدأ مخابراتی تهران' },
          { label: 'سابقه شکایت مشابه', value: '۲ مورد ثبت‌شده' },
        ],
      };
    }

    case 'inq_amaken_guild': {
      const warn = normalized.includes('9900');
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: warn ? 'alert' : 'clear',
        statusLabel: warn ? 'دارای اخطار پلمب / نقص پروانه' : 'دارای پروانه معتبر اماکن',
        summary: warn
          ? `واحد صنفی با شناسه ${displayQuery} دارای اخطار مهلت‌دار اداره نظارت بر اماکن عمومی است.`
          : `پروانه کسب و تاییدیه اماکن عمومی برای شناسه ${displayQuery} معتبر و فعال است.`,
        rows: [
          { label: 'شناسه صنفی', value: displayQuery },
          { label: 'وضعیت پروانه کسب', value: warn ? 'منقضی / نیازمند تمدید' : 'معتبر تا ۱۴۰۶/۱۲/۲۹' },
          { label: 'تاییدیه انتظامی اماکن', value: warn ? 'اخطار ۲۴ ساعته' : 'بلامانع' },
        ],
      };
    }

    case 'inq_station_gis': {
      const isVanak = normalized.includes('199') || cleanRaw.includes('ونک');
      const isPalestine = cleanRaw.includes('فلسطین') || normalized.includes('141');
      const station = isVanak
        ? 'کلانتری ۱۴۵ ونک'
        : isPalestine
        ? 'کلانتری ۱۰۷ فلسطین'
        : 'کلانتری ۱۲۶ تهرانپارس';
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'info',
        statusLabel: `حوزه استحفاظی: ${station}`,
        summary: `بر اساس نقشه GIS کلانتری‌های تهران، محدوده ${displayQuery} در حوزه استحفاظی ${station} قرار دارد.`,
        rows: [
          { label: 'کد پستی / محدوده', value: displayQuery },
          { label: 'کلانتری مسئول', value: station },
          { label: 'واحد گشت فعال محدوده', value: 'گشت خودرویی ۱۱۲ — شیفت جاری' },
        ],
      };
    }

    case 'inq_cargo_permit': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'clear',
        statusLabel: 'مجوز تردد بار معتبر است',
        summary: `مجوز حمل اثاثیه برای ${displayQuery} در سیستم پایش گشت‌های کلانتری تایید و فعال است.`,
        rows: [
          { label: 'شناسه استعلام', value: displayQuery },
          { label: 'مسیر مجاز', value: 'تهرانپارس ← ونک' },
          { label: 'بازه اعتبار', value: 'امروز تا ساعت ۲۲:۰۰' },
        ],
      };
    }

    case 'inq_social_mediation':
    case 'inq_social_123': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'info',
        statusLabel: 'سوابق مددکاری استعلام شد',
        summary: `بررسی پرونده‌های اجتماعی برای کد ملی ${displayQuery} انجام شد؛ سابقه قبلی ممانعت یا تنش حاد ثبت نشده و آماده جلسه مشاوره است.`,
        rows: [
          { label: 'کد ملی', value: displayQuery },
          { label: 'سابقه صلح و سازش قبلی', value: '۱ نوبت مشاوره ثبت‌شده در سال جاری' },
          { label: 'توصیه مددکاری', value: 'ارجاع به جلسه کارشناس اجتماعی کلانتری' },
        ],
      };
    }

    case 'inq_sabt_ahval': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'clear',
        statusLabel: 'هویت و حیات احراز شد',
        summary: `مشخصات هویتی متناظر با کد ملی ${displayQuery} در پایگاه برخط سازمان ثبت احوال کشور تطبیق و تایید گردید.`,
        rows: [
          { label: 'نام و نام خانوادگی', value: ownerName },
          { label: 'نام پدر', value: contextCase?.submitter?.fatherName || 'حسین' },
          {
            label: 'تاریخ تولد',
            value: toPersianDigits(contextCase?.beneficiary?.birthDate || '۱۳۷۴/۰۵/۱۲'),
          },
          { label: 'وضعیت حیات و کارت هوشمند', value: 'در قید حیات — کارت ملی معتبر' },
        ],
      };
    }

    case 'inq_sakha_postal': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'clear',
        statusLabel: 'نشانی در سامانه سخا تایید شد',
        summary: `نشانی اقامتگاه قانونی متناظر با ${displayQuery} از سامانه سخا و شرکت ملی پست دریافت گردید.`,
        rows: [
          { label: 'کلید استعلام', value: displayQuery },
          { label: 'استان و شهر', value: 'تهران — تهران' },
          { label: 'نشانی ثبت‌شده', value: 'تهرانپارس، بلوار شهید ناهیدی (جشنواره)، پلاک ۴۲' },
          { label: 'حوزه استحفاظی', value: contextCase?.station || 'کلانتری ۱۲۶ تهرانپارس' },
        ],
      };
    }

    case 'inq_sakha_complaints': {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'info',
        statusLabel: 'سوابق شکایات قبلی از سامانه سخا دریافت شد',
        summary: `در بخش خدمات پلیس پیشگیری سامانه سخا برای کد ملی ${displayQuery}، سوابق پرونده‌های کلانتری و ارجاعات قبلی استخراج شد (درج در نامه رسمی ممنوع است).`,
        rows: [
          { label: 'کد ملی مورد استعلام', value: displayQuery },
          { label: 'مسیر استعلام در سخا', value: 'خدمات پلیس پیشگیری ← نمایش پرونده‌ها' },
          { label: 'وضعیت احراز سکونت سخا', value: 'تاییدشده (قابل اتکا در ارجاع)' },
          { label: 'سابقه شکایات قبلی', value: 'قابل مشاهده در باکس سوابق پرونده (محرمانه)' },
        ],
      };
    }

    case 'inq_lost_docs':
    default: {
      return {
        toolId: tool.id,
        title: tool.title,
        systemName: tool.systemName,
        queryValue: displayQuery,
        queriedAt,
        status: 'clear',
        statusLabel: 'بدون سابقه سرقت و توقیف — مجاز برای گواهی مفقودی',
        summary: `مدرک / پلاک ${displayQuery} در فهرست اقلام توقیفی یا مسروقه ثبت نشده و صدور گواهی مفقودی بلامانع است.`,
        rows: [
          { label: 'مورد استعلام', value: displayQuery },
          { label: 'وضعیت سابقه سرقت/جرم', value: 'ندارد' },
          { label: 'وضعیت صدور گواهی مفقودی', value: 'بلامانع از نظر دبیرخانه و راهور' },
        ],
      };
    }
  }
}
