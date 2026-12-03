import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  Paperclip,
  PhoneCall,
  AlertTriangle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileCheck2,
  Layers,
  Plus,
  X,
  UserCheck,
  QrCode,
  FolderOpen,
  RotateCcw,
  Save,
  FileText,
  Ban,
  ShieldAlert,
  Clock,
  MapPin,
  Edit3,
  Check,
  ChevronDown,
  LayoutGrid,
  AppWindow,
  Camera,
  Video,
  Trash2,
  Lock,
  Users,
} from 'lucide-react';
import type { SepehrUiMode } from '../App';
import {
  DYNAMIC_BLOCKS,
  ROLE_OPTIONS,
  SERVICE_ROLE_OPTIONS,
  SEPEHR_CASES,
  getCaseByCode,
} from '../data/sepehrCatalog';
import {
  generateCaseDossierCode,
  getCaseDossierPrefixInfo,
} from '../utils/caseDossierCode';
import { getStationById, TEHRAN_STATIONS, TehranStation } from '../data/stations';
import {
  BlockId,
  CaseFieldDef,
  CaseSurveyResponse,
  CaseWitnessInfo,
  FilledDetailSection,
  SepehrCaseDef,
  SepehrTrackedCase,
  SmartVehicleLookupResult,
} from '../types/sepehr';
import { LicensePlateInput } from './LicensePlateInput';
import { CasePrintSheet } from './CasePrintSheet';
import { CaseSatisfactionSurvey } from './CaseSatisfactionSurvey';
import { StationMapSelector } from './StationMapSelector';
import { SystemDateTimeBadge } from './SystemDateTimeBadge';
import { FaceCameraCaptureModal } from './FaceCameraCaptureModal';
import { getSystemDatePersian } from '../utils/dateTime';
import {
  buildInitialTimeline,
  getOfficialReferralDestination,
  lookupHamtaByImei,
  USER_SAKHA_ADDRESSES,
} from '../utils/smartSystems';
import {
  clearWizardDraft,
  loadWizardDraft,
  saveWizardDraft,
  SepehrWizardDraft,
} from '../utils/wizardDraft';
import {
  buildCertificateRecords,
  getAvailableLocationTypes,
  getContextualCertificateSpecs,
  getContextualDocuments,
  getDefaultLocationType,
  getFilteredFieldOptions,
  isFieldContextuallyVisible,
} from '../utils/sepehrRules';
import {
  formatNumberWithCommas,
  numberToPersianWords,
  toEnglishDigits,
  toPersianDigits,
  validateBankCard,
  validateIMEI,
  validateIranMobile,
  validateIranNationalId,
  validatePersianDateInput,
  validatePostalCode,
  validateSayadi,
  validateShaba,
} from '../utils/validators';

interface SepehrWizardProps {
  initialCase: SepehrCaseDef;
  initialForOther?: boolean;
  resumeDraft?: boolean;
  uiMode?: SepehrUiMode;
  onToggleUiMode?: () => void;
  onExit: () => void;
  onGoToCases: () => void;
  onCaseSubmitted: (trackedCase: SepehrTrackedCase) => void;
  onApprovePreliminary?: (id: string) => void;
  onWithdrawCase?: (id: string, reason: string) => void;
  onSubmitCaseSurvey?: (
    caseId: string,
    survey: CaseSurveyResponse,
    target?: 'final' | 'in_progress'
  ) => void;
  onWizardStepChange?: (step: number) => void;
  existingCaseCodes?: string[];
}

const QUICK_CROSS_CODES = ['CR-19', 'CR-04', 'CR-28', 'CR-21', 'CR-13', 'CR-05'];

