import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  Gavel,
  HeartHandshake,
  Lock,
  Newspaper,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { OfficerSession, StationDepartmentId, UserRole } from '../types/sepehr';
import {
  OFFICER_PRESET_PROFILES,
  OfficerPermissions,
  STATION_DEPARTMENTS,
  getRoleDisplayLabel,
} from '../utils/officerAccess';

interface OfficerGuidePanelProps {
  session: OfficerSession;
  permissions: OfficerPermissions;
  simpleMode?: boolean;
  onSelectPreset?: (presetId: string) => void;
  onClose?: () => void;
}

type GuideCategory = 'all' | 'hierarchy' | 'classification' | 'departments' | 'inbox';

interface OfficerGuideSection {
  id: string;
  category: Exclude<GuideCategory, 'all'>;
  title: string;
  summary: string;
  unitTag: string;
  badgeCls: string;
  icon: React.ReactNode;
  points: string[];
  aiPrompt: string;
  keywords: string[];
}

function dispatchOfficerAiPrompt(prompt: string) {
  window.dispatchEvent(
    new CustomEvent('sepehr:ask-officer-ai', {
      detail: { prompt },
    })
  );
}

function getRoleBadgeIcon(role: UserRole, deptId?: StationDepartmentId) {
  if (role === 'station_chief' || role === 'deputy_chief') {
    return <ShieldCheck className="h-4 w-4" />;
  }
  if (role === 'duty_officer') return <Users className="h-4 w-4" />;
  if (role === 'officer_110') return <PhoneCall className="h-4 w-4" />;
  if (role === 'investigation_officer') return <Search className="h-4 w-4" />;
  if (role === 'deputy_judicial') return <Gavel className="h-4 w-4" />;

  switch (deptId) {
    case 'judicial':
      return <Gavel className="h-4 w-4" />;
    case 'prevention':
      return <ShieldCheck className="h-4 w-4" />;
    case 'intelligence':
      return <Cpu className="h-4 w-4" />;
    case 'social':
      return <HeartHandshake className="h-4 w-4" />;
    case 'admin_support':
      return <FileText className="h-4 w-4" />;
    case 'investigation':
      return <ShieldAlert className="h-4 w-4" />;
    default:
      return <UserCheck className="h-4 w-4" />;
  }
}

