import React, { useEffect, useMemo, useState } from 'react';
import {
  HeartHandshake,
  Lock,
  CheckCircle2,
  PhoneCall,
  ShieldCheck,
  ClipboardList,
  Sparkles,
  Home,
  Users,
  Handshake,
  Baby,
  HeartPulse,
  ShieldPlus,
  MessageSquareHeart,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
} from 'lucide-react';
import { SocialWorkRequest } from '../types/sepehr';
import { toPersianDigits, validateIranMobile } from '../utils/validators';
import { getSystemDatePersian, getSystemTimePersian } from '../utils/dateTime';
import { TEHRAN_STATIONS, detectStationByAddress } from '../data/stations';

const SOCIAL_STORAGE_KEY = 'sepehr_social_requests_v1';

interface CounselingTopic {
  id: string;
  title: string;
  subtitle: string;
  defaultNote: string;
  howWeHelpTitle: string;
  howWeHelpSummary: string;
  howWeHelpSteps: string[];
  needsConsentCheck?: boolean;
  supportsAnonymous?: boolean;
}

const COUNSELING_TOPICS: CounselingTopic[] = [
  {
    id: 'neighbor',
    title: 'مشکل و اختلاف با همسایه',
    subtitle: 'مزاحمت، سر و صدا، پارکینگ، مشاعات ساختمان یا سوءتفاهم همسایگی',
    defaultNote: 'با دعوت محترمانه و جلسه صلح در دایره مددکاری، بدون تشکیل پرونده کیفری حل‌وفصل می‌شود.',
    howWeHelpTitle: 'ما می‌توانیم مشکل شما با همسایه‌تان را بدون درگیری و شکایت برطرف کنیم',
    howWeHelpSummary:
      'لازم نیست برای اختلافات آپارتمانی و همسایگی وارد مسیر طولانی دادگاه شوید. کارشناسان مددکاری و مشاوره کلانتری با دعوت محترمانه دو طرف، گفت‌وگوی آرام و میانجی‌گری حرفه‌ای کمک می‌کنند این مشکل به‌صورت مسالمت‌آمیز حل شود و رضایت‌نامه رسمی صلح تنظیم گردد.',
    howWeHelpSteps: [
      'ابتدا مشاور یا مددکار به‌صورت محرمانه صحبت‌های شما را می‌شنود و بهترین روش را پیشنهاد می‌دهد.',
      'در صورت موافقت شما، همسایه یا مدیر ساختمان محترمانه برای گفت‌وگو و صلح دعوت می‌شود.',
      'توافق طرفین در صورت‌جلسه دایره مددکاری ثبت می‌شود تا دیگر تکرار نشود.',
    ],
    needsConsentCheck: true,
  },
  {
    id: 'family',
    title: 'مشاوره و اختلافات خانوادگی',
    subtitle: 'اختلافات زناشویی، تربیت فرزند، پیشگیری از طلاق و گفت‌وگوی آرام',
    defaultNote: 'پرونده مشاوره جدا از سوابق انتظامی و کاملاً محرمانه ثبت می‌شود.',
    howWeHelpTitle: 'ما در کنار شما هستیم تا مشکلات خانوادگی را با گفت‌وگو و مشاوره تخصصی حل کنید',
    howWeHelpSummary:
      'کارشناسان روان‌شناسی و مشاوره خانواده در کلانتری کمک می‌کنند پیش از عمیق‌تر شدن اختلافات، در فضایی آرام، بی‌طرف و کاملاً محرمانه گفت‌وگو کنید و به راه‌حل پایدار برسید.',
    howWeHelpSteps: [
      'امکان شروع با مشاوره فردی یا تلفنی پیش از دعوت عضو دیگر خانواده وجود دارد.',
      'هیچ‌گونه سابقه کیفری یا انتظامی بابت مراجعه به دایره مشاوره ثبت نمی‌شود.',
      'در صورت نیاز، جلسات پیگیری یا معرفی به مراکز مشاوره تخصصی خانواده انجام می‌شود.',
    ],
    needsConsentCheck: true,
  },
  {
    id: 'mediation',
    title: 'صلح و سازش در اختلاف مالی خرد',
    subtitle: 'حل دوستانه بدهی خرد، خسارت جزئی خودرو یا اختلاف معامله بدون شکایت کیفری',
    defaultNote: 'با حضور هر دو طرف و مددکار کلانتری، توافق‌نامه صلح و سازش تنظیم می‌شود.',
    howWeHelpTitle: 'حل اختلافات مالی و خسارت‌های جزئی با میانجی‌گری و توافق دوطرفه',
    howWeHelpSummary:
      'ما می‌توانیم با دعوت از طرف مقابل و برگزاری جلسه صلح و سازش، برای پرداخت زمان‌بندی‌شده یا جبران خسارت به توافق برسید تا از هزینه‌ها و اتلاف وقت پرونده‌های قضایی جلوگیری شود.',
    howWeHelpSteps: [
      'ثبت موضوع اختلاف و مبلغ یا خسارت مورد نظر در محیط ساده سامانه.',
      'تماس کارشناس صلح و سازش کلانتری برای هماهنگی جلسه گفت‌وگو.',
      'تنظیم و امضای تعهدنامه و صورت‌جلسه توافق بین طرفین.',
    ],
    needsConsentCheck: true,
  },
  {
    id: 'child_elder',
    title: 'حمایت از کودک، نوجوان و سالمندان',
    subtitle: 'بی‌توجهی، کودک‌آزاری، ترک تحصیل اجباری، فرار یا سالمند نیازمند حمایت',
    defaultNote: 'امکان ثبت گزارش به‌صورت کاملاً محرمانه یا ناشناس برای همسایگان و شهروندان وجود دارد.',
    howWeHelpTitle: 'حمایت فوری و محرمانه از کودکان و سالمندان در معرض آسیب',
    howWeHelpSummary:
      'با همکاری دایره مددکاری کلانتری و اورژانس اجتماعی بهزیستی (۱۲۳)، ما به شما کمک می‌کنیم وضعیت کودک یا سالمند بدون افشای هویت گزارش‌دهنده بررسی و حمایت لازم انجام شود.',
    howWeHelpSteps: [
      'امکان ثبت درخواست به‌صورت کاملاً ناشناس و بدون درج شماره تماس.',
      'بررسی سریع توسط مددکار اجتماعی و اعزام تیم حمایتی در موارد ضروری.',
      'هماهنگی مستقیم با بهزیستی و مراکز نگهداری یا حمایتی.',
    ],
    supportsAnonymous: true,
  },
  {
    id: 'crisis',
    title: 'مشاوره روان‌شناختی و بحران',
    subtitle: 'اضطراب پس از حادثه، سرقت، درگیری، خشونت خانگی یا فشار روحی شدید',
    defaultNote: 'گفت‌وگوی محرمانه با روان‌شناس و کارشناس مددکاری دایره مشاوره.',
    howWeHelpTitle: 'همراهی روان‌شناختی برای عبور از فشار روحی و حوادث ناگوار',
    howWeHelpSummary:
      'اگر پس از سرقت، درگیری یا یک فشار روحی شدید دچار نگرانی و اضطراب هستید، مشاوران ما با گفت‌وگوی تلفنی یا حضوری به شما کمک می‌کنند آرامش خود را بازیابید و تصمیم درست بگیرید.',
    howWeHelpSteps: [
      'انتخاب تماس تلفنی فوری یا جلسه حضوری در ساعت دلخواه شما.',
      'ارائه راهکارهای عملی مدیریت بحران و ارجاع تخصصی در صورت نیاز.',
    ],
  },
  {
    id: 'welfare',
    title: 'معرفی به بهزیستی و امور حمایتی',
    subtitle: 'کمک‌های معیشتی، ترک اعتیاد داوطلبانه، افراد بی‌سرپناه یا نیاز ویژه',
    defaultNote: 'هماهنگی معرفی به بهزیستی (۱۲۳)، کمیته امداد یا مراکز حمایتی.',
    howWeHelpTitle: 'پل ارتباطی مستقیم با نهادهای حمایتی و درمانی',
    howWeHelpSummary:
      'ما می‌توانیم روند معرفی به بهزیستی، مراکز درمان داوطلبانه یا نهادهای حمایتی را برای خودتان یا فرد نیازمندی که می‌شناسید هموار و پیگیری کنیم.',
    howWeHelpSteps: [
      'ثبت شرایط و نوع حمایت مورد نیاز (حتی به‌صورت ناشناس).',
      'معرفی رسمی به سازمان بهزیستی یا مراکز حمایتی محدوده کلانتری.',
    ],
    supportsAnonymous: true,
  },
  {
    id: 'other',
    title: 'سایر موارد مددکاری اجتماعی',
    subtitle: 'هر موضوع اجتماعی یا حمایتی دیگر که نیاز به راهنمایی مشاور دارد',
    defaultNote: 'موضوع خود را به زبان ساده بنویسید تا به کارشناس مرتبط ارجاع شود.',
    howWeHelpTitle: 'ما در هر موضوع اجتماعی کنار شما هستیم تا راه‌حل مناسب پیدا شود',
    howWeHelpSummary:
      'اگر مطمئن نیستید مشکل شما به کدام بخش مربوط می‌شود، موضوع را بنویسید؛ کارشناسان ما با مشاوره و راهنمایی دقیق کمک می‌کنند مشکل شما برطرف شود.',
    howWeHelpSteps: [
      'نوشتن شرح کوتاه مشکل به زبان خودمانی و انتخاب کلانتری محدوده.',
      'تماس مشاور اجتماعی کلانتری برای راهنمایی یا هماهنگی جلسه.',
    ],
  },
];

