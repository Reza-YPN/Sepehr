import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Briefcase,
  Building2,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Cpu,
  Database,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Flame,
  FolderOpen,
  Gavel,
  HeartHandshake,
  Home,
  Lock,
  Newspaper,
  PhoneCall,
  Printer,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CaseCertificateRecord,
  CaseClassificationType,
  OfficerSession,
  SepehrTrackedCase,
  StationAdminSettings,
  StationDepartmentId,
  StationNewsItem,
  UserRole,
} from '../types/sepehr';
import type { SepehrUiMode } from '../App';
import { SEPEHR_CASES } from '../data/sepehrCatalog';
import {
  DEFAULT_ADMIN_SETTINGS,
  OFFICER_PRESET_PROFILES,
  OfficerInboxTab,
  STATION_DEPARTMENTS,
  analyzeCaseForReferral,
  classifyCaseInboxStatus,
  getDepartmentDef,
  getOfficerPermissions,
  getRoleDisplayLabel,
  suggestCaseClassification,
} from '../utils/officerAccess';
import {
  POLICE_INQUIRY_TOOLS,
  PoliceInquiryExecutionResult,
  runPoliceInquiry,
} from '../utils/policeInquiries';
import { toPersianDigits } from '../utils/validators';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { sortCasesNewestFirst } from '../utils/caseStageLabels';
import { getCaseDossierPrefixInfo } from '../utils/caseDossierCode';
import { CasePrintSheet } from './CasePrintSheet';
import { CertificatePrintSheet } from './CertificatePrintSheet';
import { OfficerGuidePanel } from './OfficerGuidePanel';
import { SakhaPriorComplaintsBox } from './SakhaPriorComplaintsBox';
import {
  OFFICER_IN_PERSON_REASONS,
  computeStationAttendanceAnalytics,
  getCaseAttendanceStats,
  GlobalAttendanceAnalytics,
} from '../utils/attendanceAnalytics';
import { fetchAttendanceSummaryApi } from '../services/apiIntegrations';

export interface OfficerNotePayload {
  kind: 'note' | 'judicial_order';
  directiveNumber?: string;
  text: string;
}

interface OfficerPortalProps {
  uiMode: SepehrUiMode;
  onToggleUiMode: () => void;
  session: OfficerSession;
  onSelectOfficerPreset: (presetId: string) => void;
  onSwitchToCitizen: () => void;
  onBackToHome: () => void;
  cases: SepehrTrackedCase[];
  adminSettings: StationAdminSettings;
  onUpdateAdminSettings: (next: StationAdminSettings) => void;
  stationNews: StationNewsItem[];
  onAddStationNews: (payload: {
    kind: 'normal' | 'important';
    title: string;
    summary: string;
    location?: string;
  }) => void;
  onReferNewsToJudicial: (newsId: string, judicialNote?: string) => void;
  onReferToDepartment: (id: string, deptId: StationDepartmentId, referralNote?: string) => void;
  onSetCaseClassification: (id: string, caseClass: CaseClassificationType) => void;
  onAssignToInvestigator: (id: string, note?: string) => void;
  onCreate110Report: (payload: {
    citizenName: string;
    nationalId: string;
    mobile: string;
    title: string;
    location: string;
    description: string;
  }) => SepehrTrackedCase;
  onSendToProsecutor: (id: string, note?: string) => void;
  onRemandSubjectMismatch: (
    id: string,
    suggestedCaseCode: string,
    suggestedCaseTitle: string,
    reason: string
  ) => void;
  onMarkCaseViewed: (id: string, roleKey: string) => void;
  onReturnToReferral: (id: string, reason: string) => void;
  onReturnQuestion: (id: string, questionText: string) => void;
  onIssueCertificates: (id: string) => void;
  onAddOfficerNote: (id: string, payload: OfficerNotePayload) => void;
  onCloseCase: (id: string, closingSummary: string) => void;
  onAdvanceWorkflowStage?: (
    id: string,
    stage: 'investigation' | 'judicial_order' | 'return_and_action',
    options?: { directiveNumber?: string; note?: string }
  ) => void;
  onRecordAttendanceOrCall?: (
    caseId: string,
    payload: {
      eventType: 'officer_in_person_request' | 'officer_phone_call';
      reasonCategory: string;
      reasonDetail?: string;
    }
  ) => void;
  onSelectedCaseChange?: (trackedCase: SepehrTrackedCase | null) => void;
}

type OfficerPortalView =
  | 'home'
  | 'my_cases'
  | 'news'
  | 'admin'
  | 'inquiries'
  | 'attendance'
  | 'guide';
type ModernPopupKey =
  | null
  | 'role_picker'
  | 'referral_picker'
  | 'referral_return_citizen'
  | 'dept_note'
  | 'dept_return_referral'
  | 'dept_return_citizen'
  | 'dept_workflow'
  | 'dept_close';

function getDepartmentIcon(deptId?: StationDepartmentId, cls = 'h-5 w-5') {
  switch (deptId) {
    case 'judicial':
      return <Gavel className={cls} />;
    case 'prevention':
      return <ShieldCheck className={cls} />;
    case 'intelligence':
      return <Cpu className={cls} />;
    case 'social':
      return <HeartHandshake className={cls} />;
    case 'admin_support':
      return <FileText className={cls} />;
    case 'investigation':
      return <ShieldAlert className={cls} />;
    default:
      return <UserCheck className={cls} />;
  }
}

function getCaseIconSpec(item: SepehrTrackedCase): {
  icon: React.ReactNode;
  badgeCls: string;
} {
  const helper = analyzeCaseForReferral(item);
  const iconSizeCls = 'h-5 w-5 md:h-4 md:w-4';
  if (helper.urgencyLabel === 'فوری') {
    return {
      icon: <AlertTriangle className={iconSizeCls} />,
      badgeCls: 'bg-rose-50 text-rose-700',
    };
  }
  if (item.vehicleSmartInfo || ['SV-01', 'CR-03'].includes(item.caseTypeCode || '')) {
    return {
      icon: <CarFront className={iconSizeCls} />,
      badgeCls: 'bg-sky-50 text-sky-700',
    };
  }
  const dept = getDepartmentDef(item.assignedDepartmentId || helper.recommendedDepartmentId);
  return {
    icon: getDepartmentIcon(dept?.id, iconSizeCls),
    badgeCls: dept ? dept.badgeCls.split(' border-')[0] : 'bg-sky-50 text-sky-700',
  };
}

function dispatchAskAssistant(prompt: string) {
  window.dispatchEvent(
    new CustomEvent('sepehr:ask-officer-ai', {
      detail: { prompt },
    })
  );
}