const OFFICER_GUIDE_ITEMS: OfficerGuideSection[] = [
  {
    id: 'guide-chief-hierarchy',
    category: 'hierarchy',
    title: 'رئیس کلانتری (ادمین کل)، جانشین و افسر نگهبان همه‌کاره',
    summary:
      'تمامی پرونده‌ها و اخبار کلانتری در گام اول وارد کارتابل رئیس کلانتری می‌شوند و از آنجا ارجاع می‌گردند.',
    unitTag: 'فرماندهی و ادمین کل',
    badgeCls: 'bg-indigo-50 text-indigo-700',
    icon: <ShieldCheck className="h-5 w-5" />,
    points: [
      'رئیس کلانتری ادمین کل سامانه است؛ می‌تواند عناوین ۳ کلاسه‌بندی پرونده و سرفصل‌های اخبار کلانتری را در بخش تنظیمات ادمین ویرایش کند.',
      'در صورت غیبت هم‌زمان رئیس کلانتری و جانشین ایشان، پرونده‌های جدید مستقیماً به کارتابل فرد جایگزین انتخاب‌شده توسط رئیس کلانتری ارسال می‌شوند.',
      'در نبود سایر مأمورین، افسر نگهبان (با تایید رئیس کلانتری) نقش همه‌کاره کلانتری را برعهده داشته و دسترسی کامل به پرونده‌ها و ارجاعات دارد.',
      'بخش اخبار کلانتری دارای دو سرفصل «اخبار عادی» و «اخبار مهم» (مانند آتش‌سوزی) است که اخبار مهم پس از بررسی رئیس کلانتری به معاون قضایی ارجاع می‌شوند.',
    ],
    aiPrompt: 'سازوکار ورود پرونده به کارتابل رئیس کلانتری، جانشینی و افسر نگهبان همه‌کاره چگونه است؟',
    keywords: ['رئیس کلانتری', 'جانشین', 'افسر نگهبان', 'ادمین کل', 'اخبار'],
  },
  {
    id: 'guide-case-classes-and-110',
    category: 'classification',
    title: 'کلاسه‌بندی ۳گانه پرونده‌ها و چرخه شکایت ۱۱٠ تا دادسرا',
    summary:
      'تمامی پرونده‌ها در کلانتری به ۳ کلاسه‌بندی اصلی تفکیک می‌شوند و شکایات ۱۱۰ با کد خبر پیامکی تا ارسال به دادسرا پیگیری می‌گردند.',
    unitTag: 'کلاسه‌بندی و ۱۱٠',
    badgeCls: 'bg-sky-50 text-sky-700',
    icon: <PhoneCall className="h-5 w-5" />,
    points: [
      '۱) ۲۱ کلاسه: پرونده‌ها و گزارش‌هایی که صرفاً جهت ثبت گزارش و بایگانی مستقیم داخل کلانتری نگهداری می‌شوند.',
      '۲) ۷ کلاسه: پرونده‌های قابل رسیدگی و حل‌وفصل داخلی کلانتری (مانند سرقت لوازم خودرو، سرقت دوچرخه و موارد مشابه).',
      '۳) ارجاع مستقیم به پلیس تخصصی: پرونده‌هایی مانند سرقت منزل یا قتل که مستقیم به پلیس آگاهی و پلیس‌های تخصصی ارجاع می‌گردند.',
      'افسر ۱۱٠ گزارش را به‌صورت سیستمی تایپ کرده و هم‌زمان کد خبر برای شهروند پیامک می‌شود و گزارش مستقیم به افسر ارجاع و سپس افسر تحقیق می‌رود.',
      'شهروند با کد خبر پیامک‌شده به پزشکی قانونی مراجعه و گواهی را ثبت می‌کند تا پرونده از کارتابل مأمور به دادسرا ارسال شود.',
    ],
    aiPrompt: 'تفاوت ۲۱ کلاسه، ۷ کلاسه، پلیس تخصصی و روند کد خبر ۱۱۰ تا پزشکی قانونی و دادسرا چیست؟',
    keywords: ['۲۱ کلاسه', '۷ کلاسه', 'پلیس تخصصی', 'کد خبر', 'پزشکی قانونی', 'دادسرا'],
  },
  {
    id: 'guide-six-departments',
    category: 'departments',
    title: 'دوایر شش‌گانه کلانتری و مرجوعی مغایرت موضوع',
    summary:
      'تمامی مأمورین می‌توانند در صورت انتخاب موضوع اشتباه توسط شاکی، پرونده را جهت اصلاح موضوع مرجوع نمایند.',
    unitTag: 'دوایر ۶گانه و مرجوعی',
    badgeCls: 'bg-amber-50 text-amber-800',
    icon: <ArrowLeftRight className="h-5 w-5" />,
    points: [
      ...STATION_DEPARTMENTS.map((d) => `${d.headTitle} (${d.title}): ${d.shortDesc}.`),
      'چنانچه شاکی عنوان پرونده را اشتباه انتخاب کرده باشد (مثلاً ثبت سرقت لوازم خودرو در عنوان سرقت خودرو)، مأمور می‌تواند با پیشنهاد موضوع صحیح، پرونده را بارها مرجوع کند.',
    ],
    aiPrompt: 'اگر شهروند موضوع پرونده را اشتباه انتخاب کرده باشد مأمور چگونه آن را مرجوع می‌کند؟',
    keywords: ['دوایر', 'مرجوع', 'موضوع اشتباه', 'خدمات قضایی', 'تجسس'],
  },
  {
    id: 'guide-my-cases-buckets',
    category: 'inbox',
    title: 'تب‌های کارتابل پرونده‌های مأمور (جدید · در دست اقدام · مختومه)',
    summary:
      'پرونده‌های هر مأمور در سه سبد شفاف جدید، در دست اقدام و مختومه دسته‌بندی می‌شوند.',
    unitTag: 'پرونده‌های من',
    badgeCls: 'bg-emerald-50 text-emerald-700',
    icon: <Newspaper className="h-5 w-5" />,
    points: [
      'جدید: پرونده‌ها یا گزارش‌های ۱۱٠ تازه‌واردی که هنوز بررسی نشده‌اند.',
      'در دست اقدام: پرونده‌های بازشده، در حال تحقیق، منتظر گواهی پزشکی قانونی یا مرجوعی اصلاح موضوع.',
      'مختومه: پرونده‌های تکمیل‌شده، بایگانی ۲۱ کلاسه، ارسال‌شده به دادسرا یا انصرافی.',
    ],
    aiPrompt: 'تفاوت تب‌های جدید، در دست اقدام و مختومه در کارتابل مأمور چیست؟',
    keywords: ['جدید', 'در دست اقدام', 'مختومه', 'پرونده‌های من'],
  },
];

