import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  ArrowLeftRight,
  ArrowRight,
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
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  Gavel,
  HeartHandshake,
  Home,
  Lock,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CaseCertificateRecord,
  OfficerSession,
  SepehrTrackedCase,
  StationDepartmentId,
} from '../types/sepehr';
import type { SepehrUiMode } from '../App';
import {
  OFFICER_PRESET_PROFILES,
  OfficerInboxTab,
  STATION_DEPARTMENTS,
  analyzeCaseForReferral,
  classifyCaseInboxStatus,
  getDepartmentDef,
  getOfficerPermissions,
  getRoleDisplayLabel,
} from '../utils/officerAccess';
import {
  POLICE_INQUIRY_TOOLS,
  PoliceInquiryExecutionResult,
  runPoliceInquiry,
} from '../utils/policeInquiries';
import { toPersianDigits } from '../utils/validators';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { sortCasesNewestFirst } from '../utils/caseStageLabels';
import { CasePrintSheet } from './CasePrintSheet';
import { CertificatePrintSheet } from './CertificatePrintSheet';
import { OfficerGuidePanel } from './OfficerGuidePanel';
import { SakhaPriorComplaintsBox } from './SakhaPriorComplaintsBox';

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
  onReferToDepartment: (id: string, deptId: StationDepartmentId, referralNote?: string) => void;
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
  onSelectedCaseChange?: (trackedCase: SepehrTrackedCase | null) => void;
}

