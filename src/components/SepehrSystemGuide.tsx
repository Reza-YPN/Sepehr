import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Search,
  Building2,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowUpLeft,
  MessageSquare,
  Send,
  Sparkles,
  FileCheck2,
  QrCode,
  UserCheck,
  Save,
  Hash,
} from 'lucide-react';
import { SocialWorkRequest } from '../types/sepehr';
import { toPersianDigits } from '../utils/validators';
import { getSystemDatePersian, getSystemTimePersian } from '../utils/dateTime';
import { TEHRAN_STATIONS } from '../data/stations';
import {
  DOSSIER_TRACK_DIGIT_LABELS,
  decodeCaseDossierCode,
} from '../utils/caseDossierCode';

interface SepehrSystemGuideProps {
  onOpenCaseByCode?: (caseCode: string) => void;
  simpleMode?: boolean;
}

const GUIDE_QUESTIONS_KEY = 'sepehr_guide_questions_v1';

interface ProcessGuide {
  id: string;
  category: 'theft' | 'police_work' | 'system';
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
    id: 'guide-system-features',
    category: 'system',
    title: 'آشنایی کامل با بخش‌های کلانتری مجازی (سپهر)',
    summary:
      'همه امکانات کلانتری مجازی (سپهر) به زبان ساده برای ثبت غیرحضوری شکایت، خدمات انتظامی و پیگیری پرونده‌ها با کد QR.',
    handlingUnit: 'راهنمای سامانه',
    durationHint: 'مطالعه ۲ دقیقه‌ای',
    steps: [
      'در صفحه اصلی کلانتری مجازی (سپهر) ۳ بخش اصلی وجود دارد: ۱) ثبت شکایت (۶ دسته‌بندی موضوعات کیفری و مراجعه به کلانتری)، ۲) خدمات انتظامی (امور اداری کلانتری، مفقودی پلاک و مدارک، اشیای پیداشده و گمشدگان، ترخیص خودرو و موتورسیکلت و گواهی‌ها) و ۳) پرونده‌های من (پیگیری پرونده‌های جاری/مختومه، افزودن دستی پرونده و پیگیری ترخیص وسیله نقلیه). «راهنمای سامانه» نیز همیشه از گوشه بالای صفحه در دسترس است.',
      'ثبت به جای فرد دیگر: اگر گوشی فردی دزدیده شده یا امکان ورود ندارد، با زدن «ثبت به جای فرد دیگر» و وارد کردن نام، کد ملی و تاریخ تولد ایشان، پرونده مستقیم برای خود او هم ثبت می‌شود.',
      'موضوعات همراه در یک پرونده: اگر هم‌زمان چند اتفاق افتاده (مثلاً ضرب و جرح همراه با سرقت)، در گام ۱ فرم می‌توانید موضوع دوم را هم اضافه کنید تا در همان پرونده تکمیل شود.',
      'ذخیره خودکار پیش‌نویس: هنگام پر کردن فرم، اطلاعات به‌طور خودکار ذخیره می‌شوند تا با قطع اینترنت یا بستن صفحه از بین نروند.',
      'گواهی‌ها و برگه QR: پیش از ارسال نهایی، معرفی‌نامه‌ها و گواهی‌های مرتبط (مثل پزشکی قانونی، بیمه یا همتا) آماده و ضمیمه پرونده می‌شوند و پس از ثبت، برگه قابل چاپ و دانلود با کد QR دریافت می‌کنید.',
    ],
    requiredDocs: ['برای ثبت به جای فرد دیگر، داشتن نام، کد ملی ۱۰ رقمی و تاریخ تولد صاحب پرونده کافی است.'],
    keywords: ['سپهر', 'پیش‌نویس', 'qr', 'پرینت', 'دانلود', 'پرونده', 'کد ملی', 'فرد دیگر', 'سامانه', 'راهنما'],
  },
  {
    id: 'guide-dossier-formula',
    category: 'system',
    title: 'فرمول ساختاریافته و معنادار شماره کلاسه پرونده چیست؟',
    summary:
      'هر شماره کلاسه از ۳ بخش خوانا ساخته می‌شود: پیشوند انگلیسی موضوع (S + دو حرف)، کد عددی ۸ رقمی معنادار (کلانتری + رده + موضوع + نوبت) و تاریخ ۸ رقمی ثبت پرونده.',
    handlingUnit: 'ساختار یکپارچه کدگذاری سپهر',
    durationHint: 'مثال: STC-10710101-14050825',
    steps: [
      'بخش اول (پیشوند ۳ حرفی انگلیسی): حرف S (سامانه سپهر) + دو حرف اول نام انگلیسی پرونده؛ مثلاً سرقت خودرو (ThiefCar ← TC) می‌شود STC، سرقت موتورسیکلت (ThiefMotor ← TM) می‌شود STM و ترخیص خودرو و موتور (VehicleRelease ← VR) می‌شود SVR.',
      'بخش دوم (کد عددی ۸ رقمی معنادار — فرمول SSS T CC NN): ۳ رقم اول (SSS) کد کلانتری حوزه استحفاظی (مثلاً ۱۰۷ فلسطین یا ۱۲۶ تهرانپارس) است.',
      'رقم چهارم (T) رده و کانال تشکیل پرونده را نشان می‌دهد: ۱= شکایت سپهر، ۲= خدمات انتظامی، ۳= احکام و مرجوعه قضایی، ۴= گزارش فوریتی ۱۱۰، ۵= ثبت حضوری/دستی.',
      'ارقام پنجم و ششم (CC) شماره موضوع در فهرست کلانتری (مثلاً ۰۱ برای سرقت خودرو CR-01 و ۰۵ برای ترخیص SV-05) و ارقام هفتم و هشتم (NN) نوبت ثبت روزانه در همان کلانتری (۰۱ به بالا) است.',
      'بخش سوم (۸ رقم پایانی): تاریخ دقیق ثبت پرونده به فرمت فشرده شمسی YYYYMMDD است (مثلاً 14050825 یعنی ۱۴۰۵/۰۸/۲۵).',
    ],
    requiredDocs: ['در همین بخش راهنما می‌توانید هر شماره کلاسه را وارد کنید تا سامانه تک‌تک اجزای آن را رمزگشایی و نمایش دهد.'],
    keywords: ['کلاسه', 'فرمول', 'کد پرونده', 'کد پیگیری', 'رمزگشا', 'stc', 'svr', 'شماره پرونده'],
  },
  {
    id: 'guide-theft-car',
    category: 'theft',
    title: 'پروسه پیگیری سرقت خودرو یا موتورسیکلت چگونه است؟',
    summary:
      'نیازی به داشتن کارت خودرو، قولنامه یا وارد کردن شماره شاسی نیست؛ فقط شماره پلاک کفایت می‌کند.',
    handlingUnit: 'کلانتری محل و پلیس آگاهی',
    durationHint: 'اعلام دستوردار پلاک در همان روز',
    steps: [
      'در بخش ثبت شکایت، زیرمجموعه «سرقت» را باز کرده و خودرو یا موتورسیکلت را انتخاب کنید.',
      'سامانه به‌طور خودکار مشخصات فنی، رنگ و مالکیت را از پلیس راهور دریافت می‌کند و اگر محل وقوع پارکینگ منزل باشد سوالات مرتبط همان محل را می‌پرسد.',
      'پلاک بلافاصله در سامانه دستوردار پلیس ثبت می‌شود و دوربین‌های پلاک‌خوان بررسی می‌شوند.',
      'گواهی سرقت برای بیمه و مدارک مرتبط پیش از ارسال آماده شده و با برگه QR قابل پیگیری است.',
    ],
    requiredDocs: ['فقط شماره پلاک (در صورت داشتن ردیاب GPS یا بیمه‌نامه می‌توانید در فرم وارد کنید).'],
    relatedCaseCode: 'CR-01',
    relatedCaseLabel: 'شروع ثبت سرقت خودرو',
    keywords: ['خودرو', 'ماشین', 'موتور', 'پلاک', 'راهور', 'سرقت ماشین', 'کشف', 'پارکینگ'],
  },
  {
    id: 'guide-theft-phone',
    category: 'theft',
    title: 'پروسه پیگیری سرقت گوشی و تفاوت آن با گم شدن گوشی چیست؟',
    summary:
      'اگر گوشی به سرقت رفته، شماره IMEI به سامانه همتا و برای ردیابی قضایی ارسال می‌شود؛ اگر جا مانده یا گم شده، خدمت غیرجرمی مفقودی ثبت می‌شود.',
    handlingUnit: 'کلانتری (سرقت) / دفتر پلیس+۱۰ (مفقودی)',
    durationHint: 'اعلام فوری به همتا هم‌زمان با ثبت',
    steps: [
      'شماره ۱۵ رقمی IMEI (روی جعبه گوشی یا در سامانه همتا) و شماره سیم‌کارت داخل گوشی را وارد کنید.',
      'اگر گوشی فردی دزدیده شده و شخص دیگری ثبت می‌کند، دکمه «ثبت به جای فرد دیگر» را انتخاب کنید.',
      'پیش از ارسال، فرم ردیابی و مسدودسازی همتا به پرونده اضافه می‌شود و IMEI وضعیت سرقتی می‌گیرد.',
      'با دستور قضایی، در صورت روشن شدن سیم‌کارت جدید روی دستگاه، استعلام اپراتور انجام می‌شود.',
    ],
    requiredDocs: ['کد ۱۵ رقمی IMEI، عکس جعبه یا فاکتور خرید (در صورت نبود کد).'],
    relatedCaseCode: 'CR-04',
    relatedCaseLabel: 'ثبت سرقت گوشی و وسایل دیجیتال',
    keywords: ['گوشی', 'موبایل', 'همتا', 'imei', 'سیم‌کارت', 'گم شدن', 'دزدی گوشی'],
  },
  {
    id: 'guide-assault-forensics',
    category: 'police_work',
    title: 'مراحل شکایت درگیری، ضرب و جرح و گرفتن نامه پزشکی قانونی چیست؟',
    summary:
      'برای ثبت آثار ضرب و جرح، فرم معرفی‌نامه پزشکی قانونی پیش از ارسال به پرونده ضمیمه شده و با مراجعه به کلانتری صادر می‌شود.',
    handlingUnit: 'کلانتری محل و پزشکی قانونی',
    durationHint: 'صدور معرفی‌نامه در همان روز مراجعه',
    steps: [
      'اگر درگیری هنوز ادامه دارد یا خطر فوری هست، ابتدا با ۱۱۰ تماس بگیرید و در صورت نیاز به اورژانس مراجعه کنید.',
      'نوع آسیب، وسیله ضربه و اطلاعات مراجعه به بیمارستان یا اورژانس را در فرم ثبت کنید.',
      'در گام تایید نهایی، فرم معرفی به پزشکی قانونی نمایش داده می‌شود تا اطلاعات درمانی و پیوست بیمارستان را تکمیل کنید.',
      'با کد رهگیری و QR به کلانتری مراجعه کنید تا معرفی‌نامه رسمی پزشکی قانونی صادر شود.',
    ],
    requiredDocs: ['برگ پذیرش یا گواهی بیمارستان/اورژانس (در صورت مراجعه درمانی).'],
    relatedCaseCode: 'CR-19',
    relatedCaseLabel: 'ثبت گزارش ضرب و جرح',
    keywords: ['درگیری', 'ضرب و جرح', 'کتک', 'پزشکی قانونی', 'بیمارستان', 'آسیب بدنی'],
  },
  {
    id: 'guide-plate-release',
    category: 'police_work',
    title: 'پروسه گم شدن تک‌پلاک یا ترخیص خودرو و موتورسیکلت چگونه است؟',
    summary:
      'هر دو موضوع در بخش «خدمات انتظامی» قرار دارند؛ فرم ترخیص با هدف تشکیل و تکمیل پرونده وسیله نقلیه (خودرو یا موتورسیکلت) ثبت می‌شود.',
    handlingUnit: 'کلانتری، دفتر پلیس+۱۰ و پلیس راهور',
    durationHint: 'صدور گواهی مفقودی / تکمیل پرونده ترخیص',
    steps: [
      'در گم شدن پلاک: از بخش «خدمات انتظامی»، «گم شدن یک پلاک خودرو» را انتخاب کنید تا گواهی مفقودی صادر شود (اگر پلاک دزدیده شده باشد، همان‌جا گزینه سرقت را هم اضافه کنید).',
      'در ترخیص خودرو و موتورسیکلت از پارکینگ: خدمت «ترخیص خودرو و موتورسیکلت» را انتخاب کرده، نوع وسیله، علت توقیف و شماره پلاک را ثبت کنید.',
      'پس از بارگذاری دستور قضایی یا قبض پارکینگ، پرونده وسیله نقلیه جهت تکمیل و صدور برگه ترخیص به کلانتری ارسال می‌شود.',
    ],
    requiredDocs: ['در ترخیص پارکینگ: تصویر نامه قضایی رفع توقیف یا قبض پارکینگ. در مفقودی پلاک: بدون مدرک اجباری.'],
    relatedCaseCode: 'SV-05',
    relatedCaseLabel: 'رفتن به تشکیل پرونده ترخیص خودرو و موتورسیکلت',
    keywords: ['پلاک', 'مفقودی پلاک', 'تعویض پلاک', 'پارکینگ', 'ترخیص', 'توقیف', 'موتورسیکلت'],
  },
];

