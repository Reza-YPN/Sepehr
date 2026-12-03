import React, { useEffect, useMemo, useState } from 'react';
import {
  FolderOpen,
  CheckCircle2,
  Building2,
  Calendar,
  FileText,
  Search,
  UserCheck,
  Layers,
  AlertTriangle,
  Clock,
  ArrowLeftRight,
  Ban,
  Send,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  FileSignature,
  Award,
  Scale,
  FilePlus2,
  Hash,
  ClipboardList,
  History,
  Sparkles,
  Check,
  CarFront,
  Gavel,
  Briefcase,
  LayoutGrid,
  Lock,
  ExternalLink,
  Video,
  PhoneCall,
  Paperclip,
} from 'lucide-react';
import { SEPEHR_CASES } from '../data/sepehrCatalog';
import { TEHRAN_STATIONS, detectStationByAddress } from '../data/stations';
import {
  CaseCertificateRecord,
  CaseSurveyResponse,
  SepehrTrackedCase,
  TimelineActionStatus,
} from '../types/sepehr';
import { toEnglishDigits, toPersianDigits } from '../utils/validators';
import { CasePrintSheet } from './CasePrintSheet';
import { CitizenStatementSheet } from './CitizenStatementSheet';
import { CertificatePrintSheet } from './CertificatePrintSheet';
import { CaseSatisfactionSurvey } from './CaseSatisfactionSurvey';
import { getSystemDatePersian, getSystemTimePersian } from '../utils/dateTime';
import {
  CaseTrackCategory,
  LinearStageNode,
  StageIconKey,
  getCaseStageVisualInfo,
  sortCasesNewestFirst,
} from '../utils/caseStageLabels';
import { isTheftInsuranceCase } from '../utils/sepehrRules';
import { generateCaseDossierCode } from '../utils/caseDossierCode';
import {
  CITIZEN_IN_PERSON_REASONS,
  getCaseAttendanceStats,
} from '../utils/attendanceAnalytics';

export type CasesViewMode =
  | 'menu'
  | 'active'
  | 'closed'
  | 'withdrawn'
  | 'certificates'
  | 'register_code';

interface SepehrCasesProps {
  simpleMode?: boolean;
  cases: SepehrTrackedCase[];
  viewMode: CasesViewMode;
  onChangeViewMode: (mode: CasesViewMode) => void;
  highlightedCaseId?: string | null;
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
}

type CertificateCategoryFilter =
  | 'all'
  | 'transport_photo'
  | 'forensic'
  | 'insurance_vehicle'
  | 'fata_hamta'
  | 'lost_other';

function classifyCertificate(cert: CaseCertificateRecord): CertificateCategoryFilter {
  const hay = `${cert.id} ${cert.title} ${cert.recipientAuthority || ''}`;
  if (
    hay.includes('TRANSPORT') ||
    hay.includes('PHOTO') ||
    hay.includes('اثاثیه') ||
    hay.includes('تایید عکس')
  ) {
    return 'transport_photo';
  }
  if (hay.includes('FORENSIC') || hay.includes('پزشکی قانونی')) {
    return 'forensic';
  }
  if (
    hay.includes('INSURANCE') ||
    hay.includes('VEHICLE') ||
    hay.includes('بیمه') ||
    hay.includes('ترخیص') ||
    hay.includes('خودرو')
  ) {
    return 'insurance_vehicle';
  }
  if (hay.includes('FATA') || hay.includes('HAMTA') || hay.includes('فتا') || hay.includes('همتا')) {
    return 'fata_hamta';
  }
  return 'lost_other';
}

function renderStageIcon(iconKey: StageIconKey, className = 'h-4 w-4') {
  switch (iconKey) {
    case 'register':
      return <FilePlus2 className={className} />;
    case 'station':
      return <Building2 className={className} />;
    case 'returned':
      return <AlertTriangle className={className} />;
    case 'withdrawn':
      return <Ban className={className} />;
    case 'unit':
      return <ArrowLeftRight className={className} />;
    case 'judicial':
      return <Scale className={className} />;
    case 'certificate':
      return <Award className={className} />;
    case 'done':
      return <CheckCircle2 className={className} />;
    default:
      return <FileText className={className} />;
  }
}

function getAccentNodeClasses(accent: LinearStageNode['accent']) {
  switch (accent) {
    case 'sky':
      return {
        activeBg: 'bg-sky-600 border-sky-600 text-white ring-4 ring-sky-100',
        doneBg: 'bg-sky-500 border-sky-500 text-white',
        text: 'text-sky-800',
      };
    case 'blue':
      return {
        activeBg: 'bg-blue-600 border-blue-600 text-white ring-4 ring-blue-100',
        doneBg: 'bg-blue-600 border-blue-600 text-white',
        text: 'text-blue-800',
      };
    case 'indigo':
      return {
        activeBg: 'bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-100',
        doneBg: 'bg-indigo-600 border-indigo-600 text-white',
        text: 'text-indigo-800',
      };
    case 'violet':
      return {
        activeBg: 'bg-violet-600 border-violet-600 text-white ring-4 ring-violet-100',
        doneBg: 'bg-violet-600 border-violet-600 text-white',
        text: 'text-violet-800',
      };
    case 'purple':
      return {
        activeBg: 'bg-purple-600 border-purple-600 text-white ring-4 ring-purple-100',
        doneBg: 'bg-purple-600 border-purple-600 text-white',
        text: 'text-purple-800',
      };
    case 'teal':
      return {
        activeBg: 'bg-teal-600 border-teal-600 text-white ring-4 ring-teal-100',
        doneBg: 'bg-teal-600 border-teal-600 text-white',
        text: 'text-teal-800',
      };
    case 'emerald':
      return {
        activeBg: 'bg-emerald-600 border-emerald-600 text-white ring-4 ring-emerald-100',
        doneBg: 'bg-emerald-600 border-emerald-600 text-white',
        text: 'text-emerald-800',
      };
    case 'amber':
      return {
        activeBg: 'bg-amber-500 border-amber-500 text-white ring-4 ring-amber-100',
        doneBg: 'bg-amber-500 border-amber-500 text-white',
        text: 'text-amber-900',
      };
    case 'rose':
      return {
        activeBg: 'bg-rose-600 border-rose-600 text-white ring-4 ring-rose-100',
        doneBg: 'bg-rose-600 border-rose-600 text-white',
        text: 'text-rose-800',
      };
  }
}

function getTimelineEventMeta(actionStatus: TimelineActionStatus): {
  text: string;
  badgeCls: string;
  iconBg: string;
  icon: React.ReactNode;
} {
  switch (actionStatus) {
    case 'preliminary':
      return {
        text: 'ثبت اولیه',
        badgeCls: 'bg-sky-50 text-sky-800 border-sky-200',
        iconBg: 'bg-sky-600 text-white',
        icon: <FilePlus2 className="h-3.5 w-3.5" />,
      };
    case 'approved':
      return {
        text: 'تایید نهایی کلانتری',
        badgeCls: 'bg-blue-50 text-blue-800 border-blue-200',
        iconBg: 'bg-blue-600 text-white',
        icon: <ShieldCheck className="h-3.5 w-3.5" />,
      };
    case 'accepted':
      return {
        text: 'پذیرش و اقدام در یگان',
        badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        iconBg: 'bg-indigo-600 text-white',
        icon: <Building2 className="h-3.5 w-3.5" />,
      };
    case 'transferred':
      return {
        text: 'ارجاع به دایره یا یگان تخصصی',
        badgeCls: 'bg-violet-50 text-violet-800 border-violet-200',
        iconBg: 'bg-violet-600 text-white',
        icon: <ArrowLeftRight className="h-3.5 w-3.5" />,
      };
    case 'investigation':
      return {
        text: 'انجام تحقیقات اولیه',
        badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        iconBg: 'bg-indigo-600 text-white',
        icon: <ClipboardList className="h-3.5 w-3.5" />,
      };
    case 'judicial_order':
      return {
        text: 'اخذ دستور مرجع قضایی',
        badgeCls: 'bg-purple-50 text-purple-800 border-purple-200',
        iconBg: 'bg-purple-600 text-white',
        icon: <Scale className="h-3.5 w-3.5" />,
      };
    case 'return_and_action':
      return {
        text: 'عودت و اقدام (اجرای دستور قضایی)',
        badgeCls: 'bg-teal-50 text-teal-800 border-teal-200',
        iconBg: 'bg-teal-600 text-white',
        icon: <Gavel className="h-3.5 w-3.5" />,
      };
    case 'judicial_referral':
      return {
        text: 'ثبت و مرجوعه قضایی',
        badgeCls: 'bg-purple-50 text-purple-800 border-purple-200',
        iconBg: 'bg-purple-600 text-white',
        icon: <Scale className="h-3.5 w-3.5" />,
      };
    case 'certificate_issued':
      return {
        text: 'صدور گواهی رسمی',
        badgeCls: 'bg-teal-50 text-teal-800 border-teal-200',
        iconBg: 'bg-teal-600 text-white',
        icon: <Award className="h-3.5 w-3.5" />,
      };
    case 'returned_question':
      return {
        text: 'برگشت برای سوال تکمیلی',
        badgeCls: 'bg-amber-50 text-amber-900 border-amber-300',
        iconBg: 'bg-amber-500 text-white',
        icon: <AlertTriangle className="h-3.5 w-3.5" />,
      };
    case 'citizen_replied':
      return {
        text: 'ارسال پاسخ شهروند',
        badgeCls: 'bg-cyan-50 text-cyan-800 border-cyan-200',
        iconBg: 'bg-cyan-600 text-white',
        icon: <Send className="h-3.5 w-3.5" />,
      };
    case 'withdrawn':
      return {
        text: 'انصراف شهروند',
        badgeCls: 'bg-rose-50 text-rose-800 border-rose-200',
        iconBg: 'bg-rose-600 text-white',
        icon: <Ban className="h-3.5 w-3.5" />,
      };
    case 'closed':
      return {
        text: 'مختومه و اتمام رسیدگی',
        badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        iconBg: 'bg-emerald-600 text-white',
        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      };
    default:
      return {
        text: 'به‌روزرسانی وضعیت',
        badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
        iconBg: 'bg-slate-600 text-white',
        icon: <Clock className="h-3.5 w-3.5" />,
      };
  }
}

type CasePanelTab = 'progress' | 'history' | 'details' | 'certificates';

const OrbitIconBadge: React.FC<{
  active: boolean;
  sizeCls?: string;
  radiusCls?: string;
  innerCls: string;
  children: React.ReactNode;
}> = ({ active, sizeCls = 'h-9 w-9', radiusCls = 'rounded-xl', innerCls, children }) => {
  const innerActiveRadius =
    radiusCls === 'rounded-2xl'
      ? 'rounded-[14px]'
      : radiusCls === 'rounded-lg'
      ? 'rounded-[6px]'
      : 'rounded-[10px]';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${sizeCls} ${radiusCls} ${
        active ? 'p-[2px] shadow-2xs' : ''
      }`}
    >
      {active && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden ${radiusCls}`}
        >
          <span className="sepehr-colorful-ring aspect-square min-h-[240%] min-w-[240%] shrink-0 rounded-full" />
        </span>
      )}
      <span
        className={`relative flex h-full w-full items-center justify-center ${
          active ? innerActiveRadius : radiusCls
        } ${innerCls}`}
      >
        {children}
      </span>
    </span>
  );
};

