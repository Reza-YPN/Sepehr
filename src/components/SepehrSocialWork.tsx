import React, { useEffect, useMemo, useState } from 'react';
import {
  HeartHandshake,
  HelpCircle,
  BookOpenCheck,
  Lock,
  Search,
  CheckCircle2,
  PhoneCall,
  Send,
  Clock,
  Building2,
  ChevronDown,
  ChevronUp,
  ArrowUpLeft,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { SocialWorkRequest } from '../types/sepehr';
import { toPersianDigits, validateIranMobile } from '../utils/validators';

interface SepehrSocialWorkProps {
  onOpenCaseByCode?: (caseCode: string) => void;
}

const SOCIAL_STORAGE_KEY = 'sepehr_social_requests_v1';

interface CounselingTopic {
  id: string;
  title: string;
  subtitle: string;
  defaultNote: string;
  needsConsentCheck?: boolean;
  supportsAnonymous?: boolean;
}

const COUNSELING_TOPICS: CounselingTopic[] = [
  {
    id: 'family',
    title: 'مشاوره و اختلافات خانوادگی',
    subtitle: 'اختلافات زناشویی، تربیت فرزند، پیشگیری از طلاق و گفت‌وگوی آرام',
    defaultNote: 'پرونده مشاوره جدا از سوابق انتظامی و کاملاً محرمانه ثبت می‌شود.',
    needsConsentCheck: true,
  },
  {
    id: 'mediation',
    title: 'صلح و سازش (همسایگی یا مالی خرد)',
    subtitle: 'حل دوستانه اختلاف همسایه، آپارتمان، پارکینگ یا بدهی خرد بدون شکایت کیفری',
    defaultNote: 'با حضور هر دو طرف و مددکار کلانتری، بدون تشکیل پرونده کیفری.',
    needsConsentCheck: true,
  },
  {
    id: 'child_elder',
    title: 'حمایت از کودک، نوجوان و سالمندان',
    subtitle: 'بی‌توجهی، کودک‌آزاری، ترک تحصیل اجباری، فرار یا سالمند نیازمند حمایت',
    defaultNote: 'امکان ثبت گزارش به‌صورت کاملاً محرمانه یا ناشناس برای همسایگان و شهروندان وجود دارد.',
    supportsAnonymous: true,
  },
  {
    id: 'crisis',
    title: 'مشاوره روان‌شناختی و بحران',
    subtitle: 'اضطراب پس از حادثه، سرقت، درگیری، خشونت خانگی یا فشار روحی شدید',
    defaultNote: 'گفت‌وگوی محرمانه با روان‌شناس و کارشناس مددکاری دایره مشاوره.',
  },
  {
    id: 'welfare',
    title: 'معرفی به بهزیستی و امور حمایتی',
    subtitle: 'کمک‌های معیشتی، ترک اعتیاد داوطلبانه، افراد بی‌سرپناه یا نیاز ویژه',
    defaultNote: 'هماهنگی معرفی به بهزیستی (۱۲۳)، کمیته امداد یا مراکز حمایتی.',
    supportsAnonymous: true,
  },
  {
    id: 'other',
    title: 'سایر موارد مددکاری و راهنمایی اجتماعی',
    subtitle: 'هر موضوع اجتماعی دیگر که نیاز به راهنمایی یا مداخله حمایتی دارد',
    defaultNote: 'موضوع خود را به زبان ساده بنویسید تا به کارشناس مرتبط ارجاع شود.',
  },
];

const STATIONS = [
  'دایره مددکاری کلانتری ۱۰۷ فلسطین (مرکز)',
  'دایره مددکاری کلانتری ۱۰۳ گاندی (شمال)',
  'دایره مددکاری کلانتری ۱۲۶ تهرانپارس (شرق)',
  'دایره مددکاری کلانتری ۱۱۸ ستارخان (غرب)',
  'دایره مددکاری کلانتری ۱۱۳ بازار (جنوب)',
];

interface ProcessGuide {
  id: string;
  category: 'theft' | 'police_work' | 'system' | 'social';
  title: string;
  summary: string;
  handlingUnit: string;
  durationHint: string;
  steps: string[];
  requiredDocs: string[];
  relatedCaseCode?: string;
  relatedCaseLabel?: string;
  keywords: string[];
}

const PROCESS_GUIDES: ProcessGuide[] = [
  {
    id: 'guide-theft-car',
    category: 'theft',
    title: 'پروسه پیگیری سرقت خودرو یا موتورسیکلت چگونه است؟',
    summary:
      'نیازی به داشتن کارت خودرو، قولنامه یا وارد کردن شماره شاسی نیست؛ فقط شماره پلاک کفایت می‌کند.',
    handlingUnit: 'کلانتری محل و پلیس آگاهی',
    durationHint: 'اعلام دستوردار پلاک در همان روز',
    steps: [
      'در بخش ثبت گزارش، گزینه خودرو یا موتورسیکلت را انتخاب کرده و پلاک را وارد کنید.',
      'سامانه به‌طور خودکار مشخصات فنی، رنگ و مالکیت را از پلیس راهور دریافت می‌کند.',
      'پلاک بلافاصله در سامانه دستوردار پلیس ثبت می‌شود و دوربین‌های پلاک‌خوان بررسی می‌شوند.',
      'کد رهگیری و برگه QR را نگه دارید؛ در صورت کشف خودرو، از طریق اعلان اپلیکیشن یا پیامک اطلاع‌رسانی می‌شود.',
    ],
    requiredDocs: ['فقط شماره پلاک (در صورت داشتن ردیاب GPS یا بیمه‌نامه می‌توانید یادداشت کنید).'],
    relatedCaseCode: 'CR-01',
    relatedCaseLabel: 'رفتن به ثبت سرقت خودرو',
    keywords: ['خودرو', 'ماشین', 'موتور', 'پلاک', 'راهور', 'سرقت ماشین', 'کشف'],
  },
  {
    id: 'guide-theft-phone',
    category: 'theft',
    title: 'پروسه پیگیری سرقت گوشی و تفاوت آن با گم شدن گوشی چیست؟',
    summary:
      'اگر گوشی به سرقت رفته، شماره IMEI به سامانه همتا و برای ردیابی قضایی ارسال می‌شود؛ اگر فقط جا مانده یا گم شده، خدمت غیرجرمی مفقودی ثبت می‌شود.',
    handlingUnit: 'کلانتری (سرقت) / دفتر پلیس+۱۰ (مفقودی)',
    durationHint: 'اعلام فوری به همتا هم‌زمان با ثبت',
    steps: [
      'شماره ۱۵ رقمی IMEI (روی جعبه گوشی یا در سامانه همتا) و شماره سیم‌کارت داخل گوشی را وارد کنید.',
      'اگر گوشی به سرقت رفته و فرد دیگری برای او ثبت می‌کند، در صفحه معرفی موضوع گزینه «ثبت به جای فرد دیگر» را بزنید.',
      'پس از ثبت، IMEI به‌صورت خودکار در سامانه همتا وضعیت سرقتی/مفقودی می‌گیرد.',
      'با دستور قضایی، در صورت روشن شدن سیم‌کارت جدید روی دستگاه، استعلام از اپراتور انجام و پیگیری می‌شود.',
    ],
    requiredDocs: ['کد ۱۵ رقمی IMEI، عکس جعبه یا فاکتور (در صورت ندانستن کد).'],
    relatedCaseCode: 'CR-04',
    relatedCaseLabel: 'ثبت سرقت گوشی و وسایل دیجیتال',
    keywords: ['گوشی', 'موبایل', 'همتا', 'imei', 'سیم‌کارت', 'گم شدن', 'دزدی گوشی'],
  },
  {
    id: 'guide-assault-forensics',
    category: 'police_work',
    title: 'مراحل شکایت درگیری، ضرب و جرح و گرفتن نامه پزشکی قانونی چیست؟',
    summary:
      'برای ثبت آثار ضرب و جرح، پس از ثبت گزارش در سپهر یا مراجعه فوری، نامه معرفی به پزشکی قانونی صادر می‌شود.',
    handlingUnit: 'کلانتری محل و پزشکی قانونی',
    durationHint: 'صدور معرفی‌نامه در همان روز مراجعه',
    steps: [
      'اگر درگیری هنوز ادامه دارد یا خطر فوری هست، ابتدا با ۱۱۰ تماس بگیرید و در صورت نیاز به اورژانس مراجعه کنید.',
      'نوع آسیب، وسیله ضربه و نام بیمارستان (اگر بستری یا درمان شده‌اید) را در فرم ثبت کنید.',
      'با کد رهگیری و QR به کلانتری تعیین‌شده مراجعه کنید تا معرفی‌نامه رسمی پزشکی قانونی صادر شود.',
      'اگر درگیری خانوادگی باشد، پرونده با حفظ محرمانگی ثبت و امکان ارجاع به مددکاری و صلح نیز فراهم است.',
    ],
    requiredDocs: ['برگ پذیرش یا گواهی بیمارستان/اورژانس (در صورت مراجعه درمانی).'],
    relatedCaseCode: 'CR-19',
    relatedCaseLabel: 'ثبت گزارش ضرب و جرح',
    keywords: ['درگیری', 'ضرب و جرح', 'کتک', 'پزشکی قانونی', 'بیمارستان', 'آسیب بدنی'],
  },
  {
    id: 'guide-plate-release',
    category: 'police_work',
    title: 'پروسه گم شدن تک‌پلاک یا ترخیص خودرو از پارکینگ چگونه است؟',
    summary:
      'برای هر دو مورد فقط شماره پلاک لازم است و نیازی به بارگذاری کارت خودرو یا وکالت‌نامه نیست.',
    handlingUnit: 'دفتر پلیس+۱۰ و پلیس راهور',
    durationHint: 'صدور گواهی مفقودی / ترخیص سیستمی',
    steps: [
      'در گم شدن پلاک: خدمت «گم شدن یک پلاک خودرو» را ثبت کنید تا سوءاستفاده از پلاک قبلی مسدود و گواهی تعویض پلاک صادر شود.',
      'در ترخیص از پارکینگ: ابتدا دستور قضایی رفع توقیف را از مرجع مربوطه دریافت کنید.',
      'سپس در سپهر گزینه «ترخیص خودرو از پارکینگ» را انتخاب کرده، پلاک و تصویر نامه قضایی را بارگذاری کنید.',
    ],
    requiredDocs: ['در ترخیص پارکینگ: فقط نامه قضایی رفع توقیف. در مفقودی پلاک: بدون مدرک اجباری.'],
    relatedCaseCode: 'SV-05',
    relatedCaseLabel: 'رفتن به ترخیص خودرو از پارکینگ',
    keywords: ['پلاک', 'مفقودی پلاک', 'تعویض پلاک', 'پارکینگ', 'ترخیص', 'توقیف'],
  },
  {
    id: 'guide-system-features',
    category: 'system',
    title: 'توضیحات سامانه سپهر: پرونده‌ها، ثبت برای دیگران، پیش‌نویس و کد QR',
    summary:
      'آشنایی ساده با امکانات کلیدی سامانه سپهر برای ثبت سریع‌تر، نگهداری اطلاعات و پیگیری حضوری.',
    handlingUnit: 'راهنمای سامانه سپهر',
    durationHint: 'مطالعه ۲ دقیقه‌ای',
    steps: [
      'موضوعات همراه در یک پرونده: اگر هم‌زمان دو اتفاق افتاده (مثلاً ضرب و جرح و سرقت)، در گام ۱ فرم می‌توانید موضوع دوم را هم اضافه کنید تا خلاصه آن در همان پرونده ثبت شود.',
      'ثبت به جای فرد دیگر: اگر شخصی امکان ورود ندارد، با انتخاب «ثبت به جای فرد دیگر» و وارد کردن نام، کد ملی و تاریخ تولد ایشان، پرونده مستقیم در کارتابل او هم ثبت می‌شود.',
      'ذخیره خودکار پیش‌نویس: اگر حین پر کردن فرم اینترنت قطع شود یا صفحه بسته شود، اطلاعات شما ذخیره می‌ماند و با بازگشت می‌توانید ادامه دهید.',
      'کد QR و افزودن پرونده حضوری: پس از ثبت، برگه قابل چاپ و دانلود با QR کد دریافت می‌کنید. همچنین اگر کد پرونده‌ای را حضوری از کلانتری گرفته‌اید، در بخش «پرونده‌ها» می‌توانید دستی اضافه‌اش کنید.',
    ],
    requiredDocs: ['کارت ملی یا مشخصات هویتی برای احراز هویت در صورت ثبت به جای فرد دیگر.'],
    keywords: ['سپهر', 'پیش‌نویس', 'qr', 'پرینت', 'دانلود', 'پرونده', 'کد ملی', 'فرد دیگر', 'سامانه'],
  },
  {
    id: 'guide-counseling-process',
    category: 'social',
    title: 'روال جلسه مددکاری، مشاوره و صلح و سازش در کلانتری چگونه است؟',
    summary:
      'دایره مددکاری و مشاوره کلانتری برای حل مسالمت‌آمیز اختلافات پیش از ورود به دادگاه است و سوابق آن محرمانه می‌ماند.',
    handlingUnit: 'دایره مددکاری اجتماعی و مشاوره کلانتری',
    durationHint: 'تعیین وقت ظرف ۲۴ تا ۴۸ ساعت کاری',
    steps: [
      'درخواست مشاوره یا صلح را در همین صفحه با انتخاب موضوع و زمان پیشنهادی ثبت کنید.',
      'کارشناس مددکاری با شما تماس گرفته یا زمان جلسه حضوری را در دایره مشاوره هماهنگ می‌کند.',
      'در صورت تمایل و رضایت طرف مقابل در اختلافات خانوادگی یا همسایگی، جلسه صلح و سازش برگزار و صورت‌جلسه توافق تنظیم می‌شود.',
      'اطلاعات مشاوره هیچ تأثیری در سوابق کیفری ندارد و کاملاً جدا نگهداری می‌شود.',
    ],
    requiredDocs: ['برای مشاوره و صلح و سازش نیاز به مدرک قضایی نیست؛ صرفاً در موارد خاص مدارک هویتی همراه داشته باشید.'],
    relatedCaseCode: 'SV-34',
    relatedCaseLabel: 'ثبت درخواست رسمی صلح و سازش (SV-34)',
    keywords: ['مددکاری', 'مشاوره', 'صلح', 'سازش', 'خانواده', 'همسایه', 'محرمانه', 'بهزیستی'],
  },
];

const INITIAL_SOCIAL_REQUESTS: SocialWorkRequest[] = [
  {
    id: 'soc-sample-1',
    trackingCode: 'MDK-۱۴۰۵-۲۰۴۱۱۸',
    kind: 'counseling',
    topicId: 'mediation',
    topicTitle: 'صلح و سازش (همسایگی یا مالی خرد)',
    sessionMode: 'in_person',
    station: 'دایره مددکاری کلانتری ۱۰۷ فلسطین (مرکز)',
    preferredTime: 'صبح ۹ تا ۱۲',
    mutualConsent: 'بله، هر دو طرف موافق‌اند',
    contactPhone: '۰۹۹۳۴۸۳۰۳۱۷',
    description: 'اختلاف بر سر مزاحمت پارکینگ ساختمان و درخواست جلسه صلح با همسایه طبقه دوم.',
    statusLabel: 'تعیین وقت شد · کارشناس مددکاری آماده هماهنگی جلسه است',
    createdAt: '۱۴۰۵/۰۸/۲۴',
  },
];

export const SepehrSocialWork: React.FC<SepehrSocialWorkProps> = ({ onOpenCaseByCode }) => {
  const [subTab, setSubTab] = useState<'request' | 'guides' | 'ask'>('request');

  // Saved counseling requests & process questions
  const [requests, setRequests] = useState<SocialWorkRequest[]>(() => {
    try {
      const raw = localStorage.getItem(SOCIAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_SOCIAL_REQUESTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SOCIAL_STORAGE_KEY, JSON.stringify(requests));
    } catch {
      // ignore storage write error
    }
  }, [requests]);

  // Counseling Request Form State
  const [selectedTopicId, setSelectedTopicId] = useState<string>('family');
  const [otherTopicText, setOtherTopicText] = useState('');
  const [sessionMode, setSessionMode] = useState<'in_person' | 'phone' | 'welfare_referral'>(
    'in_person'
  );
  const [station, setStation] = useState(STATIONS[0]);
  const [preferredTime, setPreferredTime] = useState('صبح ۹ تا ۱۲');
  const [preferredTimeOther, setPreferredTimeOther] = useState('');
  const [mutualConsent, setMutualConsent] = useState('بله، هر دو طرف مایل هستیم');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [contactPhone, setContactPhone] = useState('۰۹۹۳۴۸۳۰۳۱۷');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState<SocialWorkRequest | null>(null);

  // Guides Filter & Expand State
  const [guideSearch, setGuideSearch] = useState('');
  const [guideCategory, setGuideCategory] = useState<'all' | ProcessGuide['category']>('all');
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(PROCESS_GUIDES[0].id);

  // Question Form State
  const [qCategory, setQCategory] = useState('روال و مراحل انجام کار در کلانتری');
  const [qCategoryOther, setQCategoryOther] = useState('');
  const [qStation, setQStation] = useState(STATIONS[0]);
  const [qText, setQText] = useState('');
  const [qPhone, setQPhone] = useState('۰۹۹۳۴۸۳۰۳۱۷');
  const [qError, setQError] = useState('');
  const [lastAnsweredQuestion, setLastAnsweredQuestion] = useState<SocialWorkRequest | null>(null);

  const selectedTopic = useMemo(
    () => COUNSELING_TOPICS.find((t) => t.id === selectedTopicId) || COUNSELING_TOPICS[0],
    [selectedTopicId]
  );

  const filteredGuides = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    return PROCESS_GUIDES.filter((g) => {
      if (guideCategory !== 'all' && g.category !== guideCategory) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.steps.some((s) => s.toLowerCase().includes(q)) ||
        g.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [guideSearch, guideCategory]);

  const handleSubmitCounseling = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTopicId === 'other' && !otherTopicText.trim()) {
      setFormError('لطفاً موضوع مشاوره یا درخواست مددکاری را کوتاه بنویسید.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setFormError('لطفاً توضیح کوتاهی درباره موضوع بنویسید تا کارشناس مناسب انتخاب شود.');
      return;
    }
    if (!isAnonymous) {
      const mob = validateIranMobile(contactPhone);
      if (!mob.valid) {
        setFormError(mob.message || 'شماره تماس معتبر وارد کنید.');
        return;
      }
    }

    const seq = Math.floor(100000 + Math.random() * 899999);
    const titleFinal =
      selectedTopicId === 'other'
        ? `سایر (${otherTopicText.trim()})`
        : selectedTopic.title;

    const finalTime =
      preferredTime === 'سایر' && preferredTimeOther.trim()
        ? preferredTimeOther.trim()
        : preferredTime;

    const created: SocialWorkRequest = {
      id: `soc-${Date.now()}`,
      trackingCode: `MDK-۱۴۰۵-${toPersianDigits(seq)}`,
      kind: 'counseling',
      topicId: selectedTopicId,
      topicTitle: titleFinal,
      sessionMode,
      station,
      preferredTime: finalTime,
      mutualConsent: selectedTopic.needsConsentCheck ? mutualConsent : undefined,
      contactPhone: isAnonymous ? undefined : toPersianDigits(contactPhone.trim()),
      anonymous: isAnonymous,
      description: description.trim(),
      statusLabel:
        sessionMode === 'welfare_referral'
          ? 'ثبت شد · آماده هماهنگی با بهزیستی / اورژانس اجتماعی'
          : 'ثبت شد · در صف تعیین وقت کارشناس مددکاری',
      createdAt: '۱۴۰۵/۰۸/۲۵',
    };

    setRequests((prev) => [created, ...prev]);
    setSubmittedRequest(created);
    setFormError('');
    setDescription('');
    setOtherTopicText('');
  };

  const findSmartGuidanceForQuestion = (question: string): string => {
    const q = question.toLowerCase();
    const matched = PROCESS_GUIDES.find((g) =>
      g.keywords.some((kw) => q.includes(kw.toLowerCase()))
    );
    if (matched) {
      return `راهنمای مرتبط (${matched.title}): ${matched.steps.join(' ← ')} | مرجع: ${matched.handlingUnit}`;
    }
    return 'پرسش شما در کارتابل کارشناس راهنما و مددکاری کلانتری ثبت شد. همچنین می‌توانید در تب «راهنمای پروسه‌های انجام کار» مراحل پرونده‌های پرتکرار را مشاهده کنید.';
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim() || qText.trim().length < 6) {
      setQError('لطفاً پرسش خود را درباره روند کار یا امکانات سامانه بنویسید.');
      return;
    }
    if (qPhone.trim()) {
      const mob = validateIranMobile(qPhone);
      if (!mob.valid) {
        setQError(mob.message || 'شماره تماس معتبر نیست.');
        return;
      }
    }

    const seq = Math.floor(100000 + Math.random() * 899999);
    const topicTitle =
      qCategory === 'سایر' && qCategoryOther.trim()
        ? `سایر (${qCategoryOther.trim()})`
        : qCategory;
    const guidance = findSmartGuidanceForQuestion(qText);

    const created: SocialWorkRequest = {
      id: `q-${Date.now()}`,
      trackingCode: `QST-۱۴۰۵-${toPersianDigits(seq)}`,
      kind: 'question',
      topicId: 'inquiry',
      topicTitle,
      station: qStation,
      contactPhone: qPhone.trim() ? toPersianDigits(qPhone.trim()) : undefined,
      description: qText.trim(),
      matchedGuidance: guidance,
      statusLabel: 'پاسخ راهنمای اولیه ثبت شد · قابل پیگیری توسط کارشناس کلانتری',
      createdAt: '۱۴۰۵/۰۸/۲۵',
    };

    setRequests((prev) => [created, ...prev]);
    setLastAnsweredQuestion(created);
    setQText('');
    setQCategoryOther('');
    setQError('');
  };

  return (
    <div className="space-y-5">
      {/* Top Banner: Confidentiality + 123 / 110 Quick Emergency Info */}
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-l from-teal-50 via-emerald-50/70 to-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                دایره مددکاری اجتماعی، مشاوره و راهنمای پروسه‌ها
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                ثبت درخواست مشاوره و صلح و سازش، حمایت از خانواده و کودک، یا پرسیدن مراحل انجام کار در کلانتری و امکانات سامانه سپهر.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-teal-200 bg-white px-3 py-2 text-[11px] font-bold text-teal-800">
            <Lock className="h-4 w-4 shrink-0 text-teal-600" />
            <span>محرمانه و جدا از سوابق انتظامی</span>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl bg-slate-200/70 p-1.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setSubTab('request')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
              subTab === 'request'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HeartHandshake className="h-4 w-4" />
            <span>درخواست مشاوره و مددکاری</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('guides')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
              subTab === 'guides'
                ? 'bg-white text-blue-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>پروسه‌های انجام کار و توضیحات سامانه</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('ask')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
              subTab === 'ask'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            <span>پرسش و سوابق من ({toPersianDigits(requests.length)})</span>
          </button>
        </div>
      </div>

      {/* ======================== TAB 1: COUNSELING & SOCIAL WORK REQUEST ======================== */}
      {subTab === 'request' && (
        <div className="space-y-5">
          {submittedRequest && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold text-emerald-950">
                      درخواست مددکاری / مشاوره شما ثبت شد
                    </div>
                    <p className="text-xs text-emerald-900">
                      کد پیگیری:{' '}
                      <strong className="tabular-nums font-extrabold">
                        {submittedRequest.trackingCode}
                      </strong>{' '}
                      · موضوع: {submittedRequest.topicTitle}
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      {submittedRequest.statusLabel} ({submittedRequest.station})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedRequest(null);
                    setSubTab('ask');
                  }}
                  className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  مشاهده در سوابق من
                </button>
              </div>
            </div>
          )}

          {/* Topic Selection Cards */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-slate-900">
              ۱. موضوع مشاوره یا خدمات مددکاری را انتخاب کنید:
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {COUNSELING_TOPICS.map((topic) => {
                const active = topic.id === selectedTopicId;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      setSelectedTopicId(topic.id);
                      if (!topic.supportsAnonymous) setIsAnonymous(false);
                      setFormError('');
                    }}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-right transition ${
                      active
                        ? 'border-teal-600 bg-teal-50/90 text-teal-950 shadow-sm ring-1 ring-teal-600/20'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-extrabold">{topic.title}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {topic.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Request Form */}
          <form
            onSubmit={handleSubmitCounseling}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="rounded-xl border border-teal-100 bg-teal-50/60 px-3.5 py-2.5 text-xs text-teal-900">
              <strong className="font-bold">توضیح بخش انتخاب‌شده: </strong>
              {selectedTopic.defaultNote}
            </div>

            {selectedTopicId === 'other' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  عنوان موضوع مورد نظر خود را بنویسید *
                </label>
                <input
                  type="text"
                  value={otherTopicText}
                  onChange={(e) => setOtherTopicText(e.target.value)}
                  placeholder="مثلاً راهنمایی درباره حقوق سالمندان، مشکل تحصیلی نوجوان..."
                  className="h-11 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-600 focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">
                ۲. روش دریافت مشاوره یا خدمات را انتخاب کنید:
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { id: 'in_person', label: 'مشاوره حضوری در مرکز کلانتری' },
                  { id: 'phone', label: 'تماس تلفنی محرمانه با کارشناس' },
                  { id: 'welfare_referral', label: 'هماهنگی و معرفی به بهزیستی (۱۲۳)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSessionMode(opt.id as typeof sessionMode)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      sessionMode === opt.id
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  دایره مددکاری و مشاوره کلانتری محدوده شما
                </label>
                <select
                  value={station}
                  onChange={(e) => setStation(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  {STATIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">زمان مناسب برای مراجعه یا تماس</label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="صبح ۹ تا ۱۲">صبح ۹ تا ۱۲</option>
                  <option value="عصر ۱۴ تا ۱۷">عصر ۱۴ تا ۱۷</option>
                  <option value="فوری در اولین فرصت">فوری در اولین فرصت</option>
                  <option value="سایر">سایر (زمان دلخواه)</option>
                </select>
                {preferredTime === 'سایر' && (
                  <input
                    type="text"
                    value={preferredTimeOther}
                    onChange={(e) => setPreferredTimeOther(e.target.value)}
                    placeholder="ساعت یا روز مناسب را بنویسید..."
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-600 focus:outline-none"
                  />
                )}
              </div>
            </div>

            {selectedTopic.needsConsentCheck && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  آیا طرف مقابل هم برای شرکت در جلسه مشاوره یا صلح و سازش رضایت دارد؟
                </label>
                <select
                  value={mutualConsent}
                  onChange={(e) => setMutualConsent(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="بله، هر دو طرف مایل هستیم">بله، هر دو طرف مایل هستیم</option>
                  <option value="فقط من درخواست دارم (ابتدا مشاوره فردی)">
                    فقط من درخواست دارم (ابتدا مشاوره فردی می‌خواهم)
                  </option>
                  <option value="می‌خواهم کارشناس برای دعوت تماس بگیرد">
                    می‌خواهم کارشناس کلانتری با طرف مقابل برای جلسه صلح صحبت کند
                  </option>
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">
                شرح کوتاه موضوع و کمکی که نیاز دارید *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setFormError('');
                }}
                placeholder="به زبان ساده توضیح دهید چه مشکلی پیش آمده یا چه راهنمایی می‌خواهید..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            {selectedTopic.supportsAnonymous && (
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-semibold text-amber-950">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600"
                />
                <span>
                  ثبت به‌صورت ناشناس و محرمانه (هویت و شماره تماس من نمایش داده نشود)
                </span>
              </label>
            )}

            {!isAnonymous && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  شماره تماس برای هماهنگی وقت مشاوره
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={toPersianDigits(contactPhone)}
                  onChange={(e) => {
                    setContactPhone(e.target.value);
                    setFormError('');
                  }}
                  className="tabular-nums h-11 w-full max-w-sm rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            )}

            {formError && <p className="text-xs font-bold text-rose-600">{formError}</p>}

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <PhoneCall className="h-3.5 w-3.5 text-rose-500" />
                <span>در خطر فوری یا کودک‌آزاری لحظه‌ای، هم‌زمان با ۱۱۰ یا ۱۲۳ (اورژانس اجتماعی) تماس بگیرید.</span>
              </div>
              <button
                type="submit"
                className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 text-xs font-bold text-white shadow-sm transition hover:bg-teal-700"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>ثبت درخواست مشاوره و مددکاری</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== TAB 2: STEP-BY-STEP PROCESS GUIDES & SYSTEM EXPLANATIONS ======================== */}
      {subTab === 'guides' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder="جستجو در پروسه‌ها (مثلاً: پزشکی قانونی، سرقت خودرو، همتا، پارکینگ، کد QR، پیش‌نویس...)"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {[
                { id: 'all', label: 'همه راهنماها' },
                { id: 'theft', label: 'سرقت و اموال' },
                { id: 'police_work', label: 'پزشکی قانونی و پلاک' },
                { id: 'social', label: 'مددکاری و صلح' },
                { id: 'system', label: 'توضیحات سامانه سپهر' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setGuideCategory(cat.id as typeof guideCategory)}
                  className={`min-h-[38px] shrink-0 rounded-xl px-3 text-xs font-bold transition ${
                    guideCategory === cat.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {filteredGuides.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              راهنمایی با این عبارت پیدا نشد. می‌توانید سؤال خود را در تب «پرسش و سوابق من» بپرسید.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredGuides.map((guide) => {
                const open = expandedGuideId === guide.id;
                return (
                  <div
                    key={guide.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-blue-300"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedGuideId(open ? null : guide.id)}
                      className="flex w-full items-start justify-between gap-3 p-4 text-right"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-blue-700">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" />
                            {guide.handlingUnit}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="flex items-center gap-1 text-slate-500">
                            <Clock className="h-3.5 w-3.5" />
                            {guide.durationHint}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900">{guide.title}</h3>
                        <p className="text-xs leading-relaxed text-slate-600">{guide.summary}</p>
                      </div>
                      <span className="mt-1 shrink-0 rounded-lg bg-slate-100 p-1.5 text-slate-600">
                        {open ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </button>

                    {open && (
                      <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-4">
                        <div>
                          <div className="text-xs font-extrabold text-slate-800">
                            مراحل گام‌به‌گام انجام کار:
                          </div>
                          <ol className="mt-2 space-y-2">
                            {guide.steps.map((st, idx) => (
                              <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                                  {toPersianDigits(idx + 1)}
                                </span>
                                <span className="leading-relaxed">{st}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                          <strong className="font-bold text-slate-900">مدارک مورد نیاز: </strong>
                          {guide.requiredDocs.join(' ')}
                        </div>

                        {guide.relatedCaseCode && onOpenCaseByCode && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => onOpenCaseByCode(guide.relatedCaseCode!)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1D5BF0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1649C7]"
                            >
                              <span>{guide.relatedCaseLabel || 'شروع ثبت در سامانه'}</span>
                              <ArrowUpLeft className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================== TAB 3: ASK PROCESS QUESTIONS & MY TRACKED REQUESTS ======================== */}
      {subTab === 'ask' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Ask Question Form */}
          <form
            onSubmit={handleSubmitQuestion}
            className="space-y-3.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                پرسیدن پروسه کار یا سؤال درباره سامانه
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              اگر درباره مراحل کار در کلانتری، مدارک لازم یا نحوه کار با بخش‌های سپهر سؤالی دارید بنویسید؛ راهنمای فوری دریافت می‌کنید و سؤال برای کارشناس هم ثبت می‌شود.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">موضوع پرسش</label>
              <select
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="روال و مراحل انجام کار در کلانتری">
                  روال و مراحل انجام کار در کلانتری
                </option>
                <option value="مدارک لازم برای تشکیل پرونده">
                  مدارک لازم برای تشکیل پرونده
                </option>
                <option value="راهنمای استفاده از سامانه سپهر">
                  راهنمای استفاده از سامانه سپهر
                </option>
                <option value="مشاوره و مددکاری اجتماعی">مشاوره و مددکاری اجتماعی</option>
                <option value="سایر">سایر</option>
              </select>
              {qCategory === 'سایر' && (
                <input
                  type="text"
                  value={qCategoryOther}
                  onChange={(e) => setQCategoryOther(e.target.value)}
                  placeholder="موضوع پرسش را کوتاه بنویسید..."
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">کلانتری محدوده (برای پاسخ محلی)</label>
              <select
                value={qStation}
                onChange={(e) => setQStation(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {STATIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">متن سؤال شما *</label>
              <textarea
                rows={3}
                value={qText}
                onChange={(e) => {
                  setQText(e.target.value);
                  setQError('');
                }}
                placeholder="مثلاً: برای گرفتن نامه پزشکی قانونی حتماً باید اول به کلانتری برویم یا از همین‌جا ثبت می‌شود؟"
                className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800">شماره تماس (اختیاری)</label>
              <input
                type="text"
                inputMode="numeric"
                value={toPersianDigits(qPhone)}
                onChange={(e) => {
                  setQPhone(e.target.value);
                  setQError('');
                }}
                className="tabular-nums h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            {qError && <p className="text-xs font-bold text-rose-600">{qError}</p>}

            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] text-xs font-bold text-white shadow-sm transition hover:bg-[#1649C7]"
            >
              <Send className="h-4 w-4" />
              <span>ارسال پرسش و دریافت راهنما</span>
            </button>

            {lastAnsweredQuestion && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3.5 text-xs leading-relaxed text-blue-950">
                <div className="font-extrabold">راهنمای فوری برای پرسش شما:</div>
                <p className="mt-1">{lastAnsweredQuestion.matchedGuidance}</p>
              </div>
            )}
          </form>

          {/* Tracked Counseling Requests & Questions List */}
          <div className="space-y-3 lg:col-span-7">
            <h3 className="text-sm font-extrabold text-slate-900">
              سوابق درخواست‌های مشاوره و پرسش‌های من ({toPersianDigits(requests.length)})
            </h3>

            {requests.map((req) => (
              <div
                key={req.id}
                className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-bold text-slate-800">
                      کد: {req.trackingCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-bold ${
                        req.kind === 'counseling' ? 'text-teal-700' : 'text-blue-700'
                      }`}
                    >
                      {req.kind === 'counseling' ? 'درخواست مشاوره / مددکاری' : 'پرسش درباره پروسه'}
                    </span>
                  </div>
                  <span className="tabular-nums">{req.createdAt}</span>
                </div>

                <div className="text-sm font-extrabold text-slate-900">{req.topicTitle}</div>
                <p className="text-xs leading-relaxed text-slate-700">{req.description}</p>

                {req.matchedGuidance && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs leading-relaxed text-blue-900">
                    <strong className="font-bold">پاسخ راهنما: </strong>
                    {req.matchedGuidance}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                  <span>{req.station}</span>
                  <span className="font-bold text-emerald-700">{req.statusLabel}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