export const SepehrSystemGuide: React.FC<SepehrSystemGuideProps> = ({
  onOpenCaseByCode,
  simpleMode = false,
}) => {
  const [guideSearch, setGuideSearch] = useState('');
  const [guideCategory, setGuideCategory] = useState<'all' | ProcessGuide['category']>('all');
  const [expandedGuideId, setExpandedGuideId] = useState<string | null>(
    simpleMode ? null : PROCESS_GUIDES[0].id
  );
  const [showAskBox, setShowAskBox] = useState(false);

  const [questions, setQuestions] = useState<SocialWorkRequest[]>(() => {
    try {
      const raw = localStorage.getItem(GUIDE_QUESTIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore read error
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(GUIDE_QUESTIONS_KEY, JSON.stringify(questions));
    } catch {
      // ignore write error
    }
  }, [questions]);

  const [qCategory, setQCategory] = useState('روال و مراحل انجام کار در کلانتری');
  const [qCategoryOther, setQCategoryOther] = useState('');
  const [qZoneId, setQZoneId] = useState(TEHRAN_STATIONS[0].id);
  const qStationObj = useMemo(
    () => TEHRAN_STATIONS.find((s) => s.id === qZoneId) || TEHRAN_STATIONS[0],
    [qZoneId]
  );
  const qStation = qStationObj.guideLabel;
  const [qText, setQText] = useState('');
  const [qPhone, setQPhone] = useState('۰۹۹۳۴۸۳۰۳۱۷');
  const [qError, setQError] = useState('');
  const [lastAnsweredQuestion, setLastAnsweredQuestion] = useState<SocialWorkRequest | null>(null);
  const [decoderInput, setDecoderInput] = useState('STC-10710101-14050825');
  const decodedFormula = useMemo(() => decodeCaseDossierCode(decoderInput), [decoderInput]);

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

  const findSmartGuidanceForQuestion = (question: string): string => {
    const q = question.toLowerCase();
    const matched = PROCESS_GUIDES.find((g) =>
      g.keywords.some((kw) => q.includes(kw.toLowerCase()))
    );
    if (matched) {
      return `راهنمای مرتبط (${matched.title}): ${matched.steps.join(' ← ')} | مرجع: ${matched.handlingUnit}`;
    }
    return 'پرسش شما ثبت شد. می‌توانید مراحل پرونده‌های پرتکرار را در فهرست همین صفحه مشاهده کنید یا در صورت نیاز، از بخش «خدمات انتظامی» و «ثبت شکایت» اقدام نمایید.';
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQuestion =
      qText.trim() || 'راهنمای آزمایشی درباره مراحل بررسی پرونده در سامانه سپهر';

    const seq = Math.floor(100000 + Math.random() * 899999);
    const topicTitle =
      qCategory === 'سایر' && qCategoryOther.trim()
        ? `سایر (${qCategoryOther.trim()})`
        : qCategory;
    const guidance = findSmartGuidanceForQuestion(cleanQuestion);

    const created: SocialWorkRequest = {
      id: `q-${Date.now()}`,
      trackingCode: `QST-۱۴۰۵-${toPersianDigits(seq)}`,
      kind: 'question',
      topicId: 'inquiry',
      topicTitle,
      station: qStation,
      contactPhone: qPhone.trim() ? toPersianDigits(qPhone.trim()) : undefined,
      description: cleanQuestion,
      matchedGuidance: guidance,
      statusLabel: 'راهنمای فوری ارائه شد · در فهرست کلانتری ثبت گردید',
      createdAt: `${getSystemDatePersian()} · ${getSystemTimePersian()}`,
    };

    setQuestions((prev) => [created, ...prev]);
    setLastAnsweredQuestion(created);
    setQText('');
    setQCategoryOther('');
    setQError('');
  };

  if (simpleMode) {
    return (
      <div className="mx-auto max-w-2xl space-y-3.5">
        {/* Compact Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={guideSearch}
            onChange={(e) => setGuideSearch(e.target.value)}
            placeholder="جستجو در راهنما (پزشکی قانونی، سرقت، همتا، پارکینگ...)"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Minimal Focus-Collapse Filter Tabs */}
        {(() => {
          const tabs = [
            { id: 'all', label: 'همه' },
            { id: 'system', label: 'امکانات سپهر' },
            { id: 'theft', label: 'سرقت' },
            { id: 'police_work', label: 'پزشکی قانونی و پلاک' },
          ] as const;
          if (guideCategory === 'all') {
            return (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {tabs.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setGuideCategory(cat.id)}
                    className="min-h-[38px] shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            );
          }
          const activeTab = tabs.find((t) => t.id === guideCategory);
          return (
            <div className="sepehr-focus-strip">
              <div className="sepehr-focus-strip-inner flex items-center justify-between gap-2 px-3 py-2">
                <span className="text-xs font-extrabold text-slate-900">
                  دسته انتخاب‌شده: {activeTab?.label}
                </span>
                <button
                  type="button"
                  onClick={() => setGuideCategory('all')}
                  className="min-h-[32px] shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                >
                  نمایش همه دسته‌ها
                </button>
              </div>
            </div>
          );
        })()}

        {/* Clean Title + Down-Arrow Accordion List */}
        <div className="space-y-1.5">
          {filteredGuides.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              راهنمایی یافت نشد.
            </div>
          ) : (
            filteredGuides.map((guide) => {
              const open = expandedGuideId === guide.id;
              return (
                <div
                  key={guide.id}
                  className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedGuideId(open ? null : guide.id)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-right"
                  >
                    <span className="text-xs font-bold leading-relaxed text-slate-900 sm:text-[13px]">
                      {guide.title}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        open ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>

                  {open && (
                    <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/80 px-3.5 py-3 text-xs text-slate-600">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-semibold text-blue-700">{guide.handlingUnit}</span>
                        <span aria-hidden="true">·</span>
                        <span>{guide.durationHint}</span>
                      </div>
                      <p className="leading-relaxed text-slate-700">{guide.summary}</p>
                      <ol className="space-y-1.5 pt-1">
                        {guide.steps.map((st, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-700">
                            <span className="tabular-nums flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                              {toPersianDigits(idx + 1)}
                            </span>
                            <span className="leading-relaxed">{st}</span>
                          </li>
                        ))}
                      </ol>
                      {guide.relatedCaseCode && onOpenCaseByCode && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenCaseByCode(guide.relatedCaseCode!)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1D5BF0] px-3.5 text-xs font-bold text-white transition hover:bg-[#1649C7]"
                          >
                            <span>{guide.relatedCaseLabel || 'شروع ثبت'}</span>
                            <ArrowUpLeft className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Collapsible Ask a Question Section */}
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <button
            type="button"
            onClick={() => setShowAskBox((v) => !v)}
            className="flex min-h-[50px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-right"
          >
            <span className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              <span>سؤال دارید؟ از راهنما بپرسید</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                showAskBox ? 'rotate-180 text-blue-600' : ''
              }`}
            />
          </button>

          {showAskBox && (
            <form
              onSubmit={handleSubmitQuestion}
              className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-3.5"
            >
              <textarea
                rows={3}
                value={qText}
                onChange={(e) => {
                  setQText(e.target.value);
                  setQError('');
                }}
                placeholder="پرسش خود را کوتاه بنویسید..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs focus:border-blue-600 focus:outline-none"
              />
              {qError && <p className="text-xs font-bold text-rose-600">{qError}</p>}
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] text-xs font-bold text-white hover:bg-[#1649C7]"
              >
                <Send className="h-4 w-4" />
                <span>دریافت راهنما</span>
              </button>
              {lastAnsweredQuestion && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-[11px] leading-relaxed text-blue-950">
                  {lastAnsweredQuestion.matchedGuidance}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Compact Dossier Code Formula Box */}
        <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/55 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-extrabold text-indigo-950">
              <Hash className="h-4 w-4 text-indigo-600" />
              <span>فرمول و رمزگشای شماره کلاسه پرونده</span>
            </div>
            <span dir="ltr" className="rounded-lg bg-white px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-indigo-800">
              SXX-SSSTCCNN-YYYYMMDD
            </span>
          </div>
          <input
            type="text"
            dir="ltr"
            value={decoderInput}
            onChange={(e) => setDecoderInput(e.target.value)}
            placeholder="STC-10710101-14050825"
            className="h-10 w-full rounded-xl border border-indigo-200 bg-white px-3 text-left font-mono text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
          {decodedFormula.valid ? (
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              <div className="rounded-lg bg-white px-2.5 py-1.5">
                <span className="text-slate-500">موضوع: </span>
                <strong className="text-indigo-900">{decodedFormula.fullPrefix} ({decodedFormula.enName})</strong>
              </div>
              <div className="rounded-lg bg-white px-2.5 py-1.5">
                <span className="text-slate-500">کلانتری: </span>
                <strong className="text-slate-900">{decodedFormula.stationLabel}</strong>
              </div>
              <div className="rounded-lg bg-white px-2.5 py-1.5">
                <span className="text-slate-500">رده ({toPersianDigits(decodedFormula.trackDigit)}): </span>
                <strong className="text-slate-900">{decodedFormula.trackLabel}</strong>
              </div>
              <div className="rounded-lg bg-white px-2.5 py-1.5">
                <span className="text-slate-500">تاریخ / نوبت: </span>
                <strong className="tabular-nums text-slate-900">
                  {decodedFormula.formattedDatePersian} (نوبت {toPersianDigits(decodedFormula.dailyDigits)})
                </strong>
              </div>
            </div>
          ) : (
            <p className="text-[11px] font-semibold text-amber-800">
              قالب نمونه استاندارد: <span dir="ltr" className="font-mono font-bold">STC-10710101-14050825</span>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl border border-blue-200 bg-gradient-to-l from-blue-50 via-sky-50/70 to-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1D5BF0] text-white shadow-sm">
              <BookOpenCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                راهنمای کلانتری مجازی (سپهر) و مراحل انجام کار در کلانتری
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                توضیح امکانات سامانه، مدارک لازم هر پرونده و پاسخ به پرسش‌های شما درباره روال پیگیری در کلانتری.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Quick Feature Cards */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-blue-100 bg-white p-3 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-blue-800">
              <UserCheck className="h-4 w-4 shrink-0" />
              <span>ثبت به جای فرد دیگر</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              ثبت گزارش برای فردی که گوشی یا دسترسی ندارد، با احراز کد ملی و تاریخ تولد.
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-3 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-blue-800">
              <Save className="h-4 w-4 shrink-0" />
              <span>ذخیره خودکار پیش‌نویس</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              حفظ خودکار اطلاعات واردشده در مرورگر در صورت قطع اینترنت یا بسته‌شدن صفحه.
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-3 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-blue-800">
              <FileCheck2 className="h-4 w-4 shrink-0" />
              <span>گواهی‌های مرتبط پرونده</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              آماده‌سازی خودکار فرم پزشکی قانونی، بیمه، همتا و سایر گواهی‌ها پیش از ثبت نهایی.
            </p>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-3 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-blue-800">
              <QrCode className="h-4 w-4 shrink-0" />
              <span>نامه رسمی و خلاصه پرونده</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              خروجی رسمی پرونده قابل چاپ و دانلود برای پیگیری سریع‌تر هنگام مراجعه حضوری.
            </p>
          </div>
        </div>
      </div>

      {/* Formula Blueprint & Interactive Dossier Code Decoder */}
      <div className="rounded-3xl border border-indigo-200 bg-gradient-to-l from-indigo-50/75 via-white to-blue-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Hash className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                فرمول معنادار شماره کلاسه پرونده در سامانه سپهر
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-600">
                شماره کلاسه به صورت تصادفی ساخته نمی‌شود؛ هر بخش از کد نشان‌دهنده موضوع انگلیسی، کلانتری حوزه، رده پرونده، کد موضوع، نوبت و تاریخ ثبت است.
              </p>
            </div>
          </div>
          <span
            dir="ltr"
            className="rounded-xl border border-indigo-200 bg-white px-3 py-1 font-mono text-xs font-extrabold text-indigo-800"
          >
            S[XX] - [SSS][T][CC][NN] - [YYYYMMDD]
          </span>
        </div>

        {/* Visual Anatomy Breakdown for STC-10710101-14050825 */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-blue-200 bg-white p-3 text-center">
            <div dir="ltr" className="font-mono text-base font-black text-blue-700">STC</div>
            <div className="mt-1 text-[11px] font-extrabold text-slate-800">S + دو حرف موضوع</div>
            <div className="mt-0.5 text-[10px] text-slate-500">مثال: ThiefCar → TC</div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white p-3 text-center">
            <div dir="ltr" className="font-mono text-base font-black text-emerald-700">107</div>
            <div className="mt-1 text-[11px] font-extrabold text-slate-800">کد ۳ رقمی کلانتری</div>
            <div className="mt-0.5 text-[10px] text-slate-500">حوزه استحفاظی (۱۰۷ فلسطین)</div>
          </div>
          <div className="rounded-2xl border border-violet-200 bg-white p-3 text-center">
            <div dir="ltr" className="font-mono text-base font-black text-violet-700">1</div>
            <div className="mt-1 text-[11px] font-extrabold text-slate-800">نوع و کانال ثبت</div>
            <div className="mt-0.5 text-[10px] text-slate-500">۱ شکایت · ۲ خدمت · ۳ قضایی · ۴ ۱۱۰</div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-white p-3 text-center">
            <div dir="ltr" className="font-mono text-base font-black text-amber-700">01</div>
            <div className="mt-1 text-[11px] font-extrabold text-slate-800">کد ردیف موضوع</div>
            <div className="mt-0.5 text-[10px] text-slate-500">CR-01 سرقت خودرو / SV-05 ترخیص</div>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-white p-3 text-center">
            <div dir="ltr" className="font-mono text-base font-black text-sky-700">01</div>
            <div className="mt-1 text-[11px] font-extrabold text-slate-800">نوبت روزانه پرونده</div>
            <div className="mt-0.5 text-[10px] text-slate-500">ترتیب ثبت در کلانتری طی روز</div>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-white p-3 text-center">
            <div dir="ltr" className="font-mono text-base font-black text-slate-800">14050825</div>
            <div className="mt-1 text-[11px] font-extrabold text-slate-800">تاریخ ثبت پرونده</div>
            <div className="mt-0.5 text-[10px] text-slate-500">۱۴۰۵/۰۸/۲۵ (فشرده)</div>
          </div>
        </div>

        {/* Track Legend + Interactive Live Decoder */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="rounded-2xl border border-indigo-100 bg-white p-3.5 lg:col-span-6">
            <div className="text-xs font-extrabold text-slate-900">
              راهنمای رقم چهارم (کد رده و کانال تشکیل پرونده — T):
            </div>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {Object.entries(DOSSIER_TRACK_DIGIT_LABELS).map(([digit, label]) => (
                <div
                  key={digit}
                  className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600 font-mono text-[11px] font-extrabold text-white">
                    {digit}
                  </span>
                  <span className="font-semibold text-slate-700">{label}</span>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-600">
              <span className="font-bold text-slate-800">نمونه پیشوندهای انگلیسی:</span>
              <span dir="ltr" className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono font-bold text-blue-800">STC: ThiefCar</span>
              <span dir="ltr" className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono font-bold text-blue-800">STM: ThiefMotor</span>
              <span dir="ltr" className="rounded-md bg-teal-50 px-1.5 py-0.5 font-mono font-bold text-teal-800">SVR: VehicleRelease</span>
              <span dir="ltr" className="rounded-md bg-orange-50 px-1.5 py-0.5 font-mono font-bold text-orange-800">SPA: PhysicalAssault</span>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-white p-3.5 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-900">
                رمزگشای آنلاین شماره کلاسه پرونده:
              </span>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: 'سرقت خودرو', code: 'STC-10710101-14050825' },
                  { label: 'ترخیص موتور/خودرو', code: 'SVR-12620501-14050825' },
                  { label: 'گزارش ۱۱۰', code: 'SPA-12641901-14050825' },
                ].map((sample) => (
                  <button
                    key={sample.code}
                    type="button"
                    onClick={() => setDecoderInput(sample.code)}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold transition ${
                      decoderInput.trim().toUpperCase() === sample.code
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300'
                    }`}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              dir="ltr"
              value={decoderInput}
              onChange={(e) => setDecoderInput(e.target.value)}
              placeholder="مثال: STC-10710101-14050825"
              className="mt-2.5 h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-left font-mono text-xs font-extrabold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />

            {decodedFormula.valid ? (
              <div className="mt-2.5 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 px-2.5 py-1.5">
                  <span className="text-slate-500">پیشوند موضوع: </span>
                  <strong dir="ltr" className="font-mono font-extrabold text-indigo-800">
                    {decodedFormula.fullPrefix}
                  </strong>{' '}
                  <span className="text-slate-600">({decodedFormula.enName})</span>
                </div>
                <div className="rounded-xl bg-slate-50 px-2.5 py-1.5">
                  <span className="text-slate-500">واحد کلانتری: </span>
                  <strong className="text-slate-900">{decodedFormula.stationLabel}</strong>
                </div>
                <div className="rounded-xl bg-slate-50 px-2.5 py-1.5">
                  <span className="text-slate-500">کانال / رده ({toPersianDigits(decodedFormula.trackDigit)}): </span>
                  <strong className="text-slate-900">{decodedFormula.trackLabel}</strong>
                </div>
                <div className="rounded-xl bg-slate-50 px-2.5 py-1.5">
                  <span className="text-slate-500">کد موضوع و تاریخ: </span>
                  <strong className="tabular-nums text-slate-900">
                    {decodedFormula.matchedCaseCode || toPersianDigits(decodedFormula.topicDigits)} · {decodedFormula.formattedDatePersian} (نوبت {toPersianDigits(decodedFormula.dailyDigits)})
                  </strong>
                </div>
              </div>
            ) : (
              <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                برای رمزگشایی، شماره کلاسه را طبق قالب <span dir="ltr" className="font-mono font-bold">SXX-SSSTCCNN-YYYYMMDD</span> وارد کنید یا یکی از نمونه‌های بالا را بزنید.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={guideSearch}
            onChange={(e) => setGuideSearch(e.target.value)}
            placeholder="جستجو در راهنما و پروسه‌ها (مثلاً: پزشکی قانونی، سرقت خودرو، همتا، پارکینگ، QR...)"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        {(() => {
          const tabs = [
            { id: 'all', label: 'همه راهنماها' },
            { id: 'system', label: 'توضیحات کلانتری مجازی (سپهر)' },
            { id: 'theft', label: 'سرقت و اموال' },
            { id: 'police_work', label: 'پزشکی قانونی و پلاک' },
          ] as const;
          if (guideCategory === 'all') {
            return (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                {tabs.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setGuideCategory(cat.id)}
                    className="min-h-[38px] shrink-0 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            );
          }
          const activeTab = tabs.find((t) => t.id === guideCategory);
          return (
            <div className="sepehr-focus-strip">
              <div className="sepehr-focus-strip-inner flex items-center justify-between gap-2.5 px-3 py-1.5">
                <span className="text-xs font-extrabold text-slate-900">{activeTab?.label}</span>
                <button
                  type="button"
                  onClick={() => setGuideCategory('all')}
                  className="min-h-[32px] shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  تغییر دسته
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Guides List + Ask Question Side-by-Side on Desktop */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-3 lg:col-span-7">
          {filteredGuides.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              راهنمایی با این عبارت پیدا نشد. می‌توانید سؤال خود را در کادر کنار بنویسید.
            </div>
          ) : (
            filteredGuides.map((guide) => {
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
            })
          )}
        </div>

        {/* Ask a Process / System Question Box */}
        <div className="space-y-4 lg:col-span-5">
          <form
            onSubmit={handleSubmitQuestion}
            className="space-y-3.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                پرسش درباره مراحل کار یا کلانتری مجازی (سپهر)
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              اگر درباره مراحل تشکیل پرونده، مدارک یا نحوه کار با بخش‌های سامانه سؤالی دارید بنویسید تا راهنمای فوری دریافت کنید:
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
                <option value="راهنمای استفاده از کلانتری مجازی (سپهر)">
                  راهنمای استفاده از کلانتری مجازی (سپهر)
                </option>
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
              <label className="text-xs font-bold text-slate-800">
                محدوده جغرافیایی شما (برای تعیین خودکار کلانتری حوزه)
              </label>
              <select
                value={qZoneId}
                onChange={(e) => setQZoneId(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {TEHRAN_STATIONS.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.zoneTitle} — {z.areaHint.split('،').slice(0, 2).join('،')}
                  </option>
                ))}
              </select>
              <div className="rounded-lg bg-blue-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-blue-900">
                حوزه استحفاظی تشخیص‌داده‌شده: <strong>{qStation}</strong>
              </div>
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
                <div className="flex items-center gap-1.5 font-extrabold">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  <span>راهنمای فوری برای پرسش شما:</span>
                </div>
                <p className="mt-1">{lastAnsweredQuestion.matchedGuidance}</p>
              </div>
            )}
          </form>

          {questions.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-extrabold text-slate-800">
                پرسش‌های ثبت‌شده شما ({toPersianDigits(questions.length)})
              </h4>
              {questions.map((req) => (
                <div
                  key={req.id}
                  className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs shadow-2xs"
                >
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="tabular-nums font-bold text-slate-700">
                      {req.trackingCode}
                    </span>
                    <span className="tabular-nums">{req.createdAt}</span>
                  </div>
                  <div className="font-bold text-slate-900">{req.description}</div>
                  {req.matchedGuidance && (
                    <div className="rounded-lg bg-blue-50/70 p-2 text-[11px] leading-relaxed text-blue-900">
                      {req.matchedGuidance}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
