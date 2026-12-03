import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  Building2,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  Clock,
  FolderOpen,
  Home,
  LayoutGrid,
  Lock,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  SEPEHR_CASES,
  SEPEHR_CATEGORIES,
  getCaseByCode,
  getCasesForCategory,
} from '../data/sepehrCatalog';
import {
  CaseSurveyResponse,
  CategoryId,
  SepehrCaseDef,
  SepehrNotification,
  SepehrTrackedCase,
} from '../types/sepehr';
import { toPersianDigits } from '../utils/validators';
import { SepehrCategoryLogo } from './SepehrCategoryLogos';
import { CasesViewMode, SepehrCases } from './SepehrCases';
import { SepehrSystemGuide } from './SepehrSystemGuide';
import { SepehrSection } from './SepehrHub';
import { clearWizardDraft, loadWizardDraft, SepehrWizardDraft } from '../utils/wizardDraft';

interface SepehrSimpleHubProps {
  section: SepehrSection;
  onChangeSection: (next: SepehrSection) => void;
  casesView: CasesViewMode;
  onChangeCasesView: (next: CasesViewMode) => void;
  highlightedCaseId: string | null;
  onChangeHighlightedCaseId: (id: string | null) => void;
  onBackToHome: () => void;
  onToggleUiMode: () => void;
  onOpenOfficerPortal: () => void;
  onStartWizard: (
    caseDef: SepehrCaseDef,
    options?: { forOther?: boolean; resumeDraft?: boolean }
  ) => void;
  cases: SepehrTrackedCase[];
  notifications: SepehrNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onAddManualCase: (item: SepehrTrackedCase) => void;
  onApprovePreliminary: (id: string) => void;
  onWithdrawCase: (id: string, reason: string) => void;
  onReplyToQuestion: (id: string, replyText: string) => void;
  onSubmitCaseSurvey: (
    caseId: string,
    survey: CaseSurveyResponse,
    target?: 'final' | 'in_progress'
  ) => void;
  onSubmitCertificateSurvey: (
    caseId: string,
    certificateId: string,
    survey: CaseSurveyResponse
  ) => void;
  onRequestTheftInsuranceCertificate?: (caseId: string, companyName: string) => void;
  onOpenVehicleRelease?: () => void;
  onUploadForensicCertificate?: (caseId: string, fileName: string) => void;
  onResolveSubjectMismatch?: (
    caseId: string,
    acceptSuggested: boolean,
    citizenReply?: string
  ) => void;
  onRespondCitizenAttendanceSurvey?: (
    caseId: string,
    payload: {
      visitedInPerson: boolean;
      reasonCategory?: string;
      reasonDetail?: string;
    }
  ) => void;
  getSubCaseIconSpec: (caseDef: SepehrCaseDef) => {
    icon: React.ReactNode;
    badgeCls: string;
  };
  getServiceGroupIcon: (groupId: string) => {
    icon: React.ReactNode;
    badgeCls: string;
  };
}