export const OfficerGuidePanel: React.FC<OfficerGuidePanelProps> = ({
  session,
  permissions,
  simpleMode = false,
  onSelectPreset,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<GuideCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    simpleMode ? null : OFFICER_GUIDE_ITEMS[0].id
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFICER_GUIDE_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.points.some((p) => p.toLowerCase().includes(q)) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, category]);

  const roleCapabilities = [
    { label: 'مدیریت کل و تنظیمات ادمین', allowed: permissions.canAccessAdminPanel },
    { label: 'ارجاع پرونده‌ها و کلاسه‌بندی ۳گانه', allowed: permissions.canReferCases || permissions.isInvestigationOfficer },
    { label: 'ثبت گزارش ۱۱٠ و پیامک کد خبر', allowed: permissions.canCreate110Report },
    { label: 'مرجوعی بابت موضوع اشتباه', allowed: permissions.canRemandSubjectMismatch },
    { label: 'ارسال پرونده پزشکی قانونی به دادسرا', allowed: permissions.canSendToProsecutor },
    { label: 'دسترسی به بخش اخبار کلانتری', allowed: permissions.canAccessNews },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-blue-200 bg-gradient-to-l from-blue-50/90 via-slate-50 to-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 shadow-xs md:h-9 md:w-9 md:rounded-xl">
              <BookOpenCheck className="h-5 w-5 md:h-4.5 md:w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                راهنمای کارتابل کلانتری، رئیس کلانتری، ۱۱۰ و دوایر ۶گانه
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                سمت فعال فعلی:{' '}
                <strong className="text-blue-800">
                  {session.fullName} ({getRoleDisplayLabel(session.role)} · {session.stationName})
                </strong>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{permissions.scopeSummary}</p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 whitespace-nowrap"
            >
              بازگشت به صفحه اصلی کارتابل
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {roleCapabilities.map((cap, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs ${
                cap.allowed
                  ? 'border-emerald-200 bg-white text-slate-800'
                  : 'border-slate-200/80 bg-slate-100/70 text-slate-400'
              }`}
            >
              {cap.allowed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
              )}
              <span className={cap.allowed ? 'font-bold' : 'font-medium line-through decoration-slate-300'}>
                {cap.label}
              </span>
            </div>
          ))}
        </div>

        {onSelectPreset && (
          <div className="mt-3.5 border-t border-blue-100 pt-3">
            <div className="mb-2 text-[11px] font-bold text-slate-600">
              انتخاب سمت یا رده سازمانی جهت مشاهده کارتابل مربوطه:
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {OFFICER_PRESET_PROFILES.map((preset) => {
                const isActive = preset.nationalId === session.nationalId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`flex min-h-[46px] items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition ${
                      isActive
                        ? 'border-[#1D5BF0] bg-[#1D5BF0] text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isActive ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {getRoleBadgeIcon(preset.role, preset.departmentId)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-extrabold">{preset.roleLabel}</div>
                      <div
                        className={`truncate text-[10px] ${
                          isActive ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {preset.fullName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در راهنما (رئیس کلانتری، ۲۱ کلاسه، ۷ کلاسه، ۱۱۰...)"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'all' as GuideCategory, label: 'همه سرفصل‌ها' },
            { id: 'hierarchy' as GuideCategory, label: 'رئیس کلانتری و نگهبان' },
            { id: 'classification' as GuideCategory, label: 'کلاسه و ۱۱٠' },
            { id: 'departments' as GuideCategory, label: 'دوایر و مرجوعی' },
            { id: 'inbox' as GuideCategory, label: 'پرونده‌های من' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`inline-flex min-h-[38px] shrink-0 items-center rounded-xl px-3 text-xs font-bold transition whitespace-nowrap ${
                category === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className={simpleMode ? 'space-y-2' : 'grid grid-cols-1 gap-3 lg:grid-cols-2'}>
        {filteredItems.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            موردی مطابق عبارت جستجو یافت نشد.
          </div>
        ) : (
          filteredItems.map((item) => {
            const open = expandedId === item.id;
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition hover:border-blue-300"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : item.id)}
                  className="flex w-full items-start justify-between gap-3 p-4 text-right"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl md:h-8 md:w-8 ${item.badgeCls}`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-blue-700">{item.unitTag}</div>
                      <h3 className="mt-0.5 text-xs font-extrabold text-slate-900 sm:text-sm">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {item.summary}
                      </p>
                    </div>
                  </div>
                  <span className="mt-1 shrink-0 rounded-lg bg-slate-100 p-1.5 text-slate-500">
                    {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </span>
                </button>

                {open && (
                  <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-4">
                    <ul className="space-y-2">
                      {item.points.map((pt, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                        >
                          <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => dispatchOfficerAiPrompt(item.aiPrompt)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-50 whitespace-nowrap"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>پرسش از دستیار هوشمند</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