export const SepehrWizard: React.FC<SepehrWizardProps> = ({
  initialCase,
  initialForOther = false,
  resumeDraft = false,
  uiMode = 'classic',
  onToggleUiMode,
  onExit,
  onGoToCases,
  onCaseSubmitted,
  onApprovePreliminary,
  onWithdrawCase,
  onSubmitCaseSurvey,
  onWizardStepChange,
  existingCaseCodes,
}) => {
  const isSimple = uiMode === 'simple';
  const [stepSlideDir, setStepSlideDir] = useState<'next' | 'prev'>('next');
  const [showSimpleCaseDesc, setShowSimpleCaseDesc] = useState(false);
  const [showSimpleCrossPicker, setShowSimpleCrossPicker] = useState(false);
  const [showSimpleReferralInfo, setShowSimpleReferralInfo] = useState(false);
  const initialDraft: SepehrWizardDraft | null = useMemo(() => {
    const d = loadWizardDraft();
    if (!d) return null;
    if (resumeDraft || d.activeCaseCode === initialCase.code) {
      return d;
    }
    return null;
  }, [initialCase.code, resumeDraft]);

  const [draftRestored, setDraftRestored] = useState<boolean>(Boolean(initialDraft));
  const [lastSavedTime, setLastSavedTime] = useState<string>(initialDraft?.updatedAt || '');

  const [activeCase, setActiveCase] = useState<SepehrCaseDef>(
    () => (initialDraft ? getCaseByCode(initialDraft.activeCaseCode) || initialCase : initialCase)
  );
  const [relatedCases, setRelatedCases] = useState<SepehrCaseDef[]>(() =>
    initialDraft
      ? initialDraft.relatedCaseCodes
          .map((code) => getCaseByCode(code))
          .filter((c): c is SepehrCaseDef => Boolean(c))
      : []
  );
  const [crossPickerCode, setCrossPickerCode] = useState('');
  const [expandedRelatedOptional, setExpandedRelatedOptional] = useState<Record<string, boolean>>({});

  // Report for self vs someone else (only editable when opened via "ثبت به جای فرد دیگر")
  const isMatchingForOtherDraft = Boolean(
    initialDraft && (resumeDraft || initialDraft.forOther === initialForOther)
  );
  const [forOther, setForOther] = useState<boolean>(
    isMatchingForOtherDraft && initialDraft ? initialDraft.forOther : initialForOther
  );
  const [selfFacePhoto, setSelfFacePhoto] = useState<{
    dataUrl: string;
    name: string;
    videoDataUrl?: string;
    readPrompt?: string;
  }>(() => ({
    dataUrl: initialDraft?.selfFacePhotoDataUrl || '',
    name: initialDraft?.selfFacePhotoName || '',
    videoDataUrl: initialDraft?.selfFaceVideoDataUrl || '',
    readPrompt: initialDraft?.selfFaceVideoReadPrompt || '',
  }));
  const [selfFaceError, setSelfFaceError] = useState('');
  const [otherPerson, setOtherPerson] = useState<{
    fullName: string;
    nationalId: string;
    birthDate: string;
    contactPhone: string;
    facePhotoDataUrl?: string;
    facePhotoName?: string;
    faceVideoDataUrl?: string;
    faceVideoReadPrompt?: string;
  }>(() =>
    isMatchingForOtherDraft && initialDraft?.otherPerson
      ? {
          fullName: initialDraft.otherPerson.fullName || '',
          nationalId: initialDraft.otherPerson.nationalId || '',
          birthDate: initialDraft.otherPerson.birthDate || '',
          contactPhone: initialDraft.otherPerson.contactPhone || '',
          facePhotoDataUrl: initialDraft.otherPerson.facePhotoDataUrl || '',
          facePhotoName: initialDraft.otherPerson.facePhotoName || '',
          faceVideoDataUrl: initialDraft.otherPerson.faceVideoDataUrl || '',
          faceVideoReadPrompt: initialDraft.otherPerson.faceVideoReadPrompt || '',
        }
      : {
          fullName: '',
          nationalId: '',
          birthDate: '',
          contactPhone: '',
          facePhotoDataUrl: '',
          facePhotoName: '',
          faceVideoDataUrl: '',
          faceVideoReadPrompt: '',
        }
  );
  const [otherVerified, setOtherVerified] = useState<boolean>(
    Boolean(
      isMatchingForOtherDraft &&
        initialDraft?.otherVerified &&
        (initialDraft?.otherPerson?.facePhotoDataUrl || initialDraft?.otherPerson?.faceVideoDataUrl)
    )
  );
  const [otherVerifyError, setOtherVerifyError] = useState('');
  const [step2TimeError, setStep2TimeError] = useState('');
  const [showFaceCameraModal, setShowFaceCameraModal] = useState(false);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(initialDraft?.step || 1);
  useEffect(() => {
    onWizardStepChange?.(step);
  }, [step, onWizardStepChange]);
  const [isUrgentOngoing, setIsUrgentOngoing] = useState<boolean>(
    initialDraft?.isUrgentOngoing || false
  );

  // Step 2: Location / Origin-Destination / When / How
  const [selectedZone, setSelectedZone] = useState<TehranStation>(
    () => getStationById(initialDraft?.selectedZoneId)
  );
  const [addressDetail, setAddressDetail] = useState(initialDraft?.addressDetail || '');
  const [destZone, setDestZone] = useState<TehranStation>(
    () => getStationById(initialDraft?.destZoneId || TEHRAN_STATIONS[2].id)
  );
  const [destAddress, setDestAddress] = useState(initialDraft?.destAddress || '');
  const [routeDate, setRouteDate] = useState(initialDraft?.routeDate || '');
  const [locationType, setLocationType] = useState(
    initialDraft?.locationType || getDefaultLocationType(initialCase)
  );
  const [locationTypeOther, setLocationTypeOther] = useState(
    initialDraft?.locationTypeOther || ''
  );
  const [timeStart, setTimeStart] = useState(initialDraft?.timeStart || '');
  const [timeEnd, setTimeEnd] = useState(initialDraft?.timeEnd || '');
  const [methodChoice, setMethodChoice] = useState(initialDraft?.methodChoice || '');
  const [methodOther, setMethodOther] = useState(initialDraft?.methodOther || '');

  // Step 3: Specific fields & plates & dynamic blocks
  const [fieldValues, setFieldValues] = useState<Record<string, any>>(
    initialDraft?.fieldValues || {}
  );
  const [plateValues, setPlateValues] = useState<Record<string, Record<string, string>>>(
    initialDraft?.plateValues || {}
  );
  const [enabledBlocks, setEnabledBlocks] = useState<BlockId[]>(
    initialDraft?.enabledBlocks || []
  );

  // Step 4: Narrative, Suspect, Witness, CCTV, Documents
  const [storyText, setStoryText] = useState(initialDraft?.storyText || '');
  const [voiceRecorded, setVoiceRecorded] = useState(initialDraft?.voiceRecorded || false);
  const [suspectStatus, setSuspectStatus] = useState<'known' | 'suspected' | 'unknown'>(
    initialDraft?.suspectStatus || 'unknown'
  );
  const [knownSuspect, setKnownSuspect] = useState(
    initialDraft?.knownSuspect || {
      name: '',
      nationalId: '',
      mobile: '',
      relation: '',
    }
  );
  const [unknownSuspectDesc, setUnknownSuspectDesc] = useState(
    initialDraft?.unknownSuspectDesc || ''
  );
  const [witnessInfo, setWitnessInfo] = useState(initialDraft?.witnessInfo || '');
  const [witness1, setWitness1] = useState<CaseWitnessInfo>(
    initialDraft?.witness1 || {
      fullName: '',
      nationalId: '',
      mobile: '',
      relationOrDesc: '',
    }
  );
  const [witness2, setWitness2] = useState<CaseWitnessInfo>(
    initialDraft?.witness2 || {
      fullName: '',
      nationalId: '',
      mobile: '',
      relationOrDesc: '',
    }
  );
  const [witnessTabOpen, setWitnessTabOpen] = useState<boolean>(
    Boolean(
      initialDraft?.witness1?.fullName ||
        initialDraft?.witness1?.mobile ||
        initialDraft?.witness2?.fullName ||
        initialDraft?.witness2?.mobile
    )
  );
  const [cctvChoice, setCctvChoice] = useState<'yes' | 'no' | 'unsure'>(
    initialDraft?.cctvChoice || 'unsure'
  );
  const [cctvPlace, setCctvPlace] = useState(initialDraft?.cctvPlace || '');
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, string>>(
    initialDraft?.uploadedDocs || {}
  );
  const [certFormValues, setCertFormValues] = useState<Record<string, any>>(
    initialDraft?.certFormValues || {}
  );
  const [certRequestedMap, setCertRequestedMap] = useState<Record<string, boolean>>({});

  // Step 5: Confirmation, Role, Pre-filled Auth info & Sakha/Manual Residence Address
  const [citizenAddress, setCitizenAddress] = useState(
    initialDraft?.citizenAddress || USER_SAKHA_ADDRESSES[0].fullAddress
  );
  const [citizenPostal, setCitizenPostal] = useState(
    initialDraft?.citizenPostal || toPersianDigits(USER_SAKHA_ADDRESSES[0].postalCode)
  );
  const [addressSourceMode, setAddressSourceMode] = useState<'sakha' | 'manual'>(() => {
    if (initialDraft?.citizenPostal) {
      const cleanDraft = toEnglishDigits(initialDraft.citizenPostal).replace(/\D/g, '');
      const matched = USER_SAKHA_ADDRESSES.find((a) => a.postalCode === cleanDraft);
      return matched ? 'sakha' : 'manual';
    }
    return 'sakha';
  });
  const [selectedSakhaId, setSelectedSakhaId] = useState<string>(() => {
    if (initialDraft?.citizenPostal) {
      const cleanDraft = toEnglishDigits(initialDraft.citizenPostal).replace(/\D/g, '');
      const matched = USER_SAKHA_ADDRESSES.find((a) => a.postalCode === cleanDraft);
      if (matched) return matched.id;
    }
    return USER_SAKHA_ADDRESSES[0].id;
  });
  const [roleId, setRoleId] = useState(
    initialDraft?.roleId || (initialForOther ? 'reporter' : 'victim')
  );
  const [repDocName, setRepDocName] = useState(initialDraft?.repDocName || '');
  const [notifyChannel, setNotifyChannel] = useState<'app' | 'sms'>(
    initialDraft?.notifyChannel || 'app'
  );
  const [pledged, setPledged] = useState(initialDraft?.pledged || false);
  const [vehicleSmartInfo, setVehicleSmartInfo] = useState<SmartVehicleLookupResult | null>(null);
  const [step3InsuranceError, setStep3InsuranceError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<SepehrTrackedCase | null>(null);
  const [receiptQrUrl, setReceiptQrUrl] = useState<string>('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showReceiptWithdraw, setShowReceiptWithdraw] = useState(false);
  const [receiptWithdrawReason, setReceiptWithdrawReason] = useState('');

  const allCasesSelected = useMemo(
    () => [activeCase, ...relatedCases],
    [activeCase, relatedCases]
  );

  const hasAnyCrime = useMemo(
    () => allCasesSelected.some((c) => c.kind === 'crime'),
    [allCasesSelected]
  );

  const svcCfg = activeCase.serviceConfig;
  const isPureService = activeCase.kind === 'service' && !hasAnyCrime;
  const isRouteService = svcCfg?.flowMode === 'service_route';
  const allowCrossCutting =
    activeCase.kind === 'crime' || Boolean(svcCfg?.allowCrossCutting);
  const showUrgencyCheck =
    activeCase.kind === 'crime' || Boolean(svcCfg?.showUrgencyCheck);
  const showLocationType =
    activeCase.kind === 'crime' || Boolean(svcCfg?.showLocationType);
  const showTimeRange =
    hasAnyCrime || Boolean(svcCfg?.showTimeRange);
  const showSuspectSection = hasAnyCrime;
  const showWitnessCctv = hasAnyCrime || Boolean(svcCfg?.showWitnessCctv);
  const roleOptionsToUse = isPureService ? SERVICE_ROLE_OPTIONS : ROLE_OPTIONS;
  const forOtherRoleOptions = useMemo(
    () => roleOptionsToUse.filter((r) => r.id !== 'victim'),
    [roleOptionsToUse]
  );
  const isTheftCase = useMemo(
    () => allCasesSelected.some((c) => c.categoryId === 'theft'),
    [allCasesSelected]
  );

  // Merge optional dynamic blocks across primary + cross-cutting cases
  const mergedOptionalBlocks = useMemo(() => {
    const seen = new Set<BlockId>();
    const list: { blockId: BlockId; toggleLabel: string }[] = [];
    for (const c of allCasesSelected) {
      for (const blk of c.optionalBlocks || []) {
        if (!seen.has(blk.blockId)) {
          seen.add(blk.blockId);
          list.push(blk);
        }
      }
    }
    return list;
  }, [allCasesSelected]);

  const availableLocationTypes = useMemo(
    () => getAvailableLocationTypes(allCasesSelected),
    [allCasesSelected]
  );

  const methodFilteredOptions = useMemo(() => {
    if (!activeCase.methodField) return [];
    return getFilteredFieldOptions(activeCase.methodField, { locationType, fieldValues });
  }, [activeCase.methodField, locationType, fieldValues]);

  // Keep locationType valid when switching primary/related cases
  useEffect(() => {
    if (!availableLocationTypes.includes(locationType)) {
      setLocationType(getDefaultLocationType(activeCase));
    }
  }, [availableLocationTypes, locationType, activeCase]);

  // Clear methodChoice automatically if locationType change makes it invalid (e.g., جرثقیل in پارکینگ منزل)
  useEffect(() => {
    if (methodChoice && methodFilteredOptions.length > 0 && !methodFilteredOptions.includes(methodChoice)) {
      setMethodChoice('');
      setMethodOther('');
    }
  }, [methodChoice, methodFilteredOptions]);

  // Auto-sync Step 3 choices with optional dynamic blocks (e.g., CR-05 کیف‌قاپی items & injury)
  useEffect(() => {
    const neededBlocks: BlockId[] = [];
    const snatch = fieldValues['snatch_items'];
    if (Array.isArray(snatch)) {
      if (snatch.includes('تلفن همراه')) neededBlocks.push('phone');
      if (snatch.includes('کارت بانکی')) neededBlocks.push('bank_card');
      if (snatch.includes('مدارک هویتی')) neededBlocks.push('lost_docs');
      if (snatch.includes('طلا و جواهر') || snatch.includes('وجه نقد')) {
        neededBlocks.push('movable_goods');
      }
    }
    if (fieldValues['has_injury'] === 'بله') {
      neededBlocks.push('injury');
    }
    if (neededBlocks.length > 0) {
      setEnabledBlocks((prev) => {
        const missing = neededBlocks.filter((b) => !prev.includes(b));
        return missing.length > 0 ? [...prev, ...missing] : prev;
      });
    }
  }, [fieldValues]);

  // Auto-sync CCTV presence from Step 3 home/work security selections to Step 4
  useEffect(() => {
    const homeSec = fieldValues['home_security'];
    const workSec = fieldValues['work_security'];
    const hasCam =
      (Array.isArray(homeSec) && homeSec.includes('دوربین مداربسته')) ||
      (Array.isArray(workSec) && workSec.includes('دوربین مداربسته'));
    if (hasCam && cctvChoice === 'unsure') {
      setCctvChoice('yes');
      if (!cctvPlace.trim()) {
        setCctvPlace('دوربین مداربسته داخل یا ورودی محل');
      }
    }
  }, [fieldValues, cctvChoice, cctvPlace]);

  // Auto-populate Central Insurance certificate values whenever Rahvar/Sanhab lookup finishes
  useEffect(() => {
    if (!vehicleSmartInfo) return;
    setCertFormValues((prev) => {
      if (vehicleSmartInfo.insurance.hasInsurance) {
        return {
          ...prev,
          ins_needed: 'بله، صدور گواهی برای بیمه همراه پرونده ثبت شود',
          ins_company: vehicleSmartInfo.insurance.companyName || 'بیمه ایران',
          ins_policy_no: vehicleSmartInfo.insurance.policyNumber || '',
        };
      }
      return {
        ...prev,
        ins_needed: 'خیر، بیمه بدنه/سرقت ندارم و نیازی نیست',
        ins_policy_no: '',
      };
    });
  }, [vehicleSmartInfo]);

  // Merge documents contextually across cases, Step 3 answers, and CCTV
  const contextualDocuments = useMemo(
    () =>
      getContextualDocuments({
        cases: allCasesSelected,
        enabledBlocks,
        locationType,
        fieldValues,
        cctvChoice,
      }),
    [allCasesSelected, enabledBlocks, locationType, fieldValues, cctvChoice]
  );

  const activePrevInsuranceExpiry = useMemo(() => {
    for (const pv of Object.values(plateValues)) {
      if (pv?.prevInsuranceExpiry?.trim()) return pv.prevInsuranceExpiry.trim();
    }
    return '';
  }, [plateValues]);

  const needsPrevInsuranceExpiry = Boolean(
    vehicleSmartInfo && !vehicleSmartInfo.insurance.hasInsurance
  );

  const prevInsuranceExpiryValid =
    !needsPrevInsuranceExpiry || validatePersianDateInput(activePrevInsuranceExpiry).valid;

  useEffect(() => {
    if (prevInsuranceExpiryValid && step3InsuranceError) {
      setStep3InsuranceError('');
    }
  }, [prevInsuranceExpiryValid, step3InsuranceError]);

  const firstPlateSummary = useMemo(() => {
    for (const pv of Object.values(plateValues)) {
      if (!pv) continue;
      if (pv.motoTop || pv.motoBottom) {
        return `پلاک موتور: ${toPersianDigits(pv.motoTop || '---')} / ${toPersianDigits(pv.motoBottom || '-----')}`;
      }
      if (pv.part1 || pv.part2) {
        return `پلاک خودرو: ${toPersianDigits(pv.part1 || '--')} ${pv.letter || 'ب'} ${toPersianDigits(pv.part2 || '---')} | ایران ${toPersianDigits(pv.iranCode || '--')}`;
      }
    }
    return '';
  }, [plateValues]);

  const routeOriginLabel = useMemo(() => {
    if (!isRouteService) return undefined;
    return addressDetail.trim()
      ? `${selectedZone.station} — ${addressDetail.trim()}`
      : selectedZone.station;
  }, [isRouteService, selectedZone.station, addressDetail]);

  const routeDestLabel = useMemo(() => {
    if (!isRouteService) return undefined;
    return destAddress.trim()
      ? `${destZone.station} — ${destAddress.trim()}`
      : destZone.station;
  }, [isRouteService, destZone.station, destAddress]);

  const certificateSpecs = useMemo(
    () =>
      getContextualCertificateSpecs({
        cases: allCasesSelected,
        enabledBlocks,
        locationType,
        timeStart,
        timeEnd,
        fieldValues,
        cctvChoice,
        cctvPlace,
        beneficiaryName: forOther
          ? otherPerson.fullName.trim() || 'فرد آسیب‌دیده'
          : 'محمدرضا یزدان پناه نامقی',
        beneficiaryNationalId: forOther
          ? otherPerson.nationalId.trim() || '---'
          : '0081234567',
        plateSummary: firstPlateSummary,
        routeOriginLabel,
        routeDestLabel,
        routeDate: isRouteService ? routeDate.trim() : undefined,
      }),
    [
      allCasesSelected,
      enabledBlocks,
      locationType,
      timeStart,
      timeEnd,
      fieldValues,
      cctvChoice,
      cctvPlace,
      forOther,
      otherPerson.fullName,
      otherPerson.nationalId,
      firstPlateSummary,
      routeOriginLabel,
      routeDestLabel,
      isRouteService,
      routeDate,
    ]
  );

  const selectedRole = useMemo(() => {
    const pool = forOther ? forOtherRoleOptions : roleOptionsToUse;
    return pool.find((r) => r.id === roleId) || pool[0];
  }, [forOther, forOtherRoleOptions, roleId, roleOptionsToUse]);

  useEffect(() => {
    if (submittedRecord) return;
    const nowTime = new Date().toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    saveWizardDraft({
      activeCaseCode: activeCase.code,
      activeCaseTitle: activeCase.shortTitle,
      relatedCaseCodes: relatedCases.map((c) => c.code),
      forOther,
      selfFacePhotoDataUrl: selfFacePhoto.dataUrl,
      selfFacePhotoName: selfFacePhoto.name,
      selfFaceVideoDataUrl: selfFacePhoto.videoDataUrl,
      selfFaceVideoReadPrompt: selfFacePhoto.readPrompt,
      otherPerson,
      otherVerified,
      step,
      isUrgentOngoing,
      selectedZoneId: selectedZone.id,
      addressDetail,
      destZoneId: destZone.id,
      destAddress,
      routeDate,
      locationType,
      locationTypeOther,
      timeStart,
      timeEnd,
      methodChoice,
      methodOther,
      fieldValues,
      plateValues,
      enabledBlocks,
      storyText,
      voiceRecorded,
      suspectStatus,
      knownSuspect,
      unknownSuspectDesc,
      witnessInfo,
      witness1,
      witness2,
      cctvChoice,
      cctvPlace,
      uploadedDocs,
      certFormValues,
      citizenAddress,
      citizenPostal,
      roleId,
      repDocName,
      notifyChannel,
      pledged,
      updatedAt: nowTime,
    });
    setLastSavedTime(nowTime);
  }, [
    submittedRecord,
    activeCase,
    relatedCases,
    forOther,
    selfFacePhoto,
    otherPerson,
    otherVerified,
    step,
    isUrgentOngoing,
    selectedZone,
    addressDetail,
    destZone,
    destAddress,
    routeDate,
    locationType,
    locationTypeOther,
    timeStart,
    timeEnd,
    methodChoice,
    methodOther,
    fieldValues,
    plateValues,
    enabledBlocks,
    storyText,
    voiceRecorded,
    suspectStatus,
    knownSuspect,
    unknownSuspectDesc,
    witnessInfo,
    witness1,
    witness2,
    cctvChoice,
    cctvPlace,
    uploadedDocs,
    certFormValues,
    citizenAddress,
    citizenPostal,
    roleId,
    repDocName,
    notifyChannel,
    pledged,
  ]);

  const handleResetDraft = () => {
    clearWizardDraft();
    setDraftRestored(false);
    setActiveCase(initialCase);
    setRelatedCases([]);
    setForOther(initialForOther);
    setSelfFacePhoto({ dataUrl: '', name: '', videoDataUrl: '', readPrompt: '' });
    setSelfFaceError('');
    setOtherPerson({
      fullName: '',
      nationalId: '',
      birthDate: '',
      contactPhone: '',
      facePhotoDataUrl: '',
      facePhotoName: '',
      faceVideoDataUrl: '',
      faceVideoReadPrompt: '',
    });
    setOtherVerified(false);
    setOtherVerifyError('');
    setStep2TimeError('');
    setRoleId(initialForOther ? 'reporter' : 'victim');
    setRepDocName('');
    setShowFaceCameraModal(false);
    setStep(1);
    setIsUrgentOngoing(false);
    setSelectedZone(TEHRAN_STATIONS[0]);
    setAddressDetail('');
    setDestZone(TEHRAN_STATIONS[2]);
    setDestAddress('');
    setRouteDate('');
    setLocationType(getDefaultLocationType(initialCase));
    setLocationTypeOther('');
    setTimeStart('');
    setTimeEnd('');
    setMethodChoice('');
    setMethodOther('');
    setFieldValues({});
    setPlateValues({});
    setEnabledBlocks([]);
    setStoryText('');
    setVoiceRecorded(false);
    setSuspectStatus('unknown');
    setKnownSuspect({ name: '', nationalId: '', mobile: '', relation: '' });
    setUnknownSuspectDesc('');
    setWitnessInfo('');
    setWitness1({ fullName: '', nationalId: '', mobile: '', relationOrDesc: '' });
    setWitness2({ fullName: '', nationalId: '', mobile: '', relationOrDesc: '' });
    setWitnessTabOpen(false);
    setCctvChoice('unsure');
    setCctvPlace('');
    setUploadedDocs({});
    setCertFormValues({});
    setPledged(false);
  };

  useEffect(() => {
    if (!submittedRecord) return;
    const payload = `SEPEHR:${submittedRecord.trackingCode}|TYPE:${submittedRecord.caseTypeCode}|NID:${
      submittedRecord.beneficiary?.nationalId || ''
    }|STATION:${submittedRecord.station}`;
    QRCode.toDataURL(payload, { width: 160, margin: 1 })
      .then(setReceiptQrUrl)
      .catch(() => {});
  }, [submittedRecord]);

  const handleFaceCaptured = (
    dataUrl: string,
    fileName: string,
    videoDataUrl?: string,
    readPrompt?: string
  ) => {
    if (forOther) {
      setOtherPerson((prev) => ({
        ...prev,
        facePhotoDataUrl: dataUrl,
        facePhotoName: fileName,
        faceVideoDataUrl: videoDataUrl || '',
        faceVideoReadPrompt: readPrompt || '',
      }));
      setOtherVerified(false);
      setOtherVerifyError('');
    } else {
      setSelfFacePhoto({
        dataUrl,
        name: fileName,
        videoDataUrl: videoDataUrl || '',
        readPrompt: readPrompt || '',
      });
      setSelfFaceError('');
    }
  };

  const handleRemoveSelfFacePhoto = () => {
    setSelfFacePhoto({ dataUrl: '', name: '', videoDataUrl: '', readPrompt: '' });
    setSelfFaceError('');
  };

  const handleRemoveOtherFacePhoto = () => {
    setOtherPerson((prev) => ({
      ...prev,
      facePhotoDataUrl: '',
      facePhotoName: '',
      faceVideoDataUrl: '',
      faceVideoReadPrompt: '',
    }));
    setOtherVerified(false);
    setOtherVerifyError('');
  };

  // [API_INTEGRATION_POINT: SABT_AHVAL_VERIFY_PERSON + SHAHKAR]
  // استعلام اصالت کد ملی و تاریخ تولد فرد دیگر از ثبت احوال + تطبیق بیومتریک تصویر چهره و شماره همراه.
  // در نسخه عملیاتی: await verifyOtherPersonIdentityApi(otherPerson) -> POST /api/v1/sabt-ahval/verify-person
  // مرجع: src/services/apiIntegrations.ts
  const handleVerifyOtherPerson = () => {
    setOtherVerifyError('');
    setOtherVerified(true);
  };

  const handleToggleRelatedCase = (caseDef: SepehrCaseDef) => {
    if (caseDef.code === activeCase.code) return;
    setRelatedCases((prev) =>
      prev.some((c) => c.code === caseDef.code)
        ? prev.filter((c) => c.code !== caseDef.code)
        : [...prev, caseDef]
    );
  };

  // Smart routing rule from Section 2-4 (page 7): if method is قاپ‌زنی -> CR-05, جیب‌بری -> CR-06
  const handleMethodSelect = (opt: string) => {
    setMethodChoice(opt);
    if (activeCase.categoryId === 'theft') {
      if (opt.includes('قاپ‌زنی') && activeCase.code !== 'CR-05') {
        const target = getCaseByCode('CR-05');
        if (target) setActiveCase(target);
      } else if (opt.includes('جیب‌بری') && activeCase.code !== 'CR-06') {
        const target = getCaseByCode('CR-06');
        if (target) setActiveCase(target);
      }
    }
  };

  const toggleBlock = (id: BlockId) => {
    setEnabledBlocks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const setFieldVal = (id: string, val: any) => {
    setFieldValues((prev) => ({ ...prev, [id]: val }));
  };

  const handleFileAttach = (docId: string, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadedDocs((prev) => ({ ...prev, [docId]: fileList[0].name }));
  };

  const formatPlateText = (pv: Record<string, string> | undefined): string => {
    if (!pv) return '';
    if (pv.vehicleCategory === 'moto' || pv.motoTop || pv.motoBottom) {
      if (!pv.motoTop && !pv.motoBottom) return '';
      return `پلاک موتور: ${toPersianDigits(pv.motoTop || '---')} / ${toPersianDigits(pv.motoBottom || '-----')}`;
    }
    if (pv.carKind && pv.carKind !== 'national') {
      return pv.freeZoneText || '';
    }
    if (!pv.part1 && !pv.part2) return '';
    return `پلاک خودرو: ${toPersianDigits(pv.part1 || '--')} ${pv.letter || 'ب'} ${toPersianDigits(pv.part2 || '---')} | ایران ${toPersianDigits(pv.iranCode || '--')}`;
  };

  const isFieldVisible = (field: CaseFieldDef, keyPrefix = ''): boolean =>
    isFieldContextuallyVisible(field, { locationType, fieldValues, keyPrefix });

  const formatFieldSnapshotValue = (field: CaseFieldDef, stateKey: string): string | null => {
    if (field.type === 'plate_car' || field.type === 'plate_moto' || field.type === 'plate_any') {
      const formattedPlate = formatPlateText(plateValues[stateKey]);
      return formattedPlate || null;
    }

    const val = fieldValues[stateKey];
    const otherNote = String(fieldValues[`${stateKey}_other`] || '').trim();

    if (Array.isArray(val) && val.length > 0) {
      const joined = val.join('، ');
      return otherNote ? `${joined} (${otherNote})` : joined;
    }

    if (val !== undefined && String(val).trim() !== '') {
      if (field.type === 'currency') {
        return `${formatNumberWithCommas(String(val))} ریال (${numberToPersianWords(String(val))})`;
      }
      const strVal = toPersianDigits(String(val));
      return otherNote ? `${strVal} (${otherNote})` : strVal;
    }

    return null;
  };

  const buildFilledDetailsSnapshot = (): FilledDetailSection[] => {
    const sections: FilledDetailSection[] = [];

    // Location & Time section (tailored for route services, general services, or crime incidents)
    const locItems: { label: string; value: string }[] = [];
    if (isRouteService) {
      locItems.push({
        label: 'کلانتری و محدوده مبدأ',
        value: `${selectedZone.station} (${selectedZone.directionLabel} تهران)`,
      });
      if (addressDetail.trim()) {
        locItems.push({ label: 'نشانی مبدأ', value: addressDetail.trim() });
      }
      locItems.push({
        label: 'کلانتری و محدوده مقصد',
        value: `${destZone.station} (${destZone.directionLabel} تهران)`,
      });
      if (destAddress.trim()) {
        locItems.push({ label: 'نشانی مقصد', value: destAddress.trim() });
      }
      if (routeDate.trim()) {
        locItems.push({ label: 'تاریخ و ساعت جابه‌جایی', value: toPersianDigits(routeDate.trim()) });
      }
      sections.push({ section: 'مبدأ، مقصد و زمان جابه‌جایی', items: locItems });
    } else {
      locItems.push({
        label: 'کلانتری محدوده',
        value: `${selectedZone.station} (${selectedZone.label})`,
      });
      if (showLocationType) {
        locItems.push({
          label: 'محل وقوع',
          value:
            locationType === 'سایر' && locationTypeOther.trim()
              ? `سایر (${locationTypeOther.trim()})`
              : locationType,
        });
      }
      if (isUrgentOngoing && showUrgencyCheck) {
        locItems.push({ label: 'وضعیت فوریت', value: 'در حال وقوع / اعلام وضعیت فوری' });
      }
      if (addressDetail.trim()) {
        locItems.push({
          label: svcCfg?.addressLabel || 'نشانی دقیق',
          value: addressDetail.trim(),
        });
      }
      if (showTimeRange && (timeStart || timeEnd)) {
        if (timeStart.trim()) {
          locItems.push({
            label: isTheftCase
              ? 'آخرین تاریخ و ساعت اطمینان از وجود مال'
              : 'تاریخ و ساعت شروع / وقوع اتفاق',
            value: toPersianDigits(timeStart.trim()),
          });
        }
        if (timeEnd.trim()) {
          locItems.push({
            label: isTheftCase
              ? 'آخرین تاریخ اطلاع از سرقت'
              : 'تاریخ و ساعت اطلاع از اتفاق',
            value: toPersianDigits(timeEnd.trim()),
          });
        }
      }
      if (methodChoice) {
        locItems.push({
          label: 'شیوه وقوع',
          value: methodOther ? `${methodChoice} (${methodOther})` : methodChoice,
        });
      }
      sections.push({
        section: isPureService ? 'کلانتری و موقعیت درخواست' : 'زمان و مکان وقوع',
        items: locItems,
      });
    }

    // Fields per selected case (primary + any additional simultaneous cases)
    for (const c of allCasesSelected) {
      const prefix = c.code === activeCase.code ? '' : c.code;
      const items: { label: string; value: string }[] = [];
      for (const f of c.fields) {
        if (!isFieldVisible(f, prefix)) continue;
        const key = prefix ? `${prefix}_${f.id}` : f.id;
        const formatted = formatFieldSnapshotValue(f, key);
        if (formatted) {
          items.push({ label: f.label, value: formatted });
        }
      }
      if (c.code === activeCase.code && fieldValues['cm_estimated_value']) {
        const est = String(fieldValues['cm_estimated_value']);
        items.push({
          label: 'برآورد تقریبی ارزش کل مال یا خسارت',
          value: `${formatNumberWithCommas(est)} ریال (${numberToPersianWords(est)})`,
        });
      }
      if (items.length > 0) {
        sections.push({
          section: `مشخصات ${c.shortTitle} (${c.code})`,
          items,
        });
      }
    }

    // Dynamic blocks
    for (const blkId of enabledBlocks) {
      const blk = DYNAMIC_BLOCKS[blkId];
      const items: { label: string; value: string }[] = [];
      for (const f of blk.fields) {
        if (!isFieldVisible(f)) continue;
        const formatted = formatFieldSnapshotValue(f, f.id);
        if (formatted) {
          items.push({ label: f.label, value: formatted });
        }
      }
      if (items.length > 0) {
        sections.push({ section: blk.title, items });
      }
    }

    // Story, Suspect, Documents, Submitter & Notification
    const extraItems: { label: string; value: string }[] = [];
    if (storyText.trim()) {
      extraItems.push({
        label: isPureService ? 'توضیحات تکمیلی' : 'شرح ماوقع',
        value: storyText.trim(),
      });
    }
    if (voiceRecorded) extraItems.push({ label: 'فایل صوتی', value: 'ضمیمه شده است' });
    if (showSuspectSection) {
      const suspectExtra = [
        knownSuspect.nationalId ? `کد ملی: ${toPersianDigits(knownSuspect.nationalId)}` : '',
        knownSuspect.mobile ? `تلفن: ${toPersianDigits(knownSuspect.mobile)}` : '',
        knownSuspect.relation ? `نسبت: ${knownSuspect.relation}` : '',
      ]
        .filter(Boolean)
        .join(' · ');

      extraItems.push({
        label: 'وضعیت فرد مقابل / متهم',
        value:
          suspectStatus === 'known'
            ? `شناخته‌شده: ${knownSuspect.name || 'ثبت‌شده'}${suspectExtra ? ` (${suspectExtra})` : ''}`
            : suspectStatus === 'suspected'
            ? `مظنون: ${knownSuspect.name || 'ثبت‌شده'}${suspectExtra ? ` (${suspectExtra})` : ''}`
            : `ناشناس${unknownSuspectDesc ? ` — ${unknownSuspectDesc}` : ''}`,
      });
    }
    const enteredWitnesses = [
      { label: 'شاهد اول', w: witness1 },
      { label: 'شاهد دوم', w: witness2 },
    ].filter(
      ({ w }) =>
        w.fullName.trim() ||
        (w.nationalId || '').trim() ||
        (w.mobile || '').trim() ||
        (w.relationOrDesc || '').trim()
    );
    enteredWitnesses.forEach(({ label, w }) => {
      const parts = [
        w.fullName.trim() || 'نام ثبت‌نشده',
        w.nationalId?.trim() ? `کد ملی: ${toPersianDigits(w.nationalId.trim())}` : '',
        w.mobile?.trim() ? `تلفن: ${toPersianDigits(w.mobile.trim())}` : '',
        w.relationOrDesc?.trim() ? `توضیح: ${w.relationOrDesc.trim()}` : '',
      ].filter(Boolean);
      extraItems.push({ label, value: parts.join(' · ') });
    });
    if (showWitnessCctv) {
      if (witnessInfo.trim() && enteredWitnesses.length === 0) {
        extraItems.push({ label: 'شاهد', value: witnessInfo.trim() });
      }
      extraItems.push({
        label: 'دوربین مداربسته در مسیر',
        value:
          cctvChoice === 'yes'
            ? `بله${cctvPlace ? ` (${cctvPlace})` : ''}`
            : cctvChoice === 'no'
            ? 'خیر'
            : 'نمی‌دانم',
      });
    }
    const attachedNames = Object.values(uploadedDocs);
    if (attachedNames.length > 0) {
      extraItems.push({ label: 'مدارک بارگذاری‌شده', value: attachedNames.join('، ') });
    }
    if (forOther) {
      extraItems.push({
        label: 'سمت و نسبت ثبت‌کننده با صاحب پرونده',
        value: repDocName
          ? `${selectedRole.label} (مدرک پیوست‌شده: ${repDocName})`
          : selectedRole.label,
      });
    } else if (selfFacePhoto.dataUrl || selfFacePhoto.videoDataUrl) {
      extraItems.push({
        label: 'احراز هویت ویدئویی و قرائت متن متقاضی',
        value: `فیلم کوتاه احراز هویت و قرائت متن ثبت شد (${selfFacePhoto.name || 'ویدئو احراز هویت'})${
          selfFacePhoto.readPrompt ? ` — متن قرائت‌شده: «${selfFacePhoto.readPrompt}»` : ''
        }`,
      });
    }
    if (citizenAddress.trim()) {
      const addrSourceText =
        addressSourceMode === 'sakha' ? 'استعلام سامانه سخا' : 'ورود دستی نشانی فعلی';
      extraItems.push({
        label: 'نشانی محل سکونت',
        value: `${citizenAddress.trim()} (کد پستی: ${toPersianDigits(
          citizenPostal || '---'
        )} · ${addrSourceText})`,
      });
    }
    extraItems.push({
      label: 'روش اطلاع‌رسانی',
      value: notifyChannel === 'app' ? 'اعلان اپلیکیشن پلیس من' : 'پیامک (SMS)',
    });

    if (extraItems.length > 0) {
      sections.push({
        section: isPureService ? 'توضیحات تکمیلی و مدارک' : 'شرح ماجرا، افراد و مدارک',
        items: extraItems,
      });
    }

    if (vehicleSmartInfo) {
      sections.push({
        section: 'استعلام هوشمند راهور و بیمه مرکزی',
        items: [
          { label: 'پلاک وسیله نقلیه', value: vehicleSmartInfo.plateText },
          {
            label: 'مشخصات خودرو/موتور',
            value: `${vehicleSmartInfo.brandModel} (${vehicleSmartInfo.color} · ${vehicleSmartInfo.year})`,
          },
          { label: 'شماره شاسی و موتور', value: `${vehicleSmartInfo.vin} / ${vehicleSmartInfo.engineNo}` },
          { label: 'وضعیت بیمه‌نامه', value: vehicleSmartInfo.insurance.alertMessage },
          ...(!vehicleSmartInfo.insurance.hasInsurance && activePrevInsuranceExpiry
            ? [
                {
                  label: 'تاریخ انقضای بیمه‌نامه قبلی',
                  value: toPersianDigits(activePrevInsuranceExpiry),
                },
              ]
            : []),
        ],
      });
    }

    // Linked certificates & referrals summary section
    const certRecords = buildCertificateRecords(
      certificateSpecs,
      certFormValues,
      uploadedDocs,
      certRequestedMap
    );
    if (certRecords.length > 0) {
      sections.push({
        section: 'گواهی‌ها، معرفی‌نامه‌ها و فرم‌های مرتبط پرونده',
        items: certRecords.map((cr) => ({
          label: cr.title,
          value: `${cr.statusLabel}${
            cr.summaryLines.length > 0
              ? ` — ${cr.summaryLines.map((l) => `${l.label}: ${l.value}`).join(' | ')}`
              : ''
          }`,
        })),
      });
    }

    if (forOther) {
      sections.unshift({
        section: 'مشخصات و احراز هویت صاحب پرونده (ثبت به جای دیگری)',
        items: [
          {
            label: 'نسبت / سمت ثبت‌کننده',
            value: repDocName
              ? `${selectedRole.label} (مدرک نمایندگی: ${repDocName})`
              : selectedRole.label,
          },
          {
            label: 'نام و نام خانوادگی صاحب پرونده',
            value: otherPerson.fullName.trim() || '---',
          },
          {
            label: 'کد ملی صاحب پرونده',
            value: toPersianDigits(otherPerson.nationalId || '---'),
          },
          {
            label: 'تاریخ تولد',
            value: toPersianDigits(otherPerson.birthDate || '---'),
          },
          ...(otherPerson.contactPhone.trim()
            ? [
                {
                  label: 'شماره تماس جایگزین',
                  value: toPersianDigits(otherPerson.contactPhone.trim()),
                },
              ]
            : []),
          {
            label: 'فیلم کوتاه احراز هویت و تطبیق چهره',
            value: otherPerson.facePhotoDataUrl || otherPerson.faceVideoDataUrl
              ? otherVerified
                ? `فیلم کوتاه احراز هویت و قرائت متن ثبت و هویت با ثبت احوال تایید شد (${otherPerson.facePhotoName || 'ویدئو احراز'})`
                : `فیلم کوتاه احراز هویت ثبت شد (${otherPerson.facePhotoName || 'ویدئو احراز'})`
              : 'ثبت نشده',
          },
        ],
      });
    }

    return sections;
  };

  // [API_INTEGRATION_POINT: SEPEHR_CASE_CREATE]
  // ارسال نهایی پرونده جدید به سرور مرکزی کلانتری مجازی (سپهر) و دریافت کد رهگیری رسمی:
  // POST /api/v1/sepehr/cases (مرجع: src/services/apiIntegrations.ts)
  const handleSubmit = () => {
    const createdAtDate = getSystemDatePersian();
    const codeStr = generateCaseDossierCode({
      caseTypeCode: activeCase.code,
      title: activeCase.shortTitle,
      station: selectedZone.station,
      source: 'app',
      createdAt: createdAtDate,
      existingCodes: existingCaseCodes,
    });
    const certRecords = buildCertificateRecords(
      certificateSpecs,
      certFormValues,
      uploadedDocs,
      certRequestedMap
    );
    const targetReferralUnit = getOfficialReferralDestination(activeCase, certRecords);

    const beneficiaryInfo = forOther
      ? {
          isSelf: false,
          fullName: otherPerson.fullName.trim() || 'فرد آسیب‌دیده',
          nationalId: toEnglishDigits(otherPerson.nationalId),
          birthDate: otherPerson.birthDate.trim(),
          contactPhone: otherPerson.contactPhone.trim() || undefined,
          verified: otherVerified,
          facePhotoDataUrl: otherPerson.facePhotoDataUrl || undefined,
          facePhotoName: otherPerson.facePhotoName || undefined,
          faceVideoDataUrl: otherPerson.faceVideoDataUrl || undefined,
          faceVideoName: otherPerson.facePhotoName || undefined,
          faceVideoReadPrompt: otherPerson.faceVideoReadPrompt || undefined,
        }
      : {
          isSelf: true,
          fullName: 'محمدرضا یزدان پناه نامقی',
          nationalId: '0081234567',
          birthDate: '۱۳۷۴/۰۵/۱۲',
          contactPhone: '۰۹۹۳۴۸۳۰۳۱۷',
          verified: true,
          facePhotoDataUrl: selfFacePhoto.dataUrl || undefined,
          facePhotoName: selfFacePhoto.name || undefined,
          faceVideoDataUrl: selfFacePhoto.videoDataUrl || undefined,
          faceVideoName: selfFacePhoto.name || undefined,
          faceVideoReadPrompt: selfFacePhoto.readPrompt || undefined,
        };

    const newRecord: SepehrTrackedCase = {
      id: `app-${Date.now()}`,
      trackingCode: codeStr,
      caseTypeCode: activeCase.code,
      relatedCaseCodes: relatedCases.map((c) => c.code),
      relatedCaseTitles: relatedCases.map((c) => c.shortTitle),
      title: activeCase.shortTitle,
      station: selectedZone.station,
      currentUnit: selectedZone.station,
      targetReferralUnit,
      status: 'active',
      preliminaryStatus: 'pending_station',
      stageLabel:
        certRecords.length > 0
          ? `ثبت اولیه در کلانتری مجازی (سپهر) (${toPersianDigits(certRecords.length)} گواهی درخواستی) · در انتظار تایید کلانتری`
          : 'ثبت اولیه در کلانتری مجازی (سپهر) · در انتظار تایید اولیه کلانتری',
      createdAt: createdAtDate,
      createdAtTimestamp: Date.now(),
      source: 'app',
      note: storyText.trim() || activeCase.plainSummary,
      beneficiary: beneficiaryInfo,
      submitter: {
        fullName: 'محمدرضا یزدان پناه نامقی',
        mobile: '۰۹۹۳۴۸۳۰۳۱۷',
        fatherName: 'حسین',
      },
      vehicleSmartInfo: vehicleSmartInfo
        ? {
            ...vehicleSmartInfo,
            insurance: {
              ...vehicleSmartInfo.insurance,
              ...(needsPrevInsuranceExpiry && activePrevInsuranceExpiry
                ? { previousExpiryDate: toPersianDigits(activePrevInsuranceExpiry) }
                : {}),
            },
          }
        : undefined,
      filledDetails: buildFilledDetailsSnapshot(),
      certificates: certRecords,
      witnesses: [witness1, witness2]
        .filter(
          (w) =>
            w.fullName.trim() ||
            (w.nationalId || '').trim() ||
            (w.mobile || '').trim() ||
            (w.relationOrDesc || '').trim()
        )
        .map((w) => ({
          fullName: w.fullName.trim(),
          nationalId: w.nationalId?.trim() || undefined,
          mobile: w.mobile?.trim() || undefined,
          relationOrDesc: w.relationOrDesc?.trim() || undefined,
        })),
      timeline: buildInitialTimeline({
        station: selectedZone.station,
        targetUnit: targetReferralUnit,
        caseTitle: activeCase.shortTitle,
        preliminaryStatus: 'pending_station',
      }),
    };

    clearWizardDraft();
    setSubmittedRecord(newRecord);
    onCaseSubmitted(newRecord);
  };

  // Helper to render a single dynamic field with custom state prefix & conditional visibility
  const renderField = (field: CaseFieldDef, keyPrefix = '') => {
    if (!isFieldVisible(field, keyPrefix)) return null;

    const stateKey = keyPrefix ? `${keyPrefix}_${field.id}` : field.id;
    const val = fieldValues[stateKey] ?? '';

    if (field.type === 'plate_car' || field.type === 'plate_moto' || field.type === 'plate_any') {
      const mode =
        field.type === 'plate_car' ? 'car' : field.type === 'plate_moto' ? 'moto' : 'any';
      return (
        <div key={stateKey} className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{field.label}</label>
            <span className="text-[10px] font-semibold text-rose-600">
              {field.level === 'required' ? 'اجباری' : field.conditionLabel || 'اختیاری'}
            </span>
          </div>
          {field.helper && <p className="text-[11px] text-slate-500">{field.helper}</p>}
          <LicensePlateInput
            mode={mode}
            value={plateValues[stateKey] || {}}
            onChange={(next) => setPlateValues((prev) => ({ ...prev, [stateKey]: next }))}
            showRahvarPreview={Boolean(activeCase.autoRahvarLookup)}
            forOther={forOther}
            onSmartLookup={(res) => setVehicleSmartInfo(res)}
          />
        </div>
      );
    }

    if (field.type === 'select') {
      const filteredOptions = getFilteredFieldOptions(field, {
        locationType,
        fieldValues,
        keyPrefix,
      });
      const selected = filteredOptions.includes(String(val)) ? String(val) : '';
      const showUnblockedCardAlert =
        field.id === 'card_blocked' && selected.includes('هنوز مسدود نکرده‌ام');
      const showTheftSuggestion =
        (field.id === 'lost_plate_way' || field.id === 'lost_way') && selected.includes('سرقت');
      const suggestedTheftCode = field.id === 'lost_plate_way' ? 'CR-03' : 'CR-06';
      const suggestedTheftDef = getCaseByCode(suggestedTheftCode);
      const alreadyLinked = relatedCases.some((r) => r.code === suggestedTheftCode);

      return (
        <div key={stateKey} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{field.label}</label>
            <span
              className={`text-[10px] font-semibold ${
                field.level === 'required' ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {field.level === 'required' ? 'اجباری' : field.conditionLabel || 'اختیاری'}
            </span>
          </div>
          <select
            value={selected}
            onChange={(e) => setFieldVal(stateKey, e.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="">انتخاب کنید...</option>
            {filteredOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {field.allowOtherText && selected.includes('سایر') && (
            <input
              type="text"
              value={fieldValues[`${stateKey}_other`] || ''}
              onChange={(e) => setFieldVal(`${stateKey}_other`, e.target.value)}
              placeholder="لطفاً توضیح کوتاه بنویسید..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          )}
          {showUnblockedCardAlert && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] font-semibold text-rose-800">
              توصیه فوری: همین الان از طریق همراه بانک، تلفن‌بانک یا خودپرداز کارت را مسدود کنید تا برداشت ادامه پیدا نکند.
            </div>
          )}
          {showTheftSuggestion && suggestedTheftDef && !alreadyLinked && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950">
              <span>چون سرقت رخ داده، می‌توانید موضوع «{suggestedTheftDef.shortTitle}» را هم به همین پرونده اضافه کنید.</span>
              <button
                type="button"
                onClick={() => handleToggleRelatedCase(suggestedTheftDef)}
                className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
              >
                + افزودن به همین پرونده
              </button>
            </div>
          )}
        </div>
      );
    }

    if (field.type === 'multiselect') {
      const filteredOptions = getFilteredFieldOptions(field, {
        locationType,
        fieldValues,
        keyPrefix,
      });
      const chosen: string[] = Array.isArray(val) ? val : [];
      const toggleOpt = (opt: string) => {
        const next = chosen.includes(opt) ? chosen.filter((x) => x !== opt) : [...chosen, opt];
        setFieldVal(stateKey, next);
      };
      return (
        <div key={stateKey} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{field.label}</label>
            <span
              className={`text-[10px] font-semibold ${
                field.level === 'required' ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {field.level === 'required' ? 'اجباری' : 'اختیاری'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filteredOptions.map((opt) => {
              const active = chosen.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOpt(opt)}
                  className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {field.allowOtherText && chosen.some((x) => x.includes('سایر')) && (
            <input
              type="text"
              value={fieldValues[`${stateKey}_other`] || ''}
              onChange={(e) => setFieldVal(`${stateKey}_other`, e.target.value)}
              placeholder="توضیح مورد دیگر..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          )}
        </div>
      );
    }

    if (field.type === 'boolean') {
      return (
        <div key={stateKey} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{field.label}</label>
            <span className="text-[10px] font-semibold text-rose-600">
              {field.level === 'required' ? 'اجباری' : 'اختیاری'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {['بله', 'خیر'].map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => setFieldVal(stateKey, choice)}
                className={`min-h-[42px] rounded-xl border text-xs font-bold transition ${
                  val === choice
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {choice}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (field.type === 'currency') {
      const formatted = formatNumberWithCommas(String(val));
      const words = numberToPersianWords(String(val));
      return (
        <div key={stateKey} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{field.label}</label>
            <span
              className={`text-[10px] font-semibold ${
                field.level === 'required' ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {field.level === 'required' ? 'اجباری' : field.conditionLabel || 'اختیاری'}
            </span>
          </div>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              value={formatted}
              onChange={(e) =>
                setFieldVal(stateKey, toEnglishDigits(e.target.value).replace(/\D/g, ''))
              }
              placeholder="مثلاً ۵۰۰۰۰۰۰۰"
              className="tabular-nums h-11 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-12 text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <span className="absolute top-1/2 left-3 -translate-y-1/2 text-[11px] font-semibold text-slate-500">
              ریال
            </span>
          </div>
          {words && <p className="text-[11px] font-medium text-blue-700">معادل به حروف: {words}</p>}
        </div>
      );
    }

    let validationMsg: string | undefined;
    let validationOk = false;
    let extraNote: string | undefined;

    if (String(val).trim()) {
      if (field.type === 'imei') {
        const res = validateIMEI(String(val));
        validationOk = res.valid;
        validationMsg = res.message;
      } else if (field.type === 'card') {
        const res = validateBankCard(String(val));
        validationOk = res.valid;
        validationMsg = res.message;
        if (res.bankName) extraNote = `بانک شناسایی‌شده: ${res.bankName}`;
      } else if (field.type === 'shaba') {
        const res = validateShaba(String(val));
        validationOk = res.valid;
        validationMsg = res.message;
      } else if (field.type === 'sayadi') {
        const res = validateSayadi(String(val));
        validationOk = res.valid;
        validationMsg = res.message;
      } else if (field.type === 'mobile') {
        const res = validateIranMobile(String(val));
        validationOk = res.valid;
        validationMsg = res.message;
      } else if (field.type === 'national_id') {
        const res = validateIranNationalId(String(val));
        validationOk = res.valid;
        validationMsg = res.message;
      }
    }

    if (field.type === 'textarea') {
      return (
        <div key={stateKey} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{field.label}</label>
            <span
              className={`text-[10px] font-semibold ${
                field.level === 'required' ? 'text-rose-600' : 'text-slate-400'
              }`}
            >
              {field.level === 'required' ? 'اجباری' : field.conditionLabel || 'اختیاری'}
            </span>
          </div>
          {field.helper && <p className="text-[11px] text-slate-500">{field.helper}</p>}
          <textarea
            rows={3}
            value={String(val)}
            onChange={(e) => setFieldVal(stateKey, e.target.value)}
            placeholder={field.placeholder || 'توضیحات را به زبان ساده بنویسید...'}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      );
    }

    return (
      <div key={stateKey} className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-slate-800">{field.label}</label>
          <span
            className={`text-[10px] font-semibold ${
              field.level === 'required' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            {field.level === 'required' ? 'اجباری' : field.conditionLabel || 'اختیاری'}
          </span>
        </div>
        {field.helper && <p className="text-[11px] text-slate-500">{field.helper}</p>}
        <input
          type="text"
          inputMode={
            ['imei', 'card', 'sayadi', 'mobile', 'national_id', 'number', 'postal_code'].includes(
              field.type
            )
              ? 'numeric'
              : 'text'
          }
          value={toPersianDigits(String(val))}
          onChange={(e) => setFieldVal(stateKey, e.target.value)}
          placeholder={field.placeholder || ''}
          className={`tabular-nums h-11 w-full rounded-xl border bg-white px-3 text-xs text-slate-900 focus:outline-none ${
            validationMsg
              ? 'border-rose-400 focus:border-rose-600'
              : validationOk
              ? 'border-emerald-500 focus:border-emerald-600'
              : 'border-slate-300 focus:border-blue-600'
          }`}
        />
        {validationMsg && <p className="text-[11px] text-rose-600">{validationMsg}</p>}
        {validationOk && (
          <p className="flex items-center gap-1 text-[11px] text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{extraNote || 'قالب واردشده صحیح است.'}</span>
          </p>
        )}
        {validationOk && field.type === 'imei' && (() => {
          const hamtaInfo = lookupHamtaByImei(String(val));
          return (
            <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-2.5 text-[11px] text-blue-950">
              <div className="font-bold text-blue-900">{hamtaInfo.statusLabel}</div>
              <div className="mt-0.5 text-blue-800">{hamtaInfo.brandHint}</div>
              <div className="mt-0.5 text-[10px] text-blue-700">{hamtaInfo.registryState}</div>
            </div>
          );
        })()}
      </div>
    );
  };

  // Submission Receipt View with Preliminary Status, Faraja Letterhead Form, QR Code & Withdraw Option
  if (submittedRecord) {
    const isPending = submittedRecord.preliminaryStatus === 'pending_station';
    const isWithdrawn = submittedRecord.status === 'withdrawn';
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F5F7FA] p-5">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExit}
                title="صفحه اول کلانتری مجازی (سپهر)"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-300 hover:shadow active:scale-95"
              >
                <img
                  src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                  alt="صفحه اول سپهر"
                  className="h-full w-full object-cover"
                />
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <ArrowRight className="h-4 w-4" />
                <span>بازگشت</span>
              </button>
            </div>
            <SystemDateTimeBadge variant="lightBar" compact />
          </div>
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              isWithdrawn
                ? 'bg-rose-100 text-rose-600'
                : isPending
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            {isWithdrawn ? <Ban className="h-8 w-8" /> : <FileCheck2 className="h-8 w-8" />}
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900">
            {isWithdrawn
              ? 'انصراف از پرونده ثبت شد'
              : isPending
              ? 'تایید اولیه ثبت شد · در انتظار تایید کلانتری'
              : 'پرونده با تایید کلانتری ثبت نهایی شد'}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            پرونده «{submittedRecord.title}»
            {submittedRecord.relatedCaseTitles && submittedRecord.relatedCaseTitles.length > 0
              ? ` به همراه ${submittedRecord.relatedCaseTitles.join(' و ')}`
              : ''}{' '}
            به <strong className="font-bold text-slate-900">{selectedZone.station}</strong> ارسال
            شد.
          </p>

          {/* Case Process Tracker with Waiting Status */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-right">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold">
              <span className="text-[11px] font-extrabold text-slate-800">روند پرونده</span>
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${
                  isWithdrawn
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : isPending
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-blue-200 bg-blue-50 text-blue-800'
                }`}
              >
                <Clock className="h-3 w-3 shrink-0" />
                <span>
                  {isWithdrawn
                    ? 'متوقف‌شده · انصراف متقاضی'
                    : isPending
                    ? 'در انتظار: بررسی و ارجاع کلانتری'
                    : `در انتظار: ارجاع و اقدام در ${submittedRecord.targetReferralUnit || 'مرجع تخصصی'}`}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
              <div className="rounded-lg bg-emerald-600 py-1.5 text-white">۱. ثبت اولیه</div>
              <div
                className={`rounded-lg py-1.5 ${
                  isWithdrawn
                    ? 'bg-rose-600 text-white'
                    : isPending
                    ? 'bg-amber-500 text-white ring-2 ring-amber-200'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {isWithdrawn ? '۲. انصراف' : '۲. تایید کلانتری'}
              </div>
              <div
                className={`rounded-lg py-1.5 ${
                  !isPending && !isWithdrawn
                    ? 'bg-blue-600 text-white ring-2 ring-blue-200'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                ۳. ارجاع یگان
              </div>
              <div className="rounded-lg bg-slate-200 py-1.5 text-slate-500">۴. نتیجه نهایی</div>
            </div>
          </div>

          {submittedRecord.beneficiary && !submittedRecord.beneficiary.isSelf ? (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-right text-xs text-amber-900 sm:flex-row sm:items-center">
              {submittedRecord.beneficiary.faceVideoDataUrl ? (
                <video
                  src={submittedRecord.beneficiary.faceVideoDataUrl}
                  poster={submittedRecord.beneficiary.facePhotoDataUrl}
                  controls
                  playsInline
                  className="h-20 w-28 shrink-0 rounded-xl border border-amber-300 bg-black object-cover"
                />
              ) : (
                submittedRecord.beneficiary.facePhotoDataUrl && (
                  <img
                    src={submittedRecord.beneficiary.facePhotoDataUrl}
                    alt={`تصویر چهره ${submittedRecord.beneficiary.fullName}`}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 shrink-0 rounded-xl border border-amber-300 bg-white object-cover"
                  />
                )
              )}
              <div className="min-w-0 leading-relaxed">
                این پرونده برای{' '}
                <strong>
                  {submittedRecord.beneficiary.fullName} (کد ملی:{' '}
                  <span className="tabular-nums">
                    {toPersianDigits(submittedRecord.beneficiary.nationalId)}
                  </span>
                  )
                </strong>{' '}
                به‌همراه فیلم کوتاه احراز هویت و قرائت متن ثبت شد و در بخش پرونده‌های ایشان نیز ذخیره گردید.
              </div>
            </div>
          ) : (
            (submittedRecord.beneficiary?.faceVideoDataUrl ||
              submittedRecord.beneficiary?.facePhotoDataUrl) && (
              <div className="mt-3 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-right text-xs text-emerald-950 sm:flex-row sm:items-center">
                {submittedRecord.beneficiary.faceVideoDataUrl ? (
                  <video
                    src={submittedRecord.beneficiary.faceVideoDataUrl}
                    poster={submittedRecord.beneficiary.facePhotoDataUrl}
                    controls
                    playsInline
                    className="h-20 w-28 shrink-0 rounded-xl border border-emerald-300 bg-black object-cover"
                  />
                ) : (
                  submittedRecord.beneficiary.facePhotoDataUrl && (
                    <img
                      src={submittedRecord.beneficiary.facePhotoDataUrl}
                      alt={`تصویر چهره ${submittedRecord.beneficiary.fullName}`}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 shrink-0 rounded-xl border border-emerald-300 bg-white object-cover"
                    />
                  )
                )}
                <div className="min-w-0 space-y-1 leading-relaxed">
                  <div className="font-bold">
                    فیلم کوتاه احراز هویت و قرائت متن با موفقیت ثبت و به پرونده پیوست شد.
                  </div>
                  {submittedRecord.beneficiary.faceVideoReadPrompt && (
                    <div className="text-[11px] text-emerald-800">
                      متن قرائت‌شده: «{submittedRecord.beneficiary.faceVideoReadPrompt}»
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Tracking / Case Dossier Code + Scannable QR Code */}
          <div className="mt-4 flex flex-col items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/80 p-4 sm:flex-row sm:text-right">
            <div>
              <div className="text-[11px] font-medium text-blue-700">
                شماره کلاسه و کد پیگیری پرونده:
              </div>
              <div
                dir="ltr"
                className="tabular-nums mt-1 inline-block text-xl font-extrabold tracking-wider text-blue-900"
              >
                {submittedRecord.trackingCode}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-blue-800">
                <span className="rounded-md bg-white/90 px-2 py-0.5 font-bold text-blue-900">
                  شناسه موضوع:{' '}
                  <span dir="ltr" className="font-mono font-extrabold">
                    {getCaseDossierPrefixInfo(submittedRecord.caseTypeCode, submittedRecord.title).fullPrefix}
                  </span>{' '}
                  ({getCaseDossierPrefixInfo(submittedRecord.caseTypeCode, submittedRecord.title).enName})
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-blue-800">
                نامه رسمی با سربرگ فراجا (از {selectedZone.station} به {submittedRecord.targetReferralUnit || 'مرجع تخصصی'}) آماده چاپ و دانلود است.
              </p>
            </div>
            {receiptQrUrl && (
              <div className="shrink-0 rounded-xl border border-blue-200 bg-white p-2">
                <img
                  src={receiptQrUrl}
                  alt="QR کد پرونده"
                  className="h-24 w-24"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
          </div>

          {submittedRecord.certificates && submittedRecord.certificates.length > 0 && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-right">
              <div className="text-xs font-extrabold text-emerald-900">
                {isPending
                  ? 'گواهی‌های درخواستی (بلافاصله پس از تایید کلانتری زیر پرونده شما فعال می‌شوند):'
                  : 'گواهی‌های تایید و صادرشده (هم‌اکنون زیر پرونده در بخش «پرونده‌های من» آماده دریافت هستند):'}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {submittedRecord.certificates.map((cert) => (
                  <span
                    key={cert.id}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                      isPending
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-emerald-300 bg-white text-emerald-800'
                    }`}
                  >
                    {cert.title} {isPending ? '· منتظر تایید کلانتری' : '· صادر شد'}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action Row: Official Letter + My Cases + Station Approval */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-blue-600 bg-blue-50 text-xs font-bold text-blue-800 transition hover:bg-blue-100"
            >
              <FileText className="h-4 w-4" />
              <span>نامه رسمی و خلاصه پرونده</span>
            </button>

            <button
              type="button"
              onClick={onGoToCases}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <FolderOpen className="h-4 w-4" />
              <span>مشاهده در پرونده‌های من</span>
            </button>
          </div>

          {!isWithdrawn && isPending && onApprovePreliminary && (
            <button
              type="button"
              onClick={() => {
                onApprovePreliminary(submittedRecord.id);
                setSubmittedRecord((prev) =>
                  prev
                    ? {
                        ...prev,
                        preliminaryStatus: 'approved',
                        stageLabel: `تایید کلانتری انجام شد · ثبت نهایی و ارجاع به ${prev.targetReferralUnit || 'مرجع تخصصی'}`,
                        certificates: prev.certificates?.map((c) => ({
                          ...c,
                          issued: true,
                          issuedAt: getSystemDatePersian(),
                          statusLabel: 'صادر و تایید شد توسط کلانتری',
                        })),
                      }
                    : prev
                );
              }}
              className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>ثبت تایید کلانتری (نهایی‌سازی و صدور گواهی‌ها)</span>
            </button>
          )}

          {!isWithdrawn && onWithdrawCase && (
            <div className="mt-2.5">
              {!showReceiptWithdraw ? (
                <button
                  type="button"
                  onClick={() => setShowReceiptWithdraw(true)}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800"
                >
                  انصراف از این پرونده
                </button>
              ) : (
                <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-right text-xs">
                  <div className="font-bold text-rose-900">تایید انصراف از پرونده</div>
                  <input
                    type="text"
                    value={receiptWithdrawReason}
                    onChange={(e) => setReceiptWithdrawReason(e.target.value)}
                    placeholder="علت انصراف (اختیاری)..."
                    className="h-9 w-full rounded-lg border border-rose-200 bg-white px-2.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onWithdrawCase(submittedRecord.id, receiptWithdrawReason.trim());
                        setSubmittedRecord((prev) =>
                          prev
                            ? {
                                ...prev,
                                status: 'withdrawn',
                                preliminaryStatus: 'withdrawn',
                                stageLabel: 'انصراف ثبت‌شده توسط شهروند',
                              }
                            : prev
                        );
                        setShowReceiptWithdraw(false);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      ثبت انصراف قطعی
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReceiptWithdraw(false)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700"
                    >
                      بستن
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {onSubmitCaseSurvey && (
            <div className="mt-4 text-right">
              <CaseSatisfactionSurvey
                variant={isWithdrawn ? 'withdrawn' : 'active_progress'}
                activeStageKind={isPending ? 'pending_station' : 'in_progress'}
                caseTitle={submittedRecord.title}
                station={submittedRecord.station}
                trackingCode={submittedRecord.trackingCode}
                subjectName={submittedRecord.currentUnit || submittedRecord.station}
                existingSurvey={
                  isWithdrawn ? submittedRecord.survey : submittedRecord.inProgressSurvey
                }
                compact
                dismissible
                onSubmit={(survey) => {
                  const target = isWithdrawn ? 'final' : 'in_progress';
                  onSubmitCaseSurvey(submittedRecord.id, survey, target);
                  setSubmittedRecord((prev) =>
                    prev
                      ? target === 'final'
                        ? { ...prev, survey }
                        : { ...prev, inProgressSurvey: survey }
                      : prev
                  );
                }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={onExit}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-[#1D5BF0] text-xs font-bold text-white transition hover:bg-[#174CD0]"
          >
            بازگشت به کلانتری مجازی (سپهر)
          </button>
        </div>

        {showPrintModal && (
          <CasePrintSheet
            trackedCase={submittedRecord}
            onClose={() => setShowPrintModal(false)}
          />
        )}
      </div>
    );
  }

  const postalCheck = validatePostalCode(citizenPostal);
  const otherNidCheck = validateIranNationalId(otherPerson.nationalId);

  const stepLabels = isRouteService
    ? [
        '۱. درخواست و متقاضی',
        '۲. مبدأ و مقصد',
        '۳. مشخصات خودرو و بار',
        '۴. توضیحات و مدارک',
        '۵. تایید نهایی',
      ]
    : isPureService
    ? [
        '۱. موضوع و متقاضی',
        '۲. نشانی و حوزه',
        '۳. مشخصات درخواست',
        '۴. توضیحات و مدارک',
        '۵. تایید نهایی',
      ]
    : [
        '۱. موضوع و فرد',
        '۲. کجا و چگونه',
        '۳. مشخصات',
        '۴. شرح و مدارک',
        '۵. تایید نهایی',
      ];

  const simpleStepShortLabels = isRouteService
    ? ['موضوع', 'مسیر', 'مشخصات', 'مدارک', 'تایید']
    : isPureService
    ? ['موضوع', 'نشانی', 'مشخصات', 'مدارک', 'تایید']
    : ['موضوع', 'مکان', 'مشخصات', 'شرح', 'تایید'];

  const goToWizardStep = (nextStep: 1 | 2 | 3 | 4 | 5) => {
    setSelfFaceError('');
    setOtherVerifyError('');
    setStep2TimeError('');
    setStep3InsuranceError('');
    setStepSlideDir(nextStep >= step ? 'next' : 'prev');
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`flex min-h-screen w-full flex-col ${isSimple ? 'bg-[#F8FAFC]' : 'bg-[#F5F7FA]'}`}>
      {/* Sticky Header + 5-Step Progress */}
      {isSimple ? (
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto max-w-2xl px-3.5 sm:px-6">
            <div className="flex h-14 items-center justify-between gap-2">
              {/* Right (RTL): Back + Sepehr Logo + Short Case Title */}
              <div className="flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (step > 1) {
                      goToWizardStep((step - 1) as 1 | 2 | 3 | 4 | 5);
                    } else {
                      onExit();
                    }
                  }}
                  aria-label="بازگشت به مرحله قبل"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 active:scale-95"
                >
                  <ArrowRight className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  title="صفحه اول سپهر"
                  className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0046D5] ring-1 ring-slate-200 transition active:scale-95"
                >
                  <img
                    src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                    alt="صفحه اول سپهر"
                    className="h-full w-full scale-[1.13] object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <div className="min-w-0 pr-1">
                  <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                    {activeCase.shortTitle}
                  </div>
                  <div className="tabular-nums text-[10px] font-medium text-slate-500">
                    گام {toPersianDigits(step)} از ۵
                    {relatedCases.length > 0 && ` · +${toPersianDigits(relatedCases.length)} مورد`}
                  </div>
                </div>
              </div>

              {/* Left (RTL): Classic Mode Toggle */}
              {onToggleUiMode && (
                <button
                  type="button"
                  onClick={onToggleUiMode}
                  title="نمای کلاسیک"
                  aria-label="نمای کلاسیک"
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span className="hidden sm:inline">کلاسیک</span>
                </button>
              )}
            </div>

            {/* Mobile Slim Progress Segments */}
            <div className="flex items-center gap-1.5 pb-2.5 sm:hidden">
              {simpleStepShortLabels.map((lbl, idx) => {
                const sNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
                const active = sNum === step;
                const done = sNum < step;
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => goToWizardStep(sNum)}
                    aria-label={lbl}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      done ? 'bg-emerald-500' : active ? 'bg-[#1D5BF0]' : 'bg-slate-200'
                    }`}
                  />
                );
              })}
            </div>

            {/* Desktop Clean Minimal Step Dots */}
            <div className="hidden items-center justify-between gap-1 pb-2.5 sm:flex">
              {simpleStepShortLabels.map((lbl, idx) => {
                const sNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
                const active = sNum === step;
                const done = sNum < step;
                return (
                  <React.Fragment key={lbl}>
                    <button
                      type="button"
                      onClick={() => goToWizardStep(sNum)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-xs font-bold transition hover:bg-slate-50"
                    >
                      <span
                        className={`tabular-nums flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : active
                            ? 'bg-[#1D5BF0] text-white'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {done ? <Check className="h-3 w-3" /> : toPersianDigits(sNum)}
                      </span>
                      <span
                        className={
                          active ? 'text-blue-800' : done ? 'text-slate-700' : 'text-slate-400'
                        }
                      >
                        {lbl}
                      </span>
                    </button>
                    {idx < simpleStepShortLabels.length - 1 && (
                      <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </header>
      ) : (
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-3 pt-2.5 pb-2.5 sm:px-8 sm:pt-3 sm:pb-3">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onExit}
                title="صفحه اول کلانتری مجازی (سپهر)"
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-300 hover:shadow active:scale-95"
              >
                <img
                  src="/assets/aistudio/y3cHMuJ4YPXMk2jMQECW0zWdYOk-Ad9dh4QBRNurgC4npoElQQ_37e0b884.jpg"
                  alt="صفحه اول سپهر"
                  className="h-full w-full object-cover"
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (step > 1) {
                    goToWizardStep((step - 1) as 1 | 2 | 3 | 4 | 5);
                  } else {
                    onExit();
                  }
                }}
                className="flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 sm:px-2.5"
              >
                <ArrowRight className="h-4 w-4" />
                <span>بازگشت</span>
              </button>
            </div>
            <div className="min-w-0 flex-1 text-center">
              <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                {activeCase.shortTitle}
                {relatedCases.length > 0 && ` (+ ${toPersianDigits(relatedCases.length)} موضوع دیگر)`}
              </div>
              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500">
                <span>گام {toPersianDigits(step)} از ۵ · {activeCase.code}</span>
                {lastSavedTime && (
                  <span className="hidden items-center gap-1 text-emerald-700 sm:inline-flex">
                    <Save className="h-3 w-3" />
                    <span>ذخیره خودکار ({lastSavedTime})</span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {onToggleUiMode && (
                <button
                  type="button"
                  onClick={onToggleUiMode}
                  title="نسخه ساده و موبایل‌محور (ورژن دوم)"
                  aria-label="نسخه ساده و موبایل‌محور (ورژن دوم)"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <AppWindow className="h-4 w-4" />
                </button>
              )}
              <SystemDateTimeBadge variant="lightBar" compact className="hidden sm:inline-flex" />
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-5 gap-1 sm:gap-1.5">
            {stepLabels.map((lbl, idx) => {
              const sNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
              const active = sNum === step;
              const done = sNum < step;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => goToWizardStep(sNum)}
                  className={`rounded-lg px-1 py-1.5 text-[9.5px] leading-tight font-bold transition sm:px-2 sm:text-xs ${
                    active
                      ? 'bg-blue-600 text-white'
                      : done
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      </header>
      )}

      {/* Main Wizard Body */}
      <div
        className={`mx-auto w-full flex-1 space-y-4 pb-24 ${
          isSimple ? 'max-w-2xl px-3.5 py-4 sm:px-6 sm:py-5' : 'max-w-3xl p-4 sm:px-8'
        }`}
      >
        {draftRestored && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
            <span>{isSimple ? 'پیش‌نویس قبلی بازیابی شد.' : 'پیش‌نویس ذخیره‌شده قبلی شما بازیابی شد؛ می‌توانید ادامه فرم را تکمیل کنید.'}</span>
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 font-bold text-emerald-800 underline hover:text-emerald-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>شروع مجدد</span>
            </button>
          </div>
        )}

        <div
          key={`wizard-step-${step}`}
          className={
            isSimple ? (stepSlideDir === 'next' ? 'sepehr-slide-next' : 'sepehr-slide-prev') : ''
          }
        >
        {/* ======================== STEP 1 ======================== */}
        {step === 1 && (
          <div className="space-y-3.5">
            {/* Primary Case Summary */}
            {isSimple ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                <div className="flex items-center justify-between gap-2 px-4 py-3.5">
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-slate-900">
                      {activeCase.shortTitle}
                    </h2>
                    <div className="mt-0.5 text-[11px] font-semibold text-blue-700">
                      {activeCase.handlingUnit}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSimpleCaseDesc((v) => !v)}
                    aria-expanded={showSimpleCaseDesc}
                    aria-label="توضیحات موضوع"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                      showSimpleCaseDesc
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        showSimpleCaseDesc ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
                {showSimpleCaseDesc && (
                  <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3 text-xs leading-relaxed text-slate-600">
                    {activeCase.plainSummary}
                  </div>
                )}
              </div>
            ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-extrabold text-slate-900">
                {isPureService ? 'گام ۱: تایید موضوع خدمت و متقاضی' : 'گام ۱: تایید موضوع گزارش'}
              </h2>
              <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
                <div className="text-sm font-bold text-blue-950">
                  {activeCase.citizenQuestionTitle}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-blue-800">
                  {activeCase.plainSummary}
                </p>
                <div className="mt-2 text-[11px] font-semibold text-blue-700">
                  واحد رسیدگی‌کننده: {activeCase.handlingUnit}
                </div>
              </div>
            </div>
            )}

            {/* REPORT ON BEHALF OF SELF — MANDATORY LIVE CAMERA FACE CAPTURE */}
            {!forOther && (
              <div
                className={`rounded-2xl border p-4 shadow-sm transition space-y-3 ${
                  selfFacePhoto.dataUrl
                    ? 'border-emerald-300 bg-emerald-50/45'
                    : 'border-blue-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                    <Video className="h-4 w-4 shrink-0 text-blue-700" />
                    <span>ضبط فیلم کوتاه احراز هویت متقاضی با قرائت متن</span>
                  </div>
                  <span className="text-[11px] font-bold text-rose-600">اجباری</span>
                </div>

                {selfFacePhoto.dataUrl || selfFacePhoto.videoDataUrl ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      {selfFacePhoto.videoDataUrl ? (
                        <video
                          src={selfFacePhoto.videoDataUrl}
                          poster={selfFacePhoto.dataUrl}
                          controls
                          playsInline
                          className="h-20 w-28 shrink-0 rounded-xl border border-emerald-300 bg-black object-cover shadow-xs"
                        />
                      ) : (
                        <img
                          src={selfFacePhoto.dataUrl}
                          alt="فریم فیلم احراز هویت متقاضی"
                          referrerPolicy="no-referrer"
                          className="h-20 w-20 shrink-0 rounded-xl border border-emerald-300 bg-white object-cover shadow-xs"
                        />
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {selfFacePhoto.name || 'فیلم کوتاه احراز هویت متقاضی'}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>فیلم احراز هویت با موفقیت ضبط و به پرونده متصل شد</span>
                        </div>
                        {selfFacePhoto.readPrompt && (
                          <p className="line-clamp-2 text-[10.5px] text-slate-600">
                            متن قرائت‌شده: «{selfFacePhoto.readPrompt}»
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowFaceCameraModal(true)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>ضبط مجدد فیلم</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSelfFacePhoto}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      برای احراز هویت دقیق ثبت‌کننده در سامانه سپهر، ضبط یک فیلم کوتاه با دوربین و قرائت متن نمایش‌داده‌شده در همین مرحله الزامی است.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowFaceCameraModal(true)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1D5BF0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#174CD0] active:scale-[0.98]"
                    >
                      <Video className="h-4 w-4 shrink-0" />
                      <span>باز کردن دوربین و ضبط فیلم احراز</span>
                    </button>
                  </div>
                )}

                {selfFaceError && (
                  <p className="text-xs font-semibold text-rose-600">{selfFaceError}</p>
                )}
              </div>
            )}

            {/* REPORT ON BEHALF OF ANOTHER PERSON — includes Legal Role / Representative + Mandatory Live Camera */}
            {forOther && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-950">
                    <UserCheck className="h-4 w-4 text-amber-700" />
                    <span>مشخصات و احراز هویت فرد آسیب‌دیده (ثبت به جای فرد دیگر)</span>
                  </div>
                  <span className="text-[11px] font-bold text-rose-700">
                    تمامی موارد هویتی و تصویر چهره اجباری است
                  </span>
                </div>

                {/* Moved here into Step 1 for-other flow: Who are you filing for + Lawyer/Representative doc */}
                <div className="space-y-2.5 rounded-xl border border-amber-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-900">
                      {isPureService
                        ? 'این درخواست را با چه سمتی و برای چه کسی ثبت می‌کنید؟'
                        : 'این گزارش را با چه سمتی و از طرف چه کسی پر می‌کنید؟'}
                    </label>
                    <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                  </div>
                  <select
                    value={selectedRole.id}
                    onChange={(e) => {
                      setRoleId(e.target.value);
                      setOtherVerifyError('');
                    }}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  >
                    {forOtherRoleOptions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>

                  {selectedRole.needsRepDoc && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-amber-950">
                          تصویر وکالت‌نامه، قیم‌نامه یا معرفی‌نامه قانونی
                        </div>
                        <div className="mt-0.5 text-[10px] font-semibold text-rose-700">
                          {repDocName ? `فایل پیوست‌شده: ${repDocName}` : 'برای وکیل / نماینده قانونی اجباری است'}
                        </div>
                      </div>
                      <label className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold text-amber-900 shadow-2xs transition hover:bg-amber-100">
                        <Paperclip className="h-3.5 w-3.5" />
                        <span>{repDocName ? 'تغییر مدرک' : 'بارگذاری مدرک نمایندگی'}</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setRepDocName(f.name);
                              setOtherVerifyError('');
                            }
                          }}
                        />
                      </label>
                    </div>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-amber-900">
                  مشخصات سجلی و عکس واضح چهره فرد صاحب پرونده را ثبت کنید تا هویت و تصویر چهره ایشان به‌صورت دقیق احراز و در پرونده ذخیره شود.
                </p>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={otherPerson.fullName}
                    onChange={(e) => {
                      setOtherPerson({ ...otherPerson, fullName: e.target.value });
                      setOtherVerified(false);
                    }}
                    placeholder="نام و نام خانوادگی فرد"
                    className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                  <div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={toPersianDigits(otherPerson.nationalId)}
                      onChange={(e) => {
                        setOtherPerson({ ...otherPerson, nationalId: e.target.value });
                        setOtherVerified(false);
                      }}
                      placeholder="کد ملی ۱۰ رقمی فرد"
                      className="tabular-nums h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                    />
                    {otherPerson.nationalId && !otherNidCheck.valid && (
                      <p className="mt-1 text-[10px] text-rose-600">{otherNidCheck.message}</p>
                    )}
                  </div>
                  <input
                    type="text"
                    value={toPersianDigits(otherPerson.birthDate)}
                    onChange={(e) => {
                      setOtherPerson({ ...otherPerson, birthDate: e.target.value });
                      setOtherVerified(false);
                    }}
                    placeholder="تاریخ تولد (مثلاً ۱۳۷۲/۰۴/۱۵)"
                    className="tabular-nums h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={toPersianDigits(otherPerson.contactPhone)}
                    onChange={(e) => {
                      setOtherPerson({ ...otherPerson, contactPhone: e.target.value });
                      setOtherVerified(false);
                    }}
                    placeholder="شماره تماس جایگزین (اختیاری)"
                    className="tabular-nums h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Mandatory Live Camera Face Capture (No file upload allowed) */}
                <div
                  className={`rounded-xl border p-3.5 transition ${
                    otherPerson.facePhotoDataUrl
                      ? otherVerified
                        ? 'border-emerald-300 bg-emerald-50/60'
                        : 'border-amber-300 bg-white'
                      : 'border-dashed border-amber-400 bg-white/90'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                      <Video className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>ضبط فیلم کوتاه احراز هویت فرد با قرائت متن</span>
                    </div>
                    <span className="text-[11px] font-bold text-rose-600">اجباری</span>
                  </div>

                  {otherPerson.facePhotoDataUrl || otherPerson.faceVideoDataUrl ? (
                    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        {otherPerson.faceVideoDataUrl ? (
                          <video
                            src={otherPerson.faceVideoDataUrl}
                            poster={otherPerson.facePhotoDataUrl}
                            controls
                            playsInline
                            className="h-20 w-28 shrink-0 rounded-xl border border-slate-200 bg-black object-cover shadow-xs"
                          />
                        ) : (
                          <img
                            src={otherPerson.facePhotoDataUrl}
                            alt="فریم فیلم احراز هویت فرد"
                            referrerPolicy="no-referrer"
                            className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover shadow-xs"
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="truncate text-xs font-bold text-slate-900">
                            {otherPerson.facePhotoName || 'فیلم کوتاه احراز هویت'}
                          </div>
                          <div
                            className={`text-[11px] font-bold ${
                              otherVerified ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {otherVerified
                              ? 'تطبیق فیلم احراز هویت و هویت سجلی تایید شد'
                              : 'فیلم کوتاه ضبط شد · آماده احراز هویت'}
                          </div>
                          {otherPerson.faceVideoReadPrompt && (
                            <p className="line-clamp-2 text-[10.5px] text-slate-600">
                              متن قرائت‌شده: «{otherPerson.faceVideoReadPrompt}»
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowFaceCameraModal(true)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>ضبط مجدد فیلم</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveOtherFacePhoto}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-2.5">
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        جهت احراز هویت دقیق، چهره فرد باید هنگام قرائت متن کوتاه از طریق دوربین ضبط شود (امکان بارگذاری فایل از گالری غیرفعال است).
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowFaceCameraModal(true)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700 active:scale-[0.98]"
                      >
                        <Video className="h-4 w-4 shrink-0" />
                        <span>باز کردن دوربین و ضبط فیلم احراز</span>
                      </button>
                    </div>
                  )}
                </div>

                {otherVerifyError && (
                  <p className="text-xs font-semibold text-rose-600">{otherVerifyError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyOtherPerson}
                    className="min-h-[42px] rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
                  >
                    تایید هویت و تطبیق چهره با ثبت احوال
                  </button>

                  {otherVerified && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>هویت و تصویر چهره تایید شد · در پرونده‌های ایشان هم ثبت می‌شود</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* ADDITIONAL SIMULTANEOUS INCIDENTS (Complaints only — collapsed by default in simple mode) */}
            {allowCrossCutting && (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                {isSimple ? (
                  <button
                    type="button"
                    onClick={() => setShowSimpleCrossPicker((v) => !v)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-3 text-right"
                  >
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 shrink-0 text-blue-600" />
                      <span className="text-xs font-extrabold text-slate-900">
                        افزودن موضوع همزمان دیگر
                        {relatedCases.length > 0 && ` (${toPersianDigits(relatedCases.length)})`}
                      </span>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        showSimpleCrossPicker || relatedCases.length > 0 ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                ) : (
                  <div className="flex items-start gap-2 p-4 pb-0">
                    <Layers className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-600" />
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900">
                        آیا در همین اتفاق، موضوع دیگری هم رخ داده است؟
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        اگر هم‌زمان اتفاق دیگری هم افتاده (مثلاً آسیب بدنی یا تخریب اموال همراه با سرقت)، می‌توانید به شکل خلاصه آن را هم به همین پرونده اضافه کنید.
                      </p>
                    </div>
                  </div>
                )}

                {(!isSimple || showSimpleCrossPicker || relatedCases.length > 0) && (
                <div className={`space-y-3 p-4 ${isSimple ? 'border-t border-slate-100 bg-slate-50/60 pt-3' : 'pt-3'}`}>

                {/* Quick Cross-Incident Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CROSS_CODES.filter((code) => code !== activeCase.code).map((code) => {
                    const def = getCaseByCode(code);
                    if (!def) return null;
                    const added = relatedCases.some((r) => r.code === code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleToggleRelatedCase(def)}
                        className={`flex min-h-[36px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          added
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Plus className={`h-3.5 w-3.5 ${added ? 'rotate-45' : ''} transition-transform`} />
                        <span>{def.shortTitle}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Full Case Picker for any other cross-cutting combination */}
                <div className="flex items-center gap-2">
                  <select
                    value={crossPickerCode}
                    onChange={(e) => setCrossPickerCode(e.target.value)}
                    className="h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
                  >
                    <option value="">افزودن مورد همزمان از میان همه موضوعات...</option>
                    {SEPEHR_CASES.filter(
                      (c) =>
                        c.kind === 'crime' &&
                        c.code !== activeCase.code &&
                        !relatedCases.some((r) => r.code === c.code)
                    ).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.shortTitle} ({c.code})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!crossPickerCode}
                    onClick={() => {
                      const found = getCaseByCode(crossPickerCode);
                      if (found) {
                        handleToggleRelatedCase(found);
                        setCrossPickerCode('');
                      }
                    }}
                    className="h-10 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    افزودن
                  </button>
                </div>

                {relatedCases.length > 0 && (
                  <div className="space-y-1.5 rounded-xl bg-blue-50/70 p-3">
                    <div className="text-[11px] font-bold text-blue-900">
                      موارد همزمان انتخاب‌شده (در ادامه فرم سوالاتشان می‌آید):
                    </div>
                    {relatedCases.map((rc) => (
                      <div
                        key={rc.code}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs text-slate-800 shadow-2xs"
                      >
                        <span className="font-bold">
                          + {rc.shortTitle} ({rc.code})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleRelatedCase(rc)}
                          className="text-rose-600 hover:text-rose-800"
                          aria-label={`حذف ${rc.shortTitle}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                </div>
                )}
              </div>
            )}

            {/* Ongoing 110 urgency check (only for crimes or emergency services like SV-25 / SV-37 / SV-21 / SV-07) */}
            {showUrgencyCheck && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <label className="text-xs font-bold text-slate-800">
                  آیا این اتفاق همین الان در حال رخ دادن است یا کسی در خطر فوری قرار دارد؟
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsUrgentOngoing(true)}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                      isUrgentOngoing
                        ? 'border-rose-600 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    بله، همین الان است
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsUrgentOngoing(false)}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                      !isUrgentOngoing
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    خیر، قبلاً اتفاق افتاده
                  </button>
                </div>

                {isUrgentOngoing && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-950">
                    <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div className="space-y-1 leading-relaxed">
                      <div className="font-extrabold">لطفاً همین الان با ۱۱۰ تماس بگیرید</div>
                      <p>
                        {activeCase.urgent110Note ||
                          'برای اتفاقاتی که هم‌اکنون در جریان است (مثل سرقت در حال انجام، درگیری یا خطر جانی)، اعزام فوری گشت از طریق سامانه ۱۱۰ هوشمند انجام می‌شود.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================== STEP 2 ======================== */}
        {step === 2 && (
          <div className="space-y-4">
            {isRouteService ? (
              <>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-extrabold text-slate-900">
                        {svcCfg?.step2Title || 'گام ۲: مبدأ، مقصد و زمان جابه‌جایی'}
                      </h2>
                      <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {svcCfg?.step2Subtitle ||
                        'نشانی و محدوده جغرافیایی مبدأ و مقصد را وارد کنید تا کلانتری‌های حوزه استحفاظی به‌صورت خودکار توسط سامانه تعیین شوند:'}
                    </p>
                  </div>

                  {/* Origin Address + Geographic Area -> Auto Jurisdiction Station */}
                  <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                    <div className="text-xs font-extrabold text-emerald-950">
                      ۱. {svcCfg?.originTitle || 'نشانی و موقعیت مبدأ'}
                    </div>
                    <StationMapSelector
                      compactPreview
                      selectedStation={selectedZone}
                      onSelect={setSelectedZone}
                      addressValue={addressDetail}
                      onAddressChange={setAddressDetail}
                      addressLabel={svcCfg?.originAddressLabel || 'نشانی دقیق مبدأ'}
                      addressPlaceholder="مثلاً تهرانپارس، خیابان باقری، کوچه ۱۶۶، پلاک ۱۲، واحد ۴"
                      addressRequired
                      assignedUnitLabel="کلانتری حوزه استحفاظی مبدأ (تعیین خودکار سامانه)"
                    />
                  </div>

                  {/* Destination Address + Geographic Area -> Auto Jurisdiction Station */}
                  <div className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/40 p-3.5">
                    <div className="text-xs font-extrabold text-blue-950">
                      ۲. {svcCfg?.destTitle || 'نشانی و موقعیت مقصد'}
                    </div>
                    <StationMapSelector
                      compactPreview
                      selectedStation={destZone}
                      onSelect={setDestZone}
                      addressValue={destAddress}
                      onAddressChange={setDestAddress}
                      addressLabel={svcCfg?.destAddressLabel || 'نشانی دقیق مقصد'}
                      addressPlaceholder="مثلاً ونک، خیابان شریفی، پلاک ۲۸، طبقه دوم"
                      addressRequired
                      assignedUnitLabel="کلانتری حوزه استحفاظی مقصد (تعیین خودکار سامانه)"
                    />
                  </div>

                  {/* Route Date / Time */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">
                        {svcCfg?.routeDateLabel || 'تاریخ و ساعت جابه‌جایی'}
                      </label>
                      <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                    </div>
                    <input
                      type="text"
                      value={toPersianDigits(routeDate)}
                      onChange={(e) => setRouteDate(e.target.value)}
                      placeholder={
                        svcCfg?.routeDatePlaceholder || 'مثلاً ۱۴۰۵/۰۹/۰۲ — ساعت ۰۹:۰۰ صبح'
                      }
                      className="tabular-nums h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-extrabold text-slate-900">
                        {(svcCfg?.step2Title || 'گام ۲: نشانی، موقعیت و تعیین خودکار حوزه استحفاظی').replace(
                          /کلانتری محدوده/g,
                          'محدوده جغرافیایی و نشانی'
                        )}
                      </h2>
                      <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      ابتدا نشانی دقیق و محدوده جغرافیایی (شمال، جنوب، شرق، غرب یا مرکز) را مشخص کنید تا کلانتری حوزه استحفاظی به‌صورت خودکار توسط سامانه تعیین شود:
                    </p>
                  </div>

                  <StationMapSelector
                    selectedStation={selectedZone}
                    onSelect={setSelectedZone}
                    addressValue={addressDetail}
                    onAddressChange={setAddressDetail}
                    addressLabel={
                      svcCfg?.addressLabel ||
                      'نشانی دقیق محل و لوکیشن (خیابان، کوچه، پلاک یا نشانه نزدیک)'
                    }
                    addressPlaceholder={
                      svcCfg?.addressPlaceholder ||
                      'مثلاً تهرانپارس، خیابان باقری، نبش کوچه نسترن، روبروی بانک ملی'
                    }
                    addressRequired={svcCfg?.addressRequired !== false}
                  />
                </div>

                {showLocationType && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">محل وقوع</label>
                      <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                    </div>
                    <select
                      value={locationType}
                      onChange={(e) => setLocationType(e.target.value)}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {availableLocationTypes.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                    {locationType === 'سایر' && (
                      <input
                        type="text"
                        value={locationTypeOther}
                        onChange={(e) => setLocationTypeOther(e.target.value)}
                        placeholder="محل وقوع را کوتاه بنویسید..."
                        className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    )}
                    {(locationType === 'پارکینگ یا حیاط منزل' ||
                      locationType === 'پارکینگ عمومی یا مجتمع تجاری') && (
                      <p className="rounded-xl bg-blue-50/80 px-3 py-2 text-[11px] text-blue-800">
                        بر اساس انتخاب «{locationType}»، گزینه‌های نامرتبط با فضای باز (مانند جرثقیل) در ادامه پنهان شده و سوالات مرتبط با پارکینگ نمایش داده می‌شود.
                      </p>
                    )}
                  </div>
                )}

                {showTimeRange && (() => {
                  const endDateStatus = timeEnd.trim()
                    ? validatePersianDateInput(timeEnd)
                    : null;
                  const todayPersian = getSystemDatePersian();
                  return (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-slate-800">
                          {isTheftCase
                            ? 'تاریخ و زمان وقوع و اطلاع از سرقت'
                            : 'تاریخ و زمان دقیق وقوع / اطلاع از اتفاق'}
                        </label>
                        <span className="text-[10px] font-semibold text-rose-600">
                          ثبت تاریخ دقیق اجباری
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <span className="block text-[11px] font-semibold text-slate-600">
                            {isTheftCase
                              ? 'تاریخ و ساعت آخرین بار اطمینان از وجود مال (اختیاری)'
                              : 'تاریخ و ساعت شروع اتفاق (اختیاری)'}
                          </span>
                          <input
                            type="text"
                            value={toPersianDigits(timeStart)}
                            onChange={(e) => {
                              setTimeStart(e.target.value);
                              setStep2TimeError('');
                            }}
                            placeholder="مثلاً ۱۴۰۵/۰۹/۰۷ — ساعت ۲۱:۰۰"
                            className="tabular-nums mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-slate-800">
                              {isTheftCase
                                ? 'آخرین تاریخی که از سرقت مطلع شده‌اید (اجباری)'
                                : 'تاریخ و ساعت اطلاع از اتفاق (اجباری)'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setTimeEnd(todayPersian);
                                setStep2TimeError('');
                              }}
                              className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100"
                            >
                              درج تاریخ ({todayPersian})
                            </button>
                          </div>
                          <input
                            type="text"
                            value={toPersianDigits(timeEnd)}
                            onChange={(e) => {
                              setTimeEnd(e.target.value);
                              setStep2TimeError('');
                            }}
                            placeholder={`مثلاً ${todayPersian} — ساعت ۰۷:۳۰`}
                            className={`tabular-nums mt-1 h-10 w-full rounded-xl border px-3 text-xs focus:outline-none ${
                              endDateStatus
                                ? endDateStatus.valid
                                  ? 'border-emerald-500 focus:border-emerald-600'
                                  : 'border-rose-400 focus:border-rose-600'
                                : 'border-slate-300 focus:border-blue-600'
                            }`}
                          />
                          {endDateStatus && !endDateStatus.valid && (
                            <p className="mt-1 text-[11px] text-rose-600">
                              {endDateStatus.message}
                            </p>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        لطفاً تاریخ دقیق شمسی (سال/ماه/روز) را وارد کنید؛ ثبت عبارات کلی مانند «امروز» یا «دیروز» مجاز نیست.
                      </p>
                      {step2TimeError && (
                        <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{step2TimeError}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {activeCase.methodField && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-800">
                        {activeCase.methodField.label}
                      </label>
                      <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                    </div>
                    <select
                      value={methodChoice}
                      onChange={(e) => handleMethodSelect(e.target.value)}
                      className="mt-2 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">انتخاب کنید...</option>
                      {methodFilteredOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {activeCase.methodField.allowOtherText && methodChoice.includes('سایر') && (
                      <input
                        type="text"
                        value={methodOther}
                        onChange={(e) => setMethodOther(e.target.value)}
                        placeholder="توضیح دهید چطور انجام شده..."
                        className="mt-2 h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                      />
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ======================== STEP 3 ======================== */}
        {step === 3 && (
          <div className="space-y-4">
            {/* Primary Case Fields */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  گام ۳: مشخصات {activeCase.shortTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  فقط اطلاعات ضروری همین موضوع نمایش داده شده است.
                </p>
              </div>

              {activeCase.fields.map((field) => renderField(field))}

              {activeCase.kind === 'crime' &&
                ['theft', 'fraud', 'property'].includes(activeCase.categoryId) &&
                renderField({
                  id: 'cm_estimated_value',
                  label: 'برآورد تقریبی ارزش کل مال یا خسارت (به ریال)',
                  type: 'currency',
                  level: 'optional',
                })}

              {step3InsuranceError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{step3InsuranceError}</span>
                </div>
              )}
            </div>

            {/* Additional Simultaneous Incident Fields (Concise Mode) */}
            {relatedCases.map((rc, idx) => {
              const showExtra = Boolean(expandedRelatedOptional[rc.code]);
              const visibleFields = rc.fields.filter((f) => isFieldVisible(f, rc.code));
              const coreFields = visibleFields.filter((f) => f.level !== 'optional');
              const optionalFields = visibleFields.filter((f) => f.level === 'optional');
              const fieldsToShow =
                coreFields.length > 0
                  ? showExtra
                    ? visibleFields
                    : coreFields
                  : visibleFields;

              return (
                <div
                  key={rc.code}
                  className="space-y-4 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between border-b border-blue-100 pb-2.5">
                    <div>
                      <div className="text-[11px] font-bold text-blue-700">
                        موضوع همراه {toPersianDigits(idx + 2)} (خلاصه)
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        مشخصات {rc.shortTitle}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleRelatedCase(rc)}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      حذف این مورد
                    </button>
                  </div>

                  {fieldsToShow.map((field) => renderField(field, rc.code))}

                  {coreFields.length > 0 && optionalFields.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRelatedOptional((prev) => ({
                          ...prev,
                          [rc.code]: !prev[rc.code],
                        }))
                      }
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      {showExtra
                        ? 'بستن جزئیات تکمیلی'
                        : `+ افزودن جزئیات اختیاری (${toPersianDigits(optionalFields.length)} مورد)`}
                    </button>
                  )}
                </div>
              );
            })}

            {/* Merged Optional Dynamic Blocks */}
            {mergedOptionalBlocks.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900">
                    آیا موارد زیر هم در این اتفاق رخ داده است؟
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    اگر تیک بزنید، فیلدهای همان بخش اینجا باز می‌شود تا نیاز به ثبت پرونده جدا نداشته باشید.
                  </p>
                </div>

                <div className="space-y-2">
                  {mergedOptionalBlocks.map((blk) => {
                    const checked = enabledBlocks.includes(blk.blockId);
                    const blockDef = DYNAMIC_BLOCKS[blk.blockId];
                    return (
                      <div key={blk.blockId} className="rounded-xl border border-slate-200 p-3">
                        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-800">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleBlock(blk.blockId)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600"
                          />
                          <span>{blk.toggleLabel}</span>
                        </label>

                        {checked && (
                          <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                            <p className="text-[11px] text-slate-500">{blockDef.description}</p>
                            {blockDef.fields.map((bf) => renderField(bf))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================== STEP 4 ======================== */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  {svcCfg?.storyLabel ||
                    (isPureService ? 'گام ۴: توضیحات تکمیلی و مدارک' : 'گام ۴: شرح ماجرا و مدارک')}
                </h2>
                <span
                  className={`text-[10px] font-semibold ${
                    svcCfg?.storyOptional ? 'text-slate-400' : 'text-rose-600'
                  }`}
                >
                  {svcCfg?.storyOptional ? 'اختیاری' : 'اجباری'}
                </span>
              </div>
              <textarea
                rows={4}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder={
                  svcCfg?.storyPlaceholder ||
                  (isPureService
                    ? 'اگر توضیح تکمیلی یا نکته مفیدی برای کلانتری دارید بنویسید...'
                    : 'به زبان ساده و به ترتیب توضیح دهید چه اتفاقی افتاد...')
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setVoiceRecorded((v) => !v)}
                className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition ${
                  voiceRecorded
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Mic className="h-4 w-4" />
                <span>
                  {voiceRecorded
                    ? 'توضیح صوتی ضمیمه شد (برای حذف بزنید)'
                    : 'یا توضیح صوتی ضبط کنید (اختیاری)'}
                </span>
              </button>
            </div>

            {/* Optional Expandable Witness 1 & Witness 2 Accordion Tab (for BOTH Complaints & Services) */}
            {(() => {
              const w1HasData = Boolean(
                witness1.fullName.trim() ||
                  (witness1.nationalId || '').trim() ||
                  (witness1.mobile || '').trim() ||
                  (witness1.relationOrDesc || '').trim()
              );
              const w2HasData = Boolean(
                witness2.fullName.trim() ||
                  (witness2.nationalId || '').trim() ||
                  (witness2.mobile || '').trim() ||
                  (witness2.relationOrDesc || '').trim()
              );
              const enteredWitnessCount = (w1HasData ? 1 : 0) + (w2HasData ? 1 : 0);

              return (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition">
                  <button
                    type="button"
                    onClick={() => setWitnessTabOpen((prev) => !prev)}
                    aria-expanded={witnessTabOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right transition hover:bg-slate-50/80"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                          enteredWitnessCount > 0
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-blue-100 bg-blue-50 text-blue-700'
                        }`}
                      >
                        <Users className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            افزودن مشخصات شاهد ۱ و شاهد ۲
                          </span>
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            اختیاری
                          </span>
                          {enteredWitnessCount > 0 && (
                            <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              {toPersianDigits(enteredWitnessCount)} شاهد ثبت شده
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          در صورت وجود شاهد یا مطلع برای موضوع پرونده، جهت باز شدن فرم کلیک کنید
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        witnessTabOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>

                  {witnessTabOpen && (
                    <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-4">
                      {[
                        {
                          idx: 1,
                          title: 'شاهد اول (شاهد ۱)',
                          data: witness1,
                          setter: setWitness1,
                        },
                        {
                          idx: 2,
                          title: 'شاهد دوم (شاهد ۲)',
                          data: witness2,
                          setter: setWitness2,
                        },
                      ].map(({ idx, title, data, setter }) => {
                        const nidClean = toEnglishDigits(data.nationalId || '').replace(/\D/g, '');
                        const mobClean = toEnglishDigits(data.mobile || '').replace(/\D/g, '');
                        const nidCheck =
                          nidClean.length > 0 ? validateIranNationalId(nidClean) : null;
                        const mobCheck = mobClean.length > 0 ? validateIranMobile(mobClean) : null;
                        const hasAnyVal = Boolean(
                          data.fullName.trim() ||
                            nidClean ||
                            mobClean ||
                            (data.relationOrDesc || '').trim()
                        );

                        return (
                          <div
                            key={idx}
                            className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-800">
                                {title}
                              </span>
                              {hasAnyVal && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setter({
                                      fullName: '',
                                      nationalId: '',
                                      mobile: '',
                                      relationOrDesc: '',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>پاک کردن</span>
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <input
                                type="text"
                                value={data.fullName}
                                onChange={(e) =>
                                  setter((prev) => ({ ...prev, fullName: e.target.value }))
                                }
                                placeholder="نام و نام خانوادگی شاهد"
                                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                              />
                              <div>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={toPersianDigits(data.nationalId || '')}
                                  onChange={(e) =>
                                    setter((prev) => ({
                                      ...prev,
                                      nationalId: toEnglishDigits(e.target.value)
                                        .replace(/\D/g, '')
                                        .slice(0, 10),
                                    }))
                                  }
                                  placeholder="کد ملی (اختیاری)"
                                  className="tabular-nums h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                                {nidCheck && !nidCheck.valid && (
                                  <p className="mt-0.5 text-[10px] text-rose-600">
                                    {nidCheck.message}
                                  </p>
                                )}
                              </div>
                              <div>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={11}
                                  value={toPersianDigits(data.mobile || '')}
                                  onChange={(e) =>
                                    setter((prev) => ({
                                      ...prev,
                                      mobile: toEnglishDigits(e.target.value)
                                        .replace(/\D/g, '')
                                        .slice(0, 11),
                                    }))
                                  }
                                  placeholder="شماره تماس (اختیاری)"
                                  className="tabular-nums h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                                {mobCheck && !mobCheck.valid && (
                                  <p className="mt-0.5 text-[10px] text-rose-600">
                                    {mobCheck.message}
                                  </p>
                                )}
                              </div>
                            </div>

                            <input
                              type="text"
                              value={data.relationOrDesc || ''}
                              onChange={(e) =>
                                setter((prev) => ({ ...prev, relationOrDesc: e.target.value }))
                              }
                              placeholder="نسبت یا خلاصه مشاهدات شاهد (مثلاً همسایه، فروشنده مغازه روبه‌رو...)"
                              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {(showSuspectSection || showWitnessCctv) && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                {showSuspectSection && (
                  <>
                    <label className="text-xs font-bold text-slate-800">
                      آیا فردی که این کار را کرده می‌شناسید؟
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'known', label: 'می‌شناسم' },
                        { id: 'suspected', label: 'به کسی شک دارم' },
                        { id: 'unknown', label: 'ناشناس است' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSuspectStatus(opt.id as 'known' | 'suspected' | 'unknown')
                          }
                          className={`min-h-[40px] rounded-xl border text-xs font-bold transition ${
                            suspectStatus === opt.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {suspectStatus === 'unknown' ? (
                      <textarea
                        rows={2}
                        value={unknownSuspectDesc}
                        onChange={(e) => setUnknownSuspectDesc(e.target.value)}
                        placeholder="اگر فرد را دیدید، ظاهرش را بنویسید (سن تقریبی، قد، لباس، موتور یا خودرو...)"
                        className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-blue-600 focus:outline-none"
                      />
                    ) : (
                      <div className="space-y-2 rounded-xl bg-slate-50 p-3">
                        <input
                          type="text"
                          value={knownSuspect.name}
                          onChange={(e) =>
                            setKnownSuspect({ ...knownSuspect, name: e.target.value })
                          }
                          placeholder="نام و نام خانوادگی فرد"
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={knownSuspect.nationalId}
                            onChange={(e) =>
                              setKnownSuspect({ ...knownSuspect, nationalId: e.target.value })
                            }
                            placeholder="کد ملی (اگر می‌دانید)"
                            className="tabular-nums h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={knownSuspect.mobile}
                            onChange={(e) =>
                              setKnownSuspect({ ...knownSuspect, mobile: e.target.value })
                            }
                            placeholder="شماره تلفن (اگر دارید)"
                            className="tabular-nums h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={knownSuspect.relation}
                          onChange={(e) =>
                            setKnownSuspect({ ...knownSuspect, relation: e.target.value })
                          }
                          placeholder="نسبت یا آشنایی با شما (مثلاً همسایه، همکار، مشتری...)"
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                        />
                      </div>
                    )}
                  </>
                )}

                {showWitnessCctv && (
                  <div
                    className={`space-y-2 ${
                      showSuspectSection ? 'border-t border-slate-100 pt-3' : ''
                    }`}
                  >
                    <label className="text-xs font-bold text-slate-800">
                      آیا در محل یا مسیر دوربین مداربسته وجود دارد؟
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'yes', label: 'بله وجود دارد' },
                        { id: 'no', label: 'خیر' },
                        { id: 'unsure', label: 'نمی‌دانم' },
                      ].map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCctvChoice(c.id as 'yes' | 'no' | 'unsure')}
                          className={`min-h-[38px] rounded-xl border text-xs font-semibold ${
                            cctvChoice === c.id
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    {cctvChoice === 'yes' && (
                      <input
                        type="text"
                        value={cctvPlace}
                        onChange={(e) => setCctvPlace(e.target.value)}
                        placeholder="دوربین دقیقاً کجاست؟ (مثلاً سر کوچه روی تابلوی مغازه...)"
                        className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Contextual Merged Documents Checklist */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-slate-900">
                  مدارک و پیوست‌های مرتبط با پرونده ({toPersianDigits(contextualDocuments.length)} مورد)
                </h3>
                <span className="text-[10px] font-semibold text-blue-700">
                  تنظیم‌شده بر اساس پاسخ‌های شما
                </span>
              </div>
              {contextualDocuments.length === 0 ? (
                <p className="text-xs text-slate-600">
                  برای این درخواست مدرک اجباری تعریف نشده است، اما در صورت داشتن عکس یا سند می‌توانید پیوست کنید.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {contextualDocuments.map((doc) => {
                    const attached = uploadedDocs[doc.id];
                    return (
                      <div
                        key={doc.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                          attached
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : doc.level === 'required'
                            ? 'border-rose-200 bg-rose-50/30'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800">{doc.title}</div>
                          {doc.helper && (
                            <div className="mt-0.5 text-[11px] text-slate-500">{doc.helper}</div>
                          )}
                          <div className="mt-0.5 text-[10px] font-semibold text-slate-500">
                            {doc.caseLabel} ·{' '}
                            <span className={doc.level === 'required' ? 'text-rose-600' : ''}>
                              {doc.level === 'required'
                                ? 'الزامی'
                                : doc.level === 'conditional'
                                ? doc.conditionLabel || 'در صورت وجود'
                                : 'اختیاری'}
                            </span>
                            {attached && (
                              <span className="mr-2 font-bold text-emerald-700">
                                · پیوست شد: {attached}
                              </span>
                            )}
                          </div>
                        </div>
                        <label className="flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100">
                          <Paperclip className="h-3.5 w-3.5" />
                          <span>{attached ? 'تغییر فایل' : 'انتخاب فایل'}</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => handleFileAttach(doc.id, e.target.files)}
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================== STEP 5 ======================== */}
        {step === 5 && (
          <div className="space-y-4">
            {/* Submitter Auth Info */}
            <div className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                <span>
                  {forOther
                    ? 'مشخصات ثبت‌کننده (شما) خودکار از سامانه دریافت شد'
                    : 'مشخصات هویتی و فیلم کوتاه احراز هویت شما'}
                </span>
              </div>
              <div className="flex flex-col gap-3 rounded-xl bg-white/80 p-3 text-xs text-slate-800 sm:flex-row sm:items-center">
                {!forOther &&
                  (selfFacePhoto.videoDataUrl ? (
                    <video
                      src={selfFacePhoto.videoDataUrl}
                      poster={selfFacePhoto.dataUrl}
                      controls
                      playsInline
                      className="h-16 w-24 shrink-0 rounded-xl border border-emerald-300 bg-black object-cover"
                    />
                  ) : selfFacePhoto.dataUrl ? (
                    <img
                      src={selfFacePhoto.dataUrl}
                      alt="تصویر چهره متقاضی"
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 shrink-0 rounded-xl border border-emerald-300 bg-white object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-rose-300 bg-rose-50 text-rose-600">
                      <Video className="h-6 w-6" />
                    </div>
                  ))}
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <span className="text-slate-500">نام: </span>
                    <strong className="font-bold">محمدرضا یزدان پناه نامقی</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">تلفن: </span>
                    <strong className="tabular-nums font-bold">۰۹۹۳۴۸۳۰۳۱۷</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">کد ملی: </span>
                    <strong className="tabular-nums font-bold">۰۰۸••••۱۲۳</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">تاریخ تولد: </span>
                    <strong className="tabular-nums font-bold">۱۳۷۴/۰۵/۱۲</strong>
                  </div>
                </div>
              </div>
              {!forOther && !selfFacePhoto.dataUrl && !selfFacePhoto.videoDataUrl && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-800">
                  <span>ضبط فیلم کوتاه احراز هویت با دوربین در گام اول اجباری است.</span>
                  <button
                    type="button"
                    onClick={() => goToWizardStep(1)}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                  >
                    بازگشت به گام ۱
                  </button>
                </div>
              )}
            </div>

            {/* Beneficiary Summary if reporting on behalf of another person */}
            {forOther && (
              <div className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-amber-700" />
                    <span>صاحب اصلی پرونده (ثبت به جای فرد دیگر)</span>
                  </div>
                  {(otherPerson.facePhotoDataUrl || otherPerson.faceVideoDataUrl) &&
                  otherVerified &&
                  (!selectedRole.needsRepDoc || repDocName) ? (
                    <span className="text-[11px] font-bold text-emerald-700">
                      احراز هویت و فیلم کوتاه تایید شده
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-rose-700">
                      نیازمند تکمیل فیلم کوتاه احراز هویت و تایید هویت
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-3 rounded-xl bg-white/85 p-3 sm:flex-row sm:items-center">
                  {otherPerson.faceVideoDataUrl ? (
                    <video
                      src={otherPerson.faceVideoDataUrl}
                      poster={otherPerson.facePhotoDataUrl}
                      controls
                      playsInline
                      className="h-16 w-24 shrink-0 rounded-xl border border-amber-200 bg-black object-cover"
                    />
                  ) : otherPerson.facePhotoDataUrl ? (
                    <img
                      src={otherPerson.facePhotoDataUrl}
                      alt={`تصویر چهره ${otherPerson.fullName || 'صاحب پرونده'}`}
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 shrink-0 rounded-xl border border-amber-200 bg-slate-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-rose-300 bg-rose-50 text-rose-600">
                      <Video className="h-6 w-6" />
                    </div>
                  )}
                  <div className="grid flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <div>
                      سمت ثبت‌کننده: <strong>{selectedRole.label}</strong>
                    </div>
                    {selectedRole.needsRepDoc && (
                      <div>
                        مدرک نمایندگی:{' '}
                        <strong className={repDocName ? 'text-emerald-700' : 'text-rose-700'}>
                          {repDocName || 'بارگذاری نشده'}
                        </strong>
                      </div>
                    )}
                    <div>
                      نام صاحب پرونده: <strong>{otherPerson.fullName || 'تکمیل‌نشده'}</strong>
                    </div>
                    <div>
                      کد ملی:{' '}
                      <strong className="tabular-nums">
                        {toPersianDigits(otherPerson.nationalId || '---')}
                      </strong>
                    </div>
                    <div>
                      تاریخ تولد:{' '}
                      <strong className="tabular-nums">
                        {toPersianDigits(otherPerson.birthDate || '---')}
                      </strong>
                    </div>
                    {otherPerson.contactPhone.trim() && (
                      <div>
                        تلفن جایگزین:{' '}
                        <strong className="tabular-nums">
                          {toPersianDigits(otherPerson.contactPhone)}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
                {(!otherPerson.facePhotoDataUrl ||
                  !otherVerified ||
                  (selectedRole.needsRepDoc && !repDocName)) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-800">
                    <span>
                      {selectedRole.needsRepDoc && !repDocName
                        ? 'بارگذاری تصویر وکالت‌نامه / معرفی‌نامه قانونی در گام اول اجباری است.'
                        : !otherPerson.facePhotoDataUrl
                        ? 'ثبت تصویر چهره فرد با دوربین در گام اول اجباری است.'
                        : 'احراز هویت و تطبیق چهره فرد در گام اول تکمیل نشده است.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToWizardStep(1)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                    >
                      بازگشت به گام ۱
                    </button>
                  </div>
                )}
                <p className="text-[11px] text-amber-900">
                  این پرونده همراه با تصویر چهره احرازشده در کارتابل شما و بخش پرونده‌های کد ملی فرد آسیب‌دیده ثبت می‌شود.
                </p>
              </div>
            )}

            {/* Residence Address & Postal Code (Sakha Inquiry OR Manual Entry) */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  <label className="text-xs font-extrabold text-slate-900">
                    نشانی و کد پستی محل سکونت شما
                  </label>
                </div>
                <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddressSourceMode('sakha');
                    const chosen =
                      USER_SAKHA_ADDRESSES.find((a) => a.id === selectedSakhaId) || USER_SAKHA_ADDRESSES[0];
                    setSelectedSakhaId(chosen.id);
                    setCitizenAddress(chosen.fullAddress);
                    setCitizenPostal(toPersianDigits(chosen.postalCode));
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition ${
                    addressSourceMode === 'sakha'
                      ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>استعلام از سامانه سخا</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddressSourceMode('manual');
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition ${
                    addressSourceMode === 'manual'
                      ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>ورود دستی نشانی فعلی</span>
                </button>
              </div>

              {addressSourceMode === 'sakha' ? (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-slate-700">
                    کدهای پستی ثبت‌شده شما در سامانه سخا (انتخاب کنید):
                  </div>
                  {USER_SAKHA_ADDRESSES.map((addr) => {
                    const active = selectedSakhaId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setSelectedSakhaId(addr.id);
                          setCitizenAddress(addr.fullAddress);
                          setCitizenPostal(toPersianDigits(addr.postalCode));
                        }}
                        className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-right transition ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-200'
                            : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-white'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold text-slate-900">
                              {addr.title}
                            </span>
                            <span className="tabular-nums rounded-md border border-blue-200 bg-white px-2 py-0.5 text-[10px] font-bold text-blue-800">
                              کد پستی: {toPersianDigits(addr.postalCode)}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-slate-700">
                            {addr.fullAddress}
                          </p>
                          <div className="text-[10px] font-medium text-emerald-700">
                            {addr.verifiedSource}
                          </div>
                        </div>
                        <div
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">
                      کد پستی ۱۰ رقمی محل سکونت فعلی
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={toPersianDigits(citizenPostal)}
                      onChange={(e) =>
                        setCitizenPostal(toEnglishDigits(e.target.value).replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="کد پستی ۱۰ رقمی"
                      className="tabular-nums mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                    />
                    {citizenPostal && !postalCheck.valid && (
                      <p className="mt-1 text-[11px] text-rose-600">{postalCheck.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700">
                      نشانی کامل محل سکونت فعلی (استان، شهر، خیابان، کوچه، پلاک و واحد)
                    </label>
                    <textarea
                      rows={2}
                      value={citizenAddress}
                      onChange={(e) => setCitizenAddress(e.target.value)}
                      placeholder="نشانی دقیق محل سکونت فعلی خود را وارد کنید..."
                      className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Selected Residence Summary */}
              {citizenAddress.trim() && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-950">
                  <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-emerald-900">
                    <span>نشانی ثبت‌شده در پرونده:</span>
                    <span className="tabular-nums text-[10px] font-bold text-emerald-700">
                      {addressSourceMode === 'sakha' ? 'تاییدشده از سامانه سخا' : 'ورود دستی نشانی فعلی'} · کد پستی:{' '}
                      {toPersianDigits(citizenPostal || '---')}
                    </span>
                  </div>
                  <div className="mt-1 leading-relaxed text-slate-800">{citizenAddress}</div>
                </div>
              )}
            </div>


            {/* Contextual Linked Certificates, Referrals & Legal Forms BEFORE Final Submit */}
            {certificateSpecs.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-start gap-2">
                    <FileText className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-700" />
                    <div>
                      <h3 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                        گواهی‌ها، معرفی‌نامه‌ها و فرم‌های مرتبط با پرونده شما
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        بر اساس موضوعات و پاسخ‌های شما، فرم‌ها و گواهی‌های زیر آماده و به پرونده ضمیمه می‌شوند؛ اطلاعات تکمیلی آن‌ها را پیش از ارسال نهایی بررسی یا کامل کنید:
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-800">
                    {toPersianDigits(certificateSpecs.length)} فرم مرتبط
                  </span>
                </div>

                <div className="space-y-3">
                  {certificateSpecs.map((spec) => {
                    const isCertRequested = certRequestedMap[spec.id] !== false;
                    const toneCls =
                      spec.badgeTone === 'rose'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : spec.badgeTone === 'amber'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : spec.badgeTone === 'emerald'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200';
                    const attachedFile = spec.linkedDocId
                      ? uploadedDocs[spec.linkedDocId]
                      : undefined;

                    if (spec.lockedUntilJudicial) {
                      return (
                        <div
                          key={spec.id}
                          className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50/80 p-3.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                                <Lock className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="text-xs font-extrabold text-amber-950">
                                  {spec.title}
                                </div>
                                <p className="mt-0.5 text-[11px] leading-relaxed text-amber-900">
                                  {spec.lockedMessage || spec.reason}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-lg border border-amber-300 bg-white px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              {spec.badgeText}
                            </span>
                          </div>
                          {spec.prefilledHighlights.length > 0 && (
                            <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-white/90 p-2.5 text-[11px] text-slate-700 sm:grid-cols-2">
                              {spec.prefilledHighlights.map((hl, i) => (
                                <div key={i}>
                                  <span className="text-slate-500">{hl.label}: </span>
                                  <strong className="font-bold text-slate-900">{hl.value}</strong>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={spec.id}
                        className={`space-y-2.5 rounded-2xl border p-3.5 transition ${
                          isCertRequested
                            ? 'border-blue-200 bg-slate-50/70'
                            : 'border-slate-200 bg-slate-100/50 opacity-75'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={isCertRequested}
                              onChange={(e) =>
                                setCertRequestedMap((prev) => ({
                                  ...prev,
                                  [spec.id]: e.target.checked,
                                }))
                              }
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                            />
                            <div>
                              <div className="text-xs font-extrabold text-slate-900">
                                {spec.title}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-600">{spec.reason}</p>
                              <p className="mt-0.5 text-[10px] font-bold text-emerald-700">
                                {isCertRequested
                                  ? spec.checkboxLabel ||
                                    'درخواست صدور ثبت می‌شود · پس از تایید کلانتری، دکمه دریافت گواهی زیر پرونده شما فعال می‌گردد.'
                                  : 'درخواست این گواهی غیرفعال شده است (برای درخواست تیک بزنید).'}
                              </p>
                            </div>
                          </label>
                          <span
                            className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${toneCls}`}
                          >
                            {spec.badgeText}
                          </span>
                        </div>
                        {isCertRequested && (
                          <div className="space-y-2.5">

                        {spec.prefilledHighlights.length > 0 && (
                          <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-white p-2.5 text-[11px] text-slate-700 sm:grid-cols-2">
                            {spec.prefilledHighlights.map((hl, i) => (
                              <div key={i}>
                                <span className="text-slate-500">{hl.label}: </span>
                                <strong className="font-bold text-slate-900">{hl.value}</strong>
                              </div>
                            ))}
                          </div>
                        )}

                        {spec.questions.map((q) => {
                          if (q.visibleWhen) {
                            const parentDefault =
                              spec.questions.find((pq) => pq.key === q.visibleWhen?.key)
                                ?.defaultValue || '';
                            const parentVal = String(
                              certFormValues[q.visibleWhen.key] ?? parentDefault
                            );
                            if (!q.visibleWhen.equalsAny.includes(parentVal)) return null;
                          }

                          const currentVal = String(
                            certFormValues[q.key] ?? q.defaultValue ?? ''
                          );

                          return (
                            <div key={q.key} className="space-y-1">
                              <label className="text-[11px] font-bold text-slate-800">
                                {q.label}
                              </label>
                              {q.type === 'select' ? (
                                <select
                                  value={currentVal}
                                  onChange={(e) =>
                                    setCertFormValues((prev) => ({
                                      ...prev,
                                      [q.key]: e.target.value,
                                    }))
                                  }
                                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                >
                                  {q.options?.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : q.type === 'textarea' ? (
                                <textarea
                                  rows={2}
                                  value={currentVal}
                                  onChange={(e) =>
                                    setCertFormValues((prev) => ({
                                      ...prev,
                                      [q.key]: e.target.value,
                                    }))
                                  }
                                  placeholder={q.placeholder || ''}
                                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={toPersianDigits(currentVal)}
                                  onChange={(e) =>
                                    setCertFormValues((prev) => ({
                                      ...prev,
                                      [q.key]: e.target.value,
                                    }))
                                  }
                                  placeholder={q.placeholder || ''}
                                  className="tabular-nums h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                              )}
                            </div>
                          );
                        })}

                        {spec.linkedDocId && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 text-[11px]">
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800">
                                {spec.linkedDocLabel || 'فایل پیوست مرتبط'}
                              </span>
                              {attachedFile ? (
                                <span className="mr-1.5 font-bold text-emerald-700">
                                  ({attachedFile} ضمیمه شد)
                                </span>
                              ) : (
                                <span className="mr-1.5 text-slate-500">
                                  {spec.linkedDocRequired ? '(الزامی)' : '(در صورت موجود بودن پیوست کنید)'}
                                </span>
                              )}
                            </div>
                            <label className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100">
                              <Paperclip className="h-3.5 w-3.5" />
                              <span>{attachedFile ? 'تغییر فایل' : 'پیوست مدرک'}</span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) =>
                                  handleFileAttach(spec.linkedDocId!, e.target.files)
                                }
                              />
                            </label>
                          </div>
                        )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Smart Uninsured Alert + Faraja Letterhead & Preliminary Approval Preview */}
            {vehicleSmartInfo && (
              <div
                className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs ${
                  vehicleSmartInfo.insurance.hasInsurance
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
                }`}
              >
                {vehicleSmartInfo.insurance.hasInsurance ? (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                )}
                <div className="space-y-1">
                  <div className="font-extrabold">
                    {vehicleSmartInfo.insurance.hasInsurance
                      ? `بیمه‌نامه وسیله نقلیه از بیمه مرکزی دریافت شد (${vehicleSmartInfo.insurance.companyName})`
                      : 'هشدار مهم: خودرو/موتور شما فاقد بیمه‌نامه معتبر / منقضی‌شده است'}
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {vehicleSmartInfo.insurance.alertMessage}
                  </p>
                  {!vehicleSmartInfo.insurance.hasInsurance && (
                    <div className="tabular-nums text-[11px] font-bold text-rose-900">
                      تاریخ انقضای بیمه‌نامه قبلی:{' '}
                      {activePrevInsuranceExpiry
                        ? toPersianDigits(activePrevInsuranceExpiry)
                        : 'هنوز در گام ۳ وارد نشده است'}
                    </div>
                  )}
                </div>
              </div>
            )}

            {isSimple ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                <button
                  type="button"
                  onClick={() => setShowSimpleReferralInfo((v) => !v)}
                  className="flex min-h-[50px] w-full items-center justify-between gap-2 px-4 py-3 text-right text-xs font-extrabold text-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-600" />
                    <span>مشخصات ارجاع و سربرگ فراجا</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      showSimpleReferralInfo ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>
                {showSimpleReferralInfo && (
                  <div className="space-y-2 border-t border-slate-100 bg-slate-50/70 p-3.5 text-xs">
                    <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-white p-3 text-[11px] sm:grid-cols-2">
                      <div>
                        <span className="text-slate-500">از: </span>
                        <strong className="text-slate-900">
                          {isRouteService ? `${selectedZone.station} (مبدأ)` : selectedZone.station}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">به: </span>
                        <strong className="text-blue-900">
                          {isRouteService && destZone.id !== selectedZone.id
                            ? `${destZone.station} (مقصد) و ایست‌های بازرسی مسیر`
                            : getOfficialReferralDestination(
                                activeCase,
                                buildCertificateRecords(
                                  certificateSpecs,
                                  certFormValues,
                                  uploadedDocs,
                                  certRequestedMap
                                )
                              )}
                        </strong>
                      </div>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      پس از ثبت این مرحله، پرونده وارد مرحله تایید اولیه کلانتری می‌شود و نامه رسمی با سربرگ فراجا آماده می‌گردد.
                    </p>
                  </div>
                )}
              </div>
            ) : (
            <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950">
              <div className="flex items-center gap-2 font-extrabold">
                <FileText className="h-4 w-4 text-blue-700" />
                <span>سربرگ رسمی فراجا و روند تایید اولیه کلانتری</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-white p-3 text-[11px] sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">از: </span>
                  <strong className="text-slate-900">
                    {isRouteService ? `${selectedZone.station} (مبدأ)` : selectedZone.station}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">به: </span>
                  <strong className="text-blue-900">
                    {isRouteService && destZone.id !== selectedZone.id
                      ? `${destZone.station} (مقصد) و ایست‌های بازرسی مسیر`
                      : getOfficialReferralDestination(
                          activeCase,
                          buildCertificateRecords(
                            certificateSpecs,
                            certFormValues,
                            uploadedDocs,
                            certRequestedMap
                          )
                        )}
                  </strong>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-blue-900">
                پس از ثبت این مرحله، پرونده وارد مرحله <strong>تایید اولیه</strong> می‌شود و پس از تایید کلانتری، ثبت نهایی و نامه رسمی با سربرگ فراجا و اطلاعات کامل شما صادر خواهد شد.
              </p>
            </div>
            )}

            {/* Notification & Pledge */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-800">
                خبرهای پیگیری پرونده را چطور دریافت کنید؟
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'app', label: 'اعلان اپلیکیشن پلیس من' },
                  { id: 'sms', label: 'پیامک (SMS)' },
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setNotifyChannel(ch.id as 'app' | 'sms')}
                    className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                      notifyChannel === ch.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800">
                <input
                  type="checkbox"
                  checked={pledged}
                  onChange={(e) => setPledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  <strong className="font-bold">تعهد صحت اطلاعات:</strong>{' '}
                  {isPureService
                    ? 'تایید می‌کنم همه اطلاعات و مدارک ارائه‌شده در این درخواست واقعی و معتبر است و از مسئولیت قانونی ثبت اطلاعات خلاف واقع آگاه هستم.'
                    : 'تایید می‌کنم همه اطلاعات واردشده واقعی و درست است و از عواقب قانونی گزارش خلاف واقع آگاه هستم.'}
                </span>
              </label>

              {(
                !pledged ||
                !citizenAddress.trim() ||
                (citizenPostal && !postalCheck.valid) ||
                !prevInsuranceExpiryValid ||
                (!forOther && !selfFacePhoto.dataUrl && !selfFacePhoto.videoDataUrl) ||
                (!isRouteService && showTimeRange && !validatePersianDateInput(timeEnd).valid) ||
                (forOther &&
                  (!otherPerson.fullName.trim() ||
                    !otherNidCheck.valid ||
                    (!otherPerson.facePhotoDataUrl && !otherPerson.faceVideoDataUrl) ||
                    (selectedRole.needsRepDoc && !repDocName) ||
                    !otherVerified))
              ) && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {!forOther && !selfFacePhoto.dataUrl && !selfFacePhoto.videoDataUrl
                      ? 'ضبط فیلم کوتاه احراز هویت با دوربین در گام اول برای ثبت پرونده اجباری است.'
                      : forOther && selectedRole.needsRepDoc && !repDocName
                      ? 'بارگذاری تصویر وکالت‌نامه یا معرفی‌نامه قانونی در گام اول اجباری است.'
                      : forOther && !otherPerson.facePhotoDataUrl && !otherPerson.faceVideoDataUrl
                      ? 'ضبط فیلم کوتاه احراز هویت فرد با دوربین در گام اول اجباری است.'
                      : forOther && !otherVerified
                      ? 'لطفاً در گام اول مشخصات و فیلم احراز هویت فرد را تایید کنید.'
                      : !isRouteService && showTimeRange && !validatePersianDateInput(timeEnd).valid
                      ? 'لطفاً در گام دوم تاریخ دقیق شمسی اطلاع از موضوع را وارد کنید.'
                      : !prevInsuranceExpiryValid
                      ? 'در گام سوم، با توجه به منقضی بودن بیمه خودرو/موتور، تاریخ دقیق انقضای بیمه‌نامه قبلی را وارد کنید.'
                      : !citizenAddress.trim()
                      ? 'لطفاً نشانی محل سکونت خود را از سامانه سخا انتخاب یا به‌صورت دستی وارد کنید.'
                      : citizenPostal && !postalCheck.valid
                      ? 'لطفاً کد پستی ۱۰ رقمی معتبر وارد کنید.'
                      : 'برای ثبت اولیه، تیک تعهد صحت اطلاعات را بزنید.'}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Fixed Bottom Navigation Footer */}
      <footer
        className={`sticky bottom-0 z-20 border-t px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${
          isSimple
            ? 'border-slate-200/80 bg-white/95 backdrop-blur-md sm:px-6'
            : 'border-slate-200 bg-white sm:px-8'
        }`}
      >
        <div
          className={`mx-auto flex items-center gap-2 sm:gap-2.5 ${
            isSimple ? 'max-w-2xl' : 'max-w-3xl'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (step > 1) {
                goToWizardStep((step - 1) as 1 | 2 | 3 | 4 | 5);
              } else {
                onExit();
              }
            }}
            className="flex h-12 shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] sm:px-4"
          >
            <ChevronRight className="h-4 w-4" />
            <span>{step > 1 ? 'قبلی' : 'بازگشت'}</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => goToWizardStep((step + 1) as 1 | 2 | 3 | 4 | 5)}
              className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] text-sm font-bold text-white shadow-xs transition hover:bg-[#174CD0] active:scale-[0.98]"
            >
              <span>مرحله بعد</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98] sm:text-sm"
            >
              <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
              <span className="hidden sm:inline">تایید اولیه و ارسال پرونده به کلانتری</span>
              <span className="sm:hidden">تایید و ارسال پرونده</span>
            </button>
          )}
        </div>
      </footer>

      <FaceCameraCaptureModal
        open={showFaceCameraModal}
        onClose={() => setShowFaceCameraModal(false)}
        onCapture={handleFaceCaptured}
      />
    </div>
  );
};
