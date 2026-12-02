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
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { OfficerSession, StationDepartmentId } from '../types/sepehr';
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

type GuideCategory = 'all' | 'referral' | 'departments' | 'inbox';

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

function getDeptIcon(deptId?: StationDepartmentId) {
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
    id: 'guide-referral-officer',
    category: 'referral',
    title: 'نقش و محدوده دید افسر ارجاع کلانتری',
    summary:
      'تمامی پرونده‌های ثبت‌شده توسط شهروندان در سامانه سپهر، در گام اول به کارتابل افسر ارجاع وارد می‌شود.',
    unitTag: 'توزیع و ارجاع اولیه',
    badgeCls: 'bg-blue-50 text-blue-700',
    icon: <ArrowLeftRight className="h-5 w-5" />,
    points: [
      'افسر ارجاع کلانتری علاوه بر عنوان پرونده، خلاصه اظهارات، مشخصات کلیدی و مندرجات متنی ثبت‌شده در سپهر را جهت تشخیص صحیح دایره مقصد مشاهده می‌کند؛ فایل‌ها و پیوست‌های مدرکی خام پس از ارجاع صرفاً در اختیار رئیس دایره ذی‌ربط قرار می‌گیرد.',
      'جمع‌بندی هوشمند صرفاً نقش کمکی دارد و دایره مرتبط را برای استحضار معرفی می‌کند؛ انتخاب و تصمیم نهایی ارجاع منحصراً توسط افسر محترم ارجاع انجام می‌گیرد.',
      'پس از انتخاب دایره ذی‌ربط از میان دوایر و معاونت‌های شش‌گانه و تایید ثبت اولیه، پرونده در کارتابل رئیس یا معاون همان دایره نمایش داده می‌شود.',
      'چنانچه اطلاعات اولیه حتی برای تشخیص دایره مقصد کافی نباشد، افسر ارجاع می‌تواند پرونده را جهت رفع نقص به شاکی مرجوع نماید.',
    ],
    aiPrompt: 'نحوه کار افسر ارجاع کلانتری با جمع‌بندی کمکی و تفکیک دوایر شش‌گانه چگونه است؟',
    keywords: ['افسر ارجاع', 'ثبت اولیه', 'خلاصه', 'جمع‌بندی هوشمند', 'محرمانگی'],
  },
  {
    id: 'guide-six-departments',
    category: 'departments',
    title: 'آشنایی با رؤسای دوایر و معاونت‌های شش‌گانه کلانتری',
    summary:
      'پس از ثبت اولیه و ابلاغ ارجاع، رئیس دایره یا معاون مربوطه پرونده را در بخش «پرونده‌های من» سامانه خود با کلیه جزئیات مشاهده می‌کند.',
    unitTag: 'دوایر شش‌گانه کلانتری',
    badgeCls: 'bg-indigo-50 text-indigo-700',
    icon: <Building2 className="h-5 w-5" />,
    points: [
      ...STATION_DEPARTMENTS.map((d) => `${d.headTitle} (${d.title}): ${d.shortDesc}.`),
      'رئیس دایره یا معاون مربوطه علاوه بر مشاهده تمامی اطلاعات ثبت‌شده در سپهر، امکان صدور گواهی، ثبت نظریه و گزارش اقدام، اختتام پرونده یا عودت به افسر ارجاع را دارد.',
    ],
    aiPrompt: 'هر یک از ۶ دایره کلانتری (خدمات قضایی، پیشگیری، اطلاعات، اجتماعی، اداری و تجسس) مسئول چه پرونده‌هایی هستند؟',
    keywords: ['دایره', 'خدمات قضایی', 'پیشگیری', 'اطلاعات', 'اجتماعی', 'اداری', 'تجسس'],
  },
  {
    id: 'guide-my-cases-buckets',
    category: 'inbox',
    title: 'ساختار بخش «پرونده‌های من» (جدید · مشاهده‌شده · مرجوع‌شده)',
    summary:
      'در صفحه اول کارتابل مأمور، آیکون «پرونده‌های من» قرار دارد که پرونده‌ها را در سه دسته شفاف نمایش می‌دهد.',
    unitTag: 'ناوبری پرونده‌های من',
    badgeCls: 'bg-emerald-50 text-emerald-700',
    icon: <Users className="h-5 w-5" />,
    points: [
      'جدید: پرونده‌های تازه‌واردی که هنوز توسط نقش فعلی باز نشده‌اند و در انتظار بررسی اولیه یا اقدام هستند.',
      'مشاهده‌شده: پرونده‌هایی که بازبینی شده‌اند یا پس از ارجاع و صدور گواهی در چرخه رسیدگی/بایگانی قرار دارند.',
      'مرجوع‌شده: پرونده‌هایی که برای رفع نقص به شاکی برگشت خورده‌اند یا توسط رئیس دایره جهت اصلاح مسیر به افسر ارجاع عودت داده شده‌اند.',
    ],
    aiPrompt: 'تفاوت تب‌های جدید، مشاهده‌شده و مرجوع‌شده در بخش پرونده‌های من چیست؟',
    keywords: ['پرونده‌های من', 'جدید', 'مشاهده‌شده', 'مرجوع‌شده'],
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
    { label: 'ثبت اولیه و ارجاع به دوایر ۶گانه', allowed: permissions.canReferCases },
    { label: 'مشاهده کلیه جزئیات پرونده سپهر', allowed: permissions.canViewFullDetails },
    { label: 'صدور گواهی و ثبت نتیجه دایره', allowed: permissions.canIssueCertificate },
    { label: 'مرجوع به شاکی (رفع نقص)', allowed: permissions.canReturnToCitizen },
    { label: 'عودت پرونده به افسر ارجاع', allowed: permissions.canReturnToReferral },
    { label: 'اختتام نهایی پرونده در دایره', allowed: permissions.canCloseCase },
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
                راهنمای کارتابل افسر ارجاع و دوایر ۶گانه کلانتری
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                شغل فعال فعلی:{' '}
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
              انتخاب شغل / سمت جهت مشاهده کارتابل مربوطه:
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
                      {getDeptIcon(preset.departmentId)}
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
            placeholder="جستجو در راهنما (افسر ارجاع، دوایر ۶گانه، پرونده‌های من...)"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        {(() => {
          const tabs: { id: GuideCategory; label: string }[] = [
            { id: 'all', label: 'همه سرفصل‌ها' },
            { id: 'referral', label: 'افسر ارجاع' },
            { id: 'departments', label: 'دوایر ۶گانه' },
            { id: 'inbox', label: 'پرونده‌های من' },
          ];
          if (category === 'all') {
            return (
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className="inline-flex min-h-[38px] shrink-0 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:border-blue-300 whitespace-nowrap"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            );
          }
          const activeTab = tabs.find((t) => t.id === category);
          return (
            <div className="sepehr-focus-strip">
              <div className="sepehr-focus-strip-inner flex items-center justify-between gap-2 px-3 py-1.5">
                <span className="text-xs font-extrabold text-slate-900 whitespace-nowrap">
                  {activeTab?.label}
                </span>
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="min-h-[32px] shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  همه سرفصل‌ها
                </button>
              </div>
            </div>
          );
        })()}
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
