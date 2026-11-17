import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Search,
  Lock,
  FileText,
  Cpu,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  PhoneCall,
  Sparkles,
  ShieldCheck,
  FolderOpen,
  LayoutGrid,
  CarFront,
  Bike,
  Smartphone,
  CreditCard,
  ShieldAlert,
  Home,
  Store,
  Briefcase,
  FileWarning,
  Users,
  MessageSquareWarning,
  Flame,
  Hammer,
  ClipboardCheck,
  HeartHandshake,
  UserSearch,
  PackageCheck,
} from 'lucide-react';
import {
  SEPEHR_CASES,
  SEPEHR_CATEGORIES,
  getCaseByCode,
  getCasesForCategory,
} from '../data/sepehrCatalog';
import { CategoryId, SepehrCaseDef, SepehrTrackedCase } from '../types/sepehr';
import { toPersianDigits } from '../utils/validators';
import { SepehrCategoryLogo } from './SepehrCategoryLogos';
import { SepehrCases } from './SepehrCases';
import { SepehrSocialWork } from './SepehrSocialWork';
import { clearWizardDraft, loadWizardDraft, SepehrWizardDraft } from '../utils/wizardDraft';

interface SepehrHubProps {
  initialTab?: 'services' | 'cases' | 'social';
  onBackToHome: () => void;
  onStartWizard: (
    caseDef: SepehrCaseDef,
    options?: { forOther?: boolean; resumeDraft?: boolean }
  ) => void;
  cases: SepehrTrackedCase[];
  onAddManualCase: (item: SepehrTrackedCase) => void;
  onToggleCaseStatus: (id: string) => void;
}

function getSubCaseIcon(caseDef: SepehrCaseDef) {
  const c = caseDef.code;
  if (c === 'CR-01' || c === 'CR-03' || c === 'SV-05' || c === 'SV-25' || c === 'SV-01') {
    return <CarFront className="h-5 w-5" />;
  }
  if (c === 'CR-02') return <Bike className="h-5 w-5" />;
  if (c === 'CR-04' || c === 'SV-32') return <Smartphone className="h-5 w-5" />;
  if (c === 'CR-05' || c === 'CR-06') return <Briefcase className="h-5 w-5" />;
  if (c === 'CR-07' || c === 'CR-30' || c === 'CR-31' || c === 'SV-02' || c === 'SV-36') {
    return <Home className="h-5 w-5" />;
  }
  if (c === 'CR-08') return <Store className="h-5 w-5" />;
  if (c === 'CR-12' || c === 'CR-13' || c === 'CR-14' || c === 'CR-16') {
    return <CreditCard className="h-5 w-5" />;
  }
  if (c === 'CR-15' || c === 'CR-17') return <FileWarning className="h-5 w-5" />;
  if (c === 'CR-18' || c === 'CR-21' || c === 'CR-22' || c === 'CR-24' || c === 'CR-25' || c === 'CR-26' || c === 'CR-27' || c === 'CR-23') {
    return <MessageSquareWarning className="h-5 w-5" />;
  }
  if (c === 'CR-29') return <Flame className="h-5 w-5" />;
  if (c === 'CR-28') return <Hammer className="h-5 w-5" />;
  if (c === 'CR-32' || c === 'CR-33' || c === 'CR-34') return <Users className="h-5 w-5" />;
  if (c === 'SV-34') return <HeartHandshake className="h-5 w-5" />;
  if (c === 'SV-37') return <UserSearch className="h-5 w-5" />;
  if (c === 'SV-38') return <PackageCheck className="h-5 w-5" />;
  if (caseDef.categoryId === 'theft') return <ShieldAlert className="h-5 w-5" />;
  return <ClipboardCheck className="h-5 w-5" />;
}