export const SepehrSimpleHub: React.FC<SepehrSimpleHubProps> = ({
  section,
  onChangeSection,
  casesView,
  onChangeCasesView,
  highlightedCaseId,
  onChangeHighlightedCaseId,
  onBackToHome,
  onToggleUiMode,
  onOpenOfficerPortal,
  onStartWizard,
  cases,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onAddManualCase,
  onApprovePreliminary,
  onWithdrawCase,
  onReplyToQuestion,
  onSubmitCaseSurvey,
  onSubmitCertificateSurvey,
  onRequestTheftInsuranceCertificate,
  onOpenVehicleRelease,
  onUploadForensicCertificate,
  onResolveSubjectMismatch,
  onRespondCitizenAttendanceSurvey,
  getSubCaseIconSpec,
  getServiceGroupIcon,
}) => {
  const [selectedComplaintCatId, setSelectedComplaintCatId] = useState<CategoryId | null>(null);
  const [selectedServiceGroupId, setSelectedServiceGroupId] = useState<string | null>(null);
  const [launchCase, setLaunchCase] = useState<SepehrCaseDef | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDescId, setExpandedDescId] = useState<string | null>(null);
  const [openLaunchSection, setOpenLaunchSection] = useState<'summary' | 'fields' | 'docs' | null>(
    null
  );
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [viewKey, setViewKey] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);
  const [savedDraft, setSavedDraft] = useState<SepehrWizardDraft | null>(() => loadWizardDraft());

  const complaintCategories = useMemo(
    () => SEPEHR_CATEGORIES.filter((c) => c.id !== 'services'),
    []
  );

  const servicesCategory = useMemo(
    () =>
      SEPEHR_CATEGORIES.find((c) => c.id === 'services') ||
      SEPEHR_CATEGORIES[SEPEHR_CATEGORIES.length - 1],
    []
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read),
    [notifications]
  );

  const activeBannerNotif = useMemo(
    () => unreadNotifications.find((n) => !dismissedNotifIds.includes(n.id)) || null,
    [unreadNotifications, dismissedNotifIds]
  );

  const activeCasesCount = useMemo(
    () => cases.filter((c) => c.status === 'active').length,
    [cases]
  );

  const navigateSection = (next: SepehrSection, dir: 'next' | 'prev' = 'next') => {
    setSlideDir(dir);
    setLaunchCase(null);
    setSearchQuery('');
    setExpandedDescId(null);
    setOpenLaunchSection(null);
    setShowNotifications(false);
    if (next === 'complaints') {
      setSelectedComplaintCatId(null);
    } else if (next === 'services') {
      setSelectedServiceGroupId(null);
    } else if (next === 'cases') {
      onChangeCasesView('menu');
      onChangeHighlightedCaseId(null);
    }
    onChangeSection(next);
    setViewKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHomeSimple = () => {
    navigateSection('home', 'prev');
  };

  const handleStepBack = () => {
    if (launchCase) {
      setSlideDir('prev');
      setLaunchCase(null);
      setOpenLaunchSection(null);
      setViewKey((k) => k + 1);
      return;
    }
    if ((section === 'complaints' || section === 'services') && searchQuery.trim()) {
      setSearchQuery('');
      return;
    }
    if (section === 'complaints' && selectedComplaintCatId) {
      setSlideDir('prev');
      setSelectedComplaintCatId(null);
      setExpandedDescId(null);
      setViewKey((k) => k + 1);
      return;
    }
    if (section === 'services' && selectedServiceGroupId) {
      setSlideDir('prev');
      setSelectedServiceGroupId(null);
      setExpandedDescId(null);
      setViewKey((k) => k + 1);
      return;
    }
    if (section === 'cases' && casesView !== 'menu') {
      setSlideDir('prev');
      onChangeCasesView('menu');
      onChangeHighlightedCaseId(null);
      setViewKey((k) => k + 1);
      return;
    }
    if (section !== 'home') {
      goHomeSimple();
      return;
    }
    onBackToHome();
  };

  const handleOpenNotificationCase = (notif: SepehrNotification) => {
    onMarkNotificationRead(notif.id);
    onChangeHighlightedCaseId(notif.caseId);
    onChangeCasesView('active');
    onChangeSection('cases');
    setLaunchCase(null);
    setShowNotifications(false);
    setViewKey((k) => k + 1);
  };

  const toggleDesc = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedDescId((prev) => (prev === id ? null : id));
  };

  const openCaseLaunch = (caseDef: SepehrCaseDef) => {
    setSlideDir('next');
    setLaunchCase(caseDef);
    setOpenLaunchSection(null);
    setExpandedDescId(null);
    setViewKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pool =
      section === 'services'
        ? SEPEHR_CASES.filter((c) => c.categoryId === 'services')
        : SEPEHR_CASES.filter((c) => c.categoryId !== 'services');
    return pool.filter(
      (c) =>
        c.shortTitle.toLowerCase().includes(q) ||
        c.citizenQuestionTitle.toLowerCase().includes(q) ||
        c.plainSummary.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [searchQuery, section]);

  const activeComplaintSubcases = useMemo(() => {
    if (!selectedComplaintCatId) return [];
    return getCasesForCategory(selectedComplaintCatId);
  }, [selectedComplaintCatId]);

  const activeServiceSubcases = useMemo(() => {
    if (!selectedServiceGroupId) return [];
    const grp = servicesCategory.subGroups?.find((g) => g.id === selectedServiceGroupId);
    if (!grp) return [];
    return grp.caseCodes
      .map((code) => getCaseByCode(code))
      .filter((c): c is SepehrCaseDef => Boolean(c));
  }, [selectedServiceGroupId, servicesCategory]);

  const headerTitle = useMemo(() => {
    if (launchCase) return launchCase.shortTitle;
    switch (section) {
      case 'complaints':
        return 'ثبت شکایت';
      case 'services':
        return 'خدمات انتظامی';
      case 'cases':
        if (casesView === 'active') return 'پرونده‌های جاری';
        if (casesView === 'closed') return 'پرونده‌های مختومه';
        if (casesView === 'withdrawn') return 'پرونده‌های انصرافی';
        if (casesView === 'certificates') return 'همه گواهی‌ها';
        if (casesView === 'register_code') return 'افزودن دستی پرونده';
        return 'پرونده‌های من';
      case 'guide':
        return 'راهنمای سامانه';
      default:
        return 'کلانتری مجازی (سپهر)';
    }
  }, [section, launchCase, casesView]);

  const showSearch =
    !launchCase && (section === 'complaints' || section === 'services');

  // Compact sub-item row: small icon + short title + down-arrow for optional description
  const renderCompactSubcaseRow = (item: SepehrCaseDef) => {
    const iconSpec = getSubCaseIconSpec(item);
    const descOpen = expandedDescId === item.code;
    return (
      <div
        key={item.code}
        className="overflow-hidden rounded-xl border border-slate-200/80 bg-white transition hover:border-blue-300"
      >
        <div className="flex min-h-[48px] items-center justify-between gap-1.5 px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => openCaseLaunch(item)}
            className="group flex min-h-[40px] min-w-0 flex-1 items-center gap-2.5 text-right"
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition group-hover:bg-blue-600 group-hover:text-white [&_svg]:h-4 [&_svg]:w-4 ${iconSpec.badgeCls}`}
            >
              {iconSpec.icon}
            </div>
            <span className="truncate text-xs font-bold text-slate-800 group-hover:text-blue-700 sm:text-[13px]">
              {item.shortTitle}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => toggleDesc(item.code, e)}
            aria-expanded={descOpen}
            aria-label={`توضیح ${item.shortTitle}`}
            title={descOpen ? 'بستن توضیح' : 'مشاهده توضیح'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
              descOpen
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-150 ${descOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {descOpen && (
          <div className="border-t border-slate-100 bg-slate-50/80 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600">
            <p>{item.plainSummary}</p>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/60 pt-2">
              <span className="text-[11px] font-semibold text-blue-700">{item.handlingUnit}</span>
              <button
                type="button"
                onClick={() => openCaseLaunch(item)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-blue-600 px-3 text-[11px] font-bold text-white transition hover:bg-blue-700"
              >
                <span>انتخاب</span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC]">
      {/* ======================== SLIM CLEAN STICKY HEADER (56px) ======================== */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Right (RTL): Back / Home + Sepehr Logo + Short Page Title */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onBackToHome}
              aria-label="صفحه اصلی شهروند (پلیس من)"
              title="صفحه اصلی شهروند (پلیس من)"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95 sm:h-10 sm:w-10"
            >
              <Home className="h-4.5 w-4.5" />
            </button>

            {(section !== 'home' || launchCase) && (
              <button
                type="button"
                onClick={handleStepBack}
                aria-label="بازگشت به مرحله قبل"
                title="بازگشت"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95 sm:h-10 sm:w-10"
              >
                <ArrowRight className="h-4.5 w-4.5" />
              </button>
            )}

            <button
              type="button"
              onClick={goHomeSimple}
              title="صفحه اول سپهر"
              className="flex min-w-0 items-center gap-2 rounded-xl px-1 py-1 text-right transition hover:bg-slate-50 active:scale-[0.99]"
            >
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-[#0046D5] ring-1 ring-slate-200">
                <img
                  src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                  alt="لوگوی سپهر"
                  className="h-full w-full scale-[1.13] object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>
              <h1 className="truncate text-sm font-extrabold text-slate-900 sm:text-[15px]">
                {headerTitle}
              </h1>
            </button>
          </div>

          {/* Left (RTL): Minimal Utility Actions (Notifications, Guide, Classic Version Switch) */}
          <div className="relative flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowNotifications((v) => !v)}
              aria-label="اعلان‌ها"
              title="اعلان‌ها"
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                showNotifications
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadNotifications.length > 0 && (
                <span className="tabular-nums absolute -top-1 -left-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                  {toPersianDigits(unreadNotifications.length)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateSection(section === 'guide' ? 'home' : 'guide', 'next')}
              aria-label="راهنمای سامانه"
              title="راهنمای سامانه"
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition active:scale-95 ${
                section === 'guide'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <BookOpenCheck className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={onToggleUiMode}
              aria-label="بازگشت به نمای کلاسیک"
              title="بازگشت به نمای کلاسیک"
              className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95 sm:px-3 whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="h-4 w-4 shrink-0" />
              <span className="hidden whitespace-nowrap sm:inline">نمای کلاسیک</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNotifications(false);
                onOpenOfficerPortal();
              }}
              aria-label="ورود به کارتابل مأمور کلانتری"
              title="کارتابل مأمور کلانتری و یگان‌ها"
              className="flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 active:scale-95 sm:px-3 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">کارتابل مأمور</span>
              <span className="sm:hidden">مأمور</span>
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute top-12 left-0 z-40 w-[320px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-3 text-right text-slate-900 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-extrabold text-slate-900">
                    اعلان‌ها ({toPersianDigits(unreadNotifications.length)})
                  </span>
                  {unreadNotifications.length > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>خواندم</span>
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="py-5 text-center text-xs text-slate-500">اعلانی ثبت نشده است.</p>
                ) : (
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto pl-0.5">
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => handleOpenNotificationCase(notif)}
                        className={`w-full rounded-xl border p-2.5 text-right transition ${
                          notif.read
                            ? 'border-slate-100 bg-slate-50/70 hover:bg-slate-100'
                            : 'border-blue-200 bg-blue-50/70 hover:bg-blue-100/70'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold text-slate-900">
                          {notif.title}
                        </div>
                        <div className="mt-0.5 text-[10px] font-semibold text-blue-800">
                          {notif.caseTitle} · <span className="tabular-nums">{notif.trackingCode}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span className="tabular-nums">{notif.createdAt}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ======================== FULL-PAGE CLEAN CONTENT ======================== */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 py-4 pb-24 sm:px-6 sm:py-6 md:pb-8">
        {/* Subtle Unboxed Breadcrumb Trail (only on sub-pages) */}
        {(section !== 'home' || launchCase) && (
          <nav
            aria-label="مسیر"
            className="mb-3.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
          >
            <button
              type="button"
              onClick={goHomeSimple}
              className="font-semibold text-slate-500 transition hover:text-blue-700"
            >
              سپهر
            </button>
            <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
            {launchCase ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSlideDir('prev');
                    setLaunchCase(null);
                    setViewKey((k) => k + 1);
                  }}
                  className="font-semibold text-slate-500 transition hover:text-blue-700"
                >
                  {section === 'services' ? 'خدمات انتظامی' : 'ثبت شکایت'}
                </button>
                <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
                <span className="font-bold text-slate-900">{launchCase.shortTitle}</span>
              </>
            ) : section === 'cases' && casesView !== 'menu' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSlideDir('prev');
                    onChangeCasesView('menu');
                    onChangeHighlightedCaseId(null);
                    setViewKey((k) => k + 1);
                  }}
                  className="font-semibold text-slate-500 transition hover:text-blue-700"
                >
                  پرونده‌های من
                </button>
                <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
                <span className="font-bold text-slate-900">{headerTitle}</span>
              </>
            ) : (
              <span className="font-bold text-slate-900">{headerTitle}</span>
            )}
          </nav>
        )}

        <div
          key={viewKey}
          className={slideDir === 'next' ? 'sepehr-slide-next' : 'sepehr-slide-prev'}
        >
          {/* Compact Search Bar (Complaints / Services) */}
          {showSearch && (
            <div className="relative mb-4">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  section === 'services' ? 'جستجوی سریع خدمت...' : 'جستجوی سریع موضوع...'
                }
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="پاک کردن جستجو"
                  className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {/* ======================== LIVE SEARCH RESULTS ======================== */}
          {showSearch && searchQuery.trim() !== '' ? (
            searchResults.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                موردی یافت نشد.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {searchResults.map((item) => renderCompactSubcaseRow(item))}
              </div>
            )
          ) : launchCase ? (
            /* ======================== CLEAN CASE LAUNCH VIEW ======================== */
            <div className="mx-auto max-w-xl space-y-3">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                      getSubCaseIconSpec(launchCase).badgeCls
                    }`}
                  >
                    {getSubCaseIconSpec(launchCase).icon}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                      {launchCase.shortTitle}
                    </h2>
                    <div className="mt-0.5 text-xs font-semibold text-blue-700">
                      {launchCase.handlingUnit}
                    </div>
                  </div>
                </div>

                {/* Primary 48px Touch-Friendly Launch CTAs */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onStartWizard(launchCase, { forOther: false })}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] px-4 text-xs font-bold text-white transition hover:bg-[#1649C7] active:scale-[0.98] sm:text-sm"
                  >
                    <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
                    <span>ثبت برای خودم</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartWizard(launchCase, { forOther: true })}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl border border-blue-600 bg-blue-50 px-4 text-xs font-bold text-blue-800 transition hover:bg-blue-100 active:scale-[0.98] sm:text-sm"
                  >
                    <span>ثبت به جای فرد دیگر</span>
                  </button>
                </div>
              </div>

              {/* Collapsed-by-default Disclosures */}
              <div className="space-y-2">
                {/* 1. توضیحات و نکات مهم */}
                <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenLaunchSection((prev) => (prev === 'summary' ? null : 'summary'))
                    }
                    className="flex min-h-[46px] w-full items-center justify-between px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <span>توضیحات و نکات مهم</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        openLaunchSection === 'summary' ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                  {openLaunchSection === 'summary' && (
                    <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs leading-relaxed text-slate-600">
                      <p>{launchCase.plainSummary}</p>
                      {launchCase.urgent110Note && (
                        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-900">
                          <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                          <span>{launchCase.urgent110Note}</span>
                        </div>
                      )}
                      {launchCase.confidentialNote && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          <span>{launchCase.confidentialNote}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. اطلاعات مورد نیاز */}
                <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenLaunchSection((prev) => (prev === 'fields' ? null : 'fields'))
                    }
                    className="flex min-h-[46px] w-full items-center justify-between px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <span>
                      اطلاعات مورد نیاز ({toPersianDigits(launchCase.fields.length)})
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        openLaunchSection === 'fields' ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                  {openLaunchSection === 'fields' && (
                    <ul className="space-y-1.5 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
                      {launchCase.fields.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-2">
                          <span>• {f.label}</span>
                          <span
                            className={
                              f.level === 'required'
                                ? 'font-semibold text-rose-600'
                                : 'text-slate-400'
                            }
                          >
                            {f.level === 'required' ? 'ضروری' : 'اختیاری'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* 3. مدارک لازم */}
                <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenLaunchSection((prev) => (prev === 'docs' ? null : 'docs'))
                    }
                    className="flex min-h-[46px] w-full items-center justify-between px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <span>
                      مدارک لازم ({toPersianDigits(launchCase.documents.length)})
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        openLaunchSection === 'docs' ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                  {openLaunchSection === 'docs' && (
                    <ul className="space-y-1.5 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
                      {launchCase.documents.map((doc) => (
                        <li key={doc.id} className="flex items-center justify-between gap-2">
                          <span>• {doc.title}</span>
                          <span
                            className={
                              doc.level === 'required'
                                ? 'font-semibold text-rose-600'
                                : 'text-slate-400'
                            }
                          >
                            {doc.level === 'required' ? 'ضروری' : 'اختیاری'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : section === 'home' ? (
            /* ======================== 1. SIMPLE HOME (4 CLEAN TILES ONLY) ======================== */
            <div className="space-y-4">
              {/* Compact Draft Resume Row */}
              {savedDraft && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-3.5 py-2.5">
                  <div className="min-w-0 text-xs font-bold text-blue-950">
                    پیش‌نویس ناتمام: <span className="text-blue-700">{savedDraft.activeCaseTitle}</span>
                    <span className="mr-1.5 text-[11px] font-normal text-blue-700">
                      · گام {toPersianDigits(savedDraft.step)} از ۵
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const draftCase = getCaseByCode(savedDraft.activeCaseCode) || SEPEHR_CASES[0];
                        onStartWizard(draftCase, {
                          forOther: savedDraft.forOther,
                          resumeDraft: true,
                        });
                      }}
                      className="min-h-[36px] rounded-xl bg-[#1D5BF0] px-3 text-xs font-bold text-white transition hover:bg-[#1649C7]"
                    >
                      ادامه
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearWizardDraft();
                        setSavedDraft(null);
                      }}
                      aria-label="حذف پیش‌نویس"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-white text-slate-500 hover:text-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Compact Unread Alert Row */}
              {activeBannerNotif && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenNotificationCase(activeBannerNotif)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-right"
                  >
                    <Bell className="h-4 w-4 shrink-0 text-amber-600" />
                    <span className="truncate text-xs font-bold text-amber-950">
                      {activeBannerNotif.title} · {activeBannerNotif.caseTitle}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedNotifIds((prev) => [...prev, activeBannerNotif.id])
                    }
                    aria-label="بستن اعلان"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-amber-800 hover:bg-amber-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* 3 Square Clean Icon Cards: Icon + Short Title ONLY */}
              <div className="mx-auto max-w-3xl pt-2 sm:pt-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                  {/* 1. ثبت شکایت */}
                  <button
                    type="button"
                    onClick={() => navigateSection('complaints', 'next')}
                    className="group flex min-h-[140px] flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-6 text-center transition duration-150 hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-sm active:scale-[0.98] sm:min-h-[168px]"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E11D48] to-[#BE123C] text-white shadow-xs transition group-hover:scale-105 sm:h-16 sm:w-16">
                      <ShieldAlert className="h-7 w-7 sm:h-8 sm:w-8" />
                    </div>
                    <span className="mt-3.5 text-xs font-extrabold text-slate-900 group-hover:text-rose-700 sm:text-sm">
                      ثبت شکایت
                    </span>
                  </button>

                  {/* 2. خدمات انتظامی */}
                  <button
                    type="button"
                    onClick={() => navigateSection('services', 'next')}
                    className="group flex min-h-[140px] flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-6 text-center transition duration-150 hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-sm active:scale-[0.98] sm:min-h-[168px]"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-xs transition group-hover:scale-105 sm:h-16 sm:w-16">
                      <Building2 className="h-7 w-7 sm:h-8 sm:w-8" />
                    </div>
                    <span className="mt-3.5 text-xs font-extrabold text-slate-900 group-hover:text-sky-700 sm:text-sm">
                      خدمات انتظامی
                    </span>
                  </button>

                  {/* 3. پرونده‌های من */}
                  <button
                    type="button"
                    onClick={() => navigateSection('cases', 'next')}
                    className="group relative flex min-h-[140px] flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-4 py-6 text-center transition duration-150 hover:-translate-y-0.5 hover:border-cyan-500 hover:shadow-sm active:scale-[0.98] sm:min-h-[168px]"
                  >
                    {unreadNotifications.length > 0 && (
                      <span className="tabular-nums absolute top-3 left-3 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                        {toPersianDigits(unreadNotifications.length)}
                      </span>
                    )}
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-cyan-700 text-white shadow-xs transition group-hover:scale-105 sm:h-16 sm:w-16">
                      <FolderOpen className="h-7 w-7 sm:h-8 sm:w-8" />
                    </div>
                    <span className="mt-3.5 text-xs font-extrabold text-slate-900 group-hover:text-cyan-800 sm:text-sm">
                      پرونده‌های من
                    </span>
                    {activeCasesCount > 0 && (
                      <span className="tabular-nums mt-1 text-[11px] font-medium text-slate-400">
                        {toPersianDigits(activeCasesCount)} جاری
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : section === 'complaints' ? (
            /* ======================== 2A. COMPLAINTS (FOCUS-COLLAPSE ARCHITECTURE) ======================== */
            !selectedComplaintCatId ? (
              <div className="space-y-2.5">
                <div className="px-1 text-xs font-bold text-slate-500">
                  موضوع شکایت را انتخاب کنید تا سایر گزینه‌ها جمع شوند:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {complaintCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setExpandedDescId(null);
                        setSelectedComplaintCatId(cat.id);
                      }}
                      className="flex min-h-[56px] w-full items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-right shadow-2xs transition hover:border-blue-400 hover:bg-blue-50/30"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden">
                          <div className="scale-[0.72]">
                            <SepehrCategoryLogo categoryId={cat.id} size="md" />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold text-slate-900 sm:text-[13px]">
                            {cat.title}
                          </div>
                          <div className="tabular-nums text-[10.5px] font-medium text-slate-400">
                            {toPersianDigits(getCasesForCategory(cat.id).length)} موضوع
                          </div>
                        </div>
                      </div>
                      <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              (() => {
                const chosenCat = complaintCategories.find((c) => c.id === selectedComplaintCatId);
                return (
                  <div key={selectedComplaintCatId} className="sepehr-slide-next space-y-3">
                    {/* Only the chosen category remains visible, framed with grayscale-gradient strip */}
                    <div className="sepehr-focus-strip">
                      <div className="sepehr-focus-strip-inner flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden grayscale-[45%] contrast-110">
                            <div className="scale-[0.72]">
                              <SepehrCategoryLogo categoryId={selectedComplaintCatId} size="md" />
                            </div>
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                              {chosenCat?.title}
                            </div>
                            <div className="tabular-nums text-[10.5px] font-semibold text-slate-500">
                              {toPersianDigits(activeComplaintSubcases.length)} زیرشاخه متمرکز
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedComplaintCatId(null);
                            setExpandedDescId(null);
                          }}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                          <span>تغییر دسته‌بندی</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {activeComplaintSubcases.map((sc) => renderCompactSubcaseRow(sc))}
                    </div>
                  </div>
                );
              })()
            )
          ) : section === 'services' && servicesCategory.subGroups ? (
            /* ======================== 2B. SERVICES (FOCUS-COLLAPSE ARCHITECTURE) ======================== */
            !selectedServiceGroupId ? (
              <div className="space-y-2.5">
                <div className="px-1 text-xs font-bold text-slate-500">
                  بخش خدمت مورد نظر را انتخاب کنید تا سایر بخش‌ها جمع شوند:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {servicesCategory.subGroups.map((grp) => {
                    const iconSpec = getServiceGroupIcon(grp.id);
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => {
                          setExpandedDescId(null);
                          setSelectedServiceGroupId(grp.id);
                        }}
                        className="flex min-h-[56px] w-full items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-right shadow-2xs transition hover:border-blue-400 hover:bg-blue-50/30"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl [&_svg]:h-4.5 [&_svg]:w-4.5 ${iconSpec.badgeCls}`}
                          >
                            {iconSpec.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-slate-900 sm:text-[13px]">
                              {grp.title}
                            </div>
                            <div className="tabular-nums text-[10.5px] font-medium text-slate-400">
                              {toPersianDigits(grp.caseCodes.length)} خدمت
                            </div>
                          </div>
                        </div>
                        <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const chosenGrp = servicesCategory.subGroups.find(
                  (g) => g.id === selectedServiceGroupId
                );
                const iconSpec = getServiceGroupIcon(selectedServiceGroupId);
                return (
                  <div key={selectedServiceGroupId} className="sepehr-slide-next space-y-3">
                    <div className="sepehr-focus-strip">
                      <div className="sepehr-focus-strip-inner flex items-center justify-between gap-2.5 px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl grayscale-[45%] contrast-110 [&_svg]:h-4.5 [&_svg]:w-4.5 ${iconSpec.badgeCls}`}
                          >
                            {iconSpec.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                              {chosenGrp?.title}
                            </div>
                            <div className="tabular-nums text-[10.5px] font-semibold text-slate-500">
                              {toPersianDigits(activeServiceSubcases.length)} خدمت متمرکز
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedServiceGroupId(null);
                            setExpandedDescId(null);
                          }}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                          <span>تغییر بخش</span>
                        </button>
                      </div>
                    </div>

                    {selectedServiceGroupId === 'vehicle_release' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/75 px-3.5 py-2.5">
                        <span className="text-[11px] font-bold text-teal-900">
                          تشکیل پرونده ترخیص خودرو و موتور یا مشاهده پرونده‌های ترخیص ثبت‌شده:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeCasesView('active');
                            onChangeSection('cases');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-teal-300 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-teal-800 hover:bg-teal-100/60"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          <span>پیگیری پرونده‌های ترخیص</span>
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {activeServiceSubcases.map((sc) => renderCompactSubcaseRow(sc))}
                    </div>
                  </div>
                );
              })()
            )
          ) : section === 'cases' ? (
            /* ======================== 3. SIMPLE CASES PAGE ======================== */
            <SepehrCases
              simpleMode
              cases={cases}
              viewMode={casesView}
              onChangeViewMode={onChangeCasesView}
              highlightedCaseId={highlightedCaseId}
              onAddManualCase={onAddManualCase}
              onApprovePreliminary={onApprovePreliminary}
              onWithdrawCase={onWithdrawCase}
              onReplyToQuestion={onReplyToQuestion}
              onSubmitCaseSurvey={onSubmitCaseSurvey}
              onSubmitCertificateSurvey={onSubmitCertificateSurvey}
              onRequestTheftInsuranceCertificate={onRequestTheftInsuranceCertificate}
              onOpenVehicleRelease={onOpenVehicleRelease}
              onUploadForensicCertificate={onUploadForensicCertificate}
              onResolveSubjectMismatch={onResolveSubjectMismatch}
              onRespondCitizenAttendanceSurvey={onRespondCitizenAttendanceSurvey}
            />
          ) : section === 'guide' ? (
            /* ======================== 5. SIMPLE GUIDE PAGE ======================== */
            <SepehrSystemGuide
              simpleMode
              onOpenCaseByCode={(code) => {
                const target = getCaseByCode(code);
                if (target) {
                  onStartWizard(target, { forOther: false });
                }
              }}
            />
          ) : null}
        </div>
      </main>

      {/* ======================== MOBILE FIXED BOTTOM THUMB NAV BAR (56px, md:hidden) ======================== */}
      <nav
        aria-label="ناوبری سریع موبایل"
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          {[
            { id: 'home' as SepehrSection, label: 'خانه', icon: LayoutGrid },
            { id: 'complaints' as SepehrSection, label: 'شکایت', icon: ShieldAlert },
            { id: 'services' as SepehrSection, label: 'خدمات', icon: Building2 },
            { id: 'cases' as SepehrSection, label: 'پرونده‌ها', icon: FolderOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateSection(tab.id, tab.id === 'home' ? 'prev' : 'next')}
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition ${
                  active ? 'text-[#1D5BF0]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : ''}`} />
                  {tab.id === 'cases' && unreadNotifications.length > 0 && (
                    <span className="tabular-nums absolute -top-1.5 -left-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                      {toPersianDigits(unreadNotifications.length)}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] leading-none ${active ? 'font-extrabold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