export const SepehrCases: React.FC<SepehrCasesProps> = ({
  simpleMode = false,
  cases,
  viewMode,
  onChangeViewMode,
  highlightedCaseId,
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
}) => {
  const [filterText, setFilterText] = useState('');
  const [trackFilter, setTrackFilter] = useState<'all' | CaseTrackCategory | 'vehicle_release'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedCertKey, setExpandedCertKey] = useState<string | null>(null);
  const [expandedInCaseCertKey, setExpandedInCaseCertKey] = useState<Record<string, string | null>>({});
  const [activeCaseSection, setActiveCaseSection] = useState<Record<string, CasePanelTab | null>>({});
  const [selectedStageByCase, setSelectedStageByCase] = useState<Record<string, number>>({});
  const [insCompanyDrafts, setInsCompanyDrafts] = useState<Record<string, string>>({});
  const [surveyStepByCase, setSurveyStepByCase] = useState<Record<string, 'ask_visit' | 'ask_reason'>>({});
  const [surveyReasonByCase, setSurveyReasonByCase] = useState<Record<string, string>>({});
  const [surveyDetailByCase, setSurveyDetailByCase] = useState<Record<string, string>>({});
  const [showAttendanceSummaryByCase, setShowAttendanceSummaryByCase] = useState<Record<string, boolean>>({});

  // Certificates tab filter state
  const [certSearch, setCertSearch] = useState('');
  const [certStatusFilter, setCertStatusFilter] = useState<'all' | 'issued' | 'pending'>('all');
  const [certCatFilter, setCertCatFilter] = useState<CertificateCategoryFilter>('all');

  // Printable / Viewable Document Modals
  const [printTarget, setPrintTarget] = useState<SepehrTrackedCase | null>(null);
  const [statementTarget, setStatementTarget] = useState<SepehrTrackedCase | null>(null);
  const [certificateTarget, setCertificateTarget] = useState<{
    trackedCase: SepehrTrackedCase;
    certificate: CaseCertificateRecord;
  } | null>(null);

  // Reply to returned question state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  // Inline withdraw confirmation state
  const [withdrawTargetId, setWithdrawTargetId] = useState<string | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');

  // Manual case registration by station code state (jurisdiction-based by address/zone)
  const [manualCode, setManualCode] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualCaseRef, setManualCaseRef] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualZoneId, setManualZoneId] = useState(TEHRAN_STATIONS[0].id);
  const [manualStatus, setManualStatus] = useState<'active' | 'closed'>('active');
  const [manualDate, setManualDate] = useState(() => getSystemDatePersian());
  const [manualNote, setManualNote] = useState('');
  const [formError, setFormError] = useState('');

  const manualStationObj = useMemo(
    () => TEHRAN_STATIONS.find((s) => s.id === manualZoneId) || TEHRAN_STATIONS[0],
    [manualZoneId]
  );

  // Auto-open specific case only when navigated directly from an in-app notification
  useEffect(() => {
    if (!highlightedCaseId) return;
    const target = cases.find((c) => c.id === highlightedCaseId);
    if (target) {
      onChangeViewMode(target.status);
      setExpandedId(target.id);
    }
  }, [highlightedCaseId, cases, onChangeViewMode]);

  const sortedAllCases = useMemo(() => sortCasesNewestFirst(cases), [cases]);

  // All certificates across all cases (newest-first)
  const allCertificates = useMemo(() => {
    const items: Array<{
      key: string;
      trackedCase: SepehrTrackedCase;
      certificate: CaseCertificateRecord;
      category: CertificateCategoryFilter;
    }> = [];
    for (const c of sortedAllCases) {
      const certs = (c.certificates || []).filter((cert) => cert.requested !== false);
      for (const cert of certs) {
        items.push({
          key: `${c.id}-${cert.id}`,
          trackedCase: c,
          certificate: cert,
          category: classifyCertificate(cert),
        });
      }
    }
    return items;
  }, [sortedAllCases]);

  const filteredCertificates = useMemo(() => {
    const q = toEnglishDigits(certSearch.trim().toLowerCase());
    return allCertificates.filter(({ trackedCase, certificate, category }) => {
      if (certStatusFilter === 'issued' && !certificate.issued) return false;
      if (certStatusFilter === 'pending' && certificate.issued) return false;
      if (certCatFilter !== 'all' && category !== certCatFilter) return false;
      if (!q) return true;
      const hay = toEnglishDigits(
        [
          certificate.title,
          certificate.certificateCode || '',
          certificate.recipientAuthority || '',
          trackedCase.title,
          trackedCase.trackingCode,
          trackedCase.station,
        ]
          .join(' ')
          .toLowerCase()
      );
      return hay.includes(q);
    });
  }, [allCertificates, certSearch, certStatusFilter, certCatFilter]);

  const counts = useMemo(() => {
    const active = sortedAllCases.filter((c) => c.status === 'active');
    const closed = sortedAllCases.filter((c) => c.status === 'closed');
    const withdrawn = sortedAllCases.filter((c) => c.status === 'withdrawn');
    const needsAttention = active.filter(
      (c) =>
        c.preliminaryStatus === 'returned_to_citizen' || c.preliminaryStatus === 'pending_station'
    ).length;
    const totalCerts = allCertificates.length;
    const issuedCerts = allCertificates.filter((x) => x.certificate.issued).length;
    const pendingCerts = totalCerts - issuedCerts;
    const pendingSurveys = closed.filter((c) => !c.survey).length;
    return {
      active: active.length,
      closed: closed.length,
      withdrawn: withdrawn.length,
      needsAttention,
      totalCerts,
      issuedCerts,
      pendingCerts,
      pendingSurveys,
    };
  }, [sortedAllCases, allCertificates]);

  const vehicleReleaseCount = useMemo(
    () =>
      sortedAllCases.filter(
        (c) =>
          c.status === 'active' &&
          (c.caseTypeCode === 'SV-05' || /ترخیص|توقیف|پارکینگ/.test(c.title))
      ).length,
    [sortedAllCases]
  );

  const visibleList = useMemo(() => {
    if (viewMode !== 'active' && viewMode !== 'closed' && viewMode !== 'withdrawn') {
      return [];
    }
    const q = toEnglishDigits(filterText.trim().toLowerCase());
    return sortedAllCases.filter((c) => {
      if (c.status !== viewMode) return false;
      if (viewMode === 'active' && trackFilter !== 'all') {
        if (trackFilter === 'vehicle_release') {
          if (c.caseTypeCode !== 'SV-05' && !/ترخیص|توقیف|پارکینگ/.test(c.title)) return false;
        } else {
          const visual = getCaseStageVisualInfo(c);
          if (visual.track !== trackFilter) return false;
        }
      }
      if (!q) return true;
      const hay = toEnglishDigits(
        [
          c.trackingCode,
          c.title,
          c.station,
          c.currentUnit || '',
          c.case110NewsCode || '',
          c.beneficiary?.fullName || '',
          c.beneficiary?.nationalId || '',
          ...(c.relatedCaseTitles || []),
        ]
          .join(' ')
          .toLowerCase()
      );
      return hay.includes(q);
    });
  }, [sortedAllCases, viewMode, filterText, trackFilter]);

  const toggleCaseSection = (caseId: string, sec: CasePanelTab) => {
    setActiveCaseSection((prev) => ({
      ...prev,
      [caseId]: prev[caseId] === sec ? null : sec,
    }));
  };

  const openCategoryList = (mode: CasesViewMode) => {
    onChangeViewMode(mode);
    setExpandedId(null); // Collapsed by default when opening any list
    setExpandedCertKey(null);
    setFilterText('');
    setTrackFilter('all');
    setWithdrawTargetId(null);
  };

  const jumpToParentCase = (targetCase: SepehrTrackedCase) => {
    onChangeViewMode(targetCase.status);
    setExpandedId(targetCase.id);
    setFilterText('');
    setTrackFilter('all');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pickedCase = SEPEHR_CASES.find((c) => c.code === manualCaseRef);
    const finalTitle =
      manualTitle.trim() || pickedCase?.shortTitle || 'پرونده افزوده‌شده به‌صورت دستی';
    const stationName = manualStationObj.station;

    const nowTs = Date.now();
    const persianDate = toPersianDigits(manualDate.trim() || getSystemDatePersian());
    const persianTime = getSystemTimePersian();

    const trimmedCode =
      manualCode.trim() ||
      generateCaseDossierCode({
        caseTypeCode: pickedCase?.code,
        title: finalTitle,
        station: stationName,
        source: 'manual',
        createdAt: persianDate,
        existingCodes: cases.map((c) => c.trackingCode),
      });

    const newItem: SepehrTrackedCase = {
      id: `manual-${nowTs}`,
      trackingCode: trimmedCode,
      caseTypeCode: pickedCase?.code,
      title: finalTitle,
      station: stationName,
      currentUnit: stationName,
      status: manualStatus,
      preliminaryStatus: 'approved',
      stageLabel:
        manualStatus === 'active'
          ? 'جاری · ثبت‌شده در کلانتری و متصل به کلانتری مجازی (سپهر)'
          : 'مختومه · رسیدگی به پایان رسیده',
      createdAt: persianDate,
      createdAtTimestamp: nowTs,
      source: 'manual',
      note: manualNote.trim() || undefined,
      timeline: [
        {
          id: `ev-m-${nowTs}`,
          date: persianDate,
          time: persianTime,
          title: 'افزودن دستی پرونده به کلانتری مجازی (سپهر)',
          unit: stationName,
          actionStatus: manualStatus === 'closed' ? 'closed' : 'accepted',
          description: `پرونده حضوری با کد ${toPersianDigits(trimmedCode)} به‌صورت دستی توسط شهروند به کلانتری مجازی (سپهر) متصل شد تا روند آن پیگیری شود.`,
        },
      ],
      filledDetails: [
        {
          section: 'مشخصات پرونده افزوده‌شده به‌صورت دستی',
          items: [
            { label: 'کد پرونده کلانتری', value: toPersianDigits(trimmedCode) },
            { label: 'عنوان پرونده', value: finalTitle },
            { label: 'محدوده جغرافیایی', value: manualStationObj.zoneTitle },
            { label: 'کلانتری حوزه استحفاظی', value: stationName },
            ...(manualAddress.trim() ? [{ label: 'نشانی محل', value: manualAddress.trim() }] : []),
            { label: 'تاریخ ثبت پرونده', value: persianDate },
            ...(manualNote.trim() ? [{ label: 'توضیحات شهروند', value: manualNote.trim() }] : []),
          ],
        },
      ],
    };

    onAddManualCase(newItem);
    setManualCode('');
    setManualTitle('');
    setManualCaseRef('');
    setManualAddress('');
    setManualNote('');
    setFormError('');
    onChangeViewMode(manualStatus);
    setExpandedId(null);
  };

  return (
    <div className={simpleMode ? 'mx-auto max-w-3xl space-y-3.5' : 'space-y-4'}>
      {/* ======================== TOP UNIFIED FILTER BAR ======================== */}
      {(!simpleMode || viewMode !== 'menu') && (
        <div
          className={`no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-2 ${
            simpleMode ? '' : 'shadow-2xs'
          }`}
        >
          {[
            ...(!simpleMode
              ? [
                  {
                    id: 'menu' as CasesViewMode,
                    label: 'نمای بخش‌ها',
                    count: undefined as number | undefined,
                    icon: <LayoutGrid className="h-4 w-4" />,
                    activeBg: 'bg-slate-900 text-white',
                    idleCls: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  },
                ]
              : []),
            {
              id: 'active' as CasesViewMode,
              label: 'جاری',
              count: counts.active,
              icon: <FolderOpen className="h-4 w-4" />,
              activeBg: 'bg-[#1D5BF0] text-white',
              idleCls: 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-800',
            },
            {
              id: 'closed' as CasesViewMode,
              label: 'مختومه',
              count: counts.closed,
              icon: <CheckCircle2 className="h-4 w-4" />,
              activeBg: 'bg-emerald-600 text-white',
              idleCls: 'text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-800',
            },
            {
              id: 'withdrawn' as CasesViewMode,
              label: 'انصرافی',
              count: counts.withdrawn,
              icon: <Ban className="h-4 w-4" />,
              activeBg: 'bg-rose-600 text-white',
              idleCls: 'text-slate-600 hover:bg-rose-50/70 hover:text-rose-800',
            },
            {
              id: 'certificates' as CasesViewMode,
              label: 'گواهی‌ها',
              count: counts.totalCerts,
              icon: <Award className="h-4 w-4" />,
              activeBg: 'bg-teal-600 text-white',
              idleCls: 'text-teal-800 hover:bg-teal-50/80',
            },
            {
              id: 'register_code' as CasesViewMode,
              label: 'افزودن دستی',
              count: undefined as number | undefined,
              icon: <Hash className="h-4 w-4" />,
              activeBg: 'bg-violet-600 text-white',
              idleCls: 'text-slate-600 hover:bg-violet-50/70 hover:text-violet-800',
            },
          ].map((tab) => {
            const isTabActive = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => openCategoryList(tab.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap transition sm:px-3.5 ${
                  isTabActive ? `${tab.activeBg} shadow-2xs` : tab.idleCls
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="tabular-nums text-[11px] opacity-85">
                    ({toPersianDigits(tab.count)})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* ======================== 1. LANDING MENU ======================== */}
      {viewMode === 'menu' && simpleMode && (
        <div className="space-y-3">
          {/* 4 Clean Square Tiles: Icon + Short Title + Unboxed Count */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => openCategoryList('active')}
              className="group flex min-h-[132px] flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center transition hover:border-blue-400 active:scale-[0.98]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 transition group-hover:bg-[#1D5BF0] group-hover:text-white">
                <FolderOpen className="h-6 w-6" />
              </div>
              <span className="mt-3 text-xs font-extrabold text-slate-900 sm:text-sm">
                پرونده‌های جاری
              </span>
              <span className="tabular-nums mt-1 text-[11px] text-slate-500">
                {toPersianDigits(counts.active)} پرونده
              </span>
            </button>

            <button
              type="button"
              onClick={() => openCategoryList('closed')}
              className="group flex min-h-[132px] flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center transition hover:border-emerald-400 active:scale-[0.98]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-600 group-hover:text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <span className="mt-3 text-xs font-extrabold text-slate-900 sm:text-sm">
                پرونده‌های مختومه
              </span>
              <span className="tabular-nums mt-1 text-[11px] text-slate-500">
                {toPersianDigits(counts.closed)} پرونده
              </span>
            </button>

            <button
              type="button"
              onClick={() => openCategoryList('withdrawn')}
              className="group flex min-h-[132px] flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center transition hover:border-rose-400 active:scale-[0.98]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 transition group-hover:bg-rose-600 group-hover:text-white">
                <Ban className="h-6 w-6" />
              </div>
              <span className="mt-3 text-xs font-extrabold text-slate-900 sm:text-sm">
                پرونده‌های انصرافی
              </span>
              <span className="tabular-nums mt-1 text-[11px] text-slate-500">
                {toPersianDigits(counts.withdrawn)} پرونده
              </span>
            </button>

            <button
              type="button"
              onClick={() => openCategoryList('certificates')}
              className="group flex min-h-[132px] flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center transition hover:border-teal-400 active:scale-[0.98]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white">
                <Award className="h-6 w-6" />
              </div>
              <span className="mt-3 text-xs font-extrabold text-slate-900 sm:text-sm">
                همه گواهی‌ها
              </span>
              <span className="tabular-nums mt-1 text-[11px] text-slate-500">
                {toPersianDigits(counts.issuedCerts)} صادرشده از {toPersianDigits(counts.totalCerts)}
              </span>
            </button>
          </div>

          {/* Compact Vehicle & Motorcycle Release Tracking + Quick Request */}
          <div className="flex flex-col gap-2 rounded-2xl border border-cyan-200/90 bg-cyan-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white">
                <CarFront className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  ترخیص خودرو و موتورسیکلت
                </div>
                <div className="tabular-nums text-[10.5px] text-slate-600">
                  {toPersianDigits(vehicleReleaseCount)} پرونده ترخیص جاری · تکمیل مدارک و رفع توقیف
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onChangeViewMode('active');
                  setTrackFilter('vehicle_release');
                  setExpandedId(null);
                }}
                className="min-h-[36px] rounded-xl border border-cyan-300 bg-white px-3 text-xs font-bold text-cyan-800 hover:bg-cyan-50"
              >
                پیگیری ترخیص
              </button>
              {onOpenVehicleRelease && (
                <button
                  type="button"
                  onClick={onOpenVehicleRelease}
                  className="min-h-[36px] rounded-xl bg-cyan-600 px-3 text-xs font-bold text-white hover:bg-cyan-700"
                >
                  درخواست ترخیص
                </button>
              )}
            </div>
          </div>

          {/* Single Compact Manual Case Registration Row */}
          <button
            type="button"
            onClick={() => {
              onChangeViewMode('register_code');
              setFormError('');
            }}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-right transition hover:border-violet-400"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                <Hash className="h-4.5 w-4.5" />
              </div>
              <span className="text-xs font-extrabold text-slate-900 sm:text-sm">
                افزودن دستی پرونده
              </span>
            </div>
            <ChevronLeft className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      )}

      {viewMode === 'menu' && !simpleMode && (
        <div className="space-y-4">
          {/* Top Overview Header */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                    پرونده‌های من در کلانتری مجازی (سپهر)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    بخش مورد نظر را انتخاب کنید یا از نوار بالا مستقیم وارد فهرست پرونده‌ها و بخش «همه گواهی‌ها» شوید.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openCategoryList('certificates')}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-extrabold text-teal-900 transition hover:bg-teal-100"
              >
                <Award className="h-4 w-4 text-teal-600" />
                <span>
                  {toPersianDigits(counts.issuedCerts)} گواهی صادرشده از{' '}
                  {toPersianDigits(counts.totalCerts)}
                </span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 4 Logo-Centric Primary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {/* 1. پرونده‌های جاری */}
            <button
              type="button"
              onClick={() => openCategoryList('active')}
              className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md focus:outline-none sm:p-6"
            >
              <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-blue-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D5BF0] to-[#1E40AF] text-white shadow-sm sm:h-14 sm:w-14">
                  <FolderOpen className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-blue-700 sm:mt-4 sm:text-base">
                پرونده‌های جاری
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                پرونده‌های در حال رسیدگی، احکام قضایی، مرجوعه قضایی و خدمات انتظامی
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold sm:mt-3">
                <span className="tabular-nums rounded-lg bg-blue-50 px-2.5 py-1 text-blue-800">
                  {toPersianDigits(counts.active)} پرونده
                </span>
                {counts.needsAttention > 0 && (
                  <span className="tabular-nums rounded-lg bg-amber-50 px-2 py-1 text-amber-800">
                    {toPersianDigits(counts.needsAttention)} نیازمند پیگیری
                  </span>
                )}
              </div>
            </button>

            {/* 2. پرونده‌های مختومه */}
            <button
              type="button"
              onClick={() => openCategoryList('closed')}
              className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md focus:outline-none sm:p-6"
            >
              <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-emerald-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm sm:h-14 sm:w-14">
                  <CheckCircle2 className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-emerald-700 sm:mt-4 sm:text-base">
                پرونده‌های مختومه
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                پرونده‌های تکمیل‌شده و گواهی‌های صادرشده با امکان دریافت نامه رسمی
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold sm:mt-3">
                <span className="tabular-nums rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-800">
                  {toPersianDigits(counts.closed)} پرونده
                </span>
                {counts.pendingSurveys > 0 && (
                  <span className="tabular-nums rounded-lg bg-indigo-50 px-2 py-1 text-indigo-800">
                    {toPersianDigits(counts.pendingSurveys)} نظرسنجی
                  </span>
                )}
              </div>
            </button>

            {/* 3. پرونده‌های انصرافی */}
            <button
              type="button"
              onClick={() => openCategoryList('withdrawn')}
              className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md focus:outline-none sm:p-6"
            >
              <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-rose-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-sm sm:h-14 sm:w-14">
                  <Ban className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-rose-700 sm:mt-4 sm:text-base">
                پرونده‌های انصرافی
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                سوابق پرونده‌هایی که با اعلام انصراف شهروند متوقف شده‌اند
              </p>
              <span className="tabular-nums mt-2.5 rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-800 sm:mt-3">
                {toPersianDigits(counts.withdrawn)} پرونده
              </span>
            </button>

            {/* 4. افزودن دستی پرونده */}
            <button
              type="button"
              onClick={() => {
                onChangeViewMode('register_code');
                setFormError('');
              }}
              className="group flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md focus:outline-none sm:p-6"
            >
              <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                <span className="absolute -top-1 -right-1 h-14 w-14 -rotate-12 rounded-2xl bg-violet-100 transition-transform duration-150 group-hover:-rotate-6 sm:h-16 sm:w-16" />
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm sm:h-14 sm:w-14">
                  <Hash className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
              <h3 className="mt-3.5 text-sm font-extrabold text-slate-900 group-hover:text-violet-700 sm:mt-4 sm:text-base">
                افزودن دستی پرونده
              </h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                اتصال پرونده‌های حضوری کلانتری به کلانتری مجازی (سپهر) به‌صورت دستی
              </p>
              <span className="mt-2.5 rounded-lg bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-800 sm:mt-3">
                افزودن پرونده حضوری
              </span>
            </button>
          </div>

          {/* Dedicated Car & Motorcycle Release Request / Tracking Strip */}
          <div className="flex flex-col gap-3 rounded-3xl border border-cyan-200 bg-gradient-to-l from-cyan-50/80 via-white to-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-600 text-white shadow-xs">
                <CarFront className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  درخواست و پیگیری ترخیص خودرو و موتورسیکلت (تکمیل پرونده پارکینگ)
                </h3>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  تشکیل و تکمیل پرونده وسیله نقلیه متوقف‌شده با ثبت علت توقیف و پیگیری ترخیص از پارکینگ ({toPersianDigits(vehicleReleaseCount)} پرونده جاری)
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onChangeViewMode('active');
                  setTrackFilter('vehicle_release');
                  setExpandedId(null);
                }}
                className="min-h-[40px] rounded-xl border border-cyan-300 bg-white px-3.5 text-xs font-bold text-cyan-800 transition hover:bg-cyan-50"
              >
                پیگیری پرونده‌های ترخیص ({toPersianDigits(vehicleReleaseCount)})
              </button>
              {onOpenVehicleRelease && (
                <button
                  type="button"
                  onClick={onOpenVehicleRelease}
                  className="min-h-[40px] rounded-xl bg-cyan-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-cyan-700"
                >
                  ثبت درخواست جدید ترخیص
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================== 2. ALL CERTIFICATES DEDICATED TAB VIEW ======================== */}
      {viewMode === 'certificates' && (
        <div className="space-y-3.5">
          {simpleMode ? (
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  placeholder="جستجوی گواهی..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `همه (${toPersianDigits(counts.totalCerts)})` },
                  { id: 'issued', label: `صادرشده (${toPersianDigits(counts.issuedCerts)})` },
                  { id: 'pending', label: `در انتظار (${toPersianDigits(counts.pendingCerts)})` },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCertStatusFilter(st.id as typeof certStatusFilter)}
                    className={`min-h-[36px] rounded-xl px-3 text-xs font-bold transition ${
                      certStatusFilter === st.id
                        ? st.id === 'issued'
                          ? 'bg-emerald-600 text-white'
                          : st.id === 'pending'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    همه گواهی‌ها و معرفی‌نامه‌های من در کلانتری مجازی (سپهر)
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    مجموع {toPersianDigits(counts.totalCerts)} گواهی ({toPersianDigits(counts.issuedCerts)} صادرشده و آماده دریافت ·{' '}
                    {toPersianDigits(counts.pendingCerts)} در انتظار تایید کلانتری)
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  placeholder="جستجو با عنوان گواهی، شماره یا کد پرونده..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Status & Category Filter Controls */}
            <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: `همه (${toPersianDigits(counts.totalCerts)})` },
                  { id: 'issued', label: `صادرشده (${toPersianDigits(counts.issuedCerts)})` },
                  { id: 'pending', label: `در انتظار تایید (${toPersianDigits(counts.pendingCerts)})` },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCertStatusFilter(st.id as typeof certStatusFilter)}
                    className={`min-h-[34px] rounded-lg px-3 text-[11px] font-bold transition ${
                      certStatusFilter === st.id
                        ? st.id === 'issued'
                          ? 'bg-emerald-600 text-white'
                          : st.id === 'pending'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: 'all', label: 'همه موضوعات' },
                  { id: 'transport_photo', label: 'حمل اثاثیه و عکس' },
                  { id: 'forensic', label: 'پزشکی قانونی' },
                  { id: 'insurance_vehicle', label: 'بیمه و خودرو' },
                  { id: 'fata_hamta', label: 'فتا و همتا' },
                  { id: 'lost_other', label: 'مفقودی و اداری' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCertCatFilter(cat.id as CertificateCategoryFilter)}
                    className={`min-h-[32px] shrink-0 rounded-lg border px-2.5 text-[11px] font-bold transition ${
                      certCatFilter === cat.id
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          )}

          {filteredCertificates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-bold text-slate-700">
                گواهی یا معرفی‌نامه‌ای مطابق این فیلتر پیدا نشد.
              </p>
              {!simpleMode && (
                <p className="mt-1 text-xs text-slate-500">
                  هنگام ثبت شکایت یا خدمت انتظامی می‌توانید در گام آخر، درخواست صدور گواهی مرتبط را فعال کنید.
                </p>
              )}
            </div>
          ) : (
            <div className={simpleMode ? 'space-y-2.5' : 'space-y-3'}>
              {filteredCertificates.map(({ key, trackedCase, certificate }) => {
                const isIssued = Boolean(certificate.issued);
                const isReturned = trackedCase.preliminaryStatus === 'returned_to_citizen';
                const isPendingStation = trackedCase.preliminaryStatus === 'pending_station';
                const certOpen = expandedCertKey === key;

                return (
                  <div
                    key={key}
                    className={`overflow-hidden rounded-2xl border bg-white transition ${
                      certOpen
                        ? isIssued
                          ? 'border-emerald-400 shadow-sm ring-1 ring-emerald-200/70'
                          : 'border-amber-400 shadow-sm ring-1 ring-amber-200/70'
                        : isIssued
                        ? 'border-slate-200/90 hover:border-emerald-300'
                        : 'border-slate-200/90 hover:border-amber-300'
                    }`}
                  >
                    {/* Clickable Slide Header Row */}
                    <button
                      type="button"
                      onClick={() => setExpandedCertKey(certOpen ? null : key)}
                      aria-expanded={certOpen}
                      className={`flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-right transition ${
                        certOpen
                          ? isIssued
                            ? 'bg-emerald-50/55'
                            : 'bg-amber-50/55'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <OrbitIconBadge
                          active={certOpen}
                          sizeCls="h-10 w-10"
                          radiusCls="rounded-xl"
                          innerCls={
                            isIssued
                              ? certOpen
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-700'
                              : certOpen
                              ? 'bg-amber-500 text-white'
                              : 'bg-amber-50 text-amber-700'
                          }
                        >
                          <Award className="h-5 w-5" />
                        </OrbitIconBadge>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                              {certificate.title}
                            </span>
                            {certificate.certificateCode && (
                              <span className="tabular-nums text-[11px] font-bold text-slate-500">
                                · شماره {certificate.certificateCode}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                            <span
                              className={`font-bold ${
                                isIssued ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {isIssued
                                ? 'صادرشده · آماده دریافت'
                                : isReturned
                                ? 'در انتظار پاسخ تکمیلی شما'
                                : 'در انتظار تایید کلانتری'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{trackedCase.title}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{trackedCase.trackingCode}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`hidden text-[11px] font-bold sm:inline ${
                            certOpen ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          {certOpen ? 'جمع‌کردن' : 'مشاهده گواهی'}
                        </span>
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                            certOpen
                              ? 'bg-white text-blue-700 shadow-2xs ring-1 ring-slate-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              certOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </button>

                    {/* Slide-Reveal Certificate Content */}
                    {certOpen && (
                      <div className="sepehr-slide-reveal space-y-3 border-t border-slate-200/80 bg-gradient-to-b from-slate-50/60 to-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            {certificate.recipientAuthority && (
                              <span>
                                مرجع دریافت‌کننده:{' '}
                                <strong className="text-slate-900">
                                  {certificate.recipientAuthority}
                                </strong>
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-slate-400" />
                              <span>{trackedCase.station}</span>
                            </span>
                          </div>
                          <span className="tabular-nums inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              {isIssued && certificate.issuedAt
                                ? `تاریخ صدور: ${certificate.issuedAt}`
                                : `تاریخ درخواست: ${trackedCase.createdAt}`}
                            </span>
                          </span>
                        </div>

                        {certificate.summaryLines && certificate.summaryLines.length > 0 && (
                          <div className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-[11px] text-slate-600">
                            {certificate.summaryLines.map((line, lIdx) => (
                              <span key={lIdx}>
                                {line.label}:{' '}
                                <strong className="text-slate-900">{line.value}</strong>
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isIssued ? (
                              <button
                                type="button"
                                onClick={() => setCertificateTarget({ trackedCase, certificate })}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700"
                              >
                                <Award className="h-4 w-4" />
                                <span>مشاهده، چاپ و دانلود گواهی</span>
                              </button>
                            ) : isPendingStation && trackedCase.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => onApprovePreliminary(trackedCase.id)}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1D5BF0] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#1649C7]"
                              >
                                <ShieldCheck className="h-4 w-4" />
                                <span>ثبت تایید کلانتری و صدور گواهی</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => jumpToParentCase(trackedCase)}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-amber-700"
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>تکمیل پاسخ برای صدور گواهی</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => jumpToParentCase(trackedCase)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>مشاهده پرونده مرتبط</span>
                          </button>
                        </div>

                        {isIssued && (
                          <CaseSatisfactionSurvey
                            variant="certificate"
                            caseTitle={trackedCase.title}
                            station={trackedCase.station}
                            trackingCode={trackedCase.trackingCode}
                            subjectName={certificate.title}
                            existingSurvey={certificate.survey}
                            compact
                            dismissible
                            onSubmit={(survey) =>
                              onSubmitCertificateSurvey(trackedCase.id, certificate.id, survey)
                            }
                          />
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

      {/* ======================== 3. REGISTER CASE BY STATION CODE SUB-VIEW ======================== */}
      {viewMode === 'register_code' && (
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Hash className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                افزودن دستی پرونده به کلانتری مجازی (سپهر)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                اگر پرونده شما حضوری در کلانتری تشکیل شده، کد پرونده و محدوده نشانی خود را وارد کنید تا کلانتری حوزه استحفاظی به‌صورت خودکار تشخیص داده شده و پرونده به‌صورت دستی به فهرست شما اضافه شود.
              </p>
            </div>
          </div>

          <form onSubmit={handleManualSubmit} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-800">
                شماره کلاسه پرونده یا کد پیگیری کلانتری (در صورت خالی ماندن، خودکار صادر می‌شود)
              </label>
              <input
                type="text"
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value);
                  setFormError('');
                }}
                placeholder="مثلاً STC-10710101-14050825 یا ۱۴۰۵/۱۰۷/۴۸۲۹"
                className="tabular-nums mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-800">موضوع پرونده (از فهرست)</label>
                <select
                  value={manualCaseRef}
                  onChange={(e) => {
                    setManualCaseRef(e.target.value);
                    const found = SEPEHR_CASES.find((c) => c.code === e.target.value);
                    if (found) setManualTitle(found.shortTitle);
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">انتخاب موضوع پرونده (اختیاری)...</option>
                  {SEPEHR_CASES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.shortTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800">عنوان پرونده</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="مثلاً اجرای حکم فک پلمپ یا شکایت سرقت"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Address + Geographic Zone -> Auto Jurisdiction Assignment */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-800">
                    نشانی یا محله وقوع / سکونت
                  </label>
                  <input
                    type="text"
                    value={manualAddress}
                    onChange={(e) => {
                      setManualAddress(e.target.value);
                      const detected = detectStationByAddress(e.target.value);
                      if (detected) setManualZoneId(detected.id);
                    }}
                    placeholder="مثلاً تهرانپارس، ونک، ستارخان، فلسطین یا راه‌آهن..."
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800">
                    محدوده جغرافیایی (شمال، جنوب، شرق، غرب، مرکز)
                  </label>
                  <select
                    value={manualZoneId}
                    onChange={(e) => setManualZoneId(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {TEHRAN_STATIONS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.zoneTitle} ({z.areaHint.split('،').slice(0, 2).join('،')})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900">
                  <Lock className="h-3.5 w-3.5 text-blue-600" />
                  <span>کلانتری حوزه استحفاظی (تعیین خودکار سامانه):</span>
                </span>
                <strong className="font-extrabold text-blue-950">
                  {manualStationObj.station}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-800">تاریخ ثبت در کلانتری</label>
                <input
                  type="text"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  placeholder="۱۴۰۵/۰۸/۲۵"
                  className="tabular-nums mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800">وضعیت پرونده در کلانتری</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setManualStatus('active')}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                      manualStatus === 'active'
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FolderOpen className="h-4 w-4" />
                    <span>جاری</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualStatus('closed')}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                      manualStatus === 'closed'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>مختومه</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800">توضیحات یا شماره نامه (اختیاری)</label>
              <textarea
                rows={2}
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="مثلاً شماره شعبه دادسرا، نام افسر پرونده یا توضیح کوتاه..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {formError && <p className="text-xs font-bold text-rose-600">{formError}</p>}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1D5BF0] px-6 text-xs font-bold text-white shadow-sm transition hover:bg-[#1649C7]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>ثبت و اتصال پرونده به کلانتری مجازی (سپهر)</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================== 4. RECORD LIST VIEW (ACTIVE / CLOSED / WITHDRAWN) ======================== */}
      {(viewMode === 'active' || viewMode === 'closed' || viewMode === 'withdrawn') && (
        <div className={simpleMode ? 'space-y-3' : 'space-y-4'}>
          {/* Section Title Banner + Search + Track Filter */}
          {simpleMode ? (
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="جستجو با کد، عنوان یا کلانتری..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {viewMode === 'active' && (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    { id: 'all', label: 'همه' },
                    { id: 'complaint', label: 'شکایت' },
                    { id: 'vehicle_release', label: 'ترخیص خودرو/موتور' },
                    { id: 'judicial_order', label: 'احکام قضایی' },
                    { id: 'judicial_referral', label: 'مرجوعه قضایی' },
                    { id: 'police_service', label: 'خدمات انتظامی' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTrackFilter(opt.id as typeof trackFilter)}
                      className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-bold transition ${
                        trackFilter === opt.id
                          ? 'bg-[#1D5BF0] text-white'
                          : 'border border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${
                    viewMode === 'active'
                      ? 'bg-blue-600'
                      : viewMode === 'closed'
                      ? 'bg-emerald-600'
                      : 'bg-rose-600'
                  }`}
                >
                  {viewMode === 'active' ? (
                    <FolderOpen className="h-5 w-5" />
                  ) : viewMode === 'closed' ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Ban className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    {viewMode === 'active'
                      ? 'پرونده‌های جاری من در کلانتری مجازی (سپهر)'
                      : viewMode === 'closed'
                      ? 'پرونده‌های مختومه من'
                      : 'پرونده‌های انصرافی من'}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    مرتب‌شده از جدیدترین پرونده در بالا · برای مشاهده روند پرونده، گواهی‌ها و تاریخچه روی هر ردیف بزنید.
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="جستجو با کد، عنوان، کلانتری..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Colorful Track Filter Bar on Active Cases */}
            {viewMode === 'active' && (
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-3">
                {[
                  { id: 'all', label: 'همه پرونده‌های جاری', activeCls: 'bg-slate-900 text-white' },
                  { id: 'complaint', label: 'شکایت و اعلام جرم', activeCls: 'bg-blue-600 text-white' },
                  {
                    id: 'vehicle_release',
                    label: `ترخیص خودرو و موتور (${toPersianDigits(vehicleReleaseCount)})`,
                    activeCls: 'bg-cyan-600 text-white',
                  },
                  {
                    id: 'judicial_order',
                    label: 'احکام قضایی (جلب، پلمپ...)',
                    activeCls: 'bg-violet-600 text-white',
                  },
                  {
                    id: 'judicial_referral',
                    label: 'مرجوعه قضایی',
                    activeCls: 'bg-purple-600 text-white',
                  },
                  {
                    id: 'police_service',
                    label: 'خدمات انتظامی و گواهی',
                    activeCls: 'bg-teal-600 text-white',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTrackFilter(opt.id as typeof trackFilter)}
                    className={`min-h-[34px] shrink-0 rounded-lg px-3 text-[11px] font-bold transition ${
                      trackFilter === opt.id
                        ? opt.activeCls
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Single-Column Newest-First Collapsible Records */}
          {visibleList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-bold text-slate-700">
                {viewMode === 'active'
                  ? 'پرونده جاری با این فیلتر پیدا نشد.'
                  : viewMode === 'closed'
                  ? 'هنوز پرونده مختومه‌ای ثبت نشده است.'
                  : 'هیچ پرونده انصرافی وجود ندارد.'}
              </p>
              {!simpleMode && (
                <p className="mt-1 text-xs text-slate-500">
                  می‌توانید از بخش ثبت شکایت یا خدمات انتظامی درخواست جدید ثبت کنید یا پرونده حضوری را به‌صورت دستی اضافه نمایید.
                </p>
              )}
            </div>
          ) : (
            <div className={simpleMode ? 'space-y-2' : 'space-y-3'}>
              {visibleList.map((item) => {
                const isExpanded = expandedId === item.id;
                const visual = getCaseStageVisualInfo(item);
                const timelineEvents = item.timeline || [];
                const activeSection = activeCaseSection[item.id] ?? null;

                const requestedCerts = (item.certificates || []).filter(
                  (c) => c.requested !== false
                );
                const issuedCerts = requestedCerts.filter((c) => c.issued);
                const pendingCerts = requestedCerts.filter((c) => !c.issued);
                const hasCertSection =
                  requestedCerts.length > 0 ||
                  (isTheftInsuranceCase(item.caseTypeCode, item.relatedCaseCodes) &&
                    item.status !== 'withdrawn');
                const attStats = getCaseAttendanceStats(item);

                return (
                  <article
                    key={item.id}
                    className={`overflow-hidden rounded-2xl border bg-white transition ${
                      visual.isReturned
                        ? 'border-amber-300'
                        : isExpanded
                        ? 'border-blue-400 shadow-sm ring-1 ring-blue-100'
                        : 'border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    {/* COLLAPSED / ALWAYS-VISIBLE RECORD HEADER ROW (CLICK TO EXPAND) */}
                    {simpleMode ? (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        aria-expanded={isExpanded}
                        className={`flex min-h-[64px] w-full items-center justify-between gap-2.5 px-3.5 py-3 text-right transition focus:outline-none ${
                          isExpanded ? 'bg-blue-50/35' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <OrbitIconBadge
                            active={false}
                            sizeCls="h-10 w-10"
                            radiusCls="rounded-xl"
                            innerCls={
                              visual.isReturned
                                ? 'bg-amber-50 text-amber-700'
                                : item.status === 'closed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : item.status === 'withdrawn'
                                ? 'bg-rose-50 text-rose-700'
                                : isExpanded
                                ? 'bg-[#1D5BF0] text-white'
                                : 'bg-blue-50 text-blue-700'
                            }
                          >
                            {visual.isReturned ? (
                              <AlertTriangle className="h-4.5 w-4.5" />
                            ) : item.status === 'closed' ? (
                              <CheckCircle2 className="h-4.5 w-4.5" />
                            ) : item.status === 'withdrawn' ? (
                              <Ban className="h-4.5 w-4.5" />
                            ) : (
                              <FolderOpen className="h-4.5 w-4.5" />
                            )}
                          </OrbitIconBadge>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                              {item.title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                              <span
                                className={
                                  visual.isReturned
                                    ? 'font-bold text-amber-700'
                                    : item.status === 'closed'
                                    ? 'font-semibold text-emerald-700'
                                    : item.status === 'withdrawn'
                                    ? 'font-semibold text-rose-700'
                                    : 'font-semibold text-blue-700'
                                }
                              >
                                {visual.primaryLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span dir="ltr" className="tabular-nums font-bold text-slate-700">
                                {item.trackingCode}
                              </span>
                              {issuedCerts.length > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-teal-700">
                                    {toPersianDigits(issuedCerts.length)} گواهی آماده
                                  </span>
                                </>
                              )}
                              {attStats.shouldPromptCitizenSurvey && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-extrabold text-amber-700">
                                    نظرسنجی مراجعه حضوری
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <ChevronDown
                          className={`h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform ${
                            isExpanded ? 'rotate-180 text-blue-600' : ''
                          }`}
                        />
                      </button>
                    ) : (
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      aria-expanded={isExpanded}
                      className={`flex w-full items-stretch text-right transition focus:outline-none ${
                        isExpanded ? 'bg-blue-50/35' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-1 flex-col gap-2.5 p-4">
                        {/* Top Row: Dynamic Colorful Stage Label + Track Tag + Quick Alerts */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <OrbitIconBadge
                              active={false}
                              sizeCls="h-7 w-7"
                              radiusCls="rounded-lg"
                              innerCls={
                                visual.isReturned
                                  ? 'bg-amber-100 text-amber-700'
                                  : item.status === 'closed'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : item.status === 'withdrawn'
                                  ? 'bg-rose-100 text-rose-700'
                                  : isExpanded
                                  ? 'bg-[#1D5BF0] text-white'
                                  : 'bg-blue-100 text-blue-700'
                              }
                            >
                              {visual.isReturned ? (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              ) : item.status === 'closed' ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : item.status === 'withdrawn' ? (
                                <Ban className="h-3.5 w-3.5" />
                              ) : (
                                <FolderOpen className="h-3.5 w-3.5" />
                              )}
                            </OrbitIconBadge>

                            <span
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${visual.labelCls}`}
                            >
                              <span className={`h-2 w-2 rounded-full ${visual.dotCls}`} />
                              <span>{visual.primaryLabel}</span>
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${visual.trackTagCls}`}
                            >
                              {visual.track === 'judicial_order' ? (
                                <Gavel className="h-3 w-3" />
                              ) : visual.track === 'judicial_referral' ? (
                                <Scale className="h-3 w-3" />
                              ) : visual.track === 'police_service' ? (
                                <Briefcase className="h-3 w-3" />
                              ) : (
                                <ShieldCheck className="h-3 w-3" />
                              )}
                              <span>{visual.trackLabel}</span>
                            </span>

                            {issuedCerts.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                <Award className="h-3 w-3" />
                                <span>
                                  {toPersianDigits(issuedCerts.length)} گواهی آماده دریافت
                                </span>
                              </span>
                            )}

                            {item.status === 'closed' && (
                              item.survey ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                  <span role="img" aria-hidden="true">
                                    {item.survey.emoji}
                                  </span>
                                  <span>نظر شما: {item.survey.ratingLabel}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                                  <span role="img" aria-hidden="true">
                                    🙂
                                  </span>
                                  <span>نظرسنجی پایان پرونده</span>
                                </span>
                              )
                            )}

                            {item.status === 'withdrawn' && (
                              item.survey ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                  <span role="img" aria-hidden="true">
                                    {item.survey.emoji}
                                  </span>
                                  <span>نظر شما: {item.survey.ratingLabel}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800">
                                  <span role="img" aria-hidden="true">
                                    📝
                                  </span>
                                  <span>نظرسنجی انصراف</span>
                                </span>
                              )
                            )}

                            {item.status === 'active' && item.inProgressSurvey && (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-800">
                                <span role="img" aria-hidden="true">
                                  {item.inProgressSurvey.emoji}
                                </span>
                                <span>بازخورد شما ثبت شد</span>
                              </span>
                            )}

                            {attStats.shouldPromptCitizenSurvey ? (
                              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                                <PhoneCall className="h-3 w-3 text-amber-700" />
                                <span>نظرسنجی مراجعه حضوری</span>
                              </span>
                            ) : (
                              attStats.totalVisitsCount > 0 && (
                                <span className="tabular-nums inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                                  <Building2 className="h-3 w-3 text-indigo-600" />
                                  <span>
                                    مراجعه حضوری: {toPersianDigits(attStats.totalVisitsCount)} بار
                                  </span>
                                </span>
                              )
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                            <span className="tabular-nums inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-800">
                              <span>کلاسه:</span>
                              <span dir="ltr" className="font-mono font-extrabold text-blue-900">
                                {item.trackingCode}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-blue-700">
                              <span>{isExpanded ? 'بستن' : 'مشاهده جزئیات'}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Middle Row: Case Title + Essential Metadata */}
                        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-slate-900 sm:text-[15px]">
                              {item.title}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                <span>{item.currentUnit || item.station}</span>
                              </span>
                              <span className="tabular-nums inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                <span>تاریخ ثبت: {item.createdAt}</span>
                              </span>
                              <span>
                                ·{' '}
                                {item.source === 'manual'
                                  ? 'افزودن دستی پرونده'
                                  : 'ثبت در کلانتری مجازی (سپهر)'}
                              </span>
                            </div>
                          </div>

                          {/* Mini Progress Fraction Hint */}
                          <div className="flex shrink-0 items-center gap-2">
                            <div className="flex items-center gap-1">
                              {visual.nodes.map((node, nIdx) => {
                                const done = nIdx < visual.activeIdx || visual.isClosed;
                                const active = nIdx === visual.activeIdx && !visual.isClosed;
                                return (
                                  <span
                                    key={node.id}
                                    className={`h-1.5 rounded-full transition-all ${
                                      active
                                        ? `w-5 ${visual.dotCls}`
                                        : done
                                        ? 'w-2.5 bg-emerald-500'
                                        : 'w-2 bg-slate-200'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                            <span className="tabular-nums text-[10px] font-bold text-slate-500">
                              مرحله {toPersianDigits(visual.activeIdx + 1)} از{' '}
                              {toPersianDigits(visual.nodes.length)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                    )}

                    {/* ======================== EXPANDED CASE RECORD CONTENT ======================== */}
                    {isExpanded && (
                      <div className="space-y-4 border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                        {/* TOP-OF-CASE CITIZEN IN-PERSON ATTENDANCE SURVEY (Triggered when officer logged phone call only without in-person request) */}
                        {attStats.shouldPromptCitizenSurvey && onRespondCitizenAttendanceSurvey && (
                          <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-l from-amber-50 via-white to-amber-50/40 p-4 shadow-2xs">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                                  <PhoneCall className="h-4.5 w-4.5" />
                                </div>
                                <div>
                                  <h4 className="text-xs font-extrabold text-amber-950 sm:text-sm">
                                    نظرسنجی مراجعه حضوری به کلانتری
                                  </h4>
                                  <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900/90">
                                    مأمور پرونده تماس تلفنی با شما ثبت کرده است (بدون ثبت دعوت حضوری در سیستم).
                                  </p>
                                </div>
                              </div>
                              {attStats.latestPhoneCall && (
                                <span className="tabular-nums rounded-lg border border-amber-200 bg-white px-2 py-0.5 text-[10.5px] font-bold text-amber-900">
                                  تماس: {attStats.latestPhoneCall.date} · {attStats.latestPhoneCall.time}
                                </span>
                              )}
                            </div>

                            {surveyStepByCase[item.id] !== 'ask_reason' ? (
                              <div className="mt-3 rounded-xl border border-amber-200/80 bg-white p-3">
                                <div className="text-xs font-extrabold text-slate-900">
                                  آیا به صورت حضوری برای پرونده خود به کلانتری مراجعه کردید؟
                                </div>
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSurveyStepByCase((prev) => ({
                                        ...prev,
                                        [item.id]: 'ask_reason',
                                      }));
                                      setSurveyReasonByCase((prev) => ({
                                        ...prev,
                                        [item.id]: prev[item.id] || CITIZEN_IN_PERSON_REASONS[0],
                                      }));
                                    }}
                                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-extrabold text-white transition hover:bg-amber-700"
                                  >
                                    <Check className="h-4 w-4" />
                                    <span>بله، حضوری مراجعه کردم</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRespondCitizenAttendanceSurvey(item.id, {
                                        visitedInPerson: false,
                                      })
                                    }
                                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                                  >
                                    <span>خیر، فقط تلفنی / غیرحضوری بود</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="mt-3 space-y-2.5 rounded-xl border border-amber-200 bg-white p-3">
                                <div className="text-xs font-extrabold text-slate-900">
                                  علت مراجعه حضوری خود به کلانتری را انتخاب و ثبت فرمایید:
                                </div>
                                <select
                                  value={surveyReasonByCase[item.id] || CITIZEN_IN_PERSON_REASONS[0]}
                                  onChange={(e) =>
                                    setSurveyReasonByCase((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                                >
                                  {CITIZEN_IN_PERSON_REASONS.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  value={surveyDetailByCase[item.id] || ''}
                                  onChange={(e) =>
                                    setSurveyDetailByCase((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="توضیح تکمیلی درباره علت مراجعه حضوری (اختیاری)..."
                                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                                />
                                <div className="flex flex-wrap justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSurveyStepByCase((prev) => ({
                                        ...prev,
                                        [item.id]: 'ask_visit',
                                      }))
                                    }
                                    className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600"
                                  >
                                    بازگشت
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onRespondCitizenAttendanceSurvey(item.id, {
                                        visitedInPerson: true,
                                        reasonCategory:
                                          surveyReasonByCase[item.id] || CITIZEN_IN_PERSON_REASONS[0],
                                        reasonDetail: surveyDetailByCase[item.id] || undefined,
                                      });
                                    }}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-extrabold text-white transition hover:bg-amber-700"
                                  >
                                    <Send className="h-3.5 w-3.5" />
                                    <span>ثبت علت مراجعه حضوری</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* COMPACT COLLAPSIBLE ATTENDANCE / CALL SUMMARY WHEN RECORDED OR ANSWERED */}
                        {!attStats.shouldPromptCitizenSurvey && attStats.records.length > 0 && (
                          <div className="overflow-hidden rounded-xl border border-indigo-200/80 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                setShowAttendanceSummaryByCase((prev) => ({
                                  ...prev,
                                  [item.id]: !prev[item.id],
                                }))
                              }
                              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-right text-xs transition hover:bg-indigo-50/40"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <Building2 className="h-4 w-4 shrink-0 text-indigo-600" />
                                <span className="font-extrabold text-slate-900">
                                  وضعیت تماس و مراجعه حضوری کلانتری
                                </span>
                                {attStats.totalVisitsCount > 0 ? (
                                  <span className="tabular-nums rounded-md bg-indigo-50 px-2 py-0.5 text-[10.5px] font-extrabold text-indigo-800">
                                    {toPersianDigits(attStats.totalVisitsCount)} مراجعه حضوری ثبت‌شده
                                  </span>
                                ) : (
                                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                                    تاییدشده: پیگیری غیرحضوری
                                  </span>
                                )}
                              </div>
                              {showAttendanceSummaryByCase[item.id] ? (
                                <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                              ) : (
                                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                              )}
                            </button>

                            {showAttendanceSummaryByCase[item.id] && (
                              <div className="space-y-2 border-t border-indigo-100 bg-indigo-50/25 p-3 text-[11px]">
                                {attStats.records.map((rec) => (
                                  <div
                                    key={rec.id}
                                    className="rounded-lg border border-slate-200/80 bg-white px-3 py-2"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                      <span className="font-extrabold text-slate-800">
                                        {rec.eventType === 'officer_in_person_request'
                                          ? 'دعوت مراجعه حضوری توسط مأمور'
                                          : rec.eventType === 'officer_phone_call'
                                          ? 'تماس تلفنی مأمور'
                                          : rec.eventType === 'citizen_reported_visit'
                                          ? 'مراجعه حضوری ثبت‌شده در نظرسنجی شهروند'
                                          : 'تایید پیگیری غیرحضوری شهروند'}
                                      </span>
                                      <span className="tabular-nums text-[10px] text-slate-500">
                                        {rec.date} · {rec.time}
                                      </span>
                                    </div>
                                    <div className="mt-1 text-slate-700">
                                      <strong>علت / شرح:</strong> {rec.reasonCategory}
                                      {rec.reasonDetail ? ` — ${rec.reasonDetail}` : ''}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {((item.relatedCaseTitles && item.relatedCaseTitles.length > 0) ||
                          (item.beneficiary &&
                            (!item.beneficiary.isSelf ||
                              Boolean(item.beneficiary.facePhotoDataUrl) ||
                              Boolean(item.beneficiary.faceVideoDataUrl)))) && (
                          <div className="flex flex-wrap gap-2">
                            {item.relatedCaseTitles && item.relatedCaseTitles.length > 0 && (
                              <div className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-800">
                                <Layers className="h-3.5 w-3.5 shrink-0" />
                                <span>موضوعات همراه: {item.relatedCaseTitles.join('، ')}</span>
                              </div>
                            )}
                            {item.beneficiary &&
                              (!item.beneficiary.isSelf ||
                                Boolean(item.beneficiary.facePhotoDataUrl) ||
                                Boolean(item.beneficiary.faceVideoDataUrl)) && (
                              <div className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-bold text-amber-950">
                                {item.beneficiary.faceVideoDataUrl ? (
                                  <video
                                    src={item.beneficiary.faceVideoDataUrl}
                                    poster={item.beneficiary.facePhotoDataUrl}
                                    controls
                                    playsInline
                                    className="h-16 w-24 shrink-0 rounded-xl border border-amber-300 bg-black object-cover"
                                  />
                                ) : (
                                  item.beneficiary.facePhotoDataUrl && (
                                    <img
                                      src={item.beneficiary.facePhotoDataUrl}
                                      alt={`تصویر چهره ${item.beneficiary.fullName}`}
                                      referrerPolicy="no-referrer"
                                      className="h-12 w-12 shrink-0 rounded-xl border border-amber-300 bg-white object-cover"
                                    />
                                  )
                                )}
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                                    <span>
                                      {!item.beneficiary.isSelf
                                        ? `ثبت‌شده برای: ${item.beneficiary.fullName}`
                                        : `احراز هویت متقاضی: ${item.beneficiary.fullName}`}{' '}
                                      (کد ملی:{' '}
                                      <span className="tabular-nums">
                                        {toPersianDigits(item.beneficiary.nationalId)}
                                      </span>
                                      )
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-medium text-amber-800">
                                    {item.beneficiary.birthDate && (
                                      <span className="tabular-nums">
                                        تاریخ تولد: {toPersianDigits(item.beneficiary.birthDate)}
                                      </span>
                                    )}
                                    {item.beneficiary.contactPhone && (
                                      <span className="tabular-nums">
                                        تلفن: {toPersianDigits(item.beneficiary.contactPhone)}
                                      </span>
                                    )}
                                    {item.beneficiary.faceVideoDataUrl ? (
                                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                                        <Video className="h-3 w-3" />
                                        <span>فیلم کوتاه احراز هویت و قرائت متن ثبت شد</span>
                                      </span>
                                    ) : (
                                      item.beneficiary.facePhotoDataUrl && (
                                        <span className="font-bold text-emerald-700">
                                          تصویر چهره با دوربین ثبت و احراز شده است
                                        </span>
                                      )
                                    )}
                                  </div>
                                  {item.beneficiary.faceVideoReadPrompt && (
                                    <div className="text-[10px] font-medium text-slate-600">
                                      متن قرائت‌شده: «{item.beneficiary.faceVideoReadPrompt}»
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* INTERACTIVE COLOR-CODED ACCORDION TABS (CLICK TO SLIDE OPEN / CLICK AGAIN TO COLLAPSE) */}
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 px-0.5 text-[11px] text-slate-500">
                            <span className="font-bold text-slate-700">
                              بخش‌های پرونده (برای باز و بسته شدن روی هر تب بزنید)
                            </span>
                            {activeSection && (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveCaseSection((prev) => ({ ...prev, [item.id]: null }))
                                }
                                className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                              >
                                <ChevronUp className="h-3.5 w-3.5" />
                                <span>بستن تب بازشده</span>
                              </button>
                            )}
                          </div>

                          <div
                            className={`grid gap-2 ${
                              hasCertSection ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
                            }`}
                          >
                            {[
                              {
                                id: 'progress' as CasePanelTab,
                                title: 'روند پرونده',
                                subtitle: `مرحله ${toPersianDigits(visual.activeIdx + 1)} از ${toPersianDigits(
                                  visual.nodes.length
                                )}`,
                                icon: <Layers className="h-4 w-4" />,
                                activeCardCls:
                                  'border-blue-400 bg-gradient-to-b from-blue-50 to-white text-blue-950 shadow-xs',
                                idleIconCls: 'bg-blue-50 text-blue-700',
                                activeIconCls: 'bg-[#1D5BF0] text-white',
                              },
                              {
                                id: 'history' as CasePanelTab,
                                title: 'تاریخچه',
                                subtitle: `${toPersianDigits(timelineEvents.length)} رویداد ثبت‌شده`,
                                icon: <History className="h-4 w-4" />,
                                activeCardCls:
                                  'border-violet-400 bg-gradient-to-b from-violet-50 to-white text-violet-950 shadow-xs',
                                idleIconCls: 'bg-violet-50 text-violet-700',
                                activeIconCls: 'bg-violet-600 text-white',
                              },
                              {
                                id: 'details' as CasePanelTab,
                                title: 'جزئیات',
                                subtitle: 'فرم و مشخصات کامل',
                                icon: <ClipboardList className="h-4 w-4" />,
                                activeCardCls:
                                  'border-cyan-400 bg-gradient-to-b from-cyan-50 to-white text-cyan-950 shadow-xs',
                                idleIconCls: 'bg-cyan-50 text-cyan-700',
                                activeIconCls: 'bg-cyan-600 text-white',
                              },
                              ...(hasCertSection
                                ? [
                                    {
                                      id: 'certificates' as CasePanelTab,
                                      title: 'گواهی‌ها',
                                      subtitle:
                                        requestedCerts.length > 0
                                          ? `${toPersianDigits(issuedCerts.length)} از ${toPersianDigits(
                                              requestedCerts.length
                                            )} صادرشده`
                                          : item.judicialConfirmed
                                          ? 'بیمه سرقت فعال است'
                                          : 'در انتظار مرجوعه قضایی',
                                      icon: <Award className="h-4 w-4" />,
                                      activeCardCls:
                                        'border-emerald-400 bg-gradient-to-b from-emerald-50 to-white text-emerald-950 shadow-xs',
                                      idleIconCls: 'bg-emerald-50 text-emerald-700',
                                      activeIconCls: 'bg-emerald-600 text-white',
                                    },
                                  ]
                                : []),
                            ].map((tab) => {
                              const isTabOpen = activeSection === tab.id;
                              return (
                                <div
                                  key={tab.id}
                                  className={`relative overflow-hidden rounded-2xl transition ${
                                    isTabOpen ? 'p-[2px] shadow-xs' : ''
                                  }`}
                                >
                                  {isTabOpen && (
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl"
                                    >
                                      <span className="sepehr-colorful-ring aspect-square min-h-[320%] min-w-[320%] shrink-0 rounded-full" />
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => toggleCaseSection(item.id, tab.id)}
                                    aria-expanded={isTabOpen}
                                    className={`group relative flex w-full items-center justify-between gap-2 p-2.5 text-right transition sm:p-3 ${
                                      isTabOpen
                                        ? `rounded-[14px] bg-white ${tab.activeCardCls.replace(/border-[^\s]+/g, '')}`
                                        : 'rounded-2xl border border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70'
                                    }`}
                                  >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                      <OrbitIconBadge
                                        active={false}
                                        sizeCls="h-9 w-9"
                                        radiusCls="rounded-xl"
                                        innerCls={isTabOpen ? tab.activeIconCls : tab.idleIconCls}
                                      >
                                        {tab.icon}
                                      </OrbitIconBadge>
                                      <div className="min-w-0">
                                        <div className="truncate text-xs font-extrabold">
                                          {tab.title}
                                        </div>
                                        <div className="tabular-nums truncate text-[10px] text-slate-500">
                                          {tab.subtitle}
                                        </div>
                                      </div>
                                    </div>
                                    <ChevronDown
                                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                                        isTabOpen ? 'rotate-180 text-slate-800' : ''
                                      }`}
                                    />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* A. INTERACTIVE 7-STAGE PROGRESS TAB (COLLAPSIBLE WITH SLIDE) */}
                        {activeSection === 'progress' &&
                        (() => {
                          const rawSelected = selectedStageByCase[item.id];
                          const inspectedIdx = Math.min(
                            Math.max(
                              typeof rawSelected === 'number' ? rawSelected : visual.activeIdx,
                              0
                            ),
                            visual.nodes.length - 1
                          );
                          const inspectedNode = visual.nodes[inspectedIdx];
                          const inspectedDone =
                            inspectedIdx < visual.activeIdx || visual.isClosed;
                          const inspectedCurrent =
                            inspectedIdx === visual.activeIdx && !visual.isClosed;

                          return (
                            <div className="sepehr-slide-reveal rounded-2xl border border-blue-200 bg-white p-4 shadow-2xs">
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Sparkles className="h-4 w-4 text-blue-600" />
                                  <h4 className="text-xs font-extrabold text-slate-900">
                                    روند پرونده ({toPersianDigits(visual.nodes.length)} مرحله)
                                  </h4>
                                  <span className="text-[10px] font-medium text-slate-400">
                                    · برای مشاهده جزئیات هر مرحله روی آن بزنید یا به چپ و راست اسکرول کنید
                                  </span>
                                </div>
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${visual.waitingForCls}`}
                                >
                                  <Clock className="h-3.5 w-3.5 shrink-0" />
                                  <span>{visual.waitingForLabel}</span>
                                </span>
                              </div>

                              <div className="overflow-x-auto pb-2">
                                <div className="relative flex min-w-[880px] items-start justify-between px-1 pt-2">
                                  {visual.nodes.map((node, idx) => {
                                    const completed = idx < visual.activeIdx || visual.isClosed;
                                    const current = idx === visual.activeIdx && !visual.isClosed;
                                    const isInspected = idx === inspectedIdx;
                                    const accentStyle = getAccentNodeClasses(node.accent);
                                    const connectorFilled =
                                      idx < visual.activeIdx || visual.isClosed;

                                    return (
                                      <React.Fragment key={node.id}>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSelectedStageByCase((prev) => ({
                                              ...prev,
                                              [item.id]: idx,
                                            }))
                                          }
                                          aria-pressed={isInspected}
                                          className={`group relative z-10 flex w-[112px] shrink-0 flex-col items-center rounded-2xl p-1.5 text-center transition focus:outline-none ${
                                            isInspected
                                              ? 'bg-blue-50/80 ring-1 ring-blue-300'
                                              : 'hover:bg-slate-50'
                                          }`}
                                        >
                                          <OrbitIconBadge
                                            active={isInspected || current}
                                            sizeCls="h-10 w-10"
                                            radiusCls="rounded-2xl"
                                            innerCls={`border-2 shadow-2xs transition ${
                                              current
                                                ? accentStyle.activeBg
                                                : completed
                                                ? accentStyle.doneBg
                                                : 'border-slate-200 bg-slate-50 text-slate-400 group-hover:border-slate-300'
                                            }`}
                                          >
                                            {completed && !current ? (
                                              <Check className="h-4.5 w-4.5 stroke-[2.75]" />
                                            ) : (
                                              renderStageIcon(node.icon, 'h-4.5 w-4.5')
                                            )}
                                          </OrbitIconBadge>

                                          <span className="mt-1.5 text-[9px] font-bold text-slate-400">
                                            مرحله {toPersianDigits(node.stepNumber)}
                                          </span>

                                          <span
                                            className={`mt-0.5 text-[11px] leading-snug font-extrabold ${
                                              current
                                                ? accentStyle.text
                                                : completed
                                                ? 'text-slate-800'
                                                : isInspected
                                                ? 'text-blue-900'
                                                : 'text-slate-500'
                                            }`}
                                          >
                                            {node.label}
                                          </span>

                                          <span className="mt-0.5 text-[10px] leading-tight text-slate-500">
                                            {node.sublabel}
                                          </span>

                                          {node.date && (completed || current) && (
                                            <span className="tabular-nums mt-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                                              {node.date}
                                            </span>
                                          )}
                                        </button>

                                        {idx < visual.nodes.length - 1 && (
                                          <div className="mt-6 flex min-w-[20px] flex-1 items-center px-1">
                                            <div
                                              className={`h-1.5 w-full rounded-full transition-all ${
                                                connectorFilled
                                                  ? 'bg-gradient-to-l from-sky-500 via-indigo-500 to-emerald-500'
                                                  : 'bg-slate-200'
                                              }`}
                                            />
                                          </div>
                                        )}
                                      </React.Fragment>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Clickable Stage Details Panel */}
                              {inspectedNode && (
                                <div className="mt-3 rounded-xl border border-blue-200/80 bg-blue-50/45 p-3.5 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                        مرحله {toPersianDigits(inspectedNode.stepNumber)} از{' '}
                                        {toPersianDigits(visual.nodes.length)}
                                      </span>
                                      <span className="font-extrabold text-slate-900">
                                        {inspectedNode.detailTitle}
                                      </span>
                                    </div>
                                    <span
                                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${
                                        inspectedCurrent
                                          ? 'border-blue-300 bg-white text-blue-800'
                                          : inspectedDone
                                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                          : 'border-slate-200 bg-white text-slate-600'
                                      }`}
                                    >
                                      {inspectedCurrent
                                        ? 'مرحله فعلی پرونده'
                                        : inspectedDone
                                        ? 'انجام‌شده'
                                        : 'در نوبت مراحل آتی'}
                                    </span>
                                  </div>
                                  <p className="mt-2 leading-relaxed text-slate-700">
                                    {inspectedNode.detailText}
                                  </p>
                                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                                    <span>
                                      مرجع و اقدام‌کننده:{' '}
                                      <strong className="text-slate-800">
                                        {inspectedNode.actorLabel}
                                      </strong>
                                    </span>
                                    {inspectedNode.date && (
                                      <span className="tabular-nums">
                                        تاریخ ثبت: <strong>{inspectedNode.date}</strong>
                                        {inspectedNode.time ? ` · ساعت ${inspectedNode.time}` : ''}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}

                              <div
                                className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${visual.labelCls}`}
                              >
                                <div className="flex items-center gap-2 font-bold">
                                  <span
                                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${visual.dotCls}`}
                                  />
                                  <span>{visual.stageHint}</span>
                                </div>
                                <span className="text-[11px] font-semibold opacity-90">
                                  مرجع اولیه: {item.station}
                                </span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* A2. CONTEXTUAL OPTIONAL EMOJI SURVEY (CLOSED / WITHDRAWN / IN-PROGRESS) */}
                        {item.status === 'closed' && (
                          <CaseSatisfactionSurvey
                            variant="closed"
                            caseTitle={item.title}
                            station={item.station}
                            trackingCode={item.trackingCode}
                            existingSurvey={item.survey}
                            onSubmit={(survey) => onSubmitCaseSurvey(item.id, survey, 'final')}
                          />
                        )}

                        {item.status === 'withdrawn' && (
                          <CaseSatisfactionSurvey
                            variant="withdrawn"
                            caseTitle={item.title}
                            station={item.station}
                            trackingCode={item.trackingCode}
                            existingSurvey={item.survey}
                            dismissible
                            onSubmit={(survey) => onSubmitCaseSurvey(item.id, survey, 'final')}
                          />
                        )}

                        {item.status === 'active' && (
                          <CaseSatisfactionSurvey
                            variant="active_progress"
                            activeStageKind={
                              visual.isPendingPrelim
                                ? 'pending_station'
                                : visual.isReturned
                                ? 'returned_question'
                                : 'in_progress'
                            }
                            caseTitle={item.title}
                            station={item.station}
                            trackingCode={item.trackingCode}
                            subjectName={item.currentUnit || item.station}
                            existingSurvey={item.inProgressSurvey}
                            compact
                            dismissible
                            onSubmit={(survey) =>
                              onSubmitCaseSurvey(item.id, survey, 'in_progress')
                            }
                          />
                        )}

                        {/* B0. 110 REPORT NEWS CODE & FORENSIC MEDICINE -> PROSECUTOR BOX */}
                        {(item.is110Report || item.case110NewsCode) && (
                          <div className="space-y-2.5 rounded-2xl border border-sky-200 bg-sky-50/75 p-4 text-xs text-sky-950">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 font-extrabold">
                                <PhoneCall className="h-4 w-4 text-sky-700" />
                                <span>گزارش فوریتی ۱۱۰ و پیگیری پزشکی قانونی</span>
                              </div>
                              {item.case110NewsCode && (
                                <span className="tabular-nums rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-sky-900">
                                  کد خبر پیامک‌شده: {item.case110NewsCode}
                                </span>
                              )}
                            </div>

                            {item.sms110SentAt && (
                              <div className="text-[11px] text-sky-800">
                                پیامک کد خبر در تاریخ <strong className="tabular-nums">{item.sms110SentAt}</strong> به شماره همراه متقاضی ارسال گردید.
                              </div>
                            )}

                            {item.forensicStage === 'code_sms_sent' && onUploadForensicCertificate && (
                              <div className="space-y-2 rounded-xl border border-sky-200 bg-white p-3">
                                <p className="text-[11px] leading-relaxed text-slate-700">
                                  با ارائه <strong>کد خبر ({item.case110NewsCode})</strong> به مرکز پزشکی قانونی مراجعه کنید و پس از دریافت گواهی، تصویر یا فایل گواهی پزشکی قانونی را بارگذاری نمایید تا پرونده توسط افسر تحقیق برای دادسرا ارسال شود.
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-700">
                                    <Paperclip className="h-3.5 w-3.5" />
                                    <span>بارگذاری گواهی پزشکی قانونی</span>
                                    <input
                                      type="file"
                                      className="hidden"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) onUploadForensicCertificate(item.id, f.name);
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUploadForensicCertificate(
                                        item.id,
                                        `گواهی-پزشکی-قانونی-${item.case110NewsCode || '110'}.pdf`
                                      )
                                    }
                                    className="min-h-[38px] rounded-xl border border-sky-300 bg-sky-50 px-3 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
                                  >
                                    ثبت آزمایشی گواهی پزشکی قانونی
                                  </button>
                                </div>
                              </div>
                            )}

                            {item.forensicStage === 'citizen_uploaded_cert' && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-900">
                                <span>
                                  گواهی پزشکی قانونی ({item.forensicCertFileName}) پیوست شد · در نوبت ارسال به دادسرا توسط مأمور پرونده
                                </span>
                                {item.forensicUploadedAt && (
                                  <span className="tabular-nums text-[10px]">{item.forensicUploadedAt}</span>
                                )}
                              </div>
                            )}

                            {item.forensicStage === 'sent_to_prosecutor' && (
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-[11px] font-bold text-purple-900">
                                <span>
                                  پرونده ۱۱۰ به همراه گواهی پزشکی قانونی ({item.forensicCertFileName || 'پیوست'}) رسماً به دادسرا ارسال شد.
                                </span>
                                {item.prosecutorSentAt && (
                                  <span className="tabular-nums text-[10px]">{item.prosecutorSentAt}</span>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* B0b. SUBJECT MISMATCH REMAND ALERT (RETURNED BY OFFICER) */}
                        {item.subjectMismatchReturn && (
                          <div className="space-y-2.5 rounded-2xl border border-rose-300 bg-rose-50/85 p-4 text-xs text-rose-950">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 font-extrabold">
                                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-rose-600" />
                                <span>مرجوعی کلانتری بابت عدم تطابق موضوع پرونده</span>
                              </div>
                              <span className="tabular-nums text-[10px] font-bold text-rose-700">
                                {item.subjectMismatchReturn.returnedBy} · {item.subjectMismatchReturn.returnedAt}
                              </span>
                            </div>

                            <p className="rounded-xl border border-rose-200 bg-white p-3 text-xs leading-relaxed text-slate-800">
                              {item.subjectMismatchReturn.reason}
                            </p>

                            {item.subjectMismatchReturn.suggestedCaseTitle && (
                              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-[11px] font-bold text-emerald-900">
                                موضوع صحیح پیشنهادی کلانتری:{' '}
                                <strong>
                                  {item.subjectMismatchReturn.suggestedCaseTitle} (
                                  {item.subjectMismatchReturn.suggestedCaseCode})
                                </strong>
                              </div>
                            )}

                            {onResolveSubjectMismatch && (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  value={replyDrafts[item.id] || ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="توضیح تکمیلی شما (اختیاری)..."
                                  className="h-10 w-full rounded-xl border border-rose-200 bg-white px-3 text-xs focus:border-blue-600 focus:outline-none"
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                  {item.subjectMismatchReturn.suggestedCaseCode && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onResolveSubjectMismatch(
                                          item.id,
                                          true,
                                          (replyDrafts[item.id] || '').trim()
                                        );
                                        setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
                                      }}
                                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      <span>پذیرش موضوع صحیح و ارسال مجدد</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onResolveSubjectMismatch(
                                        item.id,
                                        false,
                                        (replyDrafts[item.id] || '').trim() ||
                                          'توضیحات متقاضی ثبت و جهت بررسی مجدد به کلانتری ارسال شد.'
                                      );
                                      setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
                                    }}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
                                  >
                                    <Send className="h-3.5 w-3.5" />
                                    <span>ارسال توضیح بدون تغییر موضوع</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* B1. RETURNED-TO-CITIZEN QUESTION ALERT & REPLY BOX */}
                        {visual.isReturned && !item.subjectMismatchReturn && item.returnedQuestion && (
                          <div className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                            <div className="flex items-start gap-2 font-extrabold">
                              <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-600" />
                              <span>پرونده از کلانتری برای سوال تکمیلی به شما برگشته است:</span>
                            </div>
                            <p className="rounded-xl border border-amber-200 bg-white p-3 text-xs leading-relaxed text-slate-800">
                              {item.returnedQuestion}
                            </p>
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <input
                                type="text"
                                value={replyDrafts[item.id] || ''}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                                placeholder="پاسخ یا توضیح تکمیلی خود را بنویسید..."
                                className="h-10 flex-1 rounded-xl border border-amber-300 bg-white px-3 text-xs focus:border-blue-600 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const txt =
                                    (replyDrafts[item.id] || '').trim() ||
                                    'پاسخ و توضیحات تکمیلی شاکی ثبت و ارسال گردید.';
                                  onReplyToQuestion(item.id, txt);
                                  setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
                                }}
                                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-bold text-white transition hover:bg-amber-700"
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>ارسال پاسخ به کلانتری</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* B2. STATION PRELIMINARY APPROVAL SIMULATION BAR */}
                        {visual.isPendingPrelim && item.status === 'active' && (
                          <div className="flex flex-col gap-3 rounded-2xl border border-sky-200 bg-sky-50/90 p-3.5 text-xs text-sky-950 sm:flex-row sm:items-center sm:justify-between">
                            <div className="space-y-0.5">
                              <div className="font-extrabold">
                                پرونده در کلانتری مجازی (سپهر) ثبت شده و در انتظار تایید کلانتری است
                              </div>
                              <p className="text-[11px] text-sky-800">
                                پس از تایید کلانتری، وضعیت به «جاری · ثبت‌شده در کلانتری» تغییر یافته و گواهی‌های درخواستی زیر همین پرونده و در تب «همه گواهی‌ها» فعال می‌شوند.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onApprovePreliminary(item.id)}
                              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700"
                            >
                              <ShieldCheck className="h-4 w-4" />
                              <span>ثبت تایید کلانتری (نهایی‌سازی)</span>
                            </button>
                          </div>
                        )}

                        {/* C. CERTIFICATES & THEFT INSURANCE TAB PANEL (SLIDE-REVEAL & COLLAPSIBLE) */}
                        {activeSection === 'certificates' && (
                          <div className="sepehr-slide-reveal space-y-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
                            {isTheftInsuranceCase(item.caseTypeCode, item.relatedCaseCodes) &&
                              !(item.certificates || []).some(
                                (c) => c.id === 'CERT-INSURANCE' && c.requested !== false
                              ) &&
                              item.status !== 'withdrawn' && (
                                <div
                                  className={`rounded-xl border p-3.5 ${
                                    item.judicialConfirmed
                                      ? 'border-emerald-200 bg-emerald-50/60'
                                      : 'border-slate-200 bg-slate-50/90'
                                  }`}
                                >
                                  {!item.judicialConfirmed ? (
                                    <div className="flex items-start gap-3">
                                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                                        <Lock className="h-4.5 w-4.5" />
                                      </div>
                                      <div className="space-y-1 text-xs">
                                        <div className="font-extrabold text-slate-800">
                                          درخواست گواهی بیمه سرقت (قفل تا تایید مرجع قضایی)
                                        </div>
                                        <p className="leading-relaxed text-slate-600">
                                          امکان ثبت درخواست گواهی بیمه سرقت تنها پس از بررسی و تایید پرونده توسط قوه قضاییه (ثبت وضعیت مرجوعه قضایی و تایید در مرحله ۶) فعال می‌گردد.
                                        </p>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="space-y-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-950">
                                          <ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />
                                          <span>
                                            تایید مرجع قضایی ثبت شد · درخواست گواهی بیمه سرقت فعال است
                                          </span>
                                        </div>
                                        {item.judicialConfirmedAt && (
                                          <span className="tabular-nums text-[10px] font-bold text-emerald-700">
                                            تاریخ تایید قضایی: {item.judicialConfirmedAt}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                        <select
                                          value={
                                            insCompanyDrafts[item.id] ??
                                            item.vehicleSmartInfo?.insurance?.companyName ??
                                            'بیمه ایران'
                                          }
                                          onChange={(e) =>
                                            setInsCompanyDrafts((prev) => ({
                                              ...prev,
                                              [item.id]: e.target.value,
                                            }))
                                          }
                                          className="h-10 flex-1 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
                                        >
                                          {[
                                            'بیمه ایران',
                                            'بیمه آسیا',
                                            'بیمه دانا',
                                            'بیمه البرز',
                                            'بیمه پارسیان',
                                            'بیمه پاسارگاد',
                                            'بیمه ملت',
                                            'بیمه سرمد',
                                            'سایر شرکت‌های بیمه',
                                          ].map((co) => (
                                            <option key={co} value={co}>
                                              {co}
                                            </option>
                                          ))}
                                        </select>
                                        {onRequestTheftInsuranceCertificate && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const chosenCo =
                                                insCompanyDrafts[item.id] ??
                                                item.vehicleSmartInfo?.insurance?.companyName ??
                                                'بیمه ایران';
                                              onRequestTheftInsuranceCertificate(item.id, chosenCo);
                                            }}
                                            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-emerald-700"
                                          >
                                            <Award className="h-4 w-4" />
                                            <span>ثبت درخواست گواهی بیمه سرقت</span>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                            {requestedCerts.length > 0 && (
                              <>
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                  <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                                    <Award className="h-4.5 w-4.5 text-emerald-600" />
                                    <span>گواهی‌ها و معرفی‌نامه‌های مرتبط (برای مشاهده روی هر مورد بزنید)</span>
                                  </div>
                                  <span className="text-[10px] font-bold text-slate-500">
                                    {issuedCerts.length > 0
                                      ? 'تایید کلانتری انجام شد · آماده مشاهده و چاپ'
                                      : 'در انتظار تایید کلانتری جهت صدور گواهی'}
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {issuedCerts.map((cert) => {
                                    const inCertOpen = expandedInCaseCertKey[item.id] === cert.id;
                                    return (
                                      <div
                                        key={cert.id}
                                        className={`overflow-hidden rounded-xl border transition ${
                                          inCertOpen
                                            ? 'border-emerald-400 bg-emerald-50/50 shadow-2xs'
                                            : 'border-emerald-200 bg-emerald-50/25 hover:border-emerald-300'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedInCaseCertKey((prev) => ({
                                              ...prev,
                                              [item.id]: inCertOpen ? null : cert.id,
                                            }))
                                          }
                                          aria-expanded={inCertOpen}
                                          className="flex w-full items-center justify-between gap-2.5 p-3 text-right"
                                        >
                                          <div className="flex min-w-0 items-center gap-2.5">
                                            <OrbitIconBadge
                                              active={inCertOpen}
                                              sizeCls="h-8 w-8"
                                              radiusCls="rounded-lg"
                                              innerCls={
                                                inCertOpen
                                                  ? 'bg-emerald-600 text-white'
                                                  : 'bg-emerald-100 text-emerald-800'
                                              }
                                            >
                                              <Award className="h-4 w-4" />
                                            </OrbitIconBadge>
                                            <div className="min-w-0">
                                              <div className="truncate text-xs font-extrabold text-emerald-950">
                                                {cert.title}
                                              </div>
                                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] font-bold text-emerald-700">
                                                <span>صادر شد</span>
                                                {cert.certificateCode && (
                                                  <span className="tabular-nums text-emerald-800">
                                                    · شماره گواهی: {cert.certificateCode}
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                          <ChevronDown
                                            className={`h-4 w-4 shrink-0 text-emerald-700 transition-transform duration-200 ${
                                              inCertOpen ? 'rotate-180' : ''
                                            }`}
                                          />
                                        </button>

                                        {inCertOpen && (
                                          <div className="sepehr-slide-reveal space-y-3 border-t border-emerald-200/80 bg-white/90 p-3.5">
                                            {cert.recipientAuthority && (
                                              <div className="text-[11px] text-emerald-900">
                                                مرجع دریافت‌کننده:{' '}
                                                <strong>{cert.recipientAuthority}</strong>
                                              </div>
                                            )}
                                            {cert.summaryLines && cert.summaryLines.length > 0 && (
                                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-700">
                                                {cert.summaryLines.map((line, lIdx) => (
                                                  <span key={lIdx}>
                                                    {line.label}:{' '}
                                                    <strong className="text-slate-900">
                                                      {line.value}
                                                    </strong>
                                                  </span>
                                                ))}
                                              </div>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setCertificateTarget({ trackedCase: item, certificate: cert })
                                              }
                                              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                                            >
                                              <Award className="h-4 w-4" />
                                              <span>مشاهده و دریافت گواهی</span>
                                              <ChevronLeft className="h-3.5 w-3.5" />
                                            </button>

                                            <CaseSatisfactionSurvey
                                              variant="certificate"
                                              caseTitle={item.title}
                                              station={item.station}
                                              trackingCode={item.trackingCode}
                                              subjectName={cert.title}
                                              existingSurvey={cert.survey}
                                              compact
                                              dismissible
                                              onSubmit={(survey) =>
                                                onSubmitCertificateSurvey(item.id, cert.id, survey)
                                              }
                                            />
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}

                                  {pendingCerts.map((cert) => {
                                    const inCertOpen = expandedInCaseCertKey[item.id] === cert.id;
                                    return (
                                      <div
                                        key={cert.id}
                                        className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50/60"
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedInCaseCertKey((prev) => ({
                                              ...prev,
                                              [item.id]: inCertOpen ? null : cert.id,
                                            }))
                                          }
                                          aria-expanded={inCertOpen}
                                          className="flex w-full items-center justify-between gap-2 p-3 text-right text-xs"
                                        >
                                          <div className="flex min-w-0 items-center gap-2.5">
                                            <OrbitIconBadge
                                              active={inCertOpen}
                                              sizeCls="h-8 w-8"
                                              radiusCls="rounded-lg"
                                              innerCls="bg-amber-100 text-amber-800"
                                            >
                                              <Clock className="h-4 w-4" />
                                            </OrbitIconBadge>
                                            <div className="min-w-0">
                                              <div className="truncate font-extrabold text-amber-950">
                                                {cert.title}
                                              </div>
                                              <div className="text-[10px] font-bold text-amber-800">
                                                در انتظار تایید کلانتری
                                              </div>
                                            </div>
                                          </div>
                                          <ChevronDown
                                            className={`h-4 w-4 shrink-0 text-amber-700 transition-transform duration-200 ${
                                              inCertOpen ? 'rotate-180' : ''
                                            }`}
                                          />
                                        </button>
                                        {inCertOpen && (
                                          <div className="sepehr-slide-reveal border-t border-amber-200/70 bg-white/80 p-3 text-[11px] text-amber-900">
                                            درخواست شما ثبت شده است؛ پس از تایید کلانتری، دکمه مشاهده و چاپ این گواهی در همین بخش فعال می‌شود.
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        {/* D1. CHRONOLOGICAL HISTORY PANEL (COLLAPSIBLE WITH SLIDE) */}
                        {activeSection === 'history' && (
                          <div className="sepehr-slide-reveal overflow-hidden rounded-2xl border border-violet-200 bg-white p-4 shadow-2xs sm:p-5">
                            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                              <div className="flex items-center gap-2 text-xs font-extrabold text-violet-950">
                                <History className="h-4 w-4 text-violet-600" />
                                <span>
                                  تاریخچه اقدامات و رویدادهای پرونده ({toPersianDigits(timelineEvents.length)})
                                </span>
                              </div>
                              <span className="tabular-nums text-[11px] font-semibold text-slate-500">
                                ثبت اولیه: {item.createdAt}
                              </span>
                            </div>

                            <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                              <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-[11px]">
                                <div className="text-slate-500">وضعیت تایید کلانتری</div>
                                <div className="mt-0.5 font-extrabold text-slate-900">
                                  {visual.isPendingPrelim
                                    ? 'در انتظار بررسی افسر ارجاع کلانتری'
                                    : visual.isWithdrawn
                                    ? 'انصراف ثبت‌شده'
                                    : 'تایید و ثبت نهایی در کلانتری'}
                                </div>
                              </div>
                              <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-[11px]">
                                <div className="text-slate-500">یگان و مرجع فعلی</div>
                                <div className="mt-0.5 font-extrabold text-blue-800">
                                  {item.currentUnit || item.station}
                                </div>
                              </div>
                              <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-[11px]">
                                <div className="text-slate-500">برگشت برای سوال تکمیلی</div>
                                <div
                                  className={`mt-0.5 font-extrabold ${
                                    visual.isReturned ? 'text-amber-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {visual.isReturned ? 'بله · منتظر پاسخ شما' : 'خیر · تکمیل است'}
                                </div>
                              </div>
                            </div>

                            {timelineEvents.length === 0 ? (
                              <p className="py-4 text-center text-xs text-slate-500">
                                هنوز رویدادی در تاریخچه این پرونده ثبت نشده است.
                              </p>
                            ) : (
                              <div className="relative space-y-3 pr-9">
                                <div
                                  className="absolute top-3 bottom-3 right-3.5 w-0.5 rounded-full bg-gradient-to-b from-sky-300 via-indigo-300 to-emerald-300"
                                  aria-hidden="true"
                                />

                                {timelineEvents.map((ev) => {
                                  const meta = getTimelineEventMeta(ev.actionStatus);
                                  return (
                                    <div key={ev.id} className="relative">
                                      <span
                                        className={`absolute top-2.5 -right-9 flex h-7 w-7 items-center justify-center rounded-xl shadow-xs ring-4 ring-white ${meta.iconBg}`}
                                      >
                                        {meta.icon}
                                      </span>

                                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-slate-300 hover:bg-white">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <h5 className="text-xs font-extrabold text-slate-900">
                                              {ev.title}
                                            </h5>
                                            <span
                                              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.badgeCls}`}
                                            >
                                              {meta.text}
                                            </span>
                                          </div>
                                          <span className="tabular-nums inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                            <Clock className="h-3 w-3" />
                                            {ev.date} · ساعت {ev.time}
                                          </span>
                                        </div>

                                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                                          <Building2 className="h-3 w-3 text-slate-400" />
                                          <span>{ev.unit}</span>
                                        </div>

                                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                          {ev.description}
                                        </p>

                                        {ev.questionFromStation && (
                                          <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
                                            <strong>سوال کلانتری: </strong>
                                            {ev.questionFromStation}
                                          </div>
                                        )}

                                        {ev.citizenReply && (
                                          <div className="mt-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] text-teal-950">
                                            <strong>پاسخ ارسال‌شده شما: </strong>
                                            {ev.citizenReply}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {/* D2. RECORDED FORM DETAILS PANEL (COLLAPSIBLE WITH SLIDE) */}
                        {activeSection === 'details' && (
                          <div className="sepehr-slide-reveal space-y-4 overflow-hidden rounded-2xl border border-cyan-200 bg-white p-4 shadow-2xs sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                              <div className="flex items-center gap-2 text-xs font-extrabold text-cyan-950">
                                <ClipboardList className="h-4 w-4 text-cyan-600" />
                                <span>جزئیات و اطلاعات ثبت‌شده پرونده</span>
                              </div>
                              <span className="tabular-nums text-[11px] font-semibold text-slate-500">
                                ثبت اولیه: {item.createdAt}
                              </span>
                            </div>

                            {item.vehicleSmartInfo && (
                              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 text-xs">
                                <div className="flex items-center gap-1.5 font-extrabold text-blue-950">
                                  <CarFront className="h-4 w-4 text-blue-600" />
                                  <span>استعلام هوشمند وسیله نقلیه و بیمه</span>
                                </div>
                                <div className="mt-1.5 text-slate-800">
                                  {item.vehicleSmartInfo.brandModel} (
                                  {item.vehicleSmartInfo.color} · مدل {item.vehicleSmartInfo.year}
                                  ) — پلاک:{' '}
                                  <strong className="tabular-nums">
                                    {item.vehicleSmartInfo.plateText}
                                  </strong>
                                </div>
                                <div
                                  className={`mt-1 font-bold ${
                                    item.vehicleSmartInfo.insurance.hasInsurance
                                      ? 'text-emerald-700'
                                      : 'text-rose-700'
                                  }`}
                                >
                                  {item.vehicleSmartInfo.insurance.alertMessage}
                                </div>
                                {!item.vehicleSmartInfo.insurance.hasInsurance &&
                                  item.vehicleSmartInfo.insurance.previousExpiryDate && (
                                    <div className="tabular-nums mt-1 text-[11px] font-bold text-amber-800">
                                      تاریخ انقضای بیمه‌نامه قبلی ثبت‌شده:{' '}
                                      {toPersianDigits(
                                        item.vehicleSmartInfo.insurance.previousExpiryDate
                                      )}
                                    </div>
                                  )}
                              </div>
                            )}

                            {item.filledDetails && item.filledDetails.length > 0 ? (
                              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {item.filledDetails
                                  .filter(
                                    (sec) =>
                                      !(
                                        requestedCerts.length > 0 &&
                                        sec.section.includes('گواهی‌ها')
                                      )
                                  )
                                  .map((sec, sIdx) => (
                                    <div
                                      key={sIdx}
                                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                                    >
                                      <h5 className="border-b border-slate-200 pb-2 text-xs font-extrabold text-blue-900">
                                        {sec.section}
                                      </h5>
                                      <dl className="mt-2.5 space-y-2 text-xs">
                                        {sec.items.map((row, rIdx) => (
                                          <div
                                            key={rIdx}
                                            className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3"
                                          >
                                            <dt className="text-slate-500">{row.label}</dt>
                                            <dd className="tabular-nums font-bold text-slate-900 sm:text-left">
                                              {row.value}
                                            </dd>
                                          </div>
                                        ))}
                                      </dl>
                                    </div>
                                  ))}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">
                                جزئیات تکمیلی برای این پرونده ثبت نشده است.
                              </p>
                            )}

                            {item.note && (
                              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                                <strong className="font-extrabold text-slate-900">
                                  توضیحات پرونده:{' '}
                                </strong>
                                {item.note}
                              </div>
                            )}

                            {item.withdrawalReason && (
                              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                                <strong className="font-extrabold">دلیل انصراف ثبت‌شده: </strong>
                                {item.withdrawalReason}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Inline Withdraw Confirmation Box */}
                        {withdrawTargetId === item.id && (
                          <div className="space-y-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs">
                            <div className="font-extrabold text-rose-900">
                              ثبت انصراف قطعی از ادامه این پرونده
                            </div>
                            <p className="text-[11px] leading-relaxed text-rose-800">
                              با تایید انصراف، این پرونده از فهرست پرونده‌های جاری خارج شده و به بخش «پرونده‌های انصرافی» منتقل می‌شود.
                            </p>
                            <input
                              type="text"
                              value={withdrawReason}
                              onChange={(e) => setWithdrawReason(e.target.value)}
                              placeholder="علت انصراف (اختیاری، مثلاً پیدا شدن وسیله یا رضایت طرفین)..."
                              className="h-10 w-full rounded-xl border border-rose-200 bg-white px-3 text-xs focus:border-rose-500 focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onWithdrawCase(item.id, withdrawReason.trim());
                                  setWithdrawTargetId(null);
                                  setWithdrawReason('');
                                  onChangeViewMode('withdrawn');
                                  setExpandedId(null);
                                }}
                                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                              >
                                تایید انصراف قطعی
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setWithdrawTargetId(null);
                                  setWithdrawReason('');
                                }}
                                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                              >
                                انصراف از بستن
                              </button>
                            </div>
                          </div>
                        )}

                        {/* E. DOCUMENT & CASE ACTION BAR */}
                        <div className="flex flex-col gap-2.5 border-t border-slate-200 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                            <button
                              type="button"
                              onClick={() => setPrintTarget(item)}
                              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#1649C7] sm:px-3.5"
                            >
                              <FileText className="h-4 w-4 shrink-0" />
                              <span>نامه رسمی پرونده</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setStatementTarget(item)}
                              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 sm:px-3.5"
                            >
                              <FileSignature className="h-4 w-4 shrink-0" />
                              <span>فرم اظهارات من</span>
                            </button>
                          </div>

                          {item.status === 'active' && withdrawTargetId !== item.id && (
                            <button
                              type="button"
                              onClick={() => setWithdrawTargetId(item.id)}
                              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                            >
                              <Ban className="h-3.5 w-3.5 shrink-0" />
                              <span>انصراف از پرونده</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Printable & Downloadable Official Case Letter Modal */}
      {printTarget && (
        <CasePrintSheet trackedCase={printTarget} onClose={() => setPrintTarget(null)} />
      )}

      {/* Printable & Downloadable Citizen Statement Form Modal */}
      {statementTarget && (
        <CitizenStatementSheet
          trackedCase={statementTarget}
          onClose={() => setStatementTarget(null)}
        />
      )}

      {/* Printable & Downloadable Issued Official Certificate Modal */}
      {certificateTarget && (
        <CertificatePrintSheet
          trackedCase={certificateTarget.trackedCase}
          certificate={certificateTarget.certificate}
          onClose={() => setCertificateTarget(null)}
        />
      )}
    </div>
  );
};