function getCounselingTopicIcon(topicId: string) {
  switch (topicId) {
    case 'neighbor':
      return { icon: <Home className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'family':
      return { icon: <Users className="h-5 w-5" />, badgeCls: 'bg-teal-50 text-teal-700' };
    case 'mediation':
      return { icon: <Handshake className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'child_elder':
      return { icon: <Baby className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'crisis':
      return { icon: <HeartPulse className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'welfare':
      return { icon: <ShieldPlus className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    default:
      return {
        icon: <MessageSquareHeart className="h-5 w-5" />,
        badgeCls: 'bg-cyan-50 text-cyan-700',
      };
  }
}

const STATIONS = TEHRAN_STATIONS.map((s) => s.socialUnit);

const INITIAL_SOCIAL_REQUESTS: SocialWorkRequest[] = [
  {
    id: 'soc-sample-1',
    trackingCode: 'MDK-۱۴۰۵-۲۰۴۱۱۸',
    kind: 'counseling',
    topicId: 'neighbor',
    topicTitle: 'مشکل و اختلاف با همسایه',
    sessionMode: 'in_person',
    station: STATIONS[0],
    preferredTime: 'صبح ۹ تا ۱۲',
    mutualConsent: 'بله، هر دو طرف مایل هستیم',
    contactPhone: '۰۹۹۳۴۸۳۰۳۱۷',
    description: 'اختلاف بر سر مزاحمت پارکینگ ساختمان و درخواست جلسه صلح با همسایه طبقه دوم.',
    statusLabel: 'تعیین وقت شد · کارشناس مددکاری آماده هماهنگی جلسه است',
    createdAt: '۱۴۰۵/۰۸/۲۴',
  },
];

interface SepehrSocialWorkProps {
  simpleMode?: boolean;
}

export const SepehrSocialWork: React.FC<SepehrSocialWorkProps> = ({ simpleMode = false }) => {
  const [subTab, setSubTab] = useState<'request' | 'history'>('request');
  const [expandedTopicDescId, setExpandedTopicDescId] = useState<string | null>(null);
  const [simpleTopicChosen, setSimpleTopicChosen] = useState<boolean>(false);
  const [classicTopicChosen, setClassicTopicChosen] = useState<boolean>(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const [requests, setRequests] = useState<SocialWorkRequest[]>(() => {
    try {
      const raw = localStorage.getItem(SOCIAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((r: SocialWorkRequest) => r.kind === 'counseling');
        }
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

  const [selectedTopicId, setSelectedTopicId] = useState<string>('neighbor');
  const [otherTopicText, setOtherTopicText] = useState('');
  const [sessionMode, setSessionMode] = useState<'in_person' | 'phone' | 'welfare_referral'>(
    'in_person'
  );
  const [selectedZoneId, setSelectedZoneId] = useState(TEHRAN_STATIONS[0].id);
  const [addressArea, setAddressArea] = useState('');
  const selectedStationObj = useMemo(
    () => TEHRAN_STATIONS.find((s) => s.id === selectedZoneId) || TEHRAN_STATIONS[0],
    [selectedZoneId]
  );
  const station = selectedStationObj.socialUnit;
  const [preferredTime, setPreferredTime] = useState('صبح ۹ تا ۱۲');
  const [preferredTimeOther, setPreferredTimeOther] = useState('');
  const [mutualConsent, setMutualConsent] = useState('بله، هر دو طرف مایل هستیم');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [contactPhone, setContactPhone] = useState('۰۹۹۳۴۸۳۰۳۱۷');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState<SocialWorkRequest | null>(null);

  const selectedTopic = useMemo(
    () => COUNSELING_TOPICS.find((t) => t.id === selectedTopicId) || COUNSELING_TOPICS[0],
    [selectedTopicId]
  );

  const handleSubmitCounseling = (e: React.FormEvent) => {
    e.preventDefault();
    const seq = Math.floor(100000 + Math.random() * 899999);
    const titleFinal =
      selectedTopicId === 'other'
        ? `سایر (${otherTopicText.trim() || 'موضوع عمومی'})`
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
      contactPhone: isAnonymous
        ? undefined
        : toPersianDigits(contactPhone.trim() || '۰۹۹۳۴۸۳۰۳۱۷'),
      anonymous: isAnonymous,
      description: description.trim() || selectedTopic.defaultNote,
      statusLabel:
        sessionMode === 'welfare_referral'
          ? 'ثبت شد · آماده هماهنگی با بهزیستی / اورژانس اجتماعی'
          : 'ثبت شد · در صف تعیین وقت کارشناس مددکاری',
      createdAt: `${getSystemDatePersian()} · ${getSystemTimePersian()}`,
    };

    setRequests((prev) => [created, ...prev]);
    setSubmittedRequest(created);
    setFormError('');
    setDescription('');
    setOtherTopicText('');
  };

  if (simpleMode) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Clean 2-tab segmented control */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            onClick={() => setSubTab('request')}
            className={`min-h-[42px] rounded-lg px-3 text-xs font-bold transition ${
              subTab === 'request'
                ? 'bg-white text-teal-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            درخواست مشاوره
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`min-h-[42px] rounded-lg px-3 text-xs font-bold transition ${
              subTab === 'history'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            سوابق من ({toPersianDigits(requests.length)})
          </button>
        </div>

        {subTab === 'request' && (
          <div className="space-y-3">
            {submittedRequest && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>درخواست شما ثبت شد</span>
                    </div>
                    <div className="text-[11px] text-emerald-900">
                      کد پیگیری:{' '}
                      <strong className="tabular-nums">{submittedRequest.trackingCode}</strong> ·{' '}
                      {submittedRequest.topicTitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRequest(null);
                      setSimpleTopicChosen(false);
                      setSubTab('history');
                    }}
                    className="min-h-[36px] shrink-0 rounded-xl bg-emerald-700 px-3 text-[11px] font-bold text-white"
                  >
                    سوابق من
                  </button>
                </div>
              </div>
            )}

            {!simpleTopicChosen ? (
              /* Step 1: Compact Icon + Short Title + Down-Arrow Description Rows */
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1 text-xs font-bold text-slate-500">
                  <span>موضوع مشاوره را انتخاب کنید</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-teal-700">
                    <Lock className="h-3.5 w-3.5" />
                    <span>محرمانه</span>
                  </span>
                </div>

                <div className="space-y-1.5">
                  {COUNSELING_TOPICS.map((topic) => {
                    const iconSpec = getCounselingTopicIcon(topic.id);
                    const descOpen = expandedTopicDescId === topic.id;
                    return (
                      <div
                        key={topic.id}
                        className="overflow-hidden rounded-xl border border-slate-200/80 bg-white transition hover:border-teal-300"
                      >
                        <div className="flex min-h-[50px] items-center justify-between gap-1.5 px-2.5 py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTopicId(topic.id);
                              if (!topic.supportsAnonymous) setIsAnonymous(false);
                              setFormError('');
                              setSimpleTopicChosen(true);
                            }}
                            className="group flex min-h-[40px] min-w-0 flex-1 items-center gap-2.5 text-right"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition group-hover:bg-teal-600 group-hover:text-white [&_svg]:h-4.5 [&_svg]:w-4.5 ${iconSpec.badgeCls}`}
                            >
                              {iconSpec.icon}
                            </div>
                            <span className="truncate text-xs font-bold text-slate-800 group-hover:text-teal-800 sm:text-[13px]">
                              {topic.title}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedTopicDescId((prev) =>
                                prev === topic.id ? null : topic.id
                              );
                            }}
                            aria-expanded={descOpen}
                            aria-label={`توضیح ${topic.title}`}
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                              descOpen
                                ? 'bg-teal-50 text-teal-700'
                                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                            }`}
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-150 ${
                                descOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {descOpen && (
                          <div className="space-y-2 border-t border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
                            <p>{topic.howWeHelpSummary}</p>
                            <div className="flex items-center justify-between gap-2 border-t border-slate-200/60 pt-2">
                              <span className="font-semibold text-teal-700">
                                {topic.defaultNote}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTopicId(topic.id);
                                  if (!topic.supportsAnonymous) setIsAnonymous(false);
                                  setFormError('');
                                  setSimpleTopicChosen(true);
                                }}
                                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-teal-600 px-3 text-[11px] font-bold text-white"
                              >
                                <span>انتخاب</span>
                                <ChevronLeft className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Step 2: Clean Focused Counseling Form */
              <form
                onSubmit={handleSubmitCounseling}
                className="sepehr-slide-next space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
              >
                {/* Selected topic compact bar + change button (Focus-Collapse grayscale strip) */}
                <div className="sepehr-focus-strip">
                  <div className="sepehr-focus-strip-inner flex items-center justify-between gap-2 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl grayscale-[45%] contrast-110 [&_svg]:h-4.5 [&_svg]:w-4.5 ${
                          getCounselingTopicIcon(selectedTopic.id).badgeCls
                        }`}
                      >
                        {getCounselingTopicIcon(selectedTopic.id).icon}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                          {selectedTopic.title}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500">
                          کاملاً محرمانه · سایر موضوعات جمع شدند
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimpleTopicChosen(false)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      <span>تغییر موضوع</span>
                    </button>
                  </div>
                </div>

                {selectedTopicId === 'other' && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">عنوان موضوع *</label>
                    <input
                      type="text"
                      value={otherTopicText}
                      onChange={(e) => setOtherTopicText(e.target.value)}
                      placeholder="موضوع کوتاه را بنویسید..."
                      className="h-11 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">روش مشاوره</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'in_person', label: 'حضوری' },
                      { id: 'phone', label: 'تلفنی' },
                      { id: 'welfare_referral', label: 'بهزیستی (۱۲۳)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSessionMode(opt.id as typeof sessionMode)}
                        className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition ${
                          sessionMode === opt.id
                            ? 'border-teal-600 bg-teal-50 text-teal-900'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">محله یا نشانی</label>
                    <input
                      type="text"
                      value={addressArea}
                      onChange={(e) => {
                        setAddressArea(e.target.value);
                        const detected = detectStationByAddress(e.target.value);
                        if (detected) setSelectedZoneId(detected.id);
                      }}
                      placeholder="مثلاً تهرانپارس، ونک..."
                      className="h-11 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">محدوده کلانتری</label>
                    <select
                      value={selectedZoneId}
                      onChange={(e) => setSelectedZoneId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs focus:border-teal-600 focus:outline-none"
                    >
                      {TEHRAN_STATIONS.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.zoneTitle}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-[11px] font-semibold text-teal-800">
                  مرکز مددکاری: <span className="font-extrabold">{station}</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">زمان مناسب</label>
                    <select
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs focus:border-teal-600 focus:outline-none"
                    >
                      <option value="صبح ۹ تا ۱۲">صبح ۹ تا ۱۲</option>
                      <option value="عصر ۱۴ تا ۱۷">عصر ۱۴ تا ۱۷</option>
                      <option value="فوری در اولین فرصت">فوری در اولین فرصت</option>
                      <option value="سایر">سایر</option>
                    </select>
                  </div>

                  {!isAnonymous && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-800">شماره تماس</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={toPersianDigits(contactPhone)}
                        onChange={(e) => {
                          setContactPhone(e.target.value);
                          setFormError('');
                        }}
                        className="tabular-nums h-11 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {preferredTime === 'سایر' && (
                  <input
                    type="text"
                    value={preferredTimeOther}
                    onChange={(e) => setPreferredTimeOther(e.target.value)}
                    placeholder="ساعت یا روز مناسب..."
                    className="h-11 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-600 focus:outline-none"
                  />
                )}

                {selectedTopic.needsConsentCheck && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800">وضعیت حضور طرف مقابل</label>
                    <select
                      value={mutualConsent}
                      onChange={(e) => setMutualConsent(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs focus:border-teal-600 focus:outline-none"
                    >
                      <option value="بله، هر دو طرف مایل هستیم">هر دو طرف مایل هستیم</option>
                      <option value="فقط من درخواست دارم (ابتدا مشاوره فردی)">
                        ابتدا مشاوره فردی می‌خواهم
                      </option>
                      <option value="می‌خواهم کارشناس برای دعوت تماس بگیرد">
                        کارشناس برای دعوت تماس بگیرد
                      </option>
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">شرح کوتاه موضوع *</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setFormError('');
                    }}
                    placeholder="کوتاه و به زبان ساده بنویسید..."
                    className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed focus:border-teal-600 focus:outline-none"
                  />
                </div>

                {selectedTopic.supportsAnonymous && (
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-950">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-teal-600"
                    />
                    <span>ثبت به‌صورت ناشناس و محرمانه</span>
                  </label>
                )}

                {formError && <p className="text-xs font-bold text-rose-600">{formError}</p>}

                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 text-xs font-bold text-white transition hover:bg-teal-700 active:scale-[0.98] sm:text-sm"
                >
                  <ShieldCheck className="h-4.5 w-4.5" />
                  <span>ثبت درخواست مشاوره</span>
                </button>
              </form>
            )}
          </div>
        )}

        {subTab === 'history' && (
          <div className="space-y-2">
            {requests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                هنوز درخواستی ثبت نشده است.
              </div>
            ) : (
              requests.map((req) => {
                const open = expandedHistoryId === req.id;
                return (
                  <div
                    key={req.id}
                    className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedHistoryId(open ? null : req.id)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-right"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-slate-900">
                          {req.topicTitle}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="tabular-nums font-semibold text-slate-700">
                            {req.trackingCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700">{req.statusLabel.split('·')[0]}</span>
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                          open ? 'rotate-180 text-teal-600' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="space-y-2 border-t border-slate-100 bg-slate-50/80 px-3.5 py-3 text-xs text-slate-600">
                        <p className="leading-relaxed text-slate-700">{req.description}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>{req.station}</span>
                          <span className="tabular-nums">{req.createdAt}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Supportive Banner titled مددکاری اجتماعی inside مشاوره انتظامی */}
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-l from-teal-50 via-emerald-50/70 to-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                مددکاری اجتماعی
              </h2>
              <p className="mt-1 text-xs font-bold text-teal-800">
                ما به شما کمک می‌کنیم مشکلات خود را به آرام‌ترین و محرمانه‌ترین شکل حل کنید
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                بسیاری از مشکلات همسایگی، خانوادگی یا اختلافات روزمره بدون نیاز به شکایت کیفری، تشکیل سابقه یا رفت‌وآمد دادگاه، با مشاوره تخصصی و صلح و سازش قابل حل هستند.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-teal-200 bg-white px-3 py-2 text-[11px] font-bold text-teal-800">
            <Lock className="h-4 w-4 shrink-0 text-teal-600" />
            <span>محرمانه و بدون سابقه کیفری</span>
          </div>
        </div>

        {/* Sub-Navigation Tabs inside مددکاری اجتماعی */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-200/70 p-1.5">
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
            <span>ثبت درخواست مددکاری و مشاوره</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition ${
              subTab === 'history'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>سوابق مشاوره‌های من ({toPersianDigits(requests.length)})</span>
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
                      درخواست مددکاری اجتماعی شما ثبت شد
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
                    setSubTab('history');
                  }}
                  className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  مشاهده در سوابق من
                </button>
              </div>
            </div>
          )}

          {/* Topic Selection Cards (Focus-Collapse: once picked, other topics collapse cleanly) */}
          <div className="space-y-2.5">
            {!classicTopicChosen ? (
              <>
                <h3 className="text-xs font-extrabold text-slate-900">
                  ۱. چه مشکلی پیش آمده؟ موضوع را انتخاب کنید تا سایر گزینه‌ها جمع شوند و راهنمای آن را ببینید:
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {COUNSELING_TOPICS.map((topic) => {
                    const iconSpec = getCounselingTopicIcon(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          setSelectedTopicId(topic.id);
                          if (!topic.supportsAnonymous) setIsAnonymous(false);
                          setFormError('');
                          setClassicTopicChosen(true);
                        }}
                        className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-sm"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconSpec.badgeCls}`}
                        >
                          {iconSpec.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900">{topic.title}</div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                            {topic.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="sepehr-focus-strip sepehr-slide-next">
                <div className="sepehr-focus-strip-inner flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl grayscale-[45%] contrast-110 ${
                        getCounselingTopicIcon(selectedTopic.id).badgeCls
                      }`}
                    >
                      {getCounselingTopicIcon(selectedTopic.id).icon}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                        {selectedTopic.title}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {selectedTopic.subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setClassicTopicChosen(false)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>تغییر موضوع مشاوره</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Supportive Explanation Card upon selecting a topic */}
          <div className="space-y-2.5 rounded-3xl border border-teal-200 bg-teal-50/70 p-4 sm:p-5">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <h4 className="text-sm font-extrabold text-teal-950">
                  {selectedTopic.howWeHelpTitle}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-teal-900">
                  {selectedTopic.howWeHelpSummary}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
              {selectedTopic.howWeHelpSteps.map((stepTxt, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-teal-100 bg-white/90 p-2.5 text-[11px] leading-relaxed text-slate-700"
                >
                  <strong className="text-teal-800">گام {toPersianDigits(i + 1)}: </strong>
                  {stepTxt}
                </div>
              ))}
            </div>
          </div>

          {/* Request Form */}
          <form
            onSubmit={handleSubmitCounseling}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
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

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    نشانی یا محله سکونت شما (برای تشخیص حوزه استحفاظی)
                  </label>
                  <input
                    type="text"
                    value={addressArea}
                    onChange={(e) => {
                      setAddressArea(e.target.value);
                      const detected = detectStationByAddress(e.target.value);
                      if (detected) setSelectedZoneId(detected.id);
                    }}
                    placeholder="مثلاً تهرانپارس، ونک، ستارخان، فلسطین یا راه‌آهن..."
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    محدوده جغرافیایی شما در تهران
                  </label>
                  <select
                    value={selectedZoneId}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    {TEHRAN_STATIONS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.zoneTitle} ({z.areaHint.split('،').slice(0, 2).join('،')})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-3 py-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-teal-900">
                  <Lock className="h-3.5 w-3.5 text-teal-700" />
                  <span>مرکز مددکاری حوزه استحفاظی (تعیین خودکار):</span>
                </span>
                <strong className="font-extrabold text-teal-950">{station}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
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
                <span>ثبت درخواست مددکاری اجتماعی</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== TAB 2: MY COUNSELING REQUESTS ======================== */}
      {subTab === 'history' && (
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">
            سوابق درخواست‌های مددکاری اجتماعی من ({toPersianDigits(requests.length)})
          </h3>

          {requests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              هنوز درخواست مشاوره یا مددکاری ثبت نکرده‌اید.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="tabular-nums font-bold text-slate-800">
                      کد: {req.trackingCode}
                    </span>
                    <span className="tabular-nums">{req.createdAt}</span>
                  </div>

                  <div className="text-sm font-extrabold text-slate-900">{req.topicTitle}</div>
                  <p className="text-xs leading-relaxed text-slate-700">{req.description}</p>

                  {req.preferredTime && (
                    <div className="text-[11px] text-slate-500">
                      زمان پیشنهادی: <strong className="text-slate-700">{req.preferredTime}</strong>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
                    <span>{req.station}</span>
                    <span className="font-bold text-emerald-700">{req.statusLabel}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