type OfficerPortalView = 'home' | 'my_cases' | 'inquiries' | 'guide';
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
  onReferToDepartment,
  onMarkCaseViewed,
  onReturnToReferral,
  onReturnQuestion,
  onIssueCertificates,
  onAddOfficerNote,
  onCloseCase,
  onAdvanceWorkflowStage,
  onSelectedCaseChange,
}) => {
  const isSimple = uiMode === 'simple';
  const permissions = useMemo(() => getOfficerPermissions(session), [session]);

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

  // Referral Officer state (NEVER pre-selected by system on new/returned cases — human officer picks!)
  const [selectedDeptId, setSelectedDeptId] = useState<StationDepartmentId | null>(null);
  const [referralNoteInput, setReferralNoteInput] = useState('');
  const [showReturnCitizenBox, setShowReturnCitizenBox] = useState(false);
  const [returnCitizenText, setReturnCitizenText] = useState('');

  // Department Head inline action state (for Classic mode)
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
        bucket: classifyCaseInboxStatus(item, session),
      }))
      .filter(
        (entry): entry is { item: SepehrTrackedCase; bucket: OfficerInboxTab } =>
          entry.bucket !== null
      );
  }, [cases, session]);

  const bucketCounts = useMemo(() => {
    let newCount = 0;
    let viewedCount = 0;
    let returnedCount = 0;
    for (const entry of roleCases) {
      if (entry.bucket === 'new') newCount += 1;
      else if (entry.bucket === 'viewed') viewedCount += 1;
      else if (entry.bucket === 'returned') returnedCount += 1;
    }
    return {
      new: newCount,
      viewed: viewedCount,
      returned: returnedCount,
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
          (item.submitter?.fullName || '').toLowerCase().includes(q)
        );
      })
      .map((e) => e.item);
  }, [roleCases, inboxTab, pinnedNewCaseId, searchQuery]);

  // In Classic mode, only auto-select first item on viewed/returned tabs (never auto-consume 'new' items unread)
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

  // Sync department picker when switching selected case:
  // If already formally referred (approved and not returned), reflect existing department; otherwise null so the officer picks explicitly!
  useEffect(() => {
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
    setTimeout(() => setFeedbackToast((curr) => (curr === msg ? null : curr)), 4000);
  };

  const handleOpenCase = (item: SepehrTrackedCase) => {
    const currentBucket = classifyCaseInboxStatus(item, session);
    setSelectedCaseId(item.id);
    setDeptActionPanel(null);
    setShowReturnCitizenBox(false);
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
    if (portalView === 'guide') {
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
    if (isSimple || inboxTab === 'new' || inboxTab === 'returned') {
      setSelectedCaseId(null);
    }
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
    if (isSimple || inboxTab !== 'returned') {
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
    if (isSimple || inboxTab !== 'returned') {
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
    notifyToast('پرونده با ثبت نتیجه نهایی در کارتابل دایره مختومه گردید.');
    setCloseSummaryInput('');
    setDeptActionPanel(null);
    setModernPopup(null);
  };

  const roleBadgeTitle = getRoleDisplayLabel(session.role);

  const renderCaseListCard = (item: SepehrTrackedCase) => {
    const isSelected = selectedCaseId === item.id;
    const spec = getCaseIconSpec(item);
    const assignedDept = getDepartmentDef(item.assignedDepartmentId);
    const bucket = classifyCaseInboxStatus(item, session);

    const statusBadgeCls =
      item.returnedToReferral || item.preliminaryStatus === 'returned_to_citizen'
        ? 'border-rose-200 bg-rose-50 text-rose-700'
        : item.preliminaryStatus === 'pending_station'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : item.status === 'closed' || bucket === 'viewed'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-sky-200 bg-sky-50 text-sky-700';

    const statusText = item.returnedToReferral
      ? 'عودت از دایره جهت اصلاح مسیر ارجاع'
      : item.preliminaryStatus === 'returned_to_citizen'
      ? 'مرجوع به شاکی (نقص اطلاعات)'
      : item.preliminaryStatus === 'pending_station'
      ? 'در انتظار توزیع و انتخاب دایره'
      : item.status === 'closed'
      ? 'مختومه و بایگانی‌شده'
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
            <span className="tabular-nums font-bold text-slate-700">{item.trackingCode}</span>
            <span>·</span>
            <span>{item.station}</span>
            <span>·</span>
            <span className="tabular-nums">{item.createdAt}</span>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px]">
            <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 font-bold ${statusBadgeCls}`}>
              {statusText}
            </span>
            {isSimple && <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />}
          </div>
        </div>
      </button>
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
                  <span className="tabular-nums font-bold text-slate-800">
                    کد: {item.trackingCode}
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
        </div>

        {/* Citizen's Prior Complaints & Cases from Sakha (Referral Officer Only — Excluded from Official Letters) */}
        <SakhaPriorComplaintsBox
          currentCase={item}
          allCases={cases}
          viewerRoleLabel="افسر ارجاع کلانتری"
        />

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
                  تعیین دایره ذی‌ربط و ثبت اولیه ارجاع
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  یکی از دوایر و معاونت‌های شش‌گانه کلانتری را انتخاب و ثبت اولیه را تایید فرمایید تا پرونده در کارتابل رئیس همان دایره قرار گیرد.
                </p>
              </div>
              {isAlreadyReferred && referredDept && (
                <span className="text-xs font-extrabold text-emerald-700">
                  ✓ ارجاع‌شده به {referredDept.headTitle}
                </span>
              )}
            </div>

            {renderDepartmentSelectionGrid()}

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  دستور و یادداشت ارجاع به رئیس دایره (اختیاری)
                </label>
                <input
                  type="text"
                  value={referralNoteInput}
                  onChange={(e) => setReferralNoteInput(e.target.value)}
                  placeholder="مثلاً: با سلام؛ حسب موضوع مطروحه، جهت بررسی تخصصی و اقدام مقتضی به دایره محترم ارجاع می‌گردد."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D5BF0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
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
                  <span className="tabular-nums font-bold text-slate-800">
                    کد: {item.trackingCode}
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
        </div>

        {/* Citizen's Prior Complaints & Cases from Sakha (Department Head View — Excluded from Official Letters) */}
        <SakhaPriorComplaintsBox
          currentCase={item}
          allCases={cases}
          viewerRoleLabel={activeDept?.headTitle || 'رئیس دایره کلانتری'}
        />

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
                      : inboxTab === 'viewed'
                      ? 'مشاهده‌شده'
                      : 'مرجوع‌شده'}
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
            </div>

            <span className="hidden text-[11px] font-semibold text-slate-400 sm:inline">
              {roleBadgeTitle}
            </span>
          </nav>
        )}

        {/* VIEW 1: LANDING HOME (RESPONSIVE DESKTOP VS MOBILE + LIGHT PASTEL STATUS CARDS) */}
        {portalView === 'home' && (
          <div className="mx-auto max-w-md space-y-4 pt-3 md:max-w-lg md:pt-5">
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
                {permissions.isReferralOfficer
                  ? 'واحد توزیع و ارجاع'
                  : 'کارتابل تخصصی دایره'}
              </span>
            </div>

            {/* Main Primary Card: پرونده‌های من */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs md:rounded-2xl md:p-5">
              <button
                type="button"
                onClick={() => handleOpenMyCases('new')}
                className="group flex w-full flex-col items-center text-center focus:outline-none"
              >
                {/* Layered Icon (larger on mobile touch, crisp compact on desktop) */}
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
                  {permissions.isReferralOfficer
                    ? 'مشاهده خلاصه پرونده‌های ورودی از سپهر و توزیع به رؤسای دوایر و معاونت‌های شش‌گانه'
                    : 'بررسی پرونده‌های جدید، مشاهده‌شده و مرجوع‌شده ارجاعی به این دایره'}
                </p>
              </button>

              {/* Light Pastel Status Tiles (Click directly into matching inbox tab) */}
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
                  onClick={() => handleOpenMyCases('viewed')}
                  className="flex flex-col items-center rounded-2xl border border-emerald-200/80 bg-emerald-50/75 px-2 py-2.5 text-center transition hover:border-emerald-300 hover:bg-emerald-100/70 md:rounded-xl md:py-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 md:h-7 md:w-7 md:rounded-lg">
                    <Eye className="h-4 w-4 md:h-3.5 md:w-3.5" />
                  </div>
                  <div className="tabular-nums mt-1.5 text-base font-extrabold text-emerald-800 md:text-sm">
                    {toPersianDigits(bucketCounts.viewed)}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-900">مشاهده‌شده</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenMyCases('returned')}
                  className="flex flex-col items-center rounded-2xl border border-rose-200/80 bg-rose-50/75 px-2 py-2.5 text-center transition hover:border-rose-300 hover:bg-rose-100/70 md:rounded-xl md:py-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-700 md:h-7 md:w-7 md:rounded-lg">
                    <RotateCcw className="h-4 w-4 md:h-3.5 md:w-3.5" />
                  </div>
                  <div className="tabular-nums mt-1.5 text-base font-extrabold text-rose-800 md:text-sm">
                    {toPersianDigits(bucketCounts.returned)}
                  </div>
                  <div className="text-[11px] font-bold text-rose-900">مرجوع‌شده</div>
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

                {/* 3 Light Pastel Status Tabs: جدید (آبی روشن) | مشاهده‌شده (سبز لایت) | مرجوع‌شده (رز لایت) */}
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
                        id: 'viewed' as OfficerInboxTab,
                        label: 'مشاهده‌شده',
                        count: bucketCounts.viewed,
                        icon: <Eye className="h-3.5 w-3.5" />,
                        activeCls:
                          'border-emerald-300 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200',
                        inactiveCls:
                          'border-emerald-100 bg-emerald-50/40 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/80',
                        iconBoxCls: 'bg-emerald-100 text-emerald-700',
                        countCls: 'text-emerald-700',
                      },
                      {
                        id: 'returned' as OfficerInboxTab,
                        label: 'مرجوع‌شده',
                        count: bucketCounts.returned,
                        icon: <RotateCcw className="h-3.5 w-3.5" />,
                        activeCls: 'border-rose-300 bg-rose-50 text-rose-900 ring-1 ring-rose-200',
                        inactiveCls:
                          'border-rose-100 bg-rose-50/40 text-slate-700 hover:border-rose-200 hover:bg-rose-50/80',
                        iconBoxCls: 'bg-rose-100 text-rose-700',
                        countCls: 'text-rose-700',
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
                        : inboxTab === 'viewed'
                        ? 'مشاهده‌شده'
                        : 'مرجوع‌شده'}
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
    </div>
  );
};