interface BottomSheetPopupProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const BottomSheetPopup: React.FC<BottomSheetPopupProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="sepehr-modal-pop flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Drag Handle for Mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <span className="h-1.5 w-12 rounded-full bg-slate-200" />
        </div>

        {/* Popup Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Popup Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
};

export const OfficerPortal: React.FC<OfficerPortalProps> = ({
  uiMode,
  onToggleUiMode,
  session,
  onSelectOfficerPreset,
  onSwitchToCitizen,
  onBackToHome,
  cases,
  adminSettings,
  onUpdateAdminSettings,
  stationNews,
  onAddStationNews,
  onReferNewsToJudicial,
  onReferToDepartment,
  onSetCaseClassification,
  onAssignToInvestigator,
  onCreate110Report,
  onSendToProsecutor,
  onRemandSubjectMismatch,
  onMarkCaseViewed,
  onReturnToReferral,
  onReturnQuestion,
  onIssueCertificates,
  onAddOfficerNote,
  onCloseCase,
  onAdvanceWorkflowStage,
  onRecordAttendanceOrCall,
  onSelectedCaseChange,
}) => {
  const isSimple = uiMode === 'simple';
  const permissions = useMemo(
    () => getOfficerPermissions(session, adminSettings),
    [session, adminSettings]
  );

  const [portalView, setPortalView] = useState<OfficerPortalView>('home');
  const [inboxTab, setInboxTab] = useState<OfficerInboxTab>('new');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [pinnedNewCaseId, setPinnedNewCaseId] = useState<string | null>(null);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  // Modern bottom-sheet popup controller
  const [modernPopup, setModernPopup] = useState<ModernPopupKey>(null);

  // Print & face photo inspection overlays
  const [printCase, setPrintCase] = useState<SepehrTrackedCase | null>(null);
  const [printCert, setPrintCert] = useState<{
    trackedCase: SepehrTrackedCase;
    certificate: CaseCertificateRecord;
  } | null>(null);
  const [previewFacePhoto, setPreviewFacePhoto] = useState<{
    dataUrl: string;
    fullName: string;
    nationalId?: string;
  } | null>(null);

  // Referral Officer state
  const [selectedDeptId, setSelectedDeptId] = useState<StationDepartmentId | null>(null);
  const [referralNoteInput, setReferralNoteInput] = useState('');
  const [showReturnCitizenBox, setShowReturnCitizenBox] = useState(false);
  const [returnCitizenText, setReturnCitizenText] = useState('');

  // Department Head / Investigator inline action state
  const [deptActionPanel, setDeptActionPanel] = useState<
    null | 'note' | 'return_referral' | 'return_citizen' | 'workflow' | 'close'
  >(null);
  const [deptNoteInput, setDeptNoteInput] = useState('');
  const [returnReferralInput, setReturnReferralInput] = useState('');
  const [deptReturnCitizenInput, setDeptReturnCitizenInput] = useState('');
  const [closeSummaryInput, setCloseSummaryInput] = useState('');
  const [workflowDirectiveInput, setWorkflowDirectiveInput] = useState('');
  const [workflowNoteInput, setWorkflowNoteInput] = useState('');
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Wrong-subject remand state (available across officer roles repeatedly)
  const [showMismatchForm, setShowMismatchForm] = useState(false);
  const [mismatchCaseCode, setMismatchCaseCode] = useState('CR-03');
  const [mismatchReason, setMismatchReason] = useState('');

  // 110 Prosecutor send note
  const [prosecutorNoteInput, setProsecutorNoteInput] = useState('');

  // 110 System Report Modal state
  const [show110Modal, setShow110Modal] = useState(false);
  const [r110Name, setR110Name] = useState('');
  const [r110Nid, setR110Nid] = useState('');
  const [r110Mobile, setR110Mobile] = useState('');
  const [r110Title, setR110Title] = useState('درگیری و ضرب و جرح در معبر عمومی');
  const [r110Location, setR110Location] = useState('');
  const [r110Desc, setR110Desc] = useState('');

  // Station News creation form
  const [newNewsKind, setNewNewsKind] = useState<'normal' | 'important'>('important');
  const [newNewsTitle, setNewNewsTitle] = useState('');
  const [newNewsLocation, setNewNewsLocation] = useState('');
  const [newNewsSummary, setNewNewsSummary] = useState('');
  const [newsJudicialNotes, setNewsJudicialNotes] = useState<Record<string, string>>({});

  // Police Inquiries Hub & Contextual Department Inquiries
  const [inquiryDeptFilter, setInquiryDeptFilter] = useState<StationDepartmentId | 'all'>(
    () => permissions.departmentId || 'all'
  );
  const [activeInquiryToolId, setActiveInquiryToolId] = useState<string>(
    () =>
      POLICE_INQUIRY_TOOLS.find(
        (t) => !permissions.departmentId || t.departmentId === permissions.departmentId
      )?.id || POLICE_INQUIRY_TOOLS[0].id
  );
  const [inquiryInput, setInquiryInput] = useState('');
  const [inquiryResult, setInquiryResult] = useState<PoliceInquiryExecutionResult | null>(null);
  const [inquiryToolFocused, setInquiryToolFocused] = useState(false);
  const [caseInquiryToolByCase, setCaseInquiryToolByCase] = useState<Record<string, string>>({});
  const [caseInquiryInputByCase, setCaseInquiryInputByCase] = useState<Record<string, string>>({});
  const [caseInquiryResultByCase, setCaseInquiryResultByCase] = useState<
    Record<string, PoliceInquiryExecutionResult | undefined>
  >({});

  // In-person visit & phone call logging state per case
  const [attModeByCase, setAttModeByCase] = useState<Record<string, 'visit' | 'call' | null>>({});
  const [attReasonByCase, setAttReasonByCase] = useState<Record<string, string>>({});
  const [attDetailByCase, setAttDetailByCase] = useState<Record<string, string>>({});

  // Aggregated station attendance analytics + optional live backend snapshot
  const [serverAttendanceSummary, setServerAttendanceSummary] =
    useState<GlobalAttendanceAnalytics | null>(null);
  const [isSyncingAttendance, setIsSyncingAttendance] = useState(false);

  const localAttendanceSummary = useMemo(
    () => computeStationAttendanceAnalytics(cases),
    [cases]
  );

  const refreshServerAttendance = async () => {
    setIsSyncingAttendance(true);
    const remote = await fetchAttendanceSummaryApi();
    if (remote) {
      setServerAttendanceSummary(remote);
      notifyToast('آمار مراجعات حضوری از پایگاه داده سرور (/api/v1/attendance/summary) به‌روزرسانی شد.');
    }
    setIsSyncingAttendance(false);
  };

  const roleMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(ev.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Reset state cleanly on role switch
  useEffect(() => {
    setSelectedCaseId(null);
    setPinnedNewCaseId(null);
    setSearchQuery('');
    setDeptActionPanel(null);
    setShowReturnCitizenBox(false);
    setModernPopup(null);
    setInboxTab('new');
    const nextDept = permissions.departmentId || 'all';
    setInquiryDeptFilter(nextDept);
    const matchingTool =
      POLICE_INQUIRY_TOOLS.find(
        (t) => nextDept === 'all' || t.departmentId === nextDept
      ) || POLICE_INQUIRY_TOOLS[0];
    setActiveInquiryToolId(matchingTool.id);
    setInquiryInput('');
    setInquiryResult(null);
    setInquiryToolFocused(false);
  }, [session.role, session.nationalId, permissions.departmentId]);

  // Cases visible to active officer + sorted newest first
  const roleCases = useMemo(() => {
    const ordered = sortCasesNewestFirst(cases);
    return ordered
      .map((item) => ({
        item,
        bucket: classifyCaseInboxStatus(item, session, adminSettings),
      }))
      .filter(
        (entry): entry is { item: SepehrTrackedCase; bucket: OfficerInboxTab } =>
          entry.bucket !== null
      );
  }, [cases, session, adminSettings]);

  const bucketCounts = useMemo(() => {
    let newCount = 0;
    let inProgressCount = 0;
    let closedCount = 0;
    for (const entry of roleCases) {
      if (entry.bucket === 'new') newCount += 1;
      else if (entry.bucket === 'in_progress') inProgressCount += 1;
      else if (entry.bucket === 'closed') closedCount += 1;
    }
    return {
      new: newCount,
      in_progress: inProgressCount,
      closed: closedCount,
      total: roleCases.length,
    };
  }, [roleCases]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleCases
      .filter(({ item, bucket }) => {
        const matchesTab =
          bucket === inboxTab || (inboxTab === 'new' && item.id === pinnedNewCaseId);
        if (!matchesTab) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.trackingCode.toLowerCase().includes(q) ||
          item.station.toLowerCase().includes(q) ||
          (item.case110NewsCode || '').toLowerCase().includes(q) ||
          (item.submitter?.fullName || '').toLowerCase().includes(q)
        );
      })
      .map((e) => e.item);
  }, [roleCases, inboxTab, pinnedNewCaseId, searchQuery]);

  // In Classic mode, only auto-select first item on in_progress/closed tabs
  useEffect(() => {
    if (!isSimple && portalView === 'my_cases' && inboxTab !== 'new') {
      if (!selectedCaseId && filteredList.length > 0) {
        setSelectedCaseId(filteredList[0].id);
      }
    }
  }, [isSimple, portalView, inboxTab, filteredList, selectedCaseId]);

  const selectedCase = useMemo(
    () => (selectedCaseId ? cases.find((c) => c.id === selectedCaseId) || null : null),
    [cases, selectedCaseId]
  );

  useEffect(() => {
    setShowMismatchForm(false);
    setMismatchReason('');
    setProsecutorNoteInput('');
    if (selectedCase && permissions.isReferralOfficer) {
      const alreadyReferred =
        selectedCase.preliminaryStatus === 'approved' &&
        !selectedCase.returnedToReferral &&
        selectedCase.assignedDepartmentId;
      setSelectedDeptId(alreadyReferred ? selectedCase.assignedDepartmentId! : null);
      setReferralNoteInput('');
      setShowReturnCitizenBox(false);
      setReturnCitizenText('');
      setModernPopup(null);
    }
  }, [selectedCase?.id, permissions.isReferralOfficer]);

  useEffect(() => {
    if (!onSelectedCaseChange) return;
    onSelectedCaseChange(portalView === 'my_cases' ? selectedCase : null);
  }, [portalView, selectedCase, onSelectedCaseChange]);

  const notifyToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => setFeedbackToast((curr) => (curr === msg ? null : curr)), 4500);
  };

  const handleOpenCase = (item: SepehrTrackedCase) => {
    const currentBucket = classifyCaseInboxStatus(item, session, adminSettings);
    setSelectedCaseId(item.id);
    setDeptActionPanel(null);
    setShowReturnCitizenBox(false);
    setShowMismatchForm(false);
    setModernPopup(null);
    if (currentBucket === 'new') {
      setPinnedNewCaseId(item.id);
      onMarkCaseViewed(item.id, session.role);
    } else {
      setPinnedNewCaseId(null);
    }
  };

  const handleChangeInboxTab = (tab: OfficerInboxTab) => {
    setInboxTab(tab);
    setPinnedNewCaseId(null);
    setSelectedCaseId(null);
    setDeptActionPanel(null);
    setShowReturnCitizenBox(false);
    setShowMismatchForm(false);
    setModernPopup(null);
  };

  const handleOpenMyCases = (initialTab: OfficerInboxTab = 'new') => {
    setPortalView('my_cases');
    setInboxTab(initialTab);
    setSearchQuery('');
    setPinnedNewCaseId(null);
    setSelectedCaseId(null);
    setModernPopup(null);
  };

  const handleOpenInquiries = (deptId?: StationDepartmentId | 'all') => {
    const targetDept = deptId || permissions.departmentId || 'all';
    setPortalView('inquiries');
    setInquiryDeptFilter(targetDept);
    const firstTool =
      POLICE_INQUIRY_TOOLS.find(
        (t) => targetDept === 'all' || t.departmentId === targetDept
      ) || POLICE_INQUIRY_TOOLS[0];
    setActiveInquiryToolId(firstTool.id);
    setInquiryInput('');
    setInquiryResult(null);
    setInquiryToolFocused(false);
    setModernPopup(null);
  };

  /** Unified hierarchical tree back navigation across Classic & Modern modes */
  const handleTreeBack = () => {
    setModernPopup(null);
    setDeptActionPanel(null);
    setShowReturnCitizenBox(false);
    if (portalView === 'my_cases') {
      if (selectedCaseId) {
        setSelectedCaseId(null);
        setPinnedNewCaseId(null);
        return;
      }
      setPortalView('home');
      setSearchQuery('');
      return;
    }
    if (portalView === 'inquiries') {
      if (inquiryResult) {
        setInquiryResult(null);
        return;
      }
      if (inquiryToolFocused) {
        setInquiryToolFocused(false);
        return;
      }
      setPortalView('home');
      return;
    }
    if (
      portalView === 'guide' ||
      portalView === 'news' ||
      portalView === 'admin' ||
      portalView === 'attendance'
    ) {
      setPortalView('home');
      return;
    }
    onBackToHome();
  };

  const handleSubmitReferral = () => {
    if (!selectedCase || !selectedDeptId) return;
    const dept = getDepartmentDef(selectedDeptId);
    onReferToDepartment(selectedCase.id, selectedDeptId, referralNoteInput);
    notifyToast(`ثبت اولیه انجام و پرونده جهت اقدام به ${dept?.headTitle || 'دایره ذی‌ربط'} ابلاغ گردید.`);
    setReferralNoteInput('');
    setPinnedNewCaseId(null);
    setModernPopup(null);
    if (isSimple || inboxTab === 'new') {
      setSelectedCaseId(null);
    }
  };

  const handleSubmitAssignInvestigator = () => {
    if (!selectedCase) return;
    onAssignToInvestigator(selectedCase.id, referralNoteInput);
    notifyToast('پرونده با موفقیت جهت تحقیقات میدانی و پیگیری به افسر تحقیق کلانتری ارجاع گردید.');
    setReferralNoteInput('');
    setPinnedNewCaseId(null);
    setModernPopup(null);
    if (isSimple || inboxTab === 'new') {
      setSelectedCaseId(null);
    }
  };

  const handleSubmitCreate110 = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onCreate110Report({
      citizenName: r110Name || 'شهروند متقاضی ۱۱٠',
      nationalId: r110Nid || '0081234567',
      mobile: r110Mobile || '۰۹۹۳۴۸۳۰۳۱۷',
      title: r110Title,
      location: r110Location || 'محدوده استحفاظی کلانتری ۱۲۶',
      description: r110Desc || 'گزارش فوریتی ثبت‌شده توسط افسر ۱۱۰ کلانتری و ارسال‌شده به افسر ارجاع.',
    });
    notifyToast(
      `شکایت ۱۱٠ با کد خبر ${created.case110NewsCode} ثبت، به شاکی پیامک و به کارتابل افسر ارجاع فرستاده شد.`
    );
    setShow110Modal(false);
    setR110Name('');
    setR110Nid('');
    setR110Mobile('');
    setR110Location('');
    setR110Desc('');
  };

  const handleSubmitRemandMismatch = (item: SepehrTrackedCase) => {
    const targetCaseDef = SEPEHR_CASES.find((c) => c.code === mismatchCaseCode);
    const suggestedTitle = targetCaseDef?.shortTitle || 'سرقت لوازم و داخل خودرو';
    onRemandSubjectMismatch(item.id, mismatchCaseCode, suggestedTitle, mismatchReason);
    notifyToast(`پرونده با پیشنهاد موضوع «${suggestedTitle}» به شهروند مرجوع شد.`);
    setShowMismatchForm(false);
    setMismatchReason('');
  };

  const handleSubmitReferralReturnCitizen = () => {
    if (!selectedCase) return;
    const msg =
      returnCitizenText.trim() || 'لطفاً جزئیات و مستندات تکمیلی پرونده را ارسال فرمایید.';
    onReturnQuestion(selectedCase.id, msg);
    notifyToast('پرونده جهت رفع نقص و تکمیل اظهارات به شاکی مرجوع گردید.');
    setReturnCitizenText('');
    setShowReturnCitizenBox(false);
    setModernPopup(null);
    setPinnedNewCaseId(null);
    if (isSimple) {
      setSelectedCaseId(null);
    }
  };

  const handleSubmitReturnToReferral = () => {
    if (!selectedCase) return;
    const reason =
      returnReferralInput.trim() || 'عودت جهت بررسی و اصلاح مسیر ارجاع بین دوایر.';
    onReturnToReferral(selectedCase.id, reason);
    notifyToast('پرونده جهت بازنگری و اصلاح مسیر توزیع به افسر ارجاع کلانتری عودت داده شد.');
    setReturnReferralInput('');
    setDeptActionPanel(null);
    setModernPopup(null);
    setSelectedCaseId(null);
  };

  const handleSubmitDeptReturnCitizen = () => {
    if (!selectedCase) return;
    const msg =
      deptReturnCitizenInput.trim() || 'لطفاً مدارک و توضیحات تکمیلی دایره را ارسال فرمایید.';
    onReturnQuestion(selectedCase.id, msg);
    notifyToast('پرونده جهت رفع نقص مدرک و پاسخ تکمیلی به شاکی مرجوع گردید.');
    setDeptReturnCitizenInput('');
    setDeptActionPanel(null);
    setModernPopup(null);
    if (isSimple) {
      setSelectedCaseId(null);
    }
  };

  const handleSubmitDeptNote = () => {
    if (!selectedCase) return;
    const txt = deptNoteInput.trim() || 'گزارش اقدام و بررسی تخصصی دایره ثبت گردید.';
    onAddOfficerNote(selectedCase.id, { kind: 'note', text: txt });
    notifyToast('نظریه و گزارش اقدام دایره در سوابق پرونده ثبت گردید.');
    setDeptNoteInput('');
    setDeptActionPanel(null);
    setModernPopup(null);
  };

  const handleSubmitWorkflowStage = (
    stage: 'investigation' | 'judicial_order' | 'return_and_action'
  ) => {
    if (!selectedCase || !onAdvanceWorkflowStage) return;
    onAdvanceWorkflowStage(selectedCase.id, stage, {
      directiveNumber: workflowDirectiveInput.trim() || undefined,
      note: workflowNoteInput.trim() || undefined,
    });
    const labelMap = {
      investigation: 'مرحله تحقیقات اولیه و تکمیل مستندات با موفقیت در روند پرونده ثبت شد.',
      judicial_order: 'استعلام و اخذ دستور مرجع قضایی / دادسرا در روند پرونده ثبت شد.',
      return_and_action:
        'تایید مرجوعه قضایی و وضعیت «عودت و اقدام» ثبت گردید (در پرونده‌های سرقت مشمول، درخواست بیمه سرقت باز شد).',
    };
    notifyToast(labelMap[stage]);
    setWorkflowDirectiveInput('');
    setWorkflowNoteInput('');
    setDeptActionPanel(null);
    setModernPopup(null);
  };

  const handleSubmitCloseCase = () => {
    if (!selectedCase) return;
    const summary =
      closeSummaryInput.trim() || 'رسیدگی تخصصی در دایره تکمیل و پرونده مختومه گردید.';
    onCloseCase(selectedCase.id, summary);
    notifyToast('پرونده با ثبت نتیجه نهایی در کارتابل مأمور مختومه گردید.');
    setCloseSummaryInput('');
    setDeptActionPanel(null);
    setModernPopup(null);
  };

  const roleBadgeTitle = getRoleDisplayLabel(session.role);

  const renderCaseListCard = (item: SepehrTrackedCase) => {
    const isSelected = selectedCaseId === item.id;
    const spec = getCaseIconSpec(item);
    const assignedDept = getDepartmentDef(item.assignedDepartmentId);
    const bucket = classifyCaseInboxStatus(item, session, adminSettings);
    const activeClass = item.caseClass || suggestCaseClassification(item);

    const statusBadgeCls =
      item.returnedToReferral || item.preliminaryStatus === 'returned_to_citizen'
        ? 'border-rose-200 bg-rose-50 text-rose-700'
        : item.preliminaryStatus === 'pending_station'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : item.status === 'closed' || item.status === 'withdrawn' || bucket === 'closed'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-sky-200 bg-sky-50 text-sky-700';

    const statusText = item.subjectMismatchReturn
      ? 'مرجوع بابت موضوع اشتباه'
      : item.returnedToReferral
      ? 'عودت از دایره جهت اصلاح مسیر ارجاع'
      : item.preliminaryStatus === 'returned_to_citizen'
      ? 'مرجوع به شاکی (نقص اطلاعات)'
      : item.preliminaryStatus === 'pending_station'
      ? item.is110Report
        ? `گزارش ۱۱٠ (${item.case110NewsCode || ''}) · در انتظار ارجاع`
        : 'در انتظار بررسی و ارجاع'
      : item.status === 'closed'
      ? 'مختومه و بایگانی‌شده'
      : item.assignedOfficerRole === 'investigation_officer'
      ? 'ارجاع‌شده به افسر تحقیق'
      : assignedDept
      ? `ارجاع‌شده به ${assignedDept.title}`
      : item.stageLabel;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleOpenCase(item)}
        className={`group flex w-full items-start gap-3 rounded-2xl border p-3.5 text-right transition md:gap-2.5 md:p-2.5 ${
          isSelected
            ? 'border-[#1D5BF0] bg-blue-50/70 ring-1 ring-[#1D5BF0]/25'
            : 'border-slate-200/90 bg-white hover:border-blue-300 hover:bg-slate-50/50'
        }`}
      >
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl md:h-9 md:w-9 md:rounded-xl ${spec.badgeCls}`}
        >
          {spec.icon}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-xs font-extrabold text-slate-900 md:text-[12.5px]">
              {item.title}
            </h3>
            {bucket === 'new' && (
              <span className="h-2 w-2 shrink-0 translate-y-1.5 rounded-full bg-sky-500" title="جدید" />
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-slate-500">
            <span dir="ltr" className="tabular-nums font-mono font-bold text-slate-800">
              {item.trackingCode}
            </span>
            <span>·</span>
            <span>{item.station}</span>
            <span>·</span>
            <span className="tabular-nums">{item.createdAt}</span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px]">
            <div className="flex flex-wrap items-center gap-1">
              <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 font-bold ${statusBadgeCls}`}>
                {statusText}
              </span>
              <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                {activeClass === 'class_21'
                  ? '۲۱ کلاسه'
                  : activeClass === 'class_7'
                  ? '۷ کلاسه'
                  : 'پلیس تخصصی'}
              </span>
              {item.is110Report && (
                <span className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                  ۱۱۰
                </span>
              )}
            </div>
            {isSimple && <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />}
          </div>
        </div>
      </button>
    );
  };

  // === بخش مشترک: نمایش فیلم کوتاه احراز هویت (همراه با جمله قرائت‌شده) ===
  const renderVideoVerificationBlock = (item: SepehrTrackedCase) => {
    const b = item.beneficiary;
    if (!b || (!b.faceVideoDataUrl && !b.facePhotoDataUrl)) return null;
    return (
      <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/55 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-extrabold text-indigo-950">
            <Video className="h-4 w-4 text-indigo-600" />
            <span>فیلم کوتاه احراز هویت متقاضی و متن قرائت‌شده</span>
          </div>
          {b.faceVideoName && (
            <span className="rounded-lg bg-white px-2 py-0.5 text-[10.5px] font-bold text-indigo-700">
              {b.faceVideoName}
            </span>
          )}
        </div>
        {b.faceVideoReadPrompt && (
          <div className="mt-2 rounded-lg border border-indigo-200/70 bg-white px-3 py-2 text-[11px] text-slate-700">
            <span className="font-extrabold text-indigo-900">متن خوانده‌شده در ویدئو: </span>
            «{b.faceVideoReadPrompt}»
          </div>
        )}
        {b.faceVideoDataUrl && (
          <video
            controls
            playsInline
            src={b.faceVideoDataUrl}
            className="mt-2 max-h-52 w-full rounded-xl border border-slate-200 bg-slate-900"
          />
        )}
      </div>
    );
  };

  // === بخش مشترک: ۳ نوع کلاسه‌بندی کلانتری (قابل ویرایش در تنظیمات ادمین) ===
  const renderClassificationCard = (item: SepehrTrackedCase) => {
    const suggested = suggestCaseClassification(item);
    const currentClass = item.caseClass || suggested;
    const options: Array<{ id: CaseClassificationType; badge: string; hint: string }> = [
      {
        id: 'class_21',
        badge: 'بایگانی مستقیم کلانتری',
        hint: 'گزارش ثبت و مستقیم در کلانتری بایگانی می‌شود.',
      },
      {
        id: 'class_7',
        badge: 'حل داخلی کلانتری',
        hint: 'نمونه: سرقت لوازم خودرو، سرقت دوچرخه و موارد کلانتری.',
      },
      {
        id: 'specialized_police',
        badge: 'ارجاع مستقیم پلیس تخصصی',
        hint: 'نمونه: سرقت منزل، قتل، آگاهی و پلیس فتا.',
      },
    ];
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
              کلاسه‌بندی سه‌گانه پرونده کلانتری
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              عناوین این ۳ دسته از بخش «تنظیمات ادمین کل» قابل ویرایش است.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10.5px] font-bold text-indigo-800">
              <span>کلاسه موضوع:</span>
              <span dir="ltr" className="font-mono font-extrabold">
                {getCaseDossierPrefixInfo(item.caseTypeCode, item.title).fullPrefix}
              </span>
              <span className="text-[10px] font-semibold text-indigo-600">
                ({getCaseDossierPrefixInfo(item.caseTypeCode, item.title).enName})
              </span>
            </span>
            <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-700">
              پیشنهاد سامانه: {adminSettings.caseClassLabels[suggested]}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {options.map((opt) => {
            const active = currentClass === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSetCaseClassification(item.id, opt.id);
                  notifyToast(`کلاسه‌بندی پرونده به «${adminSettings.caseClassLabels[opt.id]}» تغییر یافت.`);
                }}
                className={`rounded-xl border p-2.5 text-right transition ${
                  active
                    ? 'border-[#1D5BF0] bg-blue-50/80 ring-1 ring-[#1D5BF0]'
                    : 'border-slate-200 bg-slate-50/50 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-extrabold text-slate-900">
                    {adminSettings.caseClassLabels[opt.id]}
                  </span>
                  {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1D5BF0]" />}
                </div>
                <div className="mt-1 text-[10px] font-semibold text-blue-700">{opt.badge}</div>
                <div className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{opt.hint}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // === بخش مشترک: گردش کار شکایت ۱۱٠ (کد خبر -> پزشکی قانونی -> ارسال به دادسرا) ===
  const render110ForensicProsecutorBox = (item: SepehrTrackedCase) => {
    if (!item.is110Report && !item.case110NewsCode) return null;
    const stage = item.forensicStage || 'code_sms_sent';
    return (
      <div className="space-y-3 rounded-2xl border border-purple-200 bg-purple-50/50 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-purple-950">
            <Stethoscope className="h-4.5 w-4.5 text-purple-700" />
            <span>پرونده فوریتی ۱۱۰ · پیگیری پزشکی قانونی و ارسال به دادسرا</span>
          </div>
          {item.case110NewsCode && (
            <span className="tabular-nums rounded-lg border border-purple-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-purple-900">
              کد خبر: {item.case110NewsCode}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-purple-200/80 bg-white px-3 py-2">
            <div className="text-[10.5px] text-slate-500">۱. پیامک کد خبر به شاکی</div>
            <div className="tabular-nums mt-0.5 font-bold text-emerald-700">
              ارسال‌شده ({item.sms110SentAt || item.createdAt})
            </div>
          </div>
          <div className="rounded-xl border border-purple-200/80 bg-white px-3 py-2">
            <div className="text-[10.5px] text-slate-500">۲. گواهی پزشکی قانونی</div>
            <div className="mt-0.5 font-bold text-slate-900">
              {item.forensicCertFileName
                ? `بارگذاری‌شده (${item.forensicCertFileName})`
                : 'در انتظار مراجعه و بارگذاری شهروند'}
            </div>
          </div>
          <div className="rounded-xl border border-purple-200/80 bg-white px-3 py-2">
            <div className="text-[10.5px] text-slate-500">۳. وضعیت دادسرا</div>
            <div className="mt-0.5 font-bold text-indigo-800">
              {stage === 'sent_to_prosecutor'
                ? `ارسال به دادسرا (${item.prosecutorSentAt || 'انجام شد'})`
                : 'آماده ارسال پس از گواهی'}
            </div>
          </div>
        </div>

        {permissions.canSendToProsecutor && stage !== 'sent_to_prosecutor' && (
          <div className="flex flex-col gap-2 rounded-xl border border-purple-200 bg-white p-3 sm:flex-row">
            <input
              type="text"
              value={prosecutorNoteInput}
              onChange={(e) => setProsecutorNoteInput(e.target.value)}
              placeholder="شرح نامه و پیوست پزشکی قانونی جهت دادسرا (اختیاری)..."
              className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-purple-600 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onSendToProsecutor(item.id, prosecutorNoteInput);
                setProsecutorNoteInput('');
                notifyToast('پرونده به همراه گواهی پزشکی قانونی به دادسرا ارسال شد.');
              }}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-purple-700 px-4 text-xs font-extrabold text-white transition hover:bg-purple-800 whitespace-nowrap"
            >
              <Scale className="h-4 w-4" />
              <span>ارسال پرونده به دادسرا</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  // === بخش مشترک: مرجوع مکرر پرونده به دلیل انتخاب موضوع اشتباه ===
  const renderSubjectMismatchPanel = (item: SepehrTrackedCase) => {
    if (!permissions.canRemandSubjectMismatch || item.status === 'closed') return null;
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/55 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-extrabold text-amber-950">
              مرجوع بابت موضوع اشتباه پرونده (مثلاً ثبت سرقت خودرو به جای سرقت داخل خودرو)
            </div>
            <p className="mt-0.5 text-[11px] text-amber-900/80">
              مأمور می‌تواند پرونده را به دفعات جهت اصلاح موضوع به کارتابل شهروند برگرداند.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMismatchForm((v) => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{showMismatchForm ? 'بستن فرم' : 'مرجوع بابت موضوع اشتباه'}</span>
          </button>
        </div>

        {item.subjectMismatchReturn && (
          <div className="mt-2.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-[11px] text-rose-900">
            <strong>آخرین مرجوع موضوع اشتباه:</strong> پیشنهاد «{item.subjectMismatchReturn.suggestedCaseTitle}» — {item.subjectMismatchReturn.reason}
          </div>
        )}

        {showMismatchForm && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-amber-200 bg-white p-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                موضوع صحیح پیشنهادی به شهروند:
              </label>
              <select
                value={mismatchCaseCode}
                onChange={(e) => setMismatchCaseCode(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                {SEPEHR_CASES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.shortTitle}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                توضیح علت مرجوع:
              </label>
              <textarea
                rows={2}
                value={mismatchReason}
                onChange={(e) => setMismatchReason(e.target.value)}
                placeholder="مثلاً: با توجه به شرح شما سرقت لوازم داخل خودرو رخ داده نه سرقت کل خودرو؛ لطفاً موضوع را به CR-03 تغییر دهید."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMismatchForm(false)}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => handleSubmitRemandMismatch(item)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-extrabold text-white hover:bg-amber-700"
              >
                <Send className="h-3.5 w-3.5" />
                <span>ثبت مرجوع به شهروند</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // === بخش مشترک: ثبت دفعات و علت درخواست مراجعه حضوری یا تماس تلفنی مأمور (آماده پایگاه داده) ===
  const renderAttendanceAndCallBox = (item: SepehrTrackedCase) => {
    const attStats = getCaseAttendanceStats(item);
    const activeMode = attModeByCase[item.id] || null;
    const selectedReason =
      attReasonByCase[item.id] ||
      (activeMode === 'call'
        ? 'تماس تلفنی جهت پیگیری پرونده و هماهنگی با شاکی'
        : OFFICER_IN_PERSON_REASONS[0]);
    const detailText = attDetailByCase[item.id] || '';

    const submitEntry = () => {
      if (!onRecordAttendanceOrCall || !activeMode) return;
      onRecordAttendanceOrCall(item.id, {
        eventType:
          activeMode === 'visit' ? 'officer_in_person_request' : 'officer_phone_call',
        reasonCategory: selectedReason,
        reasonDetail: detailText.trim() || undefined,
      });
      setAttModeByCase((prev) => ({ ...prev, [item.id]: null }));
      setAttDetailByCase((prev) => ({ ...prev, [item.id]: '' }));
      notifyToast(
        activeMode === 'visit'
          ? 'درخواست مراجعه حضوری شهروند و علت آن در سامانه محاسبه و پایگاه داده ثبت شد.'
          : 'تماس تلفنی ثبت شد؛ در صورت نبود دعوت حضوری، نظرسنجی مراجعه حضوری بالای پرونده شهروند فعال می‌گردد.'
      );
    };

    return (
      <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                ثبت تعداد و علت درخواست مراجعه حضوری یا تماس تلفنی
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-600">
                اگر تنها تماس تلفنی ثبت شود و دعوت حضوری ثبت نشود، بالای پرونده شهروند نظرسنجی مراجعه حضوری نمایش داده می‌شود.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPortalView('attendance');
              void refreshServerAttendance();
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-50"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>آمار کل کلانتری</span>
          </button>
        </div>

        {/* Counters Row */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-indigo-200/80 bg-white px-3 py-2">
            <div className="text-[10px] font-semibold text-slate-500">درخواست حضوری مأمور</div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-indigo-800">
              {toPersianDigits(attStats.officerInPersonCount)} بار
            </div>
          </div>
          <div className="rounded-xl border border-sky-200/80 bg-white px-3 py-2">
            <div className="text-[10px] font-semibold text-slate-500">تماس تلفنی ثبت‌شده</div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-sky-800">
              {toPersianDigits(attStats.phoneOnlyCallCount)} بار
            </div>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-white px-3 py-2">
            <div className="text-[10px] font-semibold text-slate-500">مراجعه اعلامی شهروند</div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-amber-800">
              {toPersianDigits(attStats.citizenReportedVisitCount)} بار
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2">
            <div className="text-[10px] font-semibold text-slate-500">جمع کل مراجعات</div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-emerald-800">
              {toPersianDigits(attStats.totalVisitsCount)} بار
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {onRecordAttendanceOrCall && item.status !== 'closed' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setAttModeByCase((prev) => ({
                  ...prev,
                  [item.id]: prev[item.id] === 'visit' ? null : 'visit',
                }));
                setAttReasonByCase((prev) => ({
                  ...prev,
                  [item.id]: OFFICER_IN_PERSON_REASONS[0],
                }));
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                activeMode === 'visit'
                  ? 'border-indigo-700 bg-indigo-700 text-white'
                  : 'border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-100/70'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>ثبت درخواست مراجعه حضوری و علت</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAttModeByCase((prev) => ({
                  ...prev,
                  [item.id]: prev[item.id] === 'call' ? null : 'call',
                }));
                setAttReasonByCase((prev) => ({
                  ...prev,
                  [item.id]: 'تماس تلفنی جهت پیگیری پرونده و هماهنگی با شاکی',
                }));
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                activeMode === 'call'
                  ? 'border-sky-700 bg-sky-700 text-white'
                  : 'border-sky-300 bg-white text-sky-900 hover:bg-sky-100/70'
              }`}
            >
              <PhoneCall className="h-4 w-4" />
              <span>ثبت تماس تلفنی (بدون دعوت حضوری)</span>
            </button>
          </div>
        )}

        {/* Active Recording Form */}
        {activeMode && (
          <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-white p-3">
            <div className="text-xs font-extrabold text-slate-900">
              {activeMode === 'visit'
                ? 'انتخاب علت دعوت به مراجعه حضوری در کلانتری:'
                : 'ثبت موضوع تماس تلفنی با شهروند (فعال‌ساز نظرسنجی مراجعه حضوری):'}
            </div>

            {activeMode === 'visit' ? (
              <select
                value={selectedReason}
                onChange={(e) =>
                  setAttReasonByCase((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {OFFICER_IN_PERSON_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={selectedReason}
                onChange={(e) =>
                  setAttReasonByCase((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                placeholder="موضوع تماس تلفنی با شاکی..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            )}

            <input
              type="text"
              value={detailText}
              onChange={(e) =>
                setAttDetailByCase((prev) => ({ ...prev, [item.id]: e.target.value }))
              }
              placeholder={
                activeMode === 'visit'
                  ? 'توضیح تکمیلی، ساعت مراجعه یا واحد مراجعه (اختیاری)...'
                  : 'خلاصه مکالمه تلفنی (اختیاری)...'
              }
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAttModeByCase((prev) => ({ ...prev, [item.id]: null }))}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={submitEntry}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white ${
                  activeMode === 'visit'
                    ? 'bg-indigo-600 hover:bg-indigo-700'
                    : 'bg-sky-600 hover:bg-sky-700'
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {activeMode === 'visit' ? 'ثبت درخواست حضوری' : 'ثبت تماس تلفنی'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* History List */}
        {attStats.records.length > 0 && (
          <div className="space-y-1.5 border-t border-indigo-200/70 pt-2.5">
            <div className="text-[11px] font-bold text-slate-600">
              سوابق تماس و مراجعات ثبت‌شده روی این پرونده:
            </div>
            {attStats.records.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`font-extrabold ${
                      rec.eventType === 'officer_in_person_request'
                        ? 'text-indigo-800'
                        : rec.eventType === 'citizen_reported_visit'
                        ? 'text-amber-800'
                        : rec.eventType === 'officer_phone_call'
                        ? 'text-sky-800'
                        : 'text-emerald-800'
                    }`}
                  >
                    {rec.eventType === 'officer_in_person_request'
                      ? 'دعوت حضوری مأمور'
                      : rec.eventType === 'officer_phone_call'
                      ? 'تماس تلفنی مأمور (بدون دعوت حضوری)'
                      : rec.eventType === 'citizen_reported_visit'
                      ? 'اعلام مراجعه حضوری در نظرسنجی شهروند'
                      : 'تایید پیگیری غیرحضوری توسط شهروند'}
                  </span>
                  <span className="tabular-nums text-[10px] text-slate-500">
                    {rec.date} · {rec.time} · {rec.recordedByName}
                  </span>
                </div>
                <div className="mt-1 text-slate-700">
                  <strong>علت:</strong> {rec.reasonCategory}
                  {rec.reasonDetail ? ` — ${rec.reasonDetail}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderDepartmentSelectionGrid = () => (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {STATION_DEPARTMENTS.map((dept) => {
        const isChosen = selectedDeptId === dept.id;
        return (
          <button
            key={dept.id}
            type="button"
            onClick={() => setSelectedDeptId(dept.id)}
            className={`flex items-start gap-2.5 rounded-2xl border p-3 text-right transition md:p-2.5 ${
              isChosen
                ? 'border-[#1D5BF0] bg-blue-50/75 ring-1 ring-[#1D5BF0]'
                : 'border-slate-200 bg-white hover:border-blue-300'
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl md:h-8 md:w-8 ${
                isChosen
                  ? 'bg-[#1D5BF0] text-white'
                  : dept.badgeCls.split(' border-')[0]
              }`}
            >
              {getDepartmentIcon(dept.id, 'h-5 w-5 md:h-4 md:w-4')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-xs font-extrabold text-slate-900">
                  {dept.headTitle}
                </span>
                {isChosen && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D5BF0]" />
                )}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-600">{dept.title}</div>
              <div className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-500">
                {dept.shortDesc}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderReferralInspector = (item: SepehrTrackedCase) => {
    const helper = analyzeCaseForReferral(item);
    const isAlreadyReferred =
      item.preliminaryStatus === 'approved' && !item.returnedToReferral;
    const referredDept = getDepartmentDef(item.assignedDepartmentId);
    const chosenDept = getDepartmentDef(selectedDeptId || undefined);

    return (
      <div className="space-y-4">
        {/* Top Case Summary Card (Structured Summary for Accurate Routing) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 md:h-9 md:w-9 md:rounded-xl">
                <ArrowLeftRight className="h-5 w-5 md:h-4.5 md:w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 md:text-[15px]">
                  {item.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="tabular-nums inline-flex items-center gap-1 font-bold text-slate-800">
                    <span>کلاسه:</span>
                    <span dir="ltr" className="font-mono text-blue-900">
                      {item.trackingCode}
                    </span>
                  </span>
                  <span>·</span>
                  <span>{item.station}</span>
                  <span>·</span>
                  <span className="tabular-nums">{item.createdAt}</span>
                  {item.caseTypeCode && (
                    <>
                      <span>·</span>
                      <span className="tabular-nums font-semibold text-blue-700">
                        کد موضوع {item.caseTypeCode}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Scope notice */}
          <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <p className="leading-relaxed">
              <strong className="font-bold text-slate-800">محدوده دید افسر ارجاع: </strong>
              جهت تشخیص دقیق دایره مسئول، خلاصه اظهارات، مشخصات کلیدی و مندرجات متنی ثبت‌شده در سپهر در اختیار شما قرار دارد؛ فایل‌ها و پیوست‌های مدرکی خام پس از ارجاع صرفاً در کارتابل{' '}
              <strong className="font-bold text-slate-800">رئیس یا معاون دایره ذی‌ربط</strong> قابل بررسی است.
            </p>
          </div>

          {/* Notice if returned from a department back to referral officer */}
          {item.returnedToReferral && item.returnFromDeptReason && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs text-rose-950">
              <div className="font-extrabold">شرح عودت از دایره جهت اصلاح مسیر ارجاع:</div>
              <p className="mt-1 leading-relaxed">{item.returnFromDeptReason}</p>
            </div>
          )}

          {/* Concise non-confidential Sepehr overview */}
          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs">
              <div className="text-[11px] text-slate-500">متقاضی / شاکی در سپهر</div>
              <div className="mt-1 flex items-center gap-2">
                {item.beneficiary?.facePhotoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFacePhoto({
                        dataUrl: item.beneficiary!.facePhotoDataUrl!,
                        fullName: item.beneficiary!.fullName,
                        nationalId: item.beneficiary!.nationalId,
                      })
                    }
                    title="مشاهده تصویر چهره احرازشده"
                    className="shrink-0 overflow-hidden rounded-lg border border-amber-300 bg-white transition hover:ring-2 hover:ring-blue-400"
                  >
                    <img
                      src={item.beneficiary.facePhotoDataUrl}
                      alt={`چهره ${item.beneficiary.fullName}`}
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 object-cover"
                    />
                  </button>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-slate-800">
                    {item.beneficiary && !item.beneficiary.isSelf
                      ? `${item.beneficiary.fullName} (ثبت توسط ${item.submitter?.fullName || 'نماینده'})`
                      : item.submitter?.fullName || item.beneficiary?.fullName || 'شهروند احرازشده'}
                  </div>
                  {item.beneficiary?.facePhotoDataUrl && (
                    <div className="text-[10px] font-semibold text-emerald-700">
                      احراز هویت و تصویر چهره ثبت‌شده
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                helper.urgencyLabel === 'فوری'
                  ? 'border-rose-200 bg-rose-50/75'
                  : 'border-emerald-200 bg-emerald-50/75'
              }`}
            >
              <div className="text-[11px] text-slate-500">سطح اولویت و فوریت</div>
              <div
                className={`mt-0.5 font-extrabold ${
                  helper.urgencyLabel === 'فوری' ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {helper.urgencyLabel}
              </div>
            </div>
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                isAlreadyReferred && referredDept
                  ? 'border-emerald-200 bg-emerald-50/85'
                  : item.preliminaryStatus === 'returned_to_citizen' || item.returnedToReferral
                  ? 'border-rose-200 bg-rose-50/85'
                  : 'border-amber-200 bg-amber-50/90'
              }`}
            >
              <div className="text-[11px] text-slate-600">وضعیت توزیع و ارجاع</div>
              <div
                className={`mt-0.5 font-extrabold ${
                  isAlreadyReferred && referredDept
                    ? 'text-emerald-800'
                    : item.preliminaryStatus === 'returned_to_citizen' || item.returnedToReferral
                    ? 'text-rose-800'
                    : 'text-amber-800'
                }`}
              >
                {isAlreadyReferred && referredDept
                  ? `توزیع‌شده به ${referredDept.headTitle}`
                  : item.preliminaryStatus === 'returned_to_citizen'
                  ? 'مرجوع‌شده به شاکی'
                  : item.returnedToReferral
                  ? 'عودت برای توزیع مجدد'
                  : 'در انتظار توزیع و انتخاب دایره'}
              </div>
            </div>
          </div>

          {/* Expanded Case Details Summary for Referral Decision */}
          {(() => {
            const visibleSections = (item.filledDetails || [])
              .map((sec) => ({
                ...sec,
                items: sec.items.filter(
                  (row) =>
                    row.value &&
                    !row.value.startsWith('data:image') &&
                    !/فایل پیوست|بارگذاری فایل|تصویر پیوست/i.test(row.label)
                ),
              }))
              .filter((sec) => sec.items.length > 0);
            const latestCitizenReply = [...(item.timeline || [])]
              .reverse()
              .find((ev) => ev.citizenReply)?.citizenReply;
            const hasAnyDetail =
              Boolean(item.note) ||
              Boolean(item.relatedCaseTitles?.length) ||
              Boolean(item.vehicleSmartInfo) ||
              Boolean(item.certificates?.length) ||
              visibleSections.length > 0 ||
              Boolean(item.returnedQuestion) ||
              Boolean(latestCitizenReply);

            if (!hasAnyDetail) return null;

            return (
              <div className="mt-3.5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                    <ClipboardList className="h-4 w-4 text-[#1D5BF0]" />
                    <span>خلاصه اظهارات و مندرجات پرونده جهت تشخیص ارجاع</span>
                  </div>
                  {item.beneficiary?.nationalId && (
                    <span className="tabular-nums text-[11px] font-semibold text-slate-500">
                      کد ملی: {toPersianDigits(item.beneficiary.nationalId)}
                    </span>
                  )}
                </div>

                {item.note && (
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 leading-relaxed text-slate-800">
                    <span className="font-extrabold text-slate-900">شرح اظهارات ثبت‌شده: </span>
                    {item.note}
                  </div>
                )}

                {item.relatedCaseTitles && item.relatedCaseTitles.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-600">موضوعات هم‌زمان:</span>
                    {item.relatedCaseTitles.map((t, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-blue-200 bg-blue-50/70 px-2 py-0.5 text-[11px] font-bold text-blue-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {item.vehicleSmartInfo && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5">
                    <div className="flex items-center gap-1.5 font-extrabold text-sky-900">
                      <CarFront className="h-3.5 w-3.5" />
                      <span>اطلاعات وسیله نقلیه مرتبط</span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                      <div>
                        <span className="text-slate-500">پلاک: </span>
                        <strong className="tabular-nums text-slate-900">
                          {item.vehicleSmartInfo.plateText}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">خودرو: </span>
                        <strong className="text-slate-900">
                          {item.vehicleSmartInfo.brandModel} ({item.vehicleSmartInfo.color})
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">وضعیت بیمه: </span>
                        <strong className="text-slate-900">
                          {item.vehicleSmartInfo.insurance.hasInsurance
                            ? item.vehicleSmartInfo.insurance.companyName || 'دارای بیمه‌نامه معتبر'
                            : item.vehicleSmartInfo.insurance.previousExpiryDate
                            ? `منقضی (تاریخ قبلی: ${toPersianDigits(
                                item.vehicleSmartInfo.insurance.previousExpiryDate
                              )})`
                            : 'فاقد بیمه‌نامه معتبر'}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {visibleSections.length > 0 && (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {visibleSections.map((sec, sIdx) => (
                      <div
                        key={sIdx}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        <div className="border-b border-slate-100 bg-slate-100/70 px-3 py-1.5 text-[11px] font-extrabold text-slate-800">
                          {sec.section}
                        </div>
                        <div className="divide-y divide-slate-100">
                          {sec.items.map((row, rIdx) => (
                            <div
                              key={rIdx}
                              className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-1.5 text-[11px]"
                            >
                              <span className="font-semibold text-slate-500">{row.label}:</span>
                              <span className="tabular-nums font-bold text-slate-900 text-left">
                                {row.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {item.certificates && item.certificates.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-600">
                      گواهی / معرفی‌نامه درخواستی:
                    </span>
                    {item.certificates.map((cert) => (
                      <span
                        key={cert.id}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700"
                      >
                        {cert.title}
                      </span>
                    ))}
                  </div>
                )}

                {(item.returnedQuestion || latestCitizenReply) && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-950">
                    {item.returnedQuestion && (
                      <div>
                        <strong>نقص / پرسش قبلی: </strong>
                        {item.returnedQuestion}
                      </div>
                    )}
                    {latestCitizenReply && (
                      <div className="mt-1">
                        <strong>پاسخ تکمیلی شاکی: </strong>
                        {latestCitizenReply}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {renderVideoVerificationBlock(item)}
        </div>

        {/* Citizen's Prior Complaints & Cases from Sakha (Confidential — Excluded from Official Letters) */}
        <SakhaPriorComplaintsBox
          currentCase={item}
          allCases={cases}
          viewerRoleLabel={roleBadgeTitle}
        />

        {renderClassificationCard(item)}
        {render110ForensicProsecutorBox(item)}

        {/* Helper Summary Card (Purely Advisory, Zero AI branding, No Auto-Pick) */}
        <div className="rounded-2xl border border-blue-200 bg-gradient-to-l from-blue-50/90 via-indigo-50/35 to-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D5BF0] text-white">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                  جمع‌بندی هوشمند خلاصه پرونده
                </h3>
                <div className="text-[11px] text-slate-500">
                  بازخوانی کمکی مندرجات سپهر جهت تسهیل تصمیم‌گیری افسر ارجاع
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                dispatchAskAssistant(
                  `در پرونده ${item.trackingCode} با موضوع «${item.title}» در ${item.station}، چه نکاتی در تشخیص صلاحیت یکی از دوایر شش‌گانه کلانتری حائز اهمیت است؟`
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 text-xs font-bold text-blue-700 transition hover:bg-blue-50 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>مشاوره با دستیار هوشمند</span>
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-800">{helper.conciseSummary}</p>

          <ul className="mt-3 space-y-1.5 border-t border-blue-100 pt-3">
            {helper.routingClues.map((clue, idx) => (
              <li key={idx} className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                <span>{clue}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3.5 rounded-xl border border-blue-200/80 bg-white px-3.5 py-2.5 text-xs">
            <div className="text-slate-700">
              <span className="text-slate-500">برآورد کمکی سامانه جهت استحضار: </span>
              <strong className="font-extrabold text-slate-900">
                {helper.recommendedHeadTitle} ({helper.recommendedDepartmentTitle})
              </strong>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{helper.reason}</p>
            <p className="mt-1 text-[10px] font-semibold text-slate-400">
              انتخاب و تایید دایره مقصد منحصراً بر عهده و تشخیص افسر محترم ارجاع است.
            </p>
          </div>
        </div>

        {/* Referral Decision Area: Modern uses Bottom-Sheet Popups; Classic uses Direct Inline Grid */}
        {isSimple ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">
                ارجاع پرونده به رؤسای دوایر و معاونت‌های شش‌گانه کلانتری
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {isAlreadyReferred && referredDept
                  ? `این پرونده هم‌اکنون به ${referredDept.headTitle} ارجاع شده است.`
                  : 'جهت تعیین دایره مسئول و ثبت اولیه، گزینه زیر را انتخاب نمایید.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setModernPopup('referral_picker')}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#174CD0]"
              >
                <Building2 className="h-4 w-4" />
                <span>
                  {isAlreadyReferred
                    ? 'تغییر یا ارجاع مجدد به دایره ذی‌ربط'
                    : 'انتخاب دایره مقصد و ثبت ارجاع'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSubmitAssignInvestigator}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 text-xs font-extrabold text-indigo-900 transition hover:bg-indigo-100"
              >
                <UserCheck className="h-4 w-4" />
                <span>ارجاع مستقیم به افسر تحقیق کلانتری</span>
              </button>

              <button
                type="button"
                onClick={() => setModernPopup('referral_return_citizen')}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
              >
                <RotateCcw className="h-4 w-4" />
                <span>اعلام نقص و برگشت به شاکی</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                  تعیین دایره ذی‌ربط، افسر تحقیق و ثبت اولیه ارجاع
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  پرونده را به رؤسای دوایر شش‌گانه یا مستقیماً به افسر تحقیق کلانتری ارجاع نمایید.
                </p>
              </div>
              {isAlreadyReferred && referredDept && (
                <span className="text-xs font-extrabold text-emerald-700">
                  ✓ ارجاع‌شده به {item.assignedOfficerRole === 'investigation_officer' ? 'افسر تحقیق کلانتری' : referredDept.headTitle}
                </span>
              )}
            </div>

            {renderDepartmentSelectionGrid()}

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  دستور و یادداشت ارجاع (اختیاری)
                </label>
                <input
                  type="text"
                  value={referralNoteInput}
                  onChange={(e) => setReferralNoteInput(e.target.value)}
                  placeholder="مثلاً: با سلام؛ حسب موضوع مطروحه، جهت بررسی تخصصی و اقدام مقتضی ارجاع می‌گردد."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSubmitReferral}
                  disabled={!selectedDeptId}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#174CD0] disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap sm:flex-initial"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {!chosenDept
                      ? 'ابتدا یکی از دوایر شش‌گانه را انتخاب کنید'
                      : isAlreadyReferred
                      ? `ارجاع مجدد به ${chosenDept.headTitle}`
                      : `ثبت اولیه و ابلاغ ارجاع به ${chosenDept.headTitle}`}
                  </span>
                </button>

                {permissions.canAssignInvestigator && (
                  <button
                    type="button"
                    onClick={handleSubmitAssignInvestigator}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 text-xs font-extrabold text-indigo-900 transition hover:bg-indigo-100 whitespace-nowrap"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>ارجاع به افسر تحقیق</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowReturnCitizenBox((v) => !v)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>اعلام نقص و برگشت به شاکی</span>
                </button>
              </div>

              {showReturnCitizenBox && (
                <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                  <label className="block text-xs font-bold text-amber-950">
                    شرح نقص اطلاعات یا پرسش ارسالی به شاکی:
                  </label>
                  <textarea
                    rows={2}
                    value={returnCitizenText}
                    onChange={(e) => setReturnCitizenText(e.target.value)}
                    placeholder="مثلاً: لطفاً محدوده دقیق وقوع و نشانی کلانتری مربوطه را تکمیل و اصلاح فرمایید..."
                    className="w-full rounded-xl border border-amber-300 bg-white p-2.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReturnCitizenBox(false)}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitReferralReturnCitizen}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>ارسال به شاکی</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {renderAttendanceAndCallBox(item)}
        {renderSubjectMismatchPanel(item)}
      </div>
    );
  };

  const renderDepartmentInspector = (item: SepehrTrackedCase) => {
    const activeDept = getDepartmentDef(permissions.departmentId);
    const certs = item.certificates || [];
    const hasPendingCerts = certs.some((c) => !c.issued);

    const openAction = (
      key: 'note' | 'return_referral' | 'return_citizen' | 'workflow' | 'close'
    ) => {
      if (isSimple) {
        const popupMap: Record<typeof key, ModernPopupKey> = {
          note: 'dept_note',
          return_referral: 'dept_return_referral',
          return_citizen: 'dept_return_citizen',
          workflow: 'dept_workflow',
          close: 'dept_close',
        };
        setModernPopup(popupMap[key]);
      } else {
        setDeptActionPanel((curr) => (curr === key ? null : key));
      }
    };

    return (
      <div className="space-y-4">
        {/* Top Header Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl md:h-9 md:w-9 md:rounded-xl ${
                  activeDept?.badgeCls.split(' border-')[0] || 'bg-sky-50 text-sky-700'
                }`}
              >
                {getDepartmentIcon(activeDept?.id, 'h-5 w-5 md:h-4.5 md:w-4.5')}
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                  {item.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="tabular-nums inline-flex items-center gap-1 font-bold text-slate-800">
                    <span>کلاسه:</span>
                    <span dir="ltr" className="font-mono text-blue-900">
                      {item.trackingCode}
                    </span>
                  </span>
                  <span>·</span>
                  <span>{item.station}</span>
                  <span>·</span>
                  <span className="tabular-nums">{item.createdAt}</span>
                  {item.caseTypeCode && (
                    <>
                      <span>·</span>
                      <span className="tabular-nums font-semibold text-blue-700">
                        کد {item.caseTypeCode}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPrintCase(item)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition hover:border-blue-300 whitespace-nowrap"
              >
                <Printer className="h-4 w-4" />
                <span>چاپ پرونده</span>
              </button>
            </div>
          </div>

          {/* Referral Metadata Banner */}
          {(item.referralNote || item.referredByName) && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-blue-900">
                <span>ارجاع‌دهنده: {item.referredByName || 'افسر ارجاع کلانتری'}</span>
                {item.referredAt && <span className="tabular-nums">{item.referredAt}</span>}
              </div>
              {item.referralNote && <p className="mt-1 text-slate-700">{item.referralNote}</p>}
            </div>
          )}

          {item.note && (
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              <strong className="font-extrabold text-slate-900">شرح ثبت‌شده پرونده: </strong>
              {item.note}
            </div>
          )}
        </div>

        {/* Full Sepehr Details: Applicant + Filled Sections + Vehicle */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4.5 w-4.5 text-[#1D5BF0]" />
              <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                مشروح اطلاعات و جزئیات ثبت‌شده از سامانه سپهر
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                dispatchAskAssistant(
                  `برای پرونده ${item.trackingCode} (${item.title}) در ${activeDept?.title || 'دایره کلانتری'} چه اولویت‌ها و اقداماتی باید در دستور کار قرار گیرد؟`
                )
              }
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-blue-50 px-2.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>مشاوره دستیار هوشمند</span>
            </button>
          </div>

          {/* Submitter & Beneficiary Info */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
              <div className="text-[11px] text-slate-500">نام و نام خانوادگی شاکی</div>
              <div className="mt-0.5 font-extrabold text-slate-900">
                {item.beneficiary?.fullName || item.submitter?.fullName || '—'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
              <div className="text-[11px] text-slate-500">کد ملی</div>
              <div className="tabular-nums mt-0.5 font-bold text-slate-800">
                {item.beneficiary?.nationalId
                  ? toPersianDigits(item.beneficiary.nationalId)
                  : '—'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
              <div className="text-[11px] text-slate-500">شماره تماس</div>
              <div className="tabular-nums mt-0.5 font-bold text-slate-800">
                {item.beneficiary && !item.beneficiary.isSelf && item.beneficiary.contactPhone
                  ? toPersianDigits(item.beneficiary.contactPhone)
                  : item.submitter?.mobile
                  ? toPersianDigits(item.submitter.mobile)
                  : '—'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
              <div className="text-[11px] text-slate-500">وضعیت احراز هویت</div>
              <div className="mt-0.5 font-bold text-emerald-700">
                {item.beneficiary?.facePhotoDataUrl
                  ? 'احراز ثبت احوال + تصویر چهره'
                  : item.beneficiary?.verified !== false
                  ? 'احرازشده در پلیس من'
                  : 'نیازمند بررسی'}
              </div>
            </div>
          </div>

          {item.beneficiary && (!item.beneficiary.isSelf || Boolean(item.beneficiary.facePhotoDataUrl)) && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/75 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                {item.beneficiary.facePhotoDataUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFacePhoto({
                        dataUrl: item.beneficiary!.facePhotoDataUrl!,
                        fullName: item.beneficiary!.fullName,
                        nationalId: item.beneficiary!.nationalId,
                      })
                    }
                    className="group relative shrink-0 overflow-hidden rounded-xl border border-amber-300 bg-white shadow-xs transition hover:ring-2 hover:ring-blue-500"
                    title="بزرگ‌نمایی تصویر چهره"
                  >
                    <img
                      src={item.beneficiary.facePhotoDataUrl}
                      alt={`تصویر چهره ${item.beneficiary.fullName}`}
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 object-cover"
                    />
                  </button>
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-white text-amber-700">
                    <UserCheck className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 space-y-1">
                  <div className="font-extrabold text-amber-950">
                    {!item.beneficiary.isSelf
                      ? 'پرونده ثبت‌شده به جای فرد دیگر · احراز هویت با تصویر چهره'
                      : 'احراز هویت تصویری متقاضی با دوربین زنده'}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-amber-900">
                    <span>
                      صاحب پرونده: <strong>{item.beneficiary.fullName}</strong>
                    </span>
                    {item.beneficiary.birthDate && (
                      <span className="tabular-nums">
                        تولد: <strong>{toPersianDigits(item.beneficiary.birthDate)}</strong>
                      </span>
                    )}
                    {!item.beneficiary.isSelf && item.submitter?.fullName && (
                      <span>
                        ثبت‌کننده در سپهر: <strong>{item.submitter.fullName}</strong>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {item.beneficiary.facePhotoDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewFacePhoto({
                      dataUrl: item.beneficiary!.facePhotoDataUrl!,
                      fullName: item.beneficiary!.fullName,
                      nationalId: item.beneficiary!.nationalId,
                    })
                  }
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100 whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>مشاهده بزرگ‌تر تصویر چهره</span>
                </button>
              )}
            </div>
          )}

          {/* Filled Sections */}
          {item.filledDetails && item.filledDetails.length > 0 ? (
            <div className="space-y-3">
              {item.filledDetails.map((sec, sIdx) => (
                <div
                  key={sIdx}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40"
                >
                  <div className="border-b border-slate-200 bg-slate-100/80 px-3.5 py-2 text-xs font-extrabold text-slate-800">
                    {sec.section}
                  </div>
                  <div className="divide-y divide-slate-100 bg-white">
                    {sec.items.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="grid grid-cols-1 gap-1 px-3.5 py-2 text-xs sm:grid-cols-12"
                      >
                        <span className="font-semibold text-slate-500 sm:col-span-4">
                          {row.label}
                        </span>
                        <span className="tabular-nums font-bold text-slate-900 sm:col-span-8">
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
              تمامی موارد ثبت‌شده این پرونده در شرح بالا درج گردیده است.
            </p>
          )}

          {/* Vehicle Smart Info if present */}
          {item.vehicleSmartInfo && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-sky-900">
                <CarFront className="h-4 w-4" />
                <span>مشخصات خودرو و استعلام بیمه</span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">پلاک: </span>
                  <strong className="tabular-nums text-slate-900">
                    {item.vehicleSmartInfo.plateText}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">خودرو: </span>
                  <strong className="text-slate-900">
                    {item.vehicleSmartInfo.brandModel} ({item.vehicleSmartInfo.color})
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">بیمه: </span>
                  <strong className="text-slate-900">
                    {item.vehicleSmartInfo.insurance.companyName || 'ثبت‌شده'}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* Certificates */}
          {certs.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-extrabold text-slate-800">
                گواهی‌ها و معرفی‌نامه‌های پرونده
              </div>
              {certs.map((cert) => (
                <div
                  key={cert.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-slate-900">{cert.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {cert.issued
                        ? `صادرشده (${cert.certificateCode || 'تاییدشده'})`
                        : 'در انتظار صدور توسط دایره ذی‌ربط'}
                    </div>
                  </div>
                  {cert.issued ? (
                    <button
                      type="button"
                      onClick={() => setPrintCert({ trackedCase: item, certificate: cert })}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-xs font-bold text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>چاپ گواهی</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-700">
                      در انتظار تایید و صدور
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {renderVideoVerificationBlock(item)}
        </div>

        {/* Citizen's Prior Complaints & Cases from Sakha (Officer View — Excluded from Official Letters) */}
        <SakhaPriorComplaintsBox
          currentCase={item}
          allCases={cases}
          viewerRoleLabel={activeDept?.headTitle || roleBadgeTitle}
        />

        {renderClassificationCard(item)}
        {render110ForensicProsecutorBox(item)}
        {renderSubjectMismatchPanel(item)}

        {/* Contextual Police Inquiries Linked to Active Department & Case */}
        {(() => {
          const deptIdForInq = activeDept?.id || 'investigation';
          const deptTools = POLICE_INQUIRY_TOOLS.filter((t) => t.departmentId === deptIdForInq);
          const selectedToolId = caseInquiryToolByCase[item.id] || deptTools[0]?.id || POLICE_INQUIRY_TOOLS[0].id;
          const activeTool =
            deptTools.find((t) => t.id === selectedToolId) || deptTools[0] || POLICE_INQUIRY_TOOLS[0];
          const autoFilled = activeTool.autoFillFromCase?.(item) || '';
          const currentQueryValue =
            caseInquiryInputByCase[item.id] !== undefined
              ? caseInquiryInputByCase[item.id]
              : autoFilled || activeTool.sampleInputs[0]?.value || '';
          const lastInqRes = caseInquiryResultByCase[item.id];

          return (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Database className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      استعلامات پلیسی مرتبط با {activeDept?.title || 'دایره'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      اجرای استعلام تخصصی متناسب با رده خدمتی و درج مستقیم نتیجه در سوابق پرونده
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenInquiries(deptIdForInq)}
                  className="text-[11px] font-bold text-blue-700 hover:underline whitespace-nowrap"
                >
                  باز کردن میز کامل استعلامات ←
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {deptTools.map((tool) => {
                  const chosen = tool.id === activeTool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        setCaseInquiryToolByCase((prev) => ({ ...prev, [item.id]: tool.id }));
                        const nextVal = tool.autoFillFromCase?.(item) || tool.sampleInputs[0]?.value || '';
                        setCaseInquiryInputByCase((prev) => ({ ...prev, [item.id]: nextVal }));
                      }}
                      className={`min-h-[34px] rounded-xl border px-3 text-[11px] font-bold transition whitespace-nowrap ${
                        chosen
                          ? 'border-[#1D5BF0] bg-[#1D5BF0] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                      }`}
                    >
                      {tool.title}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={currentQueryValue}
                  onChange={(e) =>
                    setCaseInquiryInputByCase((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder={activeTool.inputPlaceholder}
                  className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const queryVal =
                      currentQueryValue.trim() || activeTool.sampleInputs[0]?.value || 'نمونه استعلام';
                    setCaseInquiryInputByCase((prev) => ({ ...prev, [item.id]: queryVal }));
                    const res = runPoliceInquiry(activeTool.id, queryVal, item);
                    setCaseInquiryResultByCase((prev) => ({ ...prev, [item.id]: res }));
                  }}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-extrabold text-white transition hover:bg-slate-800 whitespace-nowrap"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>اجرای استعلام ({activeTool.systemName.split(' ')[1] || 'سامانه'})</span>
                </button>
              </div>

              {lastInqRes && (
                <div
                  className={`space-y-2 rounded-xl border p-3 text-xs ${
                    lastInqRes.status === 'alert'
                      ? 'border-rose-200 bg-rose-50/60'
                      : lastInqRes.status === 'clear'
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-blue-200 bg-blue-50/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900">
                      {lastInqRes.title} — {lastInqRes.statusLabel}
                    </span>
                    <span className="tabular-nums text-[10px] text-slate-500">
                      {lastInqRes.queriedAt}
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-700">{lastInqRes.summary}</p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {lastInqRes.rows.map((r, rIdx) => (
                      <div key={rIdx} className="rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px]">
                        <span className="text-slate-500">{r.label}: </span>
                        <strong className="tabular-nums text-slate-900">{r.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onAddOfficerNote(item.id, {
                          kind: 'note',
                          text: `نتیجه ${lastInqRes.title} (${lastInqRes.queryValue}): ${lastInqRes.statusLabel} — ${lastInqRes.summary}`,
                        });
                        notifyToast('نتیجه استعلام پلیسی در سوابق اقدامات پرونده ثبت شد.');
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-[11px] font-bold text-blue-700 transition hover:bg-blue-50"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      <span>ثبت نتیجه استعلام در سوابق پرونده</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Department Actions Card */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
              اقدامات و دستورات {activeDept?.headTitle || 'دایره'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {item.judicialConfirmed && (
                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-800">
                  ✓ مرجوعه قضایی تایید شده (عودت و اقدام)
                </span>
              )}
              {item.status === 'closed' && (
                <span className="text-xs font-extrabold text-emerald-700">
                  ✓ این پرونده مختومه گردیده است
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {hasPendingCerts || certs.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  onIssueCertificates(item.id);
                  notifyToast('گواهی / معرفی‌نامه رسمی پرونده صادر و در کارتابل شاکی فعال شد.');
                }}
                disabled={item.status === 'closed'}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-extrabold text-white transition hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap"
              >
                <FileCheck2 className="h-4 w-4" />
                <span>صدور گواهی رسمی</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAction('note')}
                disabled={item.status === 'closed'}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] px-3 text-xs font-extrabold text-white transition hover:bg-[#174CD0] disabled:opacity-50 whitespace-nowrap"
              >
                <FileText className="h-4 w-4" />
                <span>ثبت نظریه و گزارش دایره</span>
              </button>
            )}

            {(hasPendingCerts || certs.length === 0) && (
              <button
                type="button"
                onClick={() => openAction('note')}
                disabled={item.status === 'closed'}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-extrabold text-sky-800 transition hover:bg-sky-100 disabled:opacity-50 whitespace-nowrap"
              >
                <FileText className="h-4 w-4" />
                <span>ثبت نظریه و گزارش دایره</span>
              </button>
            )}

            {onAdvanceWorkflowStage && (
              <button
                type="button"
                onClick={() => openAction('workflow')}
                disabled={item.status === 'closed'}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 text-xs font-extrabold text-purple-900 transition hover:bg-purple-100 disabled:opacity-50 whitespace-nowrap"
              >
                <Gavel className="h-4 w-4" />
                <span>تحقیقات / دستور قضایی / عودت و اقدام</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openAction('return_referral')}
              disabled={item.status === 'closed'}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>عودت به افسر ارجاع</span>
            </button>

            <button
              type="button"
              onClick={() => openAction('return_citizen')}
              disabled={item.status === 'closed'}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-extrabold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>اعلام نقص به شاکی</span>
            </button>

            <button
              type="button"
              onClick={() => openAction('close')}
              disabled={item.status === 'closed'}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>اختتام نهایی پرونده</span>
            </button>
          </div>

          {/* Inline Action Forms (Classic Mode only; Modern Mode uses BottomSheetPopup) */}
          {!isSimple && deptActionPanel === 'note' && (
            <div className="space-y-2.5 rounded-xl border border-blue-200 bg-blue-50/50 p-3">
              <label className="block text-xs font-bold text-slate-800">
                ثبت نظریه کارشناسی و گزارش اقدام دایره:
              </label>
              <textarea
                rows={3}
                value={deptNoteInput}
                onChange={(e) => setDeptNoteInput(e.target.value)}
                placeholder="شرح اقدامات اجرایی و نظریه دایره را درج فرمایید..."
                className="w-full rounded-xl border border-blue-200 bg-white p-2.5 text-xs focus:border-[#1D5BF0] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeptActionPanel(null)}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                >
                  بستن
                </button>
                <button
                  type="button"
                  onClick={handleSubmitDeptNote}
                  className="min-h-[38px] rounded-xl bg-[#1D5BF0] px-4 text-xs font-bold text-white"
                >
                  ثبت گزارش
                </button>
              </div>
            </div>
          )}

          {!isSimple && deptActionPanel === 'return_referral' && (
            <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <label className="block text-xs font-bold text-amber-950">
                علت عودت پرونده به افسر ارجاع جهت اصلاح مسیر توزیع:
              </label>
              <textarea
                rows={2}
                value={returnReferralInput}
                onChange={(e) => setReturnReferralInput(e.target.value)}
                placeholder="مثلاً: موضوع مطروحه در صلاحیت دایره تجسس بوده و جهت ارجاع مجدد عودت داده می‌شود."
                className="w-full rounded-xl border border-amber-300 bg-white p-2.5 text-xs focus:border-amber-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeptActionPanel(null)}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSubmitReturnToReferral}
                  className="min-h-[38px] rounded-xl bg-amber-600 px-4 text-xs font-bold text-white"
                >
                  عودت به افسر ارجاع
                </button>
              </div>
            </div>
          )}

          {!isSimple && deptActionPanel === 'return_citizen' && (
            <div className="space-y-2.5 rounded-xl border border-slate-300 bg-slate-50 p-3">
              <label className="block text-xs font-bold text-slate-800">
                موارد نقص مدرک یا پرسش تکمیلی ارسالی به شاکی:
              </label>
              <textarea
                rows={2}
                value={deptReturnCitizenInput}
                onChange={(e) => setDeptReturnCitizenInput(e.target.value)}
                placeholder="متن درخواست تکمیل مدارک یا توضیح از شاکی..."
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs focus:border-blue-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeptActionPanel(null)}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSubmitDeptReturnCitizen}
                  className="min-h-[38px] rounded-xl bg-slate-800 px-4 text-xs font-bold text-white"
                >
                  ارسال به شاکی
                </button>
              </div>
            </div>
          )}

          {!isSimple && deptActionPanel === 'close' && (
            <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
              <label className="block text-xs font-bold text-emerald-950">
                خلاصه نتیجه نهایی جهت مختومه نمودن پرونده:
              </label>
              <textarea
                rows={2}
                value={closeSummaryInput}
                onChange={(e) => setCloseSummaryInput(e.target.value)}
                placeholder="مثلاً: رسیدگی در دایره تکمیل، گواهی مربوطه صادر و پرونده مختومه گردید."
                className="w-full rounded-xl border border-emerald-300 bg-white p-2.5 text-xs focus:border-emerald-600 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeptActionPanel(null)}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSubmitCloseCase}
                  className="min-h-[38px] rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white"
                >
                  تایید اختتام نهایی
                </button>
              </div>
            </div>
          )}

          {!isSimple && deptActionPanel === 'workflow' && (
            <div className="space-y-3 rounded-xl border border-purple-200 bg-purple-50/60 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-purple-950">
                  ثبت و به‌روزرسانی مراحل روند پرونده (تحقیقات، دستور قضایی، عودت و اقدام)
                </span>
                <button
                  type="button"
                  onClick={() => setDeptActionPanel(null)}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800"
                >
                  بستن
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={workflowDirectiveInput}
                  onChange={(e) => setWorkflowDirectiveInput(e.target.value)}
                  placeholder="شماره دستور یا مرجوعه قضایی (اختیاری)..."
                  className="h-10 rounded-xl border border-purple-200 bg-white px-3 text-xs focus:border-purple-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={workflowNoteInput}
                  onChange={(e) => setWorkflowNoteInput(e.target.value)}
                  placeholder="شرح اقدام یا خلاصه دستور قضایی (اختیاری)..."
                  className="h-10 rounded-xl border border-purple-200 bg-white px-3 text-xs focus:border-purple-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleSubmitWorkflowStage('investigation')}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-extrabold text-white transition hover:bg-indigo-700"
                >
                  <ClipboardList className="h-4 w-4" />
                  <span>مرحله ۴: تحقیقات اولیه</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitWorkflowStage('judicial_order')}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-3 text-xs font-extrabold text-white transition hover:bg-purple-700"
                >
                  <Briefcase className="h-4 w-4" />
                  <span>مرحله ۵: اخذ دستور قضایی</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitWorkflowStage('return_and_action')}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-extrabold text-white transition hover:bg-teal-700"
                >
                  <Gavel className="h-4 w-4" />
                  <span>مرحله ۶: تایید قضایی و عودت و اقدام</span>
                </button>
              </div>
            </div>
          )}

          {/* Notes History inside Department */}
          {item.officerNotes && item.officerNotes.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="text-[11px] font-bold text-slate-500">سوابق اقدامات و نظریات ثبت‌شده</div>
              {item.officerNotes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-800">{n.author}</span>
                    <span className="tabular-nums">
                      {n.date} · {n.time}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{n.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {renderAttendanceAndCallBox(item)}
      </div>
    );
  };

  return (
    <div dir="rtl" className="min-h-screen w-full bg-[#F5F7FA] pb-24 md:pb-10">
      {/* Top Minimal Official Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Right Side: Officer Home + Portal Identity */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPortalView('home');
                setSelectedCaseId(null);
                setPinnedNewCaseId(null);
                setModernPopup(null);
              }}
              aria-label="صفحه اول کارتابل مأمور"
              title="صفحه اول کارتابل مأمور"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                portalView === 'home'
                  ? 'border-[#1D5BF0] bg-[#1D5BF0] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              <Home className="h-4.5 w-4.5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-extrabold text-slate-900">
                  سامانه مأمور کلانتری
                </span>
                <span className="hidden text-xs text-slate-300 sm:inline">·</span>
                <span className="hidden truncate text-xs font-bold text-[#1D5BF0] sm:inline">
                  {roleBadgeTitle}
                </span>
              </div>
              <div className="truncate text-[11px] text-slate-500">
                {session.fullName} · {session.stationName}
              </div>
            </div>
          </div>

          {/* Left Side: Job Switcher + Guide + Classic/Modern + Citizen Switch */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="hidden lg:block">
              <SystemDateTimeBadge />
            </div>

            {/* Job / Role Switcher (Bottom Sheet in Modern Mode, Dropdown in Classic Mode) */}
            <div ref={roleMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  if (isSimple) {
                    setModernPopup('role_picker');
                  } else {
                    setRoleMenuOpen((v) => !v);
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 transition hover:border-blue-300 hover:bg-white whitespace-nowrap"
              >
                <UserCheck className="h-4 w-4 text-[#1D5BF0]" />
                <span className="hidden max-w-[130px] truncate sm:inline">{roleBadgeTitle}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {!isSimple && roleMenuOpen && (
                <div className="absolute left-0 top-12 z-40 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  <div className="px-2.5 py-2 text-[11px] font-extrabold text-slate-500">
                    انتخاب سمت / رده خدمتی کلانتری
                  </div>
                  <div className="max-h-80 space-y-1 overflow-y-auto">
                    {OFFICER_PRESET_PROFILES.map((preset) => {
                      const active = preset.nationalId === session.nationalId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            onSelectOfficerPreset(preset.id);
                            setRoleMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-right transition ${
                            active
                              ? 'bg-[#1D5BF0] text-white'
                              : 'text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              active ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {getDepartmentIcon(preset.departmentId, 'h-4 w-4')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold">
                              {preset.roleLabel}
                            </div>
                            <div
                              className={`truncate text-[10px] ${
                                active ? 'text-blue-100' : 'text-slate-500'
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

            {/* Guide Button */}
            <button
              type="button"
              onClick={() => {
                setModernPopup(null);
                setPortalView((v) => (v === 'guide' ? 'home' : 'guide'));
              }}
              title="راهنمای سامانه مأمور"
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition whitespace-nowrap ${
                portalView === 'guide'
                  ? 'border-[#1D5BF0] bg-[#1D5BF0] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
              }`}
            >
              <BookOpenCheck className="h-4 w-4" />
              <span className="hidden md:inline">راهنما</span>
            </button>

            {/* Classic / Modern Toggle */}
            <button
              type="button"
              onClick={() => {
                setModernPopup(null);
                onToggleUiMode();
              }}
              title="تغییر نمای کلاسیک و مدرن"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 whitespace-nowrap"
            >
              {isSimple ? (
                <>
                  <AppWindow className="h-4 w-4 text-blue-600" />
                  <span className="hidden sm:inline">کلاسیک</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-4 w-4 text-blue-600" />
                  <span className="hidden sm:inline">مدرن</span>
                </>
              )}
            </button>

            {/* Switch to Citizen Portal */}
            <button
              type="button"
              onClick={onSwitchToCitizen}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/80 px-2.5 text-xs font-extrabold text-blue-800 transition hover:bg-blue-100 whitespace-nowrap"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">نمای شهروند</span>
            </button>
          </div>
        </div>
      </header>

      {/* Feedback Toast */}
      {feedbackToast && (
        <div className="mx-auto mt-3 max-w-6xl px-3 sm:px-5">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{feedbackToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackToast(null)}
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-5">
        {/* UNIFIED TREE-BASED BACK & BREADCRUMB BAR (NEVER DUPLICATED) */}
        {portalView !== 'home' && (
          <nav
            aria-label="مسیر درختی کارتابل مأمور"
            className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 shadow-2xs"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={handleTreeBack}
                aria-label="بازگشت به مرحله قبل"
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                <span>بازگشت</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPortalView('home');
                  setSelectedCaseId(null);
                  setPinnedNewCaseId(null);
                  setInquiryResult(null);
                }}
                className="rounded-lg px-2 py-1 font-bold text-slate-500 transition hover:bg-slate-100 hover:text-blue-700"
              >
                کارتابل مأمور
              </button>

              <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />

              {portalView === 'my_cases' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCaseId(null);
                      setPinnedNewCaseId(null);
                    }}
                    className={`rounded-lg px-2 py-1 font-extrabold transition ${
                      selectedCase
                        ? 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
                        : 'bg-blue-50 text-blue-800'
                    }`}
                  >
                    پرونده‌های من
                  </button>
                  <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCaseId(null);
                      setPinnedNewCaseId(null);
                    }}
                    className={`rounded-lg px-2 py-1 font-extrabold transition ${
                      selectedCase
                        ? 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
                        : 'bg-blue-50 text-blue-800'
                    }`}
                  >
                    {inboxTab === 'new'
                      ? 'جدید'
                      : inboxTab === 'in_progress'
                      ? 'در دست اقدام'
                      : 'مختومه'}
                  </button>
                  {selectedCase && (
                    <>
                      <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
                      <span className="max-w-[220px] truncate rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                        {selectedCase.title} ({selectedCase.trackingCode})
                      </span>
                    </>
                  )}
                </>
              )}

              {portalView === 'news' && (
                <span className="rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                  بخش اخبار کلانتری
                </span>
              )}

              {portalView === 'admin' && (
                <span className="rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                  تنظیمات ادمین کل (رئیس کلانتری)
                </span>
              )}

              {portalView === 'inquiries' && (
                <>
                  <button
                    type="button"
                    onClick={() => setInquiryResult(null)}
                    className={`rounded-lg px-2 py-1 font-extrabold transition ${
                      inquiryResult
                        ? 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
                        : 'bg-blue-50 text-blue-800'
                    }`}
                  >
                    استعلامات پلیسی دوایر
                  </button>
                  <ChevronLeft className="h-3.5 w-3.5 text-slate-300" />
                  <span className="rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                    {inquiryDeptFilter === 'all'
                      ? 'همه دوایر شش‌گانه'
                      : getDepartmentDef(inquiryDeptFilter)?.title || 'دایره کلانتری'}
                  </span>
                </>
              )}

              {portalView === 'guide' && (
                <span className="rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                  راهنمای سامانه مأمور
                </span>
              )}

              {portalView === 'attendance' && (
                <span className="rounded-lg bg-blue-50 px-2 py-1 font-extrabold text-blue-800">
                  آمار و محاسبه مراجعات حضوری
                </span>
              )}
            </div>

            <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline">
              {roleBadgeTitle}
            </span>
          </nav>
        )}

        {/* VIEW 1: LANDING HOME */}
        {portalView === 'home' && (
          <div className="mx-auto max-w-lg space-y-3.5 pt-3 md:pt-5">
            {/* Role Identity Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 md:px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 md:h-9 md:w-9">
                  {getDepartmentIcon(session.departmentId, 'h-5 w-5 md:h-4 md:w-4')}
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900 md:text-[13px]">
                    {roleBadgeTitle}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {session.fullName} · {session.stationName}
                  </div>
                </div>
              </div>
              <span className="rounded-lg border border-amber-200/80 bg-amber-50/80 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">
                {permissions.scopeBadgeLabel}
              </span>
            </div>

            {/* Absence Delegation or Duty Officer Acting-All Alert Banner */}
            {((!adminSettings.chiefPresent && !adminSettings.deputyPresent) ||
              permissions.isActingForAll) && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/85 px-3.5 py-2.5 text-[11.5px] text-amber-950">
                {!adminSettings.chiefPresent && !adminSettings.deputyPresent && (
                  <div>
                    <strong>وضعیت غیاب فرماندهی فعال است: </strong>
                    در نبود رئیس کلانتری و جانشین، پرونده‌های ورودی مستقیماً به کارتابل «
                    {getRoleDisplayLabel(adminSettings.fallbackIntakeRole)}» ارسال می‌شوند.
                  </div>
                )}
                {permissions.isActingForAll && (
                  <div className="mt-0.5">
                    <strong>اختیار همه‌کاره افسر نگهبان فعال است: </strong>
                    شما در نبود سایر مأموران کلانتری به جای تمام رده‌ها دسترسی کامل ارجاع و اقدام دارید.
                  </div>
                )}
              </div>
            )}

            {/* Main Primary Card: پرونده‌های من */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs md:rounded-2xl md:p-5">
              <button
                type="button"
                onClick={() => handleOpenMyCases('new')}
                className="group flex w-full flex-col items-center text-center focus:outline-none"
              >
                <div className="relative flex h-14 w-14 items-center justify-center transition-transform duration-150 group-hover:scale-105 md:h-11 md:w-11">
                  <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-sky-100 md:h-11 md:w-11 md:rounded-xl" />
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D5BF0] to-[#2563EB] text-white shadow-sm md:h-10 md:w-10 md:rounded-xl">
                    <FolderOpen className="h-6 w-6 md:h-5 md:w-5" />
                  </div>
                </div>

                <h1 className="mt-3 text-base font-extrabold text-slate-900 md:mt-2.5 md:text-[15px]">
                  پرونده‌های من
                </h1>
                <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-slate-500">
                  {permissions.scopeSummary}
                </p>
              </button>

              {/* 3 Pastel Status Tiles: جدید | در دست اقدام | مختومه */}
              <div className="mt-4 grid grid-cols-3 gap-2 md:mt-3.5">
                <button
                  type="button"
                  onClick={() => handleOpenMyCases('new')}
                  className="flex flex-col items-center rounded-2xl border border-sky-200/80 bg-sky-50/75 px-2 py-2.5 text-center transition hover:border-sky-300 hover:bg-sky-100/70 md:rounded-xl md:py-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-700 md:h-7 md:w-7 md:rounded-lg">
                    <Briefcase className="h-4 w-4 md:h-3.5 md:w-3.5" />
                  </div>
                  <div className="tabular-nums mt-1.5 text-base font-extrabold text-sky-800 md:text-sm">
                    {toPersianDigits(bucketCounts.new)}
                  </div>
                  <div className="text-[11px] font-bold text-sky-900">جدید</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenMyCases('in_progress')}
                  className="flex flex-col items-center rounded-2xl border border-amber-200/80 bg-amber-50/75 px-2 py-2.5 text-center transition hover:border-amber-300 hover:bg-amber-100/70 md:rounded-xl md:py-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 md:h-7 md:w-7 md:rounded-lg">
                    <Eye className="h-4 w-4 md:h-3.5 md:w-3.5" />
                  </div>
                  <div className="tabular-nums mt-1.5 text-base font-extrabold text-amber-800 md:text-sm">
                    {toPersianDigits(bucketCounts.in_progress)}
                  </div>
                  <div className="text-[11px] font-bold text-amber-900">در دست اقدام</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenMyCases('closed')}
                  className="flex flex-col items-center rounded-2xl border border-emerald-200/80 bg-emerald-50/75 px-2 py-2.5 text-center transition hover:border-emerald-300 hover:bg-emerald-100/70 md:rounded-xl md:py-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 md:h-7 md:w-7 md:rounded-lg">
                    <CheckCircle2 className="h-4 w-4 md:h-3.5 md:w-3.5" />
                  </div>
                  <div className="tabular-nums mt-1.5 text-base font-extrabold text-emerald-800 md:text-sm">
                    {toPersianDigits(bucketCounts.closed)}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-900">مختومه</div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleOpenMyCases('new')}
                className="mt-3.5 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-50/90 text-xs font-extrabold text-[#1D5BF0] transition hover:bg-blue-100/80 md:min-h-[38px]"
              >
                <span>ورود به فهرست پرونده‌های من ({toPersianDigits(bucketCounts.total)})</span>
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {/* 110 System Report Action Card */}
            {permissions.canCreate110Report && (
              <button
                type="button"
                onClick={() => setShow110Modal(true)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 text-right transition hover:border-rose-300 hover:bg-rose-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                    <PhoneCall className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-rose-950 sm:text-sm">
                      ثبت سیستمی شکایت و گزارش فوریتی ۱۱۰
                    </div>
                    <p className="mt-0.5 text-[11px] text-rose-800/85">
                      تولید و پیامک «کد خبر» جهت مراجعه به پزشکی قانونی و ارسال مستقیم به افسر ارجاع
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 text-rose-500" />
              </button>
            )}

            {/* Station News Card (Chief, Deputy, Judicial Deputy, 110 Officer, Acting Duty Officer) */}
            {permissions.canAccessNews && (
              <button
                type="button"
                onClick={() => setPortalView('news')}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4 text-right shadow-2xs transition hover:border-amber-300"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <Newspaper className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 sm:text-sm">
                      <span>بخش اخبار کلانتری (عادی و مهم)</span>
                      {stationNews.filter((n) => n.kind === 'important' && n.status === 'new_chief').length > 0 && (
                        <span className="tabular-nums rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          {toPersianDigits(
                            stationNews.filter((n) => n.kind === 'important' && n.status === 'new_chief').length
                          )}{' '}
                          خبر مهم
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      مشاهده اخبار عادی و حوادث مهم (آتش‌سوزی و...) و ارجاع مستقیم به معاون قضایی
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            )}

            {/* Chief / Deputy Super Admin Settings Card */}
            {permissions.canAccessAdminPanel && (
              <button
                type="button"
                onClick={() => setPortalView('admin')}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-2xs transition hover:border-blue-300"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <Settings2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      تنظیمات ادمین کل، جانشینی غیاب و عناوین کلانتری
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      تعیین حضور رئیس/جانشین، اختیار همه‌کاره افسر نگهبان و ویرایش عناوین ۳ کلاسه‌بندی و اخبار
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            )}

            {/* Secondary Primary Card: سامانه‌های استعلام پلیسی دوایر ۶گانه */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs md:rounded-2xl">
              <button
                type="button"
                onClick={() => handleOpenInquiries(permissions.departmentId || 'all')}
                className="flex w-full items-center justify-between gap-3 text-right transition hover:opacity-90"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 md:h-10 md:w-10 md:rounded-xl">
                    <Database className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      سامانه‌های استعلام پلیسی دوایر شش‌گانه
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      راهور و سرقت خودرو، همتا، سنهاب، ثنا، شاهکار، فتا، اماکن، ثبت احوال و سخا
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            </div>

            {/* Attendance & Phone-Call Calculation Card */}
            <div className="overflow-hidden rounded-3xl border border-indigo-200/80 bg-white p-4 shadow-xs md:rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setPortalView('attendance');
                  void refreshServerAttendance();
                }}
                className="flex w-full items-center justify-between gap-3 text-right transition hover:opacity-90"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white md:h-10 md:w-10 md:rounded-xl">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-slate-900 sm:text-sm">
                      <span>محاسبه و تحلیل مراجعات حضوری کلانتری</span>
                      <span className="tabular-nums rounded-md bg-indigo-50 px-2 py-0.5 text-[10.5px] font-extrabold text-indigo-800">
                        {toPersianDigits(localAttendanceSummary.totalCombinedVisits)} مراجعه
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      آمار درخواست‌های حضوری مأمور، تماس‌های تلفنی، نظرسنجی شهروندان و خروجی آماده پایگاه داده
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            </div>

            {/* Quick Quiet Footer Links */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPortalView('guide')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 transition hover:border-blue-300 hover:text-blue-700"
              >
                <BookOpenCheck className="h-4 w-4 text-blue-600" />
                <span>راهنمای سامانه مأمور</span>
              </button>
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                <ArrowRight className="h-4 w-4 text-slate-500" />
                <span>بازگشت به صفحه اصلی پلیس من</span>
              </button>
            </div>
          </div>
        )}

        {/* VIEW 1B: STATION NEWS SECTION (اخبار عادی و اخبار مهم -> ارجاع به معاون قضایی) */}
        {portalView === 'news' && (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <Newspaper className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                      بخش اخبار و گزارش‌های کلانتری
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      اخبار مهم پس از رویت رئیس کلانتری به معاون قضایی کلانتری ارجاع می‌شوند.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Add News Form */}
              <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
                <div className="font-extrabold text-slate-900">ثبت خبر یا گزارش جدید در کارتابل رئیس کلانتری</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={newNewsKind}
                    onChange={(e) => setNewNewsKind(e.target.value as 'normal' | 'important')}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-900"
                  >
                    <option value="important">{adminSettings.newsSectionTitles.important}</option>
                    <option value="normal">{adminSettings.newsSectionTitles.normal}</option>
                  </select>
                  <input
                    type="text"
                    value={newNewsTitle}
                    onChange={(e) => setNewNewsTitle(e.target.value)}
                    placeholder="عنوان خبر (مثلاً: آتش‌سوزی انبار...)..."
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-2"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newNewsLocation}
                    onChange={(e) => setNewNewsLocation(e.target.value)}
                    placeholder="محل حادثه / محدوده (اختیاری)..."
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs"
                  />
                  <input
                    type="text"
                    value={newNewsSummary}
                    onChange={(e) => setNewNewsSummary(e.target.value)}
                    placeholder="شرح کوتاه خبر جهت استحضار رئیس کلانتری..."
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-2"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!newNewsTitle.trim()}
                    onClick={() => {
                      onAddStationNews({
                        kind: newNewsKind,
                        title: newNewsTitle,
                        summary: newNewsSummary || newNewsTitle,
                        location: newNewsLocation,
                      });
                      setNewNewsTitle('');
                      setNewNewsLocation('');
                      setNewNewsSummary('');
                      notifyToast('خبر جدید با موفقیت در کارتابل کلانتری ثبت شد.');
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D5BF0] px-4 text-xs font-extrabold text-white disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>ثبت خبر کلانتری</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 2 News Subsections: Important vs Normal */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {(['important', 'normal'] as const).map((kindKey) => {
                const sectionItems = stationNews.filter((n) => n.kind === kindKey);
                const isImportant = kindKey === 'important';
                return (
                  <div
                    key={kindKey}
                    className={`space-y-3 rounded-2xl border p-4 ${
                      isImportant
                        ? 'border-rose-200 bg-rose-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
                      <div className="flex items-center gap-2">
                        {isImportant ? (
                          <Flame className="h-4.5 w-4.5 text-rose-600" />
                        ) : (
                          <Newspaper className="h-4.5 w-4.5 text-sky-700" />
                        )}
                        <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                          {adminSettings.newsSectionTitles[kindKey]}
                        </h3>
                      </div>
                      <span className="tabular-nums rounded-lg bg-white px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
                        {toPersianDigits(sectionItems.length)}
                      </span>
                    </div>

                    {sectionItems.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-center text-xs text-slate-400">
                        خبری در این بخش ثبت نشده است.
                      </div>
                    ) : (
                      sectionItems.map((n) => (
                        <div
                          key={n.id}
                          className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="font-extrabold text-slate-900">{n.title}</div>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                n.status === 'referred_judicial'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {n.status === 'referred_judicial'
                                ? 'ارجاع‌شده به معاون قضایی'
                                : 'در کارتابل رئیس کلانتری'}
                            </span>
                          </div>
                          <p className="leading-relaxed text-slate-700">{n.summary}</p>
                          <div className="flex flex-wrap items-center gap-x-2 text-[10.5px] text-slate-500">
                            <span>گزارش: {n.reportedBy}</span>
                            {n.location && (
                              <>
                                <span>·</span>
                                <span>{n.location}</span>
                              </>
                            )}
                            <span>·</span>
                            <span className="tabular-nums">{n.createdAt}</span>
                          </div>

                          {n.status === 'referred_judicial' && n.judicialNote && (
                            <div className="rounded-lg border border-purple-200 bg-purple-50/70 px-2.5 py-2 text-[11px] text-purple-950">
                              <strong>دستور ارجاع به معاون قضایی: </strong>
                              {n.judicialNote}
                            </div>
                          )}

                          {isImportant &&
                            n.status !== 'referred_judicial' &&
                            permissions.canReferNewsToJudicial && (
                              <div className="flex flex-col gap-1.5 pt-1 sm:flex-row">
                                <input
                                  type="text"
                                  value={newsJudicialNotes[n.id] || ''}
                                  onChange={(e) =>
                                    setNewsJudicialNotes((prev) => ({
                                      ...prev,
                                      [n.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="دستور کوتاه برای معاون قضایی..."
                                  className="h-9 flex-1 rounded-xl border border-purple-200 bg-slate-50 px-2.5 text-[11px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    onReferNewsToJudicial(n.id, newsJudicialNotes[n.id]);
                                    notifyToast('خبر مهم به معاون قضایی کلانتری ارجاع شد.');
                                  }}
                                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-xl bg-purple-700 px-3 text-[11px] font-extrabold text-white hover:bg-purple-800 whitespace-nowrap"
                                >
                                  <Gavel className="h-3.5 w-3.5" />
                                  <span>ارجاع به معاون قضایی</span>
                                </button>
                              </div>
                            )}
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 1C: CHIEF SUPER ADMIN SETTINGS */}
        {portalView === 'admin' && (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Settings2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    پنل ادمین کل سامانه کلانتری (مدیریت فرماندهی)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    تمامی پرونده‌ها ابتدا در کارتابل رئیس کلانتری دریافت و توزیع می‌شوند؛ در غیاب رئیس و جانشین، مسیر جایگزین فعال می‌گردد.
                  </p>
                </div>
              </div>

              {/* Presence & Fallback Intake */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div>
                    <div className="font-extrabold text-slate-900">حضور رئیس کلانتری</div>
                    <div className="text-[10.5px] text-slate-500">دریافت اولیه کلیه پرونده‌ها و اخبار</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={adminSettings.chiefPresent}
                    onChange={(e) =>
                      onUpdateAdminSettings({ ...adminSettings, chiefPresent: e.target.checked })
                    }
                    className="h-5 w-5 accent-[#1D5BF0]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div>
                    <div className="font-extrabold text-slate-900">حضور جانشین رئیس کلانتری</div>
                    <div className="text-[10.5px] text-slate-500">جانشینی فرماندهی در غیاب رئیس</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={adminSettings.deputyPresent}
                    onChange={(e) =>
                      onUpdateAdminSettings({ ...adminSettings, deputyPresent: e.target.checked })
                    }
                    className="h-5 w-5 accent-[#1D5BF0]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-800">
                    دریافت‌کننده مستقیم پرونده در نبود رئیس و جانشین:
                  </label>
                  <select
                    value={adminSettings.fallbackIntakeRole}
                    onChange={(e) =>
                      onUpdateAdminSettings({
                        ...adminSettings,
                        fallbackIntakeRole: e.target.value as Exclude<UserRole, 'citizen'>,
                      })
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900"
                  >
                    <option value="duty_officer">افسر نگهبان کلانتری</option>
                    <option value="referral_officer">افسر ارجاع کلانتری</option>
                    <option value="deputy_judicial">معاون قضایی کلانتری</option>
                    <option value="investigation_officer">افسر تحقیق کلانتری</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-xs">
                  <div>
                    <div className="font-extrabold text-indigo-950">
                      افسر نگهبان همه‌کاره کلانتری
                    </div>
                    <div className="text-[10.5px] text-indigo-800/80">
                      در نبود سایر مأمورین، جایگزین تمام نقش‌های کلانتری باشد
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={adminSettings.dutyOfficerActsForAll}
                    onChange={(e) =>
                      onUpdateAdminSettings({
                        ...adminSettings,
                        dutyOfficerActsForAll: e.target.checked,
                      })
                    }
                    className="h-5 w-5 accent-indigo-700"
                  />
                </label>
              </div>

              {/* Editable 3 Case Classifications */}
              <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                <div className="font-extrabold text-slate-900">
                  ویرایش عناوین کلاسه‌بندی سه‌گانه پرونده‌ها (قابل تغییر توسط رئیس کلانتری)
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      نوع اول (۲۱ کلاسه — بایگانی مستقیم کلانتری):
                    </label>
                    <input
                      type="text"
                      value={adminSettings.caseClassLabels.class_21}
                      onChange={(e) =>
                        onUpdateAdminSettings({
                          ...adminSettings,
                          caseClassLabels: {
                            ...adminSettings.caseClassLabels,
                            class_21: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      نوع دوم (۷ کلاسه — حل‌وفصل داخلی کلانتری):
                    </label>
                    <input
                      type="text"
                      value={adminSettings.caseClassLabels.class_7}
                      onChange={(e) =>
                        onUpdateAdminSettings({
                          ...adminSettings,
                          caseClassLabels: {
                            ...adminSettings.caseClassLabels,
                            class_7: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      نوع سوم (ارجاع مستقیم به پلیس‌های تخصصی):
                    </label>
                    <input
                      type="text"
                      value={adminSettings.caseClassLabels.specialized_police}
                      onChange={(e) =>
                        onUpdateAdminSettings({
                          ...adminSettings,
                          caseClassLabels: {
                            ...adminSettings.caseClassLabels,
                            specialized_police: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Editable News Subsection Titles */}
              <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs">
                <div className="font-extrabold text-slate-900">
                  ویرایش عناوین بخش اخبار کلانتری
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      تیتر اخبار عادی:
                    </label>
                    <input
                      type="text"
                      value={adminSettings.newsSectionTitles.normal}
                      onChange={(e) =>
                        onUpdateAdminSettings({
                          ...adminSettings,
                          newsSectionTitles: {
                            ...adminSettings.newsSectionTitles,
                            normal: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      تیتر اخبار مهم (ارجاعی به معاون قضایی):
                    </label>
                    <input
                      type="text"
                      value={adminSettings.newsSectionTitles.important}
                      onChange={(e) =>
                        onUpdateAdminSettings({
                          ...adminSettings,
                          newsSectionTitles: {
                            ...adminSettings.newsSectionTitles,
                            important: e.target.value,
                          },
                        })
                      }
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    notifyToast('تنظیمات ادمین کل با موفقیت ذخیره و اعمال شد.');
                    setPortalView('home');
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1D5BF0] px-5 text-xs font-extrabold text-white hover:bg-[#174CD0]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>تایید و بازگشت</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 1D: ATTENDANCE & PHONE CALL CALCULATION DASHBOARD */}
        {portalView === 'attendance' && (
          (() => {
            const stats =
              serverAttendanceSummary &&
              serverAttendanceSummary.totalCasesWithContact >=
                localAttendanceSummary.totalCasesWithContact
                ? serverAttendanceSummary
                : localAttendanceSummary;

            const handleDownloadAttendanceJson = () => {
              const exportPayload = {
                exportedAt: new Date().toISOString(),
                station: session.stationName,
                summary: stats,
              };
              const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
                type: 'application/json;charset=utf-8',
              });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `sepehr-attendance-report-${Date.now()}.json`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
              notifyToast('فایل خروجی JSON آمار مراجعات حضوری آماده انتقال به پایگاه داده دانلود شد.');
            };

            return (
              <div className="mx-auto max-w-5xl space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                          سامانه محاسبه و پایش مراجعات حضوری و تماس‌های کلانتری
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          ثبت دفعات و علت دعوت حضوری مأموران + پایش مراجعات اعلام‌شده توسط شهروند در نظرسنجی بالای پرونده
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void refreshServerAttendance()}
                        disabled={isSyncingAttendance}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${isSyncingAttendance ? 'animate-spin' : ''}`}
                        />
                        <span>همگام‌سازی با سرور</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadAttendanceJson}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-extrabold text-white hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>خروجی پایگاه داده (JSON)</span>
                      </button>
                    </div>
                  </div>

                  {/* 4 KPI Summary Cards */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3.5">
                      <div className="text-[11px] font-bold text-indigo-900">
                        جمع کل مراجعات حضوری
                      </div>
                      <div className="tabular-nums mt-1 text-2xl font-black text-indigo-950">
                        {toPersianDigits(stats.totalCombinedVisits)}
                      </div>
                      <div className="tabular-nums mt-0.5 text-[10.5px] text-indigo-700">
                        در {toPersianDigits(stats.totalCasesWithContact)} پرونده دارای تماس/مراجعه
                      </div>
                    </div>

                    <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5">
                      <div className="text-[11px] font-bold text-blue-900">
                        دعوت حضوری ثبت‌شده توسط مأمور
                      </div>
                      <div className="tabular-nums mt-1 text-2xl font-black text-blue-950">
                        {toPersianDigits(stats.totalOfficerInPersonRequests)}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-blue-700">
                        همراه با علت ثبت‌شده مأمور
                      </div>
                    </div>

                    <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5">
                      <div className="text-[11px] font-bold text-sky-900">
                        تماس‌های تلفنی ثبت‌شده
                      </div>
                      <div className="tabular-nums mt-1 text-2xl font-black text-sky-950">
                        {toPersianDigits(stats.totalPhoneOnlyCalls)}
                      </div>
                      <div className="tabular-nums mt-0.5 text-[10.5px] text-sky-700">
                        تایید پیگیری غیرحضوری: {toPersianDigits(stats.totalConfirmedRemote)} مورد
                      </div>
                    </div>

                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                      <div className="text-[11px] font-bold text-amber-950">
                        مراجعه حضوری ثبت‌شده از نظرسنجی شهروند
                      </div>
                      <div className="tabular-nums mt-1 text-2xl font-black text-amber-950">
                        {toPersianDigits(stats.totalCitizenReportedVisits)}
                      </div>
                      <div className="tabular-nums mt-0.5 text-[10.5px] text-amber-800">
                        سهم از کل مراجعات: {toPersianDigits(stats.unloggedVisitSharePercent)}٪
                      </div>
                    </div>
                  </div>
                </div>

                {/* Breakdown by Reason & Breakdown by Station */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      تفکیک مراجعات حضوری بر اساس علت مراجعه
                    </h3>
                    {stats.byReason.length === 0 ? (
                      <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                        هنوز علتی برای مراجعه حضوری ثبت نشده است.
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {stats.byReason.map((row) => {
                          const maxTotal = Math.max(1, stats.byReason[0]?.totalCount || 1);
                          const widthPct = Math.max(10, Math.round((row.totalCount / maxTotal) * 100));
                          return (
                            <div key={row.reason} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-slate-800">{row.reason}</span>
                                <span className="tabular-nums text-[11px] font-extrabold text-indigo-800">
                                  {toPersianDigits(row.totalCount)} بار
                                  <span className="mr-1.5 font-normal text-slate-500">
                                    (مأمور: {toPersianDigits(row.officerCount)} · شهروند: {toPersianDigits(row.citizenCount)})
                                  </span>
                                </span>
                              </div>
                              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className="h-full rounded-full bg-indigo-600 transition-all"
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      آمار به تفکیک کلانتری
                    </h3>
                    {stats.byStation.length === 0 ? (
                      <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                        رکوردی به تفکیک کلانتری ثبت نشده است.
                      </div>
                    ) : (
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                              <th className="py-2 font-bold">کلانتری</th>
                              <th className="py-2 font-bold">دعوت مأمور</th>
                              <th className="py-2 font-bold">تماس تلفنی</th>
                              <th className="py-2 font-bold">نظرسنجی شهروند</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {stats.byStation.map((st) => (
                              <tr key={st.stationName}>
                                <td className="py-2 font-extrabold text-slate-800">
                                  {st.stationName}
                                </td>
                                <td className="tabular-nums py-2 font-bold text-indigo-700">
                                  {toPersianDigits(st.officerRequests)}
                                </td>
                                <td className="tabular-nums py-2 font-bold text-sky-700">
                                  {toPersianDigits(st.phoneCalls)}
                                </td>
                                <td className="tabular-nums py-2 font-bold text-amber-700">
                                  {toPersianDigits(st.citizenReportedVisits)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Ledger & Backend Endpoint Readiness */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                      دفتر ثبت رویدادهای تماس و مراجعه حضوری (آماده جدول SQL پایگاه داده)
                    </h3>
                    <span dir="ltr" className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[10.5px] font-bold text-slate-700">
                      POST /api/v1/attendance/events · GET /api/v1/attendance/summary
                    </span>
                  </div>

                  {stats.recentEvents.length === 0 ? (
                    <div className="mt-3 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                      هنوز رویدادی در دفتر ثبت نشده است.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {stats.recentEvents.slice(0, 15).map((ev) => (
                        <div
                          key={ev.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span dir="ltr" className="font-mono text-[11px] font-extrabold text-blue-900">
                                {ev.trackingCode}
                              </span>
                              <span className="font-bold text-slate-800">{ev.stationName}</span>
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                  ev.eventType === 'officer_in_person_request'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : ev.eventType === 'citizen_reported_visit'
                                    ? 'bg-amber-100 text-amber-900'
                                    : ev.eventType === 'officer_phone_call'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {ev.eventType === 'officer_in_person_request'
                                  ? 'دعوت حضوری مأمور'
                                  : ev.eventType === 'officer_phone_call'
                                  ? 'تماس تلفنی'
                                  : ev.eventType === 'citizen_reported_visit'
                                  ? 'اعلام حضوری شهروند'
                                  : 'تایید غیرحضوری'}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-600">
                              {ev.reasonCategory}
                              {ev.reasonDetail ? ` — ${ev.reasonDetail}` : ''}
                            </div>
                          </div>
                          <div className="tabular-nums text-[10.5px] text-slate-500">
                            {ev.recordedByName} · {ev.date} · {ev.time}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        )}

        {/* VIEW 2: OFFICER GUIDE */}
        {portalView === 'guide' && (
          <OfficerGuidePanel
            session={session}
            permissions={permissions}
            simpleMode={isSimple}
            onSelectPreset={(id) => {
              onSelectOfficerPreset(id);
              setPortalView('home');
            }}
          />
        )}

        {/* VIEW 2B: 6-DEPARTMENT POLICE INQUIRIES HUB */}
        {portalView === 'inquiries' && (
          (() => {
            const visibleTools = POLICE_INQUIRY_TOOLS.filter(
              (t) => inquiryDeptFilter === 'all' || t.departmentId === inquiryDeptFilter
            );
            const activeTool =
              visibleTools.find((t) => t.id === activeInquiryToolId) ||
              visibleTools[0] ||
              POLICE_INQUIRY_TOOLS[0];
            const activeDeptObj = getDepartmentDef(activeTool.departmentId);

            return (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                        <Database className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                          میز سامانه‌های استعلام پلیسی دوایر شش‌گانه کلانتری
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          استعلام برخط متناسب با وظایف تخصصی هر دایره کلانتری
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 6-Department Filter Tabs (Focus-Collapse: when one department is chosen, others collapse cleanly) */}
                  {inquiryDeptFilter === 'all' ? (
                    <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-3">
                      <span className="inline-flex min-h-[36px] shrink-0 items-center rounded-xl bg-slate-900 px-3 text-xs font-extrabold text-white">
                        همه دوایر ({toPersianDigits(POLICE_INQUIRY_TOOLS.length)})
                      </span>
                      {STATION_DEPARTMENTS.map((dept) => {
                        const count = POLICE_INQUIRY_TOOLS.filter(
                          (t) => t.departmentId === dept.id
                        ).length;
                        return (
                          <button
                            key={dept.id}
                            type="button"
                            onClick={() => {
                              setInquiryDeptFilter(dept.id);
                              const firstForDept = POLICE_INQUIRY_TOOLS.find(
                                (t) => t.departmentId === dept.id
                              );
                              if (firstForDept) setActiveInquiryToolId(firstForDept.id);
                              setInquiryToolFocused(false);
                              setInquiryInput('');
                              setInquiryResult(null);
                            }}
                            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-700 transition hover:bg-blue-50 hover:text-blue-800"
                          >
                            {getDepartmentIcon(dept.id, 'h-3.5 w-3.5')}
                            <span>{dept.title}</span>
                            <span className="tabular-nums text-[10px] opacity-80">
                              ({toPersianDigits(count)})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    (() => {
                      const focusedDept = getDepartmentDef(inquiryDeptFilter);
                      const deptToolCount = POLICE_INQUIRY_TOOLS.filter(
                        (t) => t.departmentId === inquiryDeptFilter
                      ).length;
                      return (
                        <div className="mt-3 border-t border-slate-100 pt-3">
                          <div className="sepehr-focus-strip">
                            <div className="sepehr-focus-strip-inner flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200/80 text-slate-700 grayscale-[45%]">
                                  {getDepartmentIcon(inquiryDeptFilter, 'h-4 w-4')}
                                </span>
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-extrabold text-slate-900">
                                    {focusedDept?.title}
                                  </div>
                                  <div className="tabular-nums text-[10.5px] font-semibold text-slate-500">
                                    {toPersianDigits(deptToolCount)} سامانه تخصصی فعال · سایر دوایر جمع شدند
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setInquiryDeptFilter('all');
                                  setInquiryToolFocused(false);
                                  setInquiryResult(null);
                                }}
                                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                              >
                                <ArrowRight className="h-3.5 w-3.5" />
                                <span>نمایش همه دوایر</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>

                {inquiryToolFocused && (
                  <div className="sepehr-focus-strip sepehr-slide-next">
                    <div className="sepehr-focus-strip-inner flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200/80 text-slate-800 grayscale-[45%]">
                          {getDepartmentIcon(activeTool.departmentId, 'h-4.5 w-4.5')}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                            {activeTool.title}
                          </div>
                          <div className="truncate text-[10.5px] font-semibold text-slate-500">
                            {activeDeptObj?.title} · {activeTool.systemName}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setInquiryToolFocused(false);
                          setInquiryResult(null);
                        }}
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                        <span>تغییر سامانه استعلام</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* Tools List (Collapsed away when officer focuses a specific inquiry tool) */}
                  {!inquiryToolFocused && (
                    <div className="space-y-2 lg:col-span-5">
                      {visibleTools.map((tool) => {
                        const chosen = tool.id === activeTool.id;
                        const d = getDepartmentDef(tool.departmentId);
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => {
                              setActiveInquiryToolId(tool.id);
                              setInquiryInput('');
                              setInquiryResult(null);
                              setInquiryToolFocused(true);
                            }}
                            className={`flex w-full items-start gap-2.5 rounded-2xl border p-3 text-right transition ${
                              chosen
                                ? 'border-[#1D5BF0] bg-blue-50/75 ring-1 ring-[#1D5BF0]/25'
                                : 'border-slate-200 bg-white hover:border-blue-300'
                            }`}
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                chosen
                                  ? 'bg-[#1D5BF0] text-white'
                                  : d?.badgeCls.split(' border-')[0] || 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {getDepartmentIcon(tool.departmentId, 'h-4 w-4')}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-extrabold text-slate-900">
                                {tool.title}
                              </div>
                              <div className="mt-0.5 text-[11px] font-semibold text-blue-700">
                                {tool.systemName}
                              </div>
                              <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-relaxed text-slate-500">
                                {tool.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Inquiry Execution Panel */}
                  <div className={inquiryToolFocused ? 'lg:col-span-12' : 'lg:col-span-7'}>
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                          <div className="text-[11px] font-bold text-blue-700">
                            {activeDeptObj?.title} · {activeTool.systemName}
                          </div>
                          <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">
                            {activeTool.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            {activeTool.description}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <label className="block text-xs font-bold text-slate-700">
                          {activeTool.inputLabel}
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={inquiryInput}
                            onChange={(e) => setInquiryInput(e.target.value)}
                            placeholder={activeTool.inputPlaceholder}
                            className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const val =
                                inquiryInput.trim() || activeTool.sampleInputs[0]?.value || '';
                              if (!val) return;
                              setInquiryInput(val);
                              setInquiryResult(runPoliceInquiry(activeTool.id, val));
                            }}
                            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] px-5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#174CD0]"
                          >
                            <Search className="h-4 w-4" />
                            <span>اجرای استعلام برخط</span>
                          </button>
                        </div>

                        {activeTool.sampleInputs.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="text-slate-400">ورودی‌های نمونه:</span>
                            {activeTool.sampleInputs.map((sample) => (
                              <button
                                key={sample.value}
                                type="button"
                                onClick={() => {
                                  setInquiryInput(sample.value);
                                  setInquiryResult(runPoliceInquiry(activeTool.id, sample.value));
                                }}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50"
                              >
                                {sample.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {inquiryResult ? (
                        <div
                          className={`space-y-3 rounded-2xl border p-4 text-xs ${
                            inquiryResult.status === 'alert'
                              ? 'border-rose-200 bg-rose-50/70'
                              : inquiryResult.status === 'clear'
                              ? 'border-emerald-200 bg-emerald-50/70'
                              : 'border-blue-200 bg-blue-50/70'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-900">
                              پاسخ سامانه: {inquiryResult.statusLabel}
                            </span>
                            <span className="tabular-nums text-[10.5px] font-semibold text-slate-500">
                              {inquiryResult.queriedAt}
                            </span>
                          </div>
                          <p className="leading-relaxed text-slate-700">{inquiryResult.summary}</p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {inquiryResult.rows.map((r, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border border-white/80 bg-white/90 px-3 py-2"
                              >
                                <div className="text-[10.5px] text-slate-500">{r.label}</div>
                                <div className="tabular-nums mt-0.5 font-extrabold text-slate-900">
                                  {r.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
                          شناسه مورد نظر را وارد کنید یا یکی از ورودی‌های نمونه بالا را انتخاب نمایید تا پاسخ استعلام پلیسی نمایش داده شود.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        )}

        {/* VIEW 3: MY CASES (جدید · مشاهده‌شده · مرجوع‌شده) */}
        {portalView === 'my_cases' && (
          <div className="space-y-3.5">
            {/* Top Navigation + 3 Status Tabs */}
            {(!isSimple || !selectedCase) && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 md:p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">پرونده‌های من</h2>
                    <p className="text-[11px] text-slate-500">
                      {roleBadgeTitle} · {toPersianDigits(bucketCounts.total)} پرونده مرتبط
                    </p>
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="جستجوی کد پیگیری یا موضوع..."
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D5BF0] focus:bg-white focus:outline-none md:h-9"
                    />
                  </div>
                </div>

                {/* 3 Light Pastel Status Tabs: جدید | در دست اقدام | مختومه */}
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'new' as OfficerInboxTab,
                        label: 'جدید',
                        count: bucketCounts.new,
                        icon: <Briefcase className="h-3.5 w-3.5" />,
                        activeCls: 'border-sky-300 bg-sky-50 text-sky-900 ring-1 ring-sky-200',
                        inactiveCls:
                          'border-sky-100 bg-sky-50/40 text-slate-700 hover:border-sky-200 hover:bg-sky-50/80',
                        iconBoxCls: 'bg-sky-100 text-sky-700',
                        countCls: 'text-sky-700',
                      },
                      {
                        id: 'in_progress' as OfficerInboxTab,
                        label: 'در دست اقدام',
                        count: bucketCounts.in_progress,
                        icon: <Eye className="h-3.5 w-3.5" />,
                        activeCls:
                          'border-amber-300 bg-amber-50 text-amber-900 ring-1 ring-amber-200',
                        inactiveCls:
                          'border-amber-100 bg-amber-50/40 text-slate-700 hover:border-amber-200 hover:bg-amber-50/80',
                        iconBoxCls: 'bg-amber-100 text-amber-700',
                        countCls: 'text-amber-700',
                      },
                      {
                        id: 'closed' as OfficerInboxTab,
                        label: 'مختومه',
                        count: bucketCounts.closed,
                        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                        activeCls: 'border-emerald-300 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200',
                        inactiveCls:
                          'border-emerald-100 bg-emerald-50/40 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/80',
                        iconBoxCls: 'bg-emerald-100 text-emerald-700',
                        countCls: 'text-emerald-700',
                      },
                    ] as const
                  ).map((tab) => {
                    const active = inboxTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleChangeInboxTab(tab.id)}
                        className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-extrabold transition whitespace-nowrap md:min-h-[38px] md:px-3 ${
                          active ? tab.activeCls : tab.inactiveCls
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg md:h-5.5 md:w-5.5 ${tab.iconBoxCls}`}
                        >
                          {tab.icon}
                        </span>
                        <span>{tab.label}</span>
                        <span className={`tabular-nums text-[11px] font-extrabold ${tab.countCls}`}>
                          ({toPersianDigits(tab.count)})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Classic Mode: Split View (Right List + Left Inspector) */}
            {!isSimple ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-5">
                  {filteredList.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                      پرونده‌ای در بخش «
                      {inboxTab === 'new'
                        ? 'جدید'
                        : inboxTab === 'in_progress'
                        ? 'در دست اقدام'
                        : 'مختومه'}
                      » وجود ندارد.
                    </div>
                  ) : (
                    filteredList.map(renderCaseListCard)
                  )}
                </div>

                <div className="lg:col-span-7">
                  {selectedCase ? (
                    permissions.isReferralOfficer ? (
                      renderReferralInspector(selectedCase)
                    ) : (
                      renderDepartmentInspector(selectedCase)
                    )
                  ) : (
                    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                      <Building2 className="h-10 w-10 text-slate-300" />
                      <div className="mt-3 text-sm font-extrabold text-slate-700">
                        یک پرونده را از فهرست انتخاب کنید
                      </div>
                      <p className="mt-1 max-w-xs text-xs text-slate-500">
                        {permissions.isReferralOfficer
                          ? 'با انتخاب پرونده، خلاصه موضوع، جمع‌بندی کمکی و امکان ارجاع به رؤسای دوایر و معاونت‌های شش‌گانه نمایش داده می‌شود.'
                          : 'با انتخاب پرونده، مشروح اطلاعات ثبت‌شده از سامانه سپهر و ابزارهای اقدام دایره نمایش داده می‌شود.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Modern Mobile-First Mode: List OR Focused Detail */
              <div>
                {selectedCase ? (
                  permissions.isReferralOfficer ? (
                    renderReferralInspector(selectedCase)
                  ) : (
                    renderDepartmentInspector(selectedCase)
                  )
                ) : filteredList.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                    پرونده‌ای در این بخش وجود ندارد.
                  </div>
                ) : (
                  <div className="space-y-2.5">{filteredList.map(renderCaseListCard)}</div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODERN MODE BOTTOM-SHEET POPUPS */}

      {/* 1. Modern Role/Job Picker Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'role_picker'}
        onClose={() => setModernPopup(null)}
        title="انتخاب سمت / رده خدمتی کلانتری"
        subtitle="جهت جابه‌جایی بین کارتابل افسر ارجاع و رؤسای دوایر شش‌گانه انتخاب فرمایید"
      >
        <div className="space-y-2">
          {OFFICER_PRESET_PROFILES.map((preset) => {
            const active = preset.nationalId === session.nationalId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSelectOfficerPreset(preset.id);
                  setModernPopup(null);
                }}
                className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border p-3 text-right transition ${
                  active
                    ? 'border-[#1D5BF0] bg-[#1D5BF0] text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    active ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {getDepartmentIcon(preset.departmentId, 'h-4.5 w-4.5')}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold">{preset.roleLabel}</div>
                  <div
                    className={`truncate text-[11px] ${
                      active ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {preset.fullName}
                  </div>
                </div>
                {active && <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-white" />}
              </button>
            );
          })}
        </div>
      </BottomSheetPopup>

      {/* 2. Modern Referral Officer: Department Picker Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'referral_picker' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="انتخاب دایره مقصد و ثبت ارجاع"
        subtitle={
          selectedCase
            ? `پرونده ${selectedCase.trackingCode} · یکی از دوایر شش‌گانه کلانتری را برگزینید`
            : undefined
        }
      >
        <div className="space-y-4">
          {renderDepartmentSelectionGrid()}

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              دستور و یادداشت ارجاع به رئیس دایره (اختیاری)
            </label>
            <input
              type="text"
              value={referralNoteInput}
              onChange={(e) => setReferralNoteInput(e.target.value)}
              placeholder="مثلاً: با سلام؛ جهت بررسی تخصصی و اقدام مقتضی به دایره محترم ارجاع می‌گردد."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSubmitReferral}
            disabled={!selectedDeptId}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D5BF0] px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#174CD0] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {selectedDeptId
                ? `ثبت اولیه و ابلاغ ارجاع به ${getDepartmentDef(selectedDeptId)?.headTitle}`
                : 'ابتدا یکی از دوایر شش‌گانه را انتخاب کنید'}
            </span>
          </button>
        </div>
      </BottomSheetPopup>

      {/* 3. Modern Referral Officer: Return to Citizen Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'referral_return_citizen' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="اعلام نقص و برگشت به شاکی"
        subtitle="در صورتی که اطلاعات پایه حتی برای تشخیص دایره مقصد کافی نیست، نقص موردنظر را برای شاکی ارسال کنید"
      >
        <div className="space-y-3">
          <textarea
            rows={3}
            value={returnCitizenText}
            onChange={(e) => setReturnCitizenText(e.target.value)}
            placeholder="مثلاً: لطفاً محدوده دقیق وقوع و نشانی کلانتری مربوطه را اصلاح بفرمایید..."
            className="w-full rounded-xl border border-amber-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setModernPopup(null)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSubmitReferralReturnCitizen}
              className="inline-flex min-h-[44px] flex-[2] items-center justify-center gap-1.5 rounded-xl bg-amber-600 text-xs font-extrabold text-white"
            >
              <Send className="h-4 w-4" />
              <span>ارسال به شاکی</span>
            </button>
          </div>
        </div>
      </BottomSheetPopup>

      {/* 4. Modern Department Head: Record Note Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'dept_note' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="ثبت نظریه و گزارش اقدام دایره"
        subtitle={selectedCase ? `پرونده ${selectedCase.trackingCode}` : undefined}
      >
        <div className="space-y-3">
          <textarea
            rows={4}
            value={deptNoteInput}
            onChange={(e) => setDeptNoteInput(e.target.value)}
            placeholder="شرح اقدامات انجام‌شده و نظریه دایره را درج فرمایید..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setModernPopup(null)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              بستن
            </button>
            <button
              type="button"
              onClick={handleSubmitDeptNote}
              className="min-h-[44px] flex-[2] rounded-xl bg-[#1D5BF0] text-xs font-extrabold text-white"
            >
              ثبت گزارش در پرونده
            </button>
          </div>
        </div>
      </BottomSheetPopup>

      {/* 5. Modern Department Head: Return to Referral Officer Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'dept_return_referral' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="عودت پرونده به افسر ارجاع کلانتری"
        subtitle="چنانچه پرونده در صلاحیت این دایره نیست، علت را جهت اصلاح مسیر توزیع درج نمایید"
      >
        <div className="space-y-3">
          <textarea
            rows={3}
            value={returnReferralInput}
            onChange={(e) => setReturnReferralInput(e.target.value)}
            placeholder="مثلاً: موضوع در صلاحیت دایره تجسس بوده و جهت ارجاع مجدد عودت می‌گردد."
            className="w-full rounded-xl border border-amber-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setModernPopup(null)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSubmitReturnToReferral}
              className="min-h-[44px] flex-[2] rounded-xl bg-amber-600 text-xs font-extrabold text-white"
            >
              عودت به افسر ارجاع
            </button>
          </div>
        </div>
      </BottomSheetPopup>

      {/* 6. Modern Department Head: Return to Citizen Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'dept_return_citizen' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="اعلام نقص مدرک و برگشت به شاکی"
        subtitle="درخواست تکمیل اطلاعات یا مستندات برای متقاضی در سامانه سپهر ارسال می‌شود"
      >
        <div className="space-y-3">
          <textarea
            rows={3}
            value={deptReturnCitizenInput}
            onChange={(e) => setDeptReturnCitizenInput(e.target.value)}
            placeholder="متن درخواست تکمیل مدارک یا توضیح از شاکی..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setModernPopup(null)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSubmitDeptReturnCitizen}
              className="min-h-[44px] flex-[2] rounded-xl bg-slate-900 text-xs font-extrabold text-white"
            >
              ارسال به شاکی
            </button>
          </div>
        </div>
      </BottomSheetPopup>

      {/* 7. Modern Department Head: Close Case Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'dept_close' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="اختتام نهایی پرونده"
        subtitle="پس از درج خلاصه نتیجه رسیدگی، وضعیت پرونده به مختومه تغییر می‌یابد"
      >
        <div className="space-y-3">
          <textarea
            rows={3}
            value={closeSummaryInput}
            onChange={(e) => setCloseSummaryInput(e.target.value)}
            placeholder="مثلاً: رسیدگی در دایره تکمیل، گواهی مربوطه صادر و پرونده مختومه گردید."
            className="w-full rounded-xl border border-emerald-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setModernPopup(null)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSubmitCloseCase}
              className="min-h-[44px] flex-[2] rounded-xl bg-emerald-600 text-xs font-extrabold text-white"
            >
              تایید اختتام نهایی
            </button>
          </div>
        </div>
      </BottomSheetPopup>

      {/* 8. Modern Department Head: Workflow Stage Progression Bottom Sheet */}
      <BottomSheetPopup
        open={isSimple && modernPopup === 'dept_workflow' && Boolean(selectedCase)}
        onClose={() => setModernPopup(null)}
        title="ثبت مراحل تحقیقات، دستور قضایی و عودت و اقدام"
        subtitle="ثبت مرحله ۶ (تایید مرجوعه قضایی و عودت و اقدام)، درخواست بیمه سرقت را در کارتابل شهروند باز می‌کند"
      >
        <div className="space-y-3">
          <input
            type="text"
            value={workflowDirectiveInput}
            onChange={(e) => setWorkflowDirectiveInput(e.target.value)}
            placeholder="شماره دستور یا مرجوعه قضایی (اختیاری)..."
            className="h-11 w-full rounded-xl border border-purple-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-purple-500 focus:bg-white focus:outline-none"
          />
          <textarea
            rows={2}
            value={workflowNoteInput}
            onChange={(e) => setWorkflowNoteInput(e.target.value)}
            placeholder="شرح اقدام یا خلاصه دستور قضایی (اختیاری)..."
            className="w-full rounded-xl border border-purple-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-purple-500 focus:bg-white focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => handleSubmitWorkflowStage('investigation')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-extrabold text-white"
            >
              <ClipboardList className="h-4 w-4" />
              <span>مرحله ۴: ثبت انجام تحقیقات اولیه</span>
            </button>
            <button
              type="button"
              onClick={() => handleSubmitWorkflowStage('judicial_order')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 text-xs font-extrabold text-white"
            >
              <Briefcase className="h-4 w-4" />
              <span>مرحله ۵: استعلام و اخذ دستور قضایی / دادسرا</span>
            </button>
            <button
              type="button"
              onClick={() => handleSubmitWorkflowStage('return_and_action')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-extrabold text-white"
            >
              <Gavel className="h-4 w-4" />
              <span>مرحله ۶: تایید مرجوعه قضایی و عودت و اقدام</span>
            </button>
          </div>
        </div>
      </BottomSheetPopup>

      {/* Modern Mobile Bottom Bar */}
      {isSimple && (
        <nav className="no-print fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden">
          <div className="grid grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setPortalView('home');
                setSelectedCaseId(null);
                setModernPopup(null);
              }}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                portalView === 'home' ? 'text-[#1D5BF0]' : 'text-slate-500'
              }`}
            >
              <Home className="h-5 w-5" />
              <span>صفحه اول</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenMyCases('new')}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                portalView === 'my_cases' ? 'text-[#1D5BF0]' : 'text-slate-500'
              }`}
            >
              <FolderOpen className="h-5 w-5" />
              <span>پرونده‌ها ({toPersianDigits(bucketCounts.total)})</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenInquiries(permissions.departmentId || 'all')}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                portalView === 'inquiries' ? 'text-[#1D5BF0]' : 'text-slate-500'
              }`}
            >
              <Database className="h-5 w-5" />
              <span>استعلامات</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModernPopup(null);
                setPortalView('guide');
              }}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                portalView === 'guide' ? 'text-[#1D5BF0]' : 'text-slate-500'
              }`}
            >
              <BookOpenCheck className="h-5 w-5" />
              <span>راهنما</span>
            </button>
          </div>
        </nav>
      )}

      {/* Print Sheets */}
      {printCase && (
        <CasePrintSheet trackedCase={printCase} onClose={() => setPrintCase(null)} />
      )}
      {printCert && (
        <CertificatePrintSheet
          trackedCase={printCert.trackedCase}
          certificate={printCert.certificate}
          onClose={() => setPrintCert(null)}
        />
      )}

      {/* Beneficiary Face Photo Lightbox */}
      {previewFacePhoto && (
        <div
          dir="rtl"
          onClick={() => setPreviewFacePhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تصویر چهره صاحب پرونده"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold text-slate-900">
                  تصویر چهره احرازشده: {previewFacePhoto.fullName}
                </div>
                {previewFacePhoto.nationalId && (
                  <div className="tabular-nums mt-0.5 text-[11px] text-slate-500">
                    کد ملی: {toPersianDigits(previewFacePhoto.nationalId)}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewFacePhoto(null)}
                aria-label="بستن"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-50 p-4">
              <img
                src={previewFacePhoto.dataUrl}
                alt={`تصویر چهره ${previewFacePhoto.fullName}`}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[65vh] w-full rounded-xl border border-slate-200 bg-white object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* 110 System Report Creation Modal (Sends SMS News Code & Routes to Referral Officer) */}
      {show110Modal && (
        <div
          dir="rtl"
          onClick={() => setShow110Modal(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="ثبت سیستمی شکایت و گزارش فوریتی ۱۱۰"
            onClick={(e) => e.stopPropagation()}
            className="sepehr-modal-pop w-full max-w-lg overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-rose-50/70 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-4.5 w-4.5 text-rose-600" />
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                    ثبت سیستمی گزارش و شکایت ۱۱۰
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    کد خبر برای شاکی پیامک و گزارش مستقیماً به کارتابل افسر ارجاع ارسال می‌شود.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShow110Modal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate110} className="space-y-3 p-4 text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">نام و نام خانوادگی شاکی</label>
                  <input
                    type="text"
                    required
                    value={r110Name}
                    onChange={(e) => setR110Name(e.target.value)}
                    placeholder="مثلاً: محمدرضا یزدان پناه نامقی"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">کد ملی</label>
                  <input
                    type="text"
                    value={r110Nid}
                    onChange={(e) => setR110Nid(e.target.value)}
                    placeholder="0081234567"
                    className="tabular-nums h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">شماره موبایل (جهت پیامک کد خبر)</label>
                  <input
                    type="text"
                    required
                    value={r110Mobile}
                    onChange={(e) => setR110Mobile(e.target.value)}
                    placeholder="۰۹۹۳۴۸۳۰۳۱۷"
                    className="tabular-nums h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">موضوع گزارش ۱۱۰</label>
                  <input
                    type="text"
                    required
                    value={r110Title}
                    onChange={(e) => setR110Title(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">محل وقوع</label>
                <input
                  type="text"
                  value={r110Location}
                  onChange={(e) => setR110Location(e.target.value)}
                  placeholder="نشانی دقیق گزارش‌شدۀ تماس ۱۱٠..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">شرح مشاهدات و گزارش افسر ۱۱۰</label>
                <textarea
                  rows={3}
                  required
                  value={r110Desc}
                  onChange={(e) => setR110Desc(e.target.value)}
                  placeholder="متن گزارش و اقدام صحنه جهت ارسال به افسر ارجاع و پزشکی قانونی..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShow110Modal(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 font-bold text-slate-600"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 font-extrabold text-white hover:bg-rose-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>ثبت، پیامک کد خبر و ارسال به افسر ارجاع</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
