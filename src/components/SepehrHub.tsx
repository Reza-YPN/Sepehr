import React, { useEffect, useMemo, useState } from 'react';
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
  BookOpenCheck,
  Bell,
  CheckCheck,
  Clock,
  FileSearch,
  Truck,
  Scale,
  Building2,
  PhoneOff,
  AlertTriangle,
  Stethoscope,
  HeartPulse,
  KeyRound,
  DoorOpen,
  Wallet,
  Baby,
  BadgeCheck,
  Camera,
  Gavel,
  Landmark,
  FileSignature,
  HandCoins,
  Droplets,
  MapPin,
  Wheat,
  Wrench,
  EyeOff,
  MailCheck,
  UserCheck,
  UserX,
  Shield,
  Award,
  PackageOpen,
  ReceiptText,
  HardHat,
  FileCheck2,
  Siren,
  X,
  LayoutGrid,
  AppWindow,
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
import { SepehrSocialWork } from './SepehrSocialWork';
import { SepehrSystemGuide } from './SepehrSystemGuide';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { SepehrSimpleHub } from './SepehrSimpleHub';
import { clearWizardDraft, loadWizardDraft, SepehrWizardDraft } from '../utils/wizardDraft';
import type { SepehrUiMode } from '../App';

export type SepehrSection = 'home' | 'complaints' | 'services' | 'counseling' | 'cases' | 'guide';

interface SepehrHubProps {
  initialTab?: SepehrSection;
  uiMode: SepehrUiMode;
  onToggleUiMode: () => void;
  onOpenOfficerPortal: () => void;
  onSectionChange?: (sec: SepehrSection) => void;
  onBackToHome: () => void;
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
}