export const SepehrHub: React.FC<SepehrHubProps> = ({
  initialTab = 'services',
  onBackToHome,
  onStartWizard,
  cases,
  onAddManualCase,
  onToggleCaseStatus,
}) => {
  const [sectionTab, setSectionTab] = useState<'services' | 'cases' | 'social'>(initialTab);
  // Stage 1: pure minimal logo grid ('logos') -> Stage 2: sub-tabs & scenario preview ('subcases')
  const [stage, setStage] = useState<'logos' | 'subcases'>('logos');

  const [activeCatId, setActiveCatId] = useState<CategoryId>('theft');
  const [activeServiceGroup, setActiveServiceGroup] = useState<string>('lost');
  const [selectedCode, setSelectedCode] = useState<string>('CR-03');
  const [searchQuery, setSearchQuery] = useState('');
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [savedDraft, setSavedDraft] = useState<SepehrWizardDraft | null>(() => loadWizardDraft());

  const activeCasesCount = useMemo(
    () => cases.filter((c) => c.status === 'active').length,
    [cases]
  );

  const activeCategory = useMemo(
    () => SEPEHR_CATEGORIES.find((c) => c.id === activeCatId) || SEPEHR_CATEGORIES[0],
    [activeCatId]
  );

  const categoryCases = useMemo(() => {
    const allInCat = getCasesForCategory(activeCatId);
    if (activeCatId === 'services' && activeCategory.subGroups) {
      const grp = activeCategory.subGroups.find((g) => g.id === activeServiceGroup);
      if (grp) {
        return grp.caseCodes
          .map((code) => allInCat.find((c) => c.code === code))
          .filter((c): c is SepehrCaseDef => Boolean(c));
      }
    }
    return allInCat;
  }, [activeCatId, activeCategory, activeServiceGroup]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return SEPEHR_CASES.filter(
      (c) =>
        c.shortTitle.includes(q) ||
        c.citizenQuestionTitle.includes(q) ||
        c.plainSummary.includes(q) ||
        c.code.toLowerCase().includes(q.toLowerCase())
    );
  }, [searchQuery]);

  const activeCase = useMemo(
    () => getCaseByCode(selectedCode) || categoryCases[0] || SEPEHR_CASES[0],
    [selectedCode, categoryCases]
  );

  const handleSelectCategory = (catId: CategoryId) => {
    setActiveCatId(catId);
    setStage('subcases');
    setShowTechDetails(false);
    if (catId === 'services') {
      const firstGroup = SEPEHR_CATEGORIES.find((c) => c.id === 'services')?.subGroups?.[0];
      if (firstGroup) {
        setActiveServiceGroup(firstGroup.id);
        setSelectedCode(firstGroup.caseCodes[0]);
        return;
      }
    }
    const list = getCasesForCategory(catId);
    if (list.length > 0) {
      setSelectedCode(list[0].code);
    }
  };

  const handleSelectServiceGroup = (groupId: string) => {
    setActiveServiceGroup(groupId);
    const grp = activeCategory.subGroups?.find((g) => g.id === groupId);
    if (grp && grp.caseCodes.length > 0) {
      setSelectedCode(grp.caseCodes[0]);
    }
  };

  const handlePickFromSearch = (caseDef: SepehrCaseDef) => {
    setActiveCatId(caseDef.categoryId);
    if (caseDef.categoryId === 'services') {
      const grp = SEPEHR_CATEGORIES.find((c) => c.id === 'services')?.subGroups?.find((g) =>
        g.caseCodes.includes(caseDef.code)
      );
      if (grp) setActiveServiceGroup(grp.id);
    }
    setSelectedCode(caseDef.code);
    setStage('subcases');
    setSearchQuery('');
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F7FA]">
      {/* Full-Width Sticky Top App Bar */}
      <header className="sticky top-0 z-20 bg-gradient-to-l from-[#1E40AF] to-[#2563EB] px-4 pt-4 pb-3.5 text-white shadow-sm sm:px-8">
        <div className="mx-auto max-w-6xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackToHome}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                <ArrowRight className="h-4 w-4" />
                <span>پلیس من</span>
              </button>

              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#0046D5] shadow-sm ring-1 ring-white/30">
                  <img
                    src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                    alt="لوگوی سامانه سپهر"
                    className="h-full w-full scale-[1.13] object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
                    سامانه سپهر
                  </h1>
                  <p className="text-[11px] text-blue-100">
                    خدمات کلانتری، ثبت پرونده و پیگیری غیرحضوری
                  </p>
                </div>
              </div>
            </div>

            {/* Main Switcher: Services vs Cases vs Social Work */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-blue-950/35 p-1">
              <button
                type="button"
                onClick={() => setSectionTab('services')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  sectionTab === 'services'
                    ? 'bg-white text-blue-800 shadow-sm'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>ثبت موضوع و خدمات</span>
              </button>

              <button
                type="button"
                onClick={() => setSectionTab('social')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  sectionTab === 'social'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                <HeartHandshake className="h-4 w-4" />
                <span>مددکاری اجتماعی</span>
              </button>

              <button
                type="button"
                onClick={() => setSectionTab('cases')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  sectionTab === 'cases'
                    ? 'bg-white text-blue-800 shadow-sm'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                <FolderOpen className="h-4 w-4" />
                <span>پرونده‌ها ({toPersianDigits(activeCasesCount)})</span>
              </button>
            </div>
          </div>

          {sectionTab === 'services' && (
            <div className="relative max-w-xl">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو به زبان ساده (مثلاً: گوشی، پلاک، چک برگشتی، دعوا، مزاحم...)"
                className="h-10 w-full rounded-xl bg-white pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8">
        {sectionTab === 'cases' ? (
          <SepehrCases
            cases={cases}
            onAddManualCase={onAddManualCase}
            onToggleStatus={onToggleCaseStatus}
          />
        ) : sectionTab === 'social' ? (
          <SepehrSocialWork
            onOpenCaseByCode={(code) => {
              const target = getCaseByCode(code);
              if (target) {
                onStartWizard(target, { forOther: false });
              }
            }}
          />
        ) : searchQuery.trim() ? (
          /* Search Results */
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>نتایج جستجو ({toPersianDigits(searchResults.length)} مورد)</span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="font-semibold text-blue-600"
              >
                بستن جستجو
              </button>
            </div>
            {searchResults.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                موردی با این عبارت پیدا نشد. عبارت ساده‌تری مثل «سرقت»، «کارت»، «تهدید» یا «پلاک» بنویسید.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {searchResults.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handlePickFromSearch(item)}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-blue-400"
                  >
                    <div className="flex items-center gap-3">
                      <SepehrCategoryLogo categoryId={item.categoryId} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900">{item.shortTitle}</div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                          {item.plainSummary}
                        </p>
                      </div>
                    </div>
                    <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : stage === 'logos' ? (
          /* STAGE 1: ALL-LOGO MINIMAL HOME INSIDE SEPEHR (ORDERED BY FREQUENCY) */
          <div className="space-y-6">
            {savedDraft && (
              <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs font-extrabold text-blue-950">
                    پیش‌نویس ناتمام برای «{savedDraft.activeCaseTitle}» ذخیره شده است
                  </div>
                  <p className="mt-0.5 text-[11px] text-blue-800">
                    آخرین ذخیره در گام {toPersianDigits(savedDraft.step)} از ۵ (ساعت{' '}
                    <span className="tabular-nums">{savedDraft.updatedAt}</span>) — اطلاعات شما حفظ شده است.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const draftCase = getCaseByCode(savedDraft.activeCaseCode) || SEPEHR_CASES[0];
                      onStartWizard(draftCase, {
                        forOther: savedDraft.forOther,
                        resumeDraft: true,
                      });
                    }}
                    className="min-h-[40px] rounded-xl bg-[#1D5BF0] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#1649C7]"
                  >
                    ادامه تکمیل پیش‌نویس
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearWizardDraft();
                      setSavedDraft(null);
                    }}
                    className="min-h-[40px] rounded-xl border border-blue-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    حذف
                  </button>
                </div>
              </div>
            )}

            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                چه اتفاقی افتاده یا چه خدمتی از کلانتری می‌خواهید؟
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                دسته‌بندی‌ها به ترتیب بیشترین آمار مراجعه مردم به کلانتری چیده شده‌اند؛ موضوع خود را انتخاب کنید:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {SEPEHR_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className="group flex flex-col items-center rounded-3xl border border-slate-200/90 bg-white p-5 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus:outline-none"
                >
                  <SepehrCategoryLogo categoryId={cat.id} size="lg" />
                  <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-blue-700">
                    {cat.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                    {cat.shortSubtitle}
                  </p>
                  <span className="mt-3 text-[10px] font-semibold text-slate-400">
                    اولویت مراجعه {toPersianDigits(cat.rank)} · {toPersianDigits(getCasesForCategory(cat.id).length)} موضوع
                  </span>
                </button>
              ))}

              {/* Direct shortcut logo card for پرونده‌ها inside the logo grid too */}
              <button
                type="button"
                onClick={() => setSectionTab('cases')}
                className="group flex flex-col items-center rounded-3xl border border-dashed border-blue-300 bg-blue-50/50 p-5 text-center transition duration-150 hover:-translate-y-0.5 hover:border-blue-500 hover:bg-blue-50 focus:outline-none"
              >
                <div className="relative flex h-14 w-14 items-center justify-center">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-blue-100" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
                    <FolderOpen className="h-6 w-6" />
                  </div>
                </div>
                <h3 className="mt-3.5 text-sm font-extrabold text-slate-900">
                  پرونده‌های من
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                  مشاهده پرونده‌های جاری، مختومه یا افزودن کد پرونده کلانتری
                </p>
                <span className="mt-3 text-[10px] font-bold text-blue-700">
                  {toPersianDigits(activeCasesCount)} پرونده جاری
                </span>
              </button>

              {/* Direct shortcut logo card for مددکاری اجتماعی inside the logo grid */}
              <button
                type="button"
                onClick={() => setSectionTab('social')}
                className="group flex flex-col items-center rounded-3xl border border-dashed border-teal-300 bg-teal-50/55 p-5 text-center transition duration-150 hover:-translate-y-0.5 hover:border-teal-500 hover:bg-teal-50 focus:outline-none"
              >
                <div className="relative flex h-14 w-14 items-center justify-center">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-teal-100" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm">
                    <HeartHandshake className="h-6 w-6" />
                  </div>
                </div>
                <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-teal-800">
                  مددکاری اجتماعی
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                  درخواست مشاوره و صلح و سازش، پرسش پروسه‌های کار و توضیحات سامانه
                </p>
                <span className="mt-3 text-[10px] font-bold text-teal-700">
                  محرمانه · مشاوره و راهنما
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* STAGE 2: CATEGORY SUB-TABS (WITH MINIMAL ICONS) + SCENARIO PREVIEW */
          <div className="space-y-5">
            {/* Back to Logo Grid + Horizontal Category Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStage('logos')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowRight className="h-4 w-4" />
                <span>بازگشت به همه دسته‌ها</span>
              </button>

              <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1">
                {SEPEHR_CATEGORIES.map((cat) => {
                  const isActive = cat.id === activeCatId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        isActive
                          ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="whitespace-nowrap">{cat.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Service sub-group selector if inside "services" */}
            {activeCatId === 'services' && activeCategory.subGroups && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {activeCategory.subGroups.map((grp) => {
                  const active = grp.id === activeServiceGroup;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => handleSelectServiceGroup(grp.id)}
                      className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-200/80 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {grp.title}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Desktop 2-column split: Sub-tabs logo grid on right, Detailed Preview on left */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              {/* Sub-tabs minimal icon cards */}
              <div className="space-y-2.5 lg:col-span-6">
                <div className="flex items-center gap-2.5">
                  <SepehrCategoryLogo categoryId={activeCatId} size="md" />
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">{activeCategory.title}</h2>
                    <p className="text-[11px] text-slate-500">
                      زیرشاخه دقیق اتفاق یا خدمت را انتخاب کنید:
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                  {categoryCases.map((item) => {
                    const selected = item.code === activeCase.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          setSelectedCode(item.code);
                          setShowTechDetails(false);
                        }}
                        className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-3 text-right transition ${
                          selected
                            ? 'border-blue-600 bg-blue-50/90 text-blue-950 shadow-sm ring-1 ring-blue-600/20'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            selected
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {getSubCaseIcon(item)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold leading-snug">{item.shortTitle}</div>
                          <div className="mt-0.5 truncate text-[10px] text-slate-500">
                            {item.handlingUnit}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Scenario Plain-Persian Preview Card */}
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-32 lg:col-span-6">
                <div className="text-[11px] font-medium text-slate-500">
                  {activeCase.kind === 'crime' ? 'ثبت پرونده رخداد / جرم' : 'خدمت غیرجرمی کلانتری'} ·{' '}
                  {activeCase.handlingUnit}
                </div>
                <h2 className="mt-1 text-base font-extrabold leading-snug text-slate-900 sm:text-lg">
                  {activeCase.citizenQuestionTitle}
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {activeCase.plainSummary}
                </p>

                {activeCase.urgent110Note && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                    <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div className="leading-relaxed">
                      <strong className="font-bold">توصیه فوری: </strong>
                      {activeCase.urgent110Note}
                    </div>
                  </div>
                )}

                {activeCase.confidentialNote && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div className="leading-relaxed">{activeCase.confidentialNote}</div>
                  </div>
                )}

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span>اطلاعاتی که در ادامه از شما پرسیده می‌شود:</span>
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                      {activeCase.fields.map((f) => (
                        <li key={f.id} className="flex items-start justify-between gap-2">
                          <span>• {f.label}</span>
                          <span
                            className={`shrink-0 text-[10px] font-semibold ${
                              f.level === 'required'
                                ? 'text-rose-600'
                                : f.level === 'conditional'
                                ? 'text-amber-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {f.level === 'required'
                              ? 'ضروری'
                              : f.level === 'conditional'
                              ? f.conditionLabel || 'در صورت وجود'
                              : 'اختیاری'}
                          </span>
                        </li>
                      ))}
                      {activeCase.autoRahvarLookup && (
                        <li className="flex items-start gap-1.5 text-emerald-700">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            مشخصات خودرو/موتور و مالکیت از راهور خودکار خوانده می‌شود (فقط پلاک را می‌دهید).
                          </span>
                        </li>
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-800">مدارک مورد نیاز:</h3>
                    {activeCase.documents.length === 0 ? (
                      <p className="mt-1 text-xs text-emerald-700">
                        در این مرحله مدرک اجباری برای بارگذاری نیاز نیست؛ اگر عکسی دارید می‌توانید ضمیمه کنید.
                      </p>
                    ) : (
                      <ul className="mt-1.5 space-y-1.5 text-xs text-slate-600">
                        {activeCase.documents.map((doc) => (
                          <li key={doc.id} className="flex items-start justify-between gap-2">
                            <span>• {doc.title}</span>
                            <span
                              className={`shrink-0 text-[10px] font-semibold ${
                                doc.level === 'required'
                                  ? 'text-rose-600'
                                  : doc.level === 'conditional'
                                  ? 'text-amber-700'
                                  : 'text-slate-400'
                              }`}
                            >
                              {doc.level === 'required'
                                ? 'اجباری'
                                : doc.level === 'conditional'
                                ? doc.conditionLabel || 'شرطی'
                                : 'اختیاری'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onStartWizard(activeCase, { forOther: false })}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#1649C7] active:scale-[0.99] sm:text-sm"
                  >
                    <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
                    <span>ثبت برای خودم</span>
                    <ChevronLeft className="h-4 w-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartWizard(activeCase, { forOther: true })}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-blue-600 bg-blue-50 px-3 text-xs font-bold text-blue-800 transition hover:bg-blue-100 active:scale-[0.99]"
                  >
                    <span>ثبت به جای فرد دیگر</span>
                    <ChevronLeft className="h-4 w-4 shrink-0" />
                  </button>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowTechDetails((v) => !v)}
                    className="flex w-full items-center justify-between py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    <span className="flex items-center gap-1.5">
                      <Cpu className="h-3.5 w-3.5" />
                      <span>پشت صحنه سامانه: استعلام‌های خودکار و اقدامات کلانتری ({activeCase.code})</span>
                    </span>
                    {showTechDetails ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>

                  {showTechDetails && (
                    <div className="mt-2 space-y-2.5 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-700">
                      {activeCase.systemInquiries.length > 0 && (
                        <div>
                          <div className="font-bold text-slate-900">استعلام و اعلام خودکار سامانه‌ای (دسته د):</div>
                          <ul className="mt-1 space-y-1 text-slate-600">
                            {activeCase.systemInquiries.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {activeCase.officerTasks.length > 0 && (
                        <div>
                          <div className="font-bold text-slate-900">تکمیل مأمور کلانتری (دسته ج):</div>
                          <ul className="mt-1 space-y-1 text-slate-600">
                            {activeCase.officerTasks.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {activeCase.smartMatching.length > 0 && (
                        <div>
                          <div className="font-bold text-slate-900">دستیار هوشمند و تطبیق (دسته هـ):</div>
                          <ul className="mt-1 space-y-1 text-slate-600">
                            {activeCase.smartMatching.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