function getSubCaseIconSpec(caseDef: SepehrCaseDef): {
  icon: React.ReactNode;
  badgeCls: string;
} {
  switch (caseDef.code) {
    // 1. سرقت و دزدی
    case 'CR-01': // خودرو
      return { icon: <CarFront className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-02': // موتورسیکلت
      return { icon: <Bike className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-03': // لوازم و داخل خودرو
      return { icon: <Wrench className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-04': // گوشی و وسایل دیجیتال
      return { icon: <Smartphone className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-05': // کیف‌قاپی
      return { icon: <Briefcase className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-06': // جیب‌بری
      return { icon: <Wallet className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-07': // سرقت از منزل
      return { icon: <Home className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-08': // مغازه، محل کار یا انبار
      return { icon: <Store className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-09': // احشام و وسایل کشاورزی
      return { icon: <Wheat className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-10': // دوچرخه و سایر وسایل
      return { icon: <Bike className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-11': // تأسیسات و اموال عمومی
      return { icon: <Landmark className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };
    case 'CR-35': // سرقت نافرجام
      return { icon: <ShieldAlert className="h-5 w-5" />, badgeCls: 'bg-rose-50 text-rose-700' };

    // 2. درگیری و آسیب بدنی
    case 'CR-19': // ضرب و جرح
      return { icon: <Stethoscope className="h-5 w-5" />, badgeCls: 'bg-orange-50 text-orange-700' };
    case 'CR-20': // نزاع دسته‌جمعی
      return { icon: <Siren className="h-5 w-5" />, badgeCls: 'bg-orange-50 text-orange-700' };

    // 3. کلاهبرداری و مالی
    case 'CR-12': // کلاهبرداری و فریب مالی
      return { icon: <HandCoins className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };
    case 'CR-13': // برداشت اینترنتی و پیامک جعلی
      return { icon: <CreditCard className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };
    case 'CR-14': // خیانت در امانت
      return { icon: <FileCheck2 className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };
    case 'CR-15': // فروش مال غیر
      return { icon: <FileWarning className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };
    case 'CR-16': // چک برگشتی
      return { icon: <ReceiptText className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };
    case 'CR-17': // جعل سند و امضا
      return { icon: <FileSignature className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };
    case 'CR-18': // اخاذی و باج‌گیری
      return { icon: <ShieldAlert className="h-5 w-5" />, badgeCls: 'bg-violet-50 text-violet-700' };

    // 4. تهدید، توهین و مزاحمت
    case 'CR-21': // تهدید
      return { icon: <AlertTriangle className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'CR-22': // توهین و فحاشی
      return { icon: <MessageSquareWarning className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'CR-23': // تهمت و پخش دروغ
      return { icon: <UserX className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'CR-24': // مزاحمت تلفنی و پیامکی
      return { icon: <PhoneOff className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'CR-25': // مزاحمت خیابانی برای بانوان و کودکان
      return { icon: <Shield className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'CR-26': // آبروریزی در فضای مجازی
      return { icon: <EyeOff className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'CR-27': // هک حساب و شبکه اجتماعی
      return { icon: <KeyRound className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };

    // 5. خسارت و مسائل ملکی
    case 'CR-28': // خسارت و تخریب اموال
      return { icon: <Hammer className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'CR-29': // آتش‌سوزی عمدی
      return { icon: <Flame className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'CR-30': // ورود به زور به خانه یا ملک
      return { icon: <DoorOpen className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'CR-31': // تصرف و مزاحمت ملکی
      return { icon: <Home className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };

    // 6. خانواده و کودکان
    case 'CR-32': // ندادن نفقه
      return { icon: <HandCoins className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'CR-33': // ندادن فرزند یا ممانعت از ملاقات
      return { icon: <Users className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'CR-34': // کودک‌آزاری و بی‌توجهی به کودک
      return { icon: <Baby className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };

    // 7. خدمات انتظامی (گمشدگان و مفقودی)
    case 'SV-01': // گم شدن پلاک خودرو
      return { icon: <CarFront className="h-5 w-5" />, badgeCls: 'bg-blue-50 text-blue-700' };
    case 'SV-30': // گم شدن مدارک پلیس فراجا
      return { icon: <BadgeCheck className="h-5 w-5" />, badgeCls: 'bg-blue-50 text-blue-700' };
    case 'SV-31': // گم شدن کارت ملی، شناسنامه و بانکی
      return { icon: <CreditCard className="h-5 w-5" />, badgeCls: 'bg-blue-50 text-blue-700' };
    case 'SV-32': // گم شدن گوشی
      return { icon: <Smartphone className="h-5 w-5" />, badgeCls: 'bg-blue-50 text-blue-700' };

    // خودرو، تصادف جرحی و پارکینگ
    case 'SV-05': // ترخیص خودرو از پارکینگ
      return { icon: <KeyRound className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'SV-25': // تصادف جرحی و پارکینگ
      return { icon: <CarFront className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'SV-04': // تحقیقات بیمه
      return { icon: <ShieldCheck className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'SV-19': // استعلام از بیمارستان
      return { icon: <Stethoscope className="h-5 w-5" />, badgeCls: 'bg-sky-50 text-sky-700' };

    // گواهی، جابه‌جایی و استعلام
    case 'SV-35': // صدور گواهی و تاییدیه پرونده
      return { icon: <Award className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'SV-02': // برگه حمل اثاثیه منزل
      return { icon: <Truck className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'SV-03': // مجوز جابه‌جایی احشام
      return { icon: <Wheat className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'SV-29': // گواهی تایید عکس
      return { icon: <Camera className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'SV-33': // استعلامات اداری و قضایی
      return { icon: <FileSearch className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };

    // گمشدگان اشخاص و اشیای پیداشده
    case 'SV-37': // اعلام گم شدن اشخاص
      return { icon: <UserSearch className="h-5 w-5" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'SV-38': // تحویل اشیای پیداشده
      return { icon: <PackageCheck className="h-5 w-5" />, badgeCls: 'bg-blue-50 text-blue-700' };

    // احکام دادگاه و امور کلانتری
    case 'SV-24': // ابلاغ و احضار قضایی
      return { icon: <MailCheck className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-27': // اجرای حکم جلب
      return { icon: <Gavel className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-26': // توقیف یا رفع توقیف اموال
      return { icon: <Lock className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-28': // خلع ید
      return { icon: <Home className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-36': // تخلیه ملک
      return { icon: <DoorOpen className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-15': // استرداد جهیزیه
      return { icon: <PackageOpen className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-14': // کارشناسی اموال توقیفی
      return { icon: <Scale className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-16': // اعزام متهم به دادسرا
      return { icon: <Landmark className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-17': // تحقیق بازگشت به زندگی مشترک
      return { icon: <HeartHandshake className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-18': // امور مربوط به صغار
      return { icon: <Baby className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-20': // تحقیقات صلاحیت اخلاقی
      return { icon: <UserCheck className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-21': // امور افراد دارای اختلال روانی
      return { icon: <HeartPulse className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-22': // تحقیق کفالت
      return { icon: <Users className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'SV-23': // تایید صلاحیت سرپرست کودک
      return { icon: <ShieldCheck className="h-5 w-5" />, badgeCls: 'bg-indigo-50 text-indigo-700' };

    // امور ارجاعی به سایر سازمان‌ها
    case 'SV-06': // گزارش چاه غیرمجاز
      return { icon: <Droplets className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'SV-07': // هماهنگی حمل متوفی
      return { icon: <FileText className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'SV-08': // بررسی وقوع فوت یا تولد
      return { icon: <FileCheck2 className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'SV-11': // کمک به افراد دارای نیاز ویژه
      return { icon: <HeartHandshake className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'SV-12': // جمع‌آوری معتادان متجاهر و متکدیان
      return { icon: <HeartPulse className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };
    case 'SV-13': // حمایت از کودکان کار و بدسرپرست
      return { icon: <Baby className="h-5 w-5" />, badgeCls: 'bg-amber-50 text-amber-700' };

    default:
      return {
        icon: <ClipboardCheck className="h-5 w-5" />,
        badgeCls: 'bg-slate-100 text-slate-700',
      };
  }
}

function getServiceGroupIcon(groupId: string) {
  switch (groupId) {
    case 'lost':
      return { icon: <FileSearch className="h-6 w-6" />, badgeCls: 'bg-blue-50 text-blue-700' };
    case 'vehicle_accidents':
      return { icon: <CarFront className="h-6 w-6" />, badgeCls: 'bg-sky-50 text-sky-700' };
    case 'certs_moving':
      return { icon: <Truck className="h-6 w-6" />, badgeCls: 'bg-emerald-50 text-emerald-700' };
    case 'judicial':
      return { icon: <Scale className="h-6 w-6" />, badgeCls: 'bg-indigo-50 text-indigo-700' };
    case 'referrals':
    default:
      return { icon: <Building2 className="h-6 w-6" />, badgeCls: 'bg-amber-50 text-amber-700' };
  }
}

export const SepehrHub: React.FC<SepehrHubProps> = ({
  initialTab = 'home',
  uiMode,
  onToggleUiMode,
  onOpenOfficerPortal,
  onSectionChange,
  onBackToHome,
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
}) => {
  const [section, setSection] = useState<SepehrSection>(initialTab);

  useEffect(() => {
    onSectionChange?.(section);
  }, [section, onSectionChange]);
  // Progressive user-friendly drill-down inside "ثبت شکایت":
  // categories -> subgroups (for services) -> subcases (no item opened by default) -> detail (only when clicked)
  const [complaintStage, setComplaintStage] = useState<
    'categories' | 'subgroups' | 'subcases' | 'detail'
  >('categories');

  const [activeCatId, setActiveCatId] = useState<CategoryId>('theft');
  const [activeServiceGroup, setActiveServiceGroup] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [savedDraft, setSavedDraft] = useState<SepehrWizardDraft | null>(() => loadWizardDraft());
  const [showNotifications, setShowNotifications] = useState(false);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);
  const [highlightedCaseId, setHighlightedCaseId] = useState<string | null>(null);
  const [casesView, setCasesView] = useState<CasesViewMode>('menu');

  const activeCasesCount = useMemo(
    () => cases.filter((c) => c.status === 'active').length,
    [cases]
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read),
    [notifications]
  );

  const activeBannerNotif = useMemo(
    () => unreadNotifications.find((n) => !dismissedNotifIds.includes(n.id)) || null,
    [unreadNotifications, dismissedNotifIds]
  );

  const handleOpenNotificationCase = (notif: SepehrNotification) => {
    onMarkNotificationRead(notif.id);
    setHighlightedCaseId(notif.caseId);
    setSection('cases');
    setShowNotifications(false);
  };

  const complaintCategories = useMemo(
    () => SEPEHR_CATEGORIES.filter((c) => c.id !== 'services'),
    []
  );

  const servicesCategory = useMemo(
    () => SEPEHR_CATEGORIES.find((c) => c.id === 'services') || SEPEHR_CATEGORIES[SEPEHR_CATEGORIES.length - 1],
    []
  );

  const activeCategory = useMemo(
    () => SEPEHR_CATEGORIES.find((c) => c.id === activeCatId) || SEPEHR_CATEGORIES[0],
    [activeCatId]
  );

  const activeSubGroupObj = useMemo(
    () => activeCategory.subGroups?.find((g) => g.id === activeServiceGroup) || null,
    [activeCategory, activeServiceGroup]
  );

  const categoryCases = useMemo(() => {
    const allInCat = getCasesForCategory(activeCatId);
    if (activeCatId === 'services' && activeSubGroupObj) {
      return activeSubGroupObj.caseCodes
        .map((code) => allInCat.find((c) => c.code === code))
        .filter((c): c is SepehrCaseDef => Boolean(c));
    }
    return allInCat;
  }, [activeCatId, activeSubGroupObj]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    const pool =
      section === 'services'
        ? SEPEHR_CASES.filter((c) => c.categoryId === 'services')
        : SEPEHR_CASES.filter((c) => c.categoryId !== 'services');
    return pool.filter(
      (c) =>
        c.shortTitle.includes(q) ||
        c.citizenQuestionTitle.includes(q) ||
        c.plainSummary.includes(q) ||
        c.code.toLowerCase().includes(q.toLowerCase())
    );
  }, [searchQuery, section]);

  const activeCase = useMemo(
    () => (selectedCode ? getCaseByCode(selectedCode) || null : null),
    [selectedCode]
  );

  const handleSelectCategory = (catId: CategoryId) => {
    setActiveCatId(catId);
    setSelectedCode(null);
    setShowTechDetails(false);
    setActiveServiceGroup(null);
    setComplaintStage('subcases');
  };

  const handleSelectServiceGroup = (groupId: string) => {
    setActiveCatId('services');
    setActiveServiceGroup(groupId);
    setSelectedCode(null);
    setShowTechDetails(false);
    setComplaintStage('subcases');
  };

  const handleSelectSubcase = (code: string) => {
    setSelectedCode(code);
    setShowTechDetails(false);
    setComplaintStage('detail');
  };

  const handlePickFromSearch = (caseDef: SepehrCaseDef) => {
    setActiveCatId(caseDef.categoryId);
    if (caseDef.categoryId === 'services') {
      setSection('services');
      const grp = servicesCategory.subGroups?.find((g) => g.caseCodes.includes(caseDef.code));
      setActiveServiceGroup(grp?.id || null);
    } else {
      setSection('complaints');
      setActiveServiceGroup(null);
    }
    setSelectedCode(caseDef.code);
    setShowTechDetails(false);
    setComplaintStage('detail');
    setSearchQuery('');
  };

  const goHomeInSepehr = () => {
    setSection('home');
    setComplaintStage('categories');
    setSelectedCode(null);
    setActiveServiceGroup(null);
    setSearchQuery('');
    setCasesView('menu');
    setHighlightedCaseId(null);
    setShowNotifications(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Single unified step-back handler so user NEVER sees two stacked Back buttons */
  const handleStepBack = () => {
    if (section === 'cases') {
      if (casesView !== 'menu') {
        setCasesView('menu');
        setHighlightedCaseId(null);
      } else {
        goHomeInSepehr();
      }
      return;
    }
    if (section === 'complaints' || section === 'services') {
      if (searchQuery.trim()) {
        setSearchQuery('');
        return;
      }
      if (complaintStage === 'detail') {
        setSelectedCode(null);
        setComplaintStage('subcases');
        return;
      }
      if (complaintStage === 'subcases') {
        setSelectedCode(null);
        setComplaintStage(activeCatId === 'services' ? 'subgroups' : 'categories');
        return;
      }
      goHomeInSepehr();
      return;
    }
    goHomeInSepehr();
  };

  const casesSubViewLabel =
    casesView === 'active'
      ? 'پرونده‌های جاری'
      : casesView === 'closed'
      ? 'پرونده‌های مختومه'
      : casesView === 'withdrawn'
      ? 'پرونده‌های انصرافی'
      : casesView === 'certificates'
      ? 'همه گواهی‌ها'
      : casesView === 'register_code'
      ? 'افزودن دستی پرونده'
      : null;

  if (uiMode === 'simple') {
    return (
      <SepehrSimpleHub
        section={section}
        onChangeSection={setSection}
        casesView={casesView}
        onChangeCasesView={setCasesView}
        highlightedCaseId={highlightedCaseId}
        onChangeHighlightedCaseId={setHighlightedCaseId}
        onBackToHome={onBackToHome}
        onToggleUiMode={onToggleUiMode}
        onOpenOfficerPortal={onOpenOfficerPortal}
        onStartWizard={onStartWizard}
        cases={cases}
        notifications={notifications}
        onMarkNotificationRead={onMarkNotificationRead}
        onMarkAllNotificationsRead={onMarkAllNotificationsRead}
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
        getSubCaseIconSpec={getSubCaseIconSpec}
        getServiceGroupIcon={getServiceGroupIcon}
      />
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F7FA]">
      {/* Full-Width Sticky Top App Bar: Right = Minimal Home Logo (پلیس من) + Sepehr Brand */}
      <header className="sticky top-0 z-20 bg-gradient-to-l from-[#1E40AF] to-[#2563EB] px-3.5 py-3 text-white shadow-sm sm:px-8 sm:py-3.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-3">
          {/* Top-Right in RTL: Minimal Home Logo to return to Police-e Man + Sepehr Brand */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              aria-label="بازگشت به صفحه اصلی پلیس من"
              title="صفحه اصلی پلیس من"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 transition hover:bg-white/25 active:scale-95 sm:h-10 sm:w-10"
            >
              <Home className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              onClick={goHomeInSepehr}
              title="بازگشت به صفحه اول کلانتری مجازی (سپهر)"
              className="flex min-w-0 items-center gap-2 rounded-xl px-1 py-0.5 text-right transition hover:bg-white/10 active:scale-[0.99] sm:gap-2.5"
            >
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-[#0046D5] shadow-sm ring-1 ring-white/30 sm:h-10 sm:w-10">
                <img
                  src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                  alt="لوگوی سامانه سپهر"
                  className="h-full w-full scale-[1.13] object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">
                  کلانتری مجازی (سپهر)
                </h1>
                <p className="hidden text-[11px] text-blue-100 sm:block">
                  ثبت شکایت، خدمات انتظامی، مشاوره و پیگیری غیرحضوری
                </p>
              </div>
            </button>
          </div>

          {/* Top-Left Corner in RTL: Live Date/Time + Version 2 Simple Mobile Layout Icon + Notification Bell + راهنمای سامانه + کارتابل مأمور */}
          <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SystemDateTimeBadge variant="darkHeader" className="hidden md:inline-flex" />

            <button
              type="button"
              onClick={() => {
                setShowNotifications(false);
                onToggleUiMode();
              }}
              aria-label="نسخه ساده و موبایل‌محور (ورژن دوم)"
              title="نسخه ساده و موبایل‌محور (ورژن دوم)"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-950/35 text-white ring-1 ring-white/20 transition hover:bg-blue-950/55 active:scale-95 sm:h-10 sm:w-10"
            >
              <AppWindow className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowNotifications((v) => !v)}
              aria-label="اعلان‌های وضعیت پرونده"
              className={`relative flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition sm:min-h-[40px] sm:px-3 ${
                showNotifications
                  ? 'bg-white text-blue-800 shadow-sm'
                  : 'bg-blue-950/35 text-white hover:bg-blue-950/50'
              }`}
            >
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">اعلان‌ها</span>
              {unreadNotifications.length > 0 && (
                <span className="tabular-nums flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
                  {toPersianDigits(unreadNotifications.length)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNotifications(false);
                setSection((prev) => (prev === 'guide' ? 'home' : 'guide'));
              }}
              className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition sm:min-h-[40px] sm:px-3.5 ${
                section === 'guide'
                  ? 'bg-white text-blue-800 shadow-sm'
                  : 'bg-blue-950/35 text-white hover:bg-blue-950/50'
              }`}
            >
              <BookOpenCheck className="h-4 w-4" />
              <span className="hidden sm:inline">راهنمای سامانه</span>
              <span className="sm:hidden">راهنما</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNotifications(false);
                onOpenOfficerPortal();
              }}
              title="ورود به صفحه مأمور کلانتری و یگان مربوطه"
              className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-slate-900/65 px-2.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-slate-900 sm:min-h-[40px] sm:px-3 whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">کارتابل مأمور</span>
              <span className="sm:hidden">مأمور</span>
            </button>

            {/* In-App Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute top-12 left-0 z-40 w-[330px] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-3 text-right text-slate-900 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="text-xs font-extrabold text-slate-900">
                    اعلان‌های وضعیت پرونده‌ها ({toPersianDigits(unreadNotifications.length)} خوانده‌نشده)
                  </div>
                  {unreadNotifications.length > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>خواندم</span>
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    هنوز اعلانی برای پرونده‌ها ثبت نشده است.
                  </p>
                ) : (
                  <div className="mt-2 max-h-80 space-y-2 overflow-y-auto pl-0.5">
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => handleOpenNotificationCase(notif)}
                        className={`w-full rounded-xl border p-2.5 text-right transition ${
                          notif.read
                            ? 'border-slate-100 bg-slate-50/70 hover:bg-slate-100'
                            : notif.kind === 'question'
                            ? 'border-amber-300 bg-amber-50/90 hover:bg-amber-100/70'
                            : 'border-blue-200 bg-blue-50/80 hover:bg-blue-100/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-slate-900">
                            {notif.title}
                          </span>
                          {!notif.read && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                          )}
                        </div>
                        <div className="mt-0.5 text-[10px] font-bold text-blue-800">
                          {notif.caseTitle} · <span className="tabular-nums">{notif.trackingCode}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                          {notif.message}
                        </p>
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span className="tabular-nums">{notif.createdAt}</span>
                          <span>· بزنید تا پرونده باز شود</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Slim live date/time row on mobile & tablet */}
        <div className="mx-auto mt-2.5 flex max-w-6xl items-center justify-between border-t border-white/15 pt-2 md:hidden">
          <span className="text-[10px] font-semibold text-blue-100">تاریخ و ساعت سامانه:</span>
          <SystemDateTimeBadge variant="darkHeader" compact />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-8 sm:py-6">
        {/* SINGLE UNIFIED MINIMALIST STEP-BACK & ICON BREADCRUMB BAR (NEVER STACKED DUPLICATES) */}
        {section !== 'home' && (
          <nav
            aria-label="مسیر صفحه"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2 shadow-2xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              {/* Minimal Step-Back Icon */}
              <button
                type="button"
                onClick={handleStepBack}
                aria-label="بازگشت به مرحله قبل"
                title="بازگشت"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
              >
                <ArrowRight className="h-4 w-4" />
              </button>

              {/* Minimal Icon Breadcrumb */}
              <ol className="flex flex-wrap items-center gap-1 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={goHomeInSepehr}
                    title="صفحه اصلی کلانتری مجازی (سپهر)"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold text-slate-500 transition hover:bg-slate-100 hover:text-blue-700"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">کلانتری مجازی</span>
                  </button>
                </li>

                <li aria-hidden="true" className="text-slate-300">
                  <ChevronLeft className="h-3.5 w-3.5" />
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => {
                      if (section === 'cases') {
                        setCasesView('menu');
                        setHighlightedCaseId(null);
                      } else if (section === 'complaints') {
                        setSelectedCode(null);
                        setSearchQuery('');
                        setComplaintStage('categories');
                      } else if (section === 'services') {
                        setSelectedCode(null);
                        setActiveServiceGroup(null);
                        setSearchQuery('');
                        setComplaintStage('subgroups');
                      }
                    }}
                    className={`rounded-lg px-2 py-1 font-extrabold transition ${
                      (section === 'cases' && casesView !== 'menu') ||
                      ((section === 'complaints' || section === 'services') &&
                        (complaintStage === 'subcases' || complaintStage === 'detail'))
                        ? 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
                        : 'bg-blue-50 text-blue-800'
                    }`}
                  >
                    {section === 'complaints' && 'ثبت شکایت'}
                    {section === 'services' && 'خدمات انتظامی'}
                    {section === 'counseling' && 'مشاوره انتظامی'}
                    {section === 'cases' && 'پرونده‌های من'}
                    {section === 'guide' && 'راهنمای سامانه'}
                  </button>
                </li>

                {/* Deep Crumb for Cases Sub-view */}
                {section === 'cases' && casesSubViewLabel && (
                  <>
                    <li aria-hidden="true" className="text-slate-300">
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </li>
                    <li className="rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                      {casesSubViewLabel}
                    </li>
                  </>
                )}

                {/* Deep Crumb for Complaints/Services Subcases & Detail */}
                {(section === 'complaints' || section === 'services') &&
                  (complaintStage === 'subcases' || complaintStage === 'detail') && (
                    <>
                      <li aria-hidden="true" className="text-slate-300">
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCode(null);
                            setComplaintStage('subcases');
                          }}
                          className={`rounded-lg px-2 py-1 font-extrabold transition ${
                            complaintStage === 'detail'
                              ? 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
                              : 'bg-blue-50 text-blue-800'
                          }`}
                        >
                          {activeSubGroupObj ? activeSubGroupObj.title : activeCategory.title}
                        </button>
                      </li>
                    </>
                  )}

                {(section === 'complaints' || section === 'services') &&
                  complaintStage === 'detail' &&
                  activeCase && (
                    <>
                      <li aria-hidden="true" className="text-slate-300">
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </li>
                      <li className="max-w-[200px] truncate rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                        {activeCase.shortTitle}
                      </li>
                    </>
                  )}
              </ol>
            </div>
          </nav>
        )}

        {/* ======================== 1. SEPEHR MAIN HOME (4 ICONS ONLY) ======================== */}
        {section === 'home' && (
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

            {activeBannerNotif && (
              <div className="flex flex-col gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                    <Bell className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-amber-950">
                      {activeBannerNotif.title} ({activeBannerNotif.caseTitle})
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900">
                      {activeBannerNotif.message}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleOpenNotificationCase(activeBannerNotif)}
                    className="min-h-[38px] shrink-0 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-amber-700"
                  >
                    مشاهده تغییر وضعیت
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedNotifIds((prev) => [...prev, activeBannerNotif.id])
                    }
                    aria-label="بستن نوار اعلان"
                    title="بستن اعلان"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/80 bg-white/80 text-amber-900 transition hover:bg-amber-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                به کلانتری مجازی (سپهر) خوش آمدید؛ بخش مورد نظر خود را انتخاب کنید
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                ثبت شکایت، خدمات انتظامی، مشاوره انتظامی (مددکاری) یا پیگیری پرونده‌های خود را انتخاب کنید:
              </p>
            </div>

            {/* EXACTLY 4 ICONS ON SEPEHR MAIN SCREEN (راهنمای سامانه is ONLY in the top header) */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {/* 1. ثبت شکایت (۶ دسته‌بندی جرایم و شکایات — آیکون متناسب با شکایت و اعلام جرم) */}
              <button
                type="button"
                onClick={() => {
                  setActiveCatId('theft');
                  setActiveServiceGroup(null);
                  setSelectedCode(null);
                  setSearchQuery('');
                  setComplaintStage('categories');
                  setSection('complaints');
                }}
                className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md focus:outline-none sm:p-6"
              >
                <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-rose-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E11D48] to-[#BE123C] text-white shadow-sm sm:h-14 sm:w-14">
                    <ShieldAlert className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                </div>
                <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-rose-700 sm:mt-4 sm:text-base">
                  ثبت شکایت
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                  سرقت، درگیری، کلاهبرداری، تهدید و مزاحمت، امور ملکی و خانواده
                </p>
                <span className="mt-2.5 text-[10px] font-bold text-rose-700 sm:mt-3">
                  {toPersianDigits(complaintCategories.length)} دسته‌بندی اصلی
                </span>
              </button>

              {/* 2. خدمات انتظامی (برآمده از بخش خدمات کلانتری و امور اداری) */}
              <button
                type="button"
                onClick={() => {
                  setActiveCatId('services');
                  setActiveServiceGroup(null);
                  setSelectedCode(null);
                  setSearchQuery('');
                  setComplaintStage('subgroups');
                  setSection('services');
                }}
                className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md focus:outline-none sm:p-6"
              >
                <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-sky-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm sm:h-14 sm:w-14">
                    <Building2 className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                </div>
                <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-sky-800 sm:mt-4 sm:text-base">
                  خدمات انتظامی
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                  گم شدن پلاک و مدارک، ترخیص خودرو، گواهی‌ها، استعلام و امور اداری
                </p>
                <span className="mt-2.5 text-[10px] font-bold text-sky-700 sm:mt-3">
                  {toPersianDigits(servicesCategory.subGroups?.length || 6)} بخش خدمات غیرجرمی
                </span>
              </button>

              {/* 3. مشاوره انتظامی (مددکاری اجتماعی) */}
              <button
                type="button"
                onClick={() => setSection('counseling')}
                className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md focus:outline-none sm:p-6"
              >
                <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-teal-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm sm:h-14 sm:w-14">
                    <HeartHandshake className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                </div>
                <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-teal-800 sm:mt-4 sm:text-base">
                  مشاوره انتظامی
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                  مددکاری اجتماعی، مشاوره خانواده، صلح و سازش و امور حمایتی
                </p>
                <span className="mt-2.5 text-[10px] font-bold text-teal-700 sm:mt-3">
                  محرمانه · دایره مددکاری
                </span>
              </button>

              {/* 4. پرونده‌ها */}
              <button
                type="button"
                onClick={() => {
                  setHighlightedCaseId(null);
                  setCasesView('menu');
                  setSection('cases');
                }}
                className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md focus:outline-none sm:p-6"
              >
                <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-slate-200 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm sm:h-14 sm:w-14">
                    <FolderOpen className="h-6 w-6 sm:h-7 sm:w-7" />
                  </div>
                </div>
                <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 sm:mt-4 sm:text-base">
                  پرونده‌های من
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                  پرونده‌های جاری، مختومه و انصرافی، افزودن دستی پرونده، گواهی‌ها و نامه رسمی
                </p>
                <span className="mt-2.5 text-[10px] font-bold text-slate-700 sm:mt-3">
                  {toPersianDigits(activeCasesCount)} پرونده جاری
                  {unreadNotifications.length > 0 && (
                    <span className="text-rose-600">
                      {' '}
                      · {toPersianDigits(unreadNotifications.length)} اعلان جدید
                    </span>
                  )}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ======================== 2. COMPLAINTS (ثبت شکایت) & POLICE SERVICES (خدمات انتظامی) ======================== */}
        {(section === 'complaints' || section === 'services') && (
          <div className="space-y-5">
            {/* Simple-language search (hidden on focused detail view) */}
            {(complaintStage !== 'detail' || searchQuery.trim() !== '') && (
              <div className="relative max-w-xl">
                <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    section === 'services'
                      ? 'جستجو در خدمات انتظامی (مثلاً: پلاک، ترخیص خودرو، گواهی، مفقودی گوشی...)'
                      : 'جستجو به زبان ساده (مثلاً: گوشی، خودرو، چک برگشتی، دعوا، مزاحم...)'
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}

            {searchQuery.trim() ? (
              /* Search Results as Rectangular Boxed Icon Cards */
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
                    {section === 'services'
                      ? 'خدمتی با این عبارت پیدا نشد. عبارت ساده‌تری مثل «پلاک»، «پارکینگ»، «گواهی» یا «گم شدن» بنویسید.'
                      : 'موردی با این عبارت پیدا نشد. عبارت ساده‌تری مثل «سرقت»، «کارت»، «تهدید» یا «درگیری» بنویسید.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {searchResults.map((item) => {
                      const iconSpec = getSubCaseIconSpec(item);
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => handlePickFromSearch(item)}
                          className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-2xs transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition group-hover:bg-blue-600 group-hover:text-white ${iconSpec.badgeCls}`}
                            >
                              {iconSpec.icon}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-slate-900">
                                {item.shortTitle}
                              </div>
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                {item.plainSummary}
                              </p>
                            </div>
                          </div>
                          <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-600" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : section === 'complaints' && complaintStage === 'categories' ? (
              /* STAGE 1 (Complaints Only): 6 Main Complaint Categories — خدمات کلانتری moved out to خدمات انتظامی */
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    ثبت شکایت
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    موضوع شکایت خود را انتخاب کنید تا زیرشاخه‌های آن نمایش داده شود:
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {complaintCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className="group flex items-center justify-between gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 text-right shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md focus:outline-none"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <SepehrCategoryLogo categoryId={cat.id} size="md" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-700">
                            {cat.title}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                            {cat.shortSubtitle}
                          </p>
                          <span className="mt-1.5 inline-block text-[10px] font-semibold text-slate-400">
                            {toPersianDigits(getCasesForCategory(cat.id).length)} موضوع
                          </span>
                        </div>
                      </div>
                      <ChevronLeft className="h-4.5 w-4.5 shrink-0 text-slate-400 transition group-hover:text-blue-600" />
                    </button>
                  ))}
                </div>
              </div>
            ) : section === 'services' && complaintStage === 'subgroups' && servicesCategory.subGroups ? (
              /* STAGE 1 (خدمات انتظامی): 6 Police Administrative Service Groups as Clean Boxed Icon Cards */
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <SepehrCategoryLogo categoryId="services" size="md" />
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                      خدمات انتظامی
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      خدمات غیرجرمی کلانتری، گواهی‌ها، مفقودی مدارک و امور اداری — بخش مورد نظر را انتخاب کنید:
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {servicesCategory.subGroups.map((grp) => {
                    const iconSpec = getServiceGroupIcon(grp.id);
                    return (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => handleSelectServiceGroup(grp.id)}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md focus:outline-none"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition group-hover:bg-blue-600 group-hover:text-white ${iconSpec.badgeCls}`}
                          >
                            {iconSpec.icon}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold leading-snug text-slate-900 group-hover:text-blue-700">
                              {grp.title}
                            </h3>
                            <span className="mt-1 inline-block text-[11px] font-semibold text-slate-500">
                              {toPersianDigits(grp.caseCodes.length)} خدمت و درخواست
                            </span>
                          </div>
                        </div>
                        <ChevronLeft className="h-4.5 w-4.5 shrink-0 text-slate-400 transition group-hover:text-blue-600" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : complaintStage === 'subcases' ? (
              /* STAGE 3 (or Stage 2 for the 6 complaint categories): FOCUS-COLLAPSE HEADER WITH GRAYSCALE STRIP */
              <div className="space-y-4">
                <div className="sepehr-focus-strip">
                  <div className="sepehr-focus-strip-inner flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="shrink-0 grayscale-[45%] contrast-110">
                        <SepehrCategoryLogo categoryId={activeCatId} size="md" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                          {activeSubGroupObj ? activeSubGroupObj.title : activeCategory.title}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          سایر دسته‌بندی‌ها برای تمرکز بیشتر جمع شدند · موضوع دقیق خود را انتخاب کنید:
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCode(null);
                        setComplaintStage(activeCatId === 'services' ? 'subgroups' : 'categories');
                      }}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      <span>{activeCatId === 'services' ? 'تغییر بخش' : 'تغییر دسته‌بندی'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryCases.map((item) => {
                    const iconSpec = getSubCaseIconSpec(item);
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => handleSelectSubcase(item.code)}
                        className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md focus:outline-none"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition group-hover:bg-blue-600 group-hover:text-white ${iconSpec.badgeCls}`}
                          >
                            {iconSpec.icon}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold leading-snug text-slate-900 group-hover:text-blue-700">
                              {item.shortTitle}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                              {item.plainSummary}
                            </p>
                            <div className="mt-1 text-[10px] font-semibold text-blue-700">
                              {item.handlingUnit}
                            </div>
                          </div>
                        </div>
                        <ChevronLeft className="h-4.5 w-4.5 shrink-0 text-slate-400 transition group-hover:text-blue-600" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : activeCase ? (
              /* STAGE 4 (ONLY AFTER CLICKING A SUBCASE CARD): FOCUSED SCENARIO PREVIEW */
              <div className="space-y-4">
                <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-xs ${getSubCaseIconSpec(activeCase).badgeCls}`}
                    >
                      {getSubCaseIconSpec(activeCase).icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-blue-700">
                        {activeCase.kind === 'crime' ? 'ثبت پرونده رخداد / جرم' : 'خدمت غیرجرمی کلانتری'} ·{' '}
                        {activeCase.handlingUnit}
                      </div>
                      <h2 className="mt-1 text-base font-extrabold leading-snug text-slate-900 sm:text-lg">
                        {activeCase.citizenQuestionTitle}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {activeCase.plainSummary}
                      </p>
                    </div>
                  </div>

                  {activeCase.urgent110Note && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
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

                  <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
                    <div className="rounded-2xl bg-slate-50 p-3.5">
                      <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span>اطلاعاتی که در ادامه از شما پرسیده می‌شود:</span>
                      </h3>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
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
                              مشخصات خودرو/موتور و بیمه از راهور و بیمه مرکزی خودکار خوانده می‌شود.
                            </span>
                          </li>
                        )}
                      </ul>
                    </div>

                    <div className="rounded-2xl bg-slate-50 p-3.5">
                      <h3 className="text-xs font-bold text-slate-800">مدارک مورد نیاز:</h3>
                      {activeCase.documents.length === 0 ? (
                        <p className="mt-2 text-xs leading-relaxed text-emerald-700">
                          در این مرحله مدرک اجباری برای بارگذاری نیاز نیست؛ اگر عکسی دارید می‌توانید ضمیمه کنید.
                        </p>
                      ) : (
                        <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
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

                  <div className="mt-4 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => setShowTechDetails((v) => !v)}
                      className="flex w-full items-center justify-between py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                    >
                      <span className="flex items-center gap-1.5">
                        <Cpu className="h-3.5 w-3.5" />
                        <span>
                          پشت صحنه سامانه: استعلام‌های خودکار و اقدامات کلانتری ({activeCase.code})
                        </span>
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
                            <div className="font-bold text-slate-900">
                              استعلام و اعلام خودکار سامانه‌ای (دسته د):
                            </div>
                            <ul className="mt-1 space-y-1 text-slate-600">
                              {activeCase.systemInquiries.map((s, i) => (
                                <li key={i}>• {s}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {activeCase.officerTasks.length > 0 && (
                          <div>
                            <div className="font-bold text-slate-900">
                              تکمیل مأمور کلانتری (دسته ج):
                            </div>
                            <ul className="mt-1 space-y-1 text-slate-600">
                              {activeCase.officerTasks.map((s, i) => (
                                <li key={i}>• {s}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {activeCase.smartMatching.length > 0 && (
                          <div>
                            <div className="font-bold text-slate-900">
                              دستیار هوشمند و تطبیق (دسته هـ):
                            </div>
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
            ) : null}
          </div>
        )}

        {/* ======================== 3. COUNSELING (مشاوره انتظامی -> مددکاری اجتماعی) ======================== */}
        {section === 'counseling' && <SepehrSocialWork />}

        {/* ======================== 4. CASES (پرونده‌ها) ======================== */}
        {section === 'cases' && (
          <SepehrCases
            cases={cases}
            viewMode={casesView}
            onChangeViewMode={setCasesView}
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
          />
        )}

        {/* ======================== 5. SYSTEM GUIDE (راهنمای سامانه) ======================== */}
        {section === 'guide' && (
          <SepehrSystemGuide
            onOpenCaseByCode={(code) => {
              const target = getCaseByCode(code);
              if (target) {
                onStartWizard(target, { forOther: false });
              }
            }}
          />
        )}
      </main>
    </div>
  );
};
