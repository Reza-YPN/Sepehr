import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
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
} from 'lucide-react';
import {
  DYNAMIC_BLOCKS,
  ROLE_OPTIONS,
  SEPEHR_CASES,
  getCaseByCode,
} from '../data/sepehrCatalog';
import {
  BlockId,
  CaseFieldDef,
  FilledDetailSection,
  SepehrCaseDef,
  SepehrTrackedCase,
} from '../types/sepehr';
import { LicensePlateInput } from './LicensePlateInput';
import { CasePrintSheet } from './CasePrintSheet';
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
  validatePostalCode,
  validateSayadi,
  validateShaba,
} from '../utils/validators';

interface SepehrWizardProps {
  initialCase: SepehrCaseDef;
  initialForOther?: boolean;
  resumeDraft?: boolean;
  onExit: () => void;
  onGoToCases: () => void;
  onCaseSubmitted: (trackedCase: SepehrTrackedCase) => void;
}

const SCHEMATIC_ZONES = [
  { id: 'z1', label: 'محدوده مرکز (ولیعصر - انقلاب)', station: 'کلانتری ۱۰۷ فلسطین', x: 52, y: 48 },
  { id: 'z2', label: 'محدوده شمال (تجریش - ونک)', station: 'کلانتری ۱۰۳ گاندی', x: 48, y: 20 },
  { id: 'z3', label: 'محدوده شرق (تهرانپارس - رسالت)', station: 'کلانتری ۱۲۶ تهرانپارس', x: 78, y: 42 },
  { id: 'z4', label: 'محدوده غرب (صادقیه - ستارخان)', station: 'کلانتری ۱۱۸ ستارخان', x: 22, y: 44 },
  { id: 'z5', label: 'محدوده جنوب (راه آهن - نازی‌آباد)', station: 'کلانتری ۱۱۳ بازار', x: 50, y: 78 },
];

const QUICK_CROSS_CODES = ['CR-19', 'CR-04', 'CR-28', 'CR-21', 'CR-13', 'CR-05'];

export const SepehrWizard: React.FC<SepehrWizardProps> = ({
  initialCase,
  initialForOther = false,
  resumeDraft = false,
  onExit,
  onGoToCases,
  onCaseSubmitted,
}) => {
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
  const [forOther, setForOther] = useState<boolean>(
    initialDraft ? initialDraft.forOther : initialForOther
  );
  const [otherPerson, setOtherPerson] = useState(
    initialDraft?.otherPerson || {
      fullName: '',
      nationalId: '',
      birthDate: '',
      contactPhone: '',
    }
  );
  const [otherVerified, setOtherVerified] = useState(initialDraft?.otherVerified || false);
  const [otherVerifyError, setOtherVerifyError] = useState('');

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(initialDraft?.step || 1);
  const [isUrgentOngoing, setIsUrgentOngoing] = useState<boolean>(
    initialDraft?.isUrgentOngoing || false
  );

  // Step 2: Where, When, How
  const [selectedZone, setSelectedZone] = useState(
    () =>
      SCHEMATIC_ZONES.find((z) => z.id === initialDraft?.selectedZoneId) || SCHEMATIC_ZONES[0]
  );
  const [addressDetail, setAddressDetail] = useState(initialDraft?.addressDetail || '');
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

  // Step 5: Confirmation, Role, Pre-filled Auth info
  const [citizenAddress, setCitizenAddress] = useState(
    initialDraft?.citizenAddress || 'تهران، خیابان مطهری، پلاک ۴۲، واحد ۶'
  );
  const [citizenPostal, setCitizenPostal] = useState(
    initialDraft?.citizenPostal || '۱۵۸۷۶۳۴۲۱۱'
  );
  const [roleId, setRoleId] = useState(
    initialDraft?.roleId || (initialForOther ? 'reporter' : 'victim')
  );
  const [repDocName, setRepDocName] = useState(initialDraft?.repDocName || '');
  const [notifyChannel, setNotifyChannel] = useState<'app' | 'sms'>(
    initialDraft?.notifyChannel || 'app'
  );
  const [pledged, setPledged] = useState(initialDraft?.pledged || false);
  const [submittedRecord, setSubmittedRecord] = useState<SepehrTrackedCase | null>(null);
  const [receiptQrUrl, setReceiptQrUrl] = useState<string>('');
  const [showPrintModal, setShowPrintModal] = useState(false);

  const allCasesSelected = useMemo(
    () => [activeCase, ...relatedCases],
    [activeCase, relatedCases]
  );

  const hasAnyCrime = useMemo(
    () => allCasesSelected.some((c) => c.kind === 'crime'),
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

  // Build contextual certificate & referral forms for Step 5 before submission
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
    ]
  );

  const selectedRole = useMemo(
    () => ROLE_OPTIONS.find((r) => r.id === roleId) || ROLE_OPTIONS[0],
    [roleId]
  );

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
      otherPerson,
      otherVerified,
      step,
      isUrgentOngoing,
      selectedZoneId: selectedZone.id,
      addressDetail,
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
    otherPerson,
    otherVerified,
    step,
    isUrgentOngoing,
    selectedZone,
    addressDetail,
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
    setOtherPerson({ fullName: '', nationalId: '', birthDate: '', contactPhone: '' });
    setOtherVerified(false);
    setStep(1);
    setIsUrgentOngoing(false);
    setSelectedZone(SCHEMATIC_ZONES[0]);
    setAddressDetail('');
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

  const handleVerifyOtherPerson = () => {
    const nidCheck = validateIranNationalId(otherPerson.nationalId);
    if (!otherPerson.fullName.trim()) {
      setOtherVerifyError('نام و نام خانوادگی فرد را وارد کنید.');
      return;
    }
    if (!nidCheck.valid) {
      setOtherVerifyError(nidCheck.message || 'کد ملی معتبر ۱۰ رقمی وارد کنید.');
      return;
    }
    if (otherPerson.birthDate.trim().length < 6) {
      setOtherVerifyError('تاریخ تولد را وارد کنید (مثلاً ۱۳۷۲/۰۴/۱۵).');
      return;
    }
    if (otherPerson.contactPhone.trim()) {
      const mob = validateIranMobile(otherPerson.contactPhone);
      if (!mob.valid) {
        setOtherVerifyError(mob.message || 'شماره تماس جایگزین معتبر نیست.');
        return;
      }
    }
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

    // Location & Time section
    const locItems: { label: string; value: string }[] = [
      { label: 'محدوده و کلانتری', value: `${selectedZone.label} (${selectedZone.station})` },
      {
        label: 'نوع محل وقوع',
        value:
          locationType === 'سایر' && locationTypeOther.trim()
            ? `سایر (${locationTypeOther.trim()})`
            : locationType,
      },
    ];
    if (isUrgentOngoing) {
      locItems.push({ label: 'وضعیت فوریت', value: 'در حال وقوع / اعلام وضعیت فوری' });
    }
    if (addressDetail.trim()) locItems.push({ label: 'نشانی دقیق', value: addressDetail.trim() });
    if (hasAnyCrime && (timeStart || timeEnd)) {
      locItems.push({
        label: 'بازه زمانی وقوع',
        value: `از ${timeStart || 'نامشخص'} تا ${timeEnd || 'نامشخص'}`,
      });
    }
    if (methodChoice) {
      locItems.push({
        label: 'شیوه وقوع',
        value: methodOther ? `${methodChoice} (${methodOther})` : methodChoice,
      });
    }
    sections.push({ section: 'زمان و مکان وقوع', items: locItems });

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
    if (storyText.trim()) extraItems.push({ label: 'شرح ماوقع', value: storyText.trim() });
    if (voiceRecorded) extraItems.push({ label: 'فایل صوتی', value: 'ضمیمه شده است' });
    if (hasAnyCrime) {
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
      if (witnessInfo.trim()) extraItems.push({ label: 'شاهد', value: witnessInfo.trim() });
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
    if (!forOther) {
      extraItems.push({
        label: 'سمت ثبت‌کننده',
        value: repDocName ? `${selectedRole.label} (مدرک: ${repDocName})` : selectedRole.label,
      });
    }
    if (citizenAddress.trim()) {
      extraItems.push({
        label: 'نشانی محل سکونت',
        value: `${citizenAddress.trim()} (کد پستی: ${toPersianDigits(citizenPostal)})`,
      });
    }
    extraItems.push({
      label: 'روش اطلاع‌رسانی',
      value: notifyChannel === 'app' ? 'اعلان اپلیکیشن پلیس من' : 'پیامک (SMS)',
    });

    if (extraItems.length > 0) {
      sections.push({ section: 'شرح ماجرا، افراد و مدارک', items: extraItems });
    }

    // Linked certificates & referrals summary section
    const certRecords = buildCertificateRecords(certificateSpecs, certFormValues, uploadedDocs);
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

    return sections;
  };

  const handleSubmit = () => {
    const randomSeq = Math.floor(100000 + Math.random() * 899999);
    const codeStr = `SPR-۱۴۰۵-${toPersianDigits(randomSeq)}`;
    const certRecords = buildCertificateRecords(certificateSpecs, certFormValues, uploadedDocs);

    const beneficiaryInfo = forOther
      ? {
          isSelf: false,
          fullName: otherPerson.fullName.trim() || 'فرد آسیب‌دیده',
          nationalId: toEnglishDigits(otherPerson.nationalId),
          birthDate: otherPerson.birthDate.trim(),
          contactPhone: otherPerson.contactPhone.trim() || undefined,
          verified: otherVerified,
        }
      : {
          isSelf: true,
          fullName: 'محمدرضا یزدان پناه نامقی',
          nationalId: '0081234567',
          birthDate: '۱۳۷۴/۰۵/۱۲',
          contactPhone: '۰۹۹۳۴۸۳۰۳۱۷',
          verified: true,
        };

    const newRecord: SepehrTrackedCase = {
      id: `app-${Date.now()}`,
      trackingCode: codeStr,
      caseTypeCode: activeCase.code,
      relatedCaseCodes: relatedCases.map((c) => c.code),
      relatedCaseTitles: relatedCases.map((c) => c.shortTitle),
      title: activeCase.shortTitle,
      station: selectedZone.station,
      status: 'active',
      stageLabel:
        certRecords.length > 0
          ? `ثبت در سپهر (${toPersianDigits(certRecords.length)} گواهی/معرفی‌نامه مرتبط) · ارجاع به کلانتری`
          : 'ثبت اولیه در سپهر · ارجاع‌شده به کلانتری',
      createdAt: '۱۴۰۵/۰۸/۲۵',
      source: 'app',
      note: storyText.trim() || activeCase.plainSummary,
      beneficiary: beneficiaryInfo,
      submitter: {
        fullName: 'محمدرضا یزدان پناه نامقی',
        mobile: '۰۹۹۳۴۸۳۰۳۱۷',
      },
      filledDetails: buildFilledDetailsSnapshot(),
      certificates: certRecords,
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
      </div>
    );
  };

  // Submission Receipt View with QR Code + Download / Print + Cases Shortcut
  if (submittedRecord) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F5F7FA] p-5">
        <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <FileCheck2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900">
            اطلاعات شما در سپهر ثبت شد
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            پرونده «{submittedRecord.title}»
            {submittedRecord.relatedCaseTitles && submittedRecord.relatedCaseTitles.length > 0
              ? ` به همراه ${submittedRecord.relatedCaseTitles.join(' و ')}`
              : ''}{' '}
            به <strong className="font-bold text-slate-900">{selectedZone.station}</strong> ارجاع
            شد.
          </p>

          {submittedRecord.beneficiary && !submittedRecord.beneficiary.isSelf && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              این پرونده برای{' '}
              <strong>
                {submittedRecord.beneficiary.fullName} (کد ملی:{' '}
                <span className="tabular-nums">
                  {toPersianDigits(submittedRecord.beneficiary.nationalId)}
                </span>
                )
              </strong>{' '}
              ثبت شد و در بخش پرونده‌های ایشان نیز ذخیره گردید.
            </div>
          )}

          {/* Tracking Code + Scannable QR Code */}
          <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/80 p-4 sm:flex-row sm:text-right">
            <div>
              <div className="text-[11px] font-medium text-blue-700">کد رهگیری پرونده:</div>
              <div className="tabular-nums mt-1 text-xl font-extrabold tracking-wider text-blue-900">
                {submittedRecord.trackingCode}
              </div>
              <p className="mt-1 text-[11px] text-blue-800">
                با چاپ یا دانلود این برگه و اسکن QR کد در کلانتری، پرونده سریعاً بازخوانی می‌شود.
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
                گواهی‌ها و معرفی‌نامه‌های ضمیمه‌شده به این پرونده:
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {submittedRecord.certificates.map((cert) => (
                  <span
                    key={cert.id}
                    className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800"
                  >
                    {cert.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-blue-600 bg-blue-50 text-xs font-bold text-blue-800 transition hover:bg-blue-100"
            >
              <QrCode className="h-4 w-4" />
              <span>دانلود / پرینت با QR کد</span>
            </button>

            <button
              type="button"
              onClick={onGoToCases}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <FolderOpen className="h-4 w-4" />
              <span>مشاهده در پرونده‌های جاری</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-[#1D5BF0] text-xs font-bold text-white transition hover:bg-[#174CD0]"
          >
            بازگشت به صفحه سپهر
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

  const stepLabels = [
    '۱. موضوع و فرد',
    '۲. کجا و چگونه',
    '۳. مشخصات',
    '۴. شرح و مدارک',
    '۵. تایید نهایی',
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F7FA]">
      {/* Sticky Header + 5-Step Progress */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 pt-3 pb-3 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onExit}
              className="flex min-h-[38px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <ArrowRight className="h-4 w-4" />
              <span>بستن</span>
            </button>
            <div className="min-w-0 text-center">
              <div className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                {activeCase.shortTitle}
                {relatedCases.length > 0 && ` (+ ${toPersianDigits(relatedCases.length)} موضوع دیگر)`}
              </div>
              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500">
                <span>گام {toPersianDigits(step)} از ۵ · {activeCase.code}</span>
                {lastSavedTime && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Save className="h-3 w-3" />
                    <span>ذخیره خودکار ({lastSavedTime})</span>
                  </span>
                )}
              </div>
            </div>
            <span className="w-12" />
          </div>

          <div className="mt-2.5 grid grid-cols-5 gap-1.5">
            {stepLabels.map((lbl, idx) => {
              const sNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
              const active = sNum === step;
              const done = sNum < step;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setStep(sNum)}
                  className={`rounded-lg py-1.5 text-[10px] font-bold transition sm:text-xs ${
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

      {/* Main Wizard Body */}
      <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4 pb-24 sm:px-8">
        {draftRestored && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
            <span>پیش‌نویس ذخیره‌شده قبلی شما بازیابی شد؛ می‌توانید ادامه فرم را تکمیل کنید.</span>
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 font-bold text-emerald-800 underline hover:text-emerald-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>شروع دوباره از ابتدا</span>
            </button>
          </div>
        )}

        {/* ======================== STEP 1 ======================== */}
        {step === 1 && (
          <div className="space-y-4">
            {/* Primary Case Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-extrabold text-slate-900">
                گام ۱: تایید موضوع گزارش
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

            {/* REPORT ON BEHALF OF ANOTHER PERSON — only shown when user explicitly chose "ثبت به جای فرد دیگر" */}
            {initialForOther && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-950">
                  <UserCheck className="h-4 w-4 text-amber-700" />
                  <span>مشخصات و احراز هویت فرد آسیب‌دیده (صاحب پرونده)</span>
                </div>
                <p className="text-[11px] leading-relaxed text-amber-900">
                  نام، کد ملی و تاریخ تولد فرد را وارد کنید تا هویت او تایید شود و این گزارش در بخش پرونده‌های خود ایشان هم ثبت گردد.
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
                    className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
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
                      className="tabular-nums h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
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
                    className="tabular-nums h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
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
                    className="tabular-nums h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
                  />
                </div>

                {otherVerifyError && (
                  <p className="text-xs font-semibold text-rose-600">{otherVerifyError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyOtherPerson}
                    className="min-h-[40px] rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
                  >
                    تایید هویت با ثبت احوال
                  </button>

                  {otherVerified && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>هویت فرد تایید شد · در پرونده‌های ایشان هم ثبت می‌شود</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* ADDITIONAL SIMULTANEOUS INCIDENTS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex items-start gap-2">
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

            {/* Ongoing 110 urgency check */}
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
                      برای اتفاقاتی که هم‌اکنون در جریان است (مثل سرقت در حال انجام، درگیری یا خطر
                      جانی)، اعزام فوری گشت از طریق سامانه ۱۱۰ هوشمند انجام می‌شود.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================== STEP 2 ======================== */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">
                  گام ۲: کجا و چگونه اتفاق افتاد؟
                </h2>
                <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                روی محدوده نقشه بزنید تا کلانتری مربوطه به طور خودکار انتخاب شود:
              </p>

              <div className="relative mt-3 h-48 w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#EAF0FA]">
                <svg className="h-full w-full opacity-40" aria-hidden="true">
                  <path
                    d="M0 55 H800 M0 110 H800 M120 0 V240 M280 0 V240 M460 0 V240"
                    stroke="#94A3B8"
                    strokeWidth="2"
                  />
                  <path d="M40 170 L560 20" stroke="#CBD5E1" strokeWidth="6" />
                </svg>

                {SCHEMATIC_ZONES.map((zone) => {
                  const active = zone.id === selectedZone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedZone(zone)}
                      style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition ${
                        active
                          ? 'z-10 scale-110 bg-blue-600 text-white shadow-lg ring-4 ring-blue-300/60'
                          : 'bg-white text-slate-700 shadow hover:bg-blue-50'
                      }`}
                      title={zone.label}
                    >
                      <MapPin className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-xs">
                <span className="text-blue-900">
                  محدوده: <strong>{selectedZone.label}</strong>
                </span>
                <span className="font-bold text-blue-700">{selectedZone.station}</span>
              </div>

              <div className="mt-3 space-y-1.5">
                <label className="text-xs font-bold text-slate-800">
                  نشانی دقیق محل (خیابان، کوچه، پلاک یا نشانه نزدیک)
                </label>
                <input
                  type="text"
                  value={addressDetail}
                  onChange={(e) => setAddressDetail(e.target.value)}
                  placeholder="مثلاً نبش کوچه نسترن، روبروی بانک ملی"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">نوع محل وقوع چیست؟</label>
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
                  placeholder="نوع محل را کوتاه بنویسید..."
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

            {hasAnyCrime && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    زمان تقریبی اتفاق (از آخرین باری که مطمئن بودید تا زمان متوجه شدن)
                  </label>
                  <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[11px] text-slate-500">از ساعت / تاریخ</span>
                    <input
                      type="text"
                      value={timeStart}
                      onChange={(e) => setTimeStart(e.target.value)}
                      placeholder="مثلاً دیروز ساعت ۲۱:۰۰"
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">تا ساعت / تاریخ</span>
                    <input
                      type="text"
                      value={timeEnd}
                      onChange={(e) => setTimeEnd(e.target.value)}
                      placeholder="مثلاً امروز ساعت ۰۷:۳۰"
                      className="mt-1 h-10 w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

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
                  گام ۴: شرح ماجرا و مدارک
                </h2>
                <span className="text-[10px] font-semibold text-rose-600">اجباری</span>
              </div>
              <textarea
                rows={4}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="به زبان ساده و به ترتیب توضیح دهید چه اتفاقی افتاد..."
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

            {hasAnyCrime && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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
                      onClick={() => setSuspectStatus(opt.id as 'known' | 'suspected' | 'unknown')}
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
                      onChange={(e) => setKnownSuspect({ ...knownSuspect, name: e.target.value })}
                      placeholder="نام و نام خانوادگی فرد"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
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

                <div className="space-y-2 border-t border-slate-100 pt-3">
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

                <div>
                  <label className="text-xs font-bold text-slate-800">
                    شاهد (اگر کسی ماجرا را دیده، نام و تلفن را بنویسید — اختیاری)
                  </label>
                  <input
                    type="text"
                    value={witnessInfo}
                    onChange={(e) => setWitnessInfo(e.target.value)}
                    placeholder="مثلاً آقای رضایی ۰۹۱۲..."
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />
                </div>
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
            <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                <span>
                  {forOther
                    ? 'مشخصات ثبت‌کننده (شما) خودکار از سامانه دریافت شد'
                    : 'مشخصات هویتی شما خودکار از سامانه دریافت شد'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/80 p-3 text-xs text-slate-800">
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

            {/* Beneficiary Summary if reporting on behalf of another person */}
            {forOther && (
              <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-extrabold">
                  <UserCheck className="h-4 w-4 text-amber-700" />
                  <span>صاحب اصلی پرونده (گزارش به جای فرد دیگر)</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-white/80 p-3 sm:grid-cols-3">
                  <div>
                    نام: <strong>{otherPerson.fullName || 'تکمیل‌نشده'}</strong>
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
                </div>
                <p className="text-[11px] text-amber-900">
                  این پرونده هم در کارتابل شما و هم در بخش پرونده‌های کد ملی فرد آسیب‌دیده ثبت می‌شود.
                </p>
              </div>
            )}

            {/* Address & Postal Code Confirmation */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <label className="text-xs font-bold text-slate-800">
                نشانی و کد پستی محل سکونت (پیش‌پر شده؛ در صورت تغییر اصلاح کنید)
              </label>
              <input
                type="text"
                value={citizenAddress}
                onChange={(e) => setCitizenAddress(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 text-xs"
              />
              <div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={toPersianDigits(citizenPostal)}
                  onChange={(e) => setCitizenPostal(e.target.value)}
                  placeholder="کد پستی ۱۰ رقمی"
                  className="tabular-nums h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
                {citizenPostal && !postalCheck.valid && (
                  <p className="mt-1 text-[11px] text-rose-600">{postalCheck.message}</p>
                )}
              </div>
            </div>

            {/* Role Selection */}
            {!forOther && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <label className="text-xs font-bold text-slate-800">
                  این گزارش را از طرف چه کسی ثبت می‌کنید؟
                </label>
                <select
                  value={roleId}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>

                {selectedRole.needsRepDoc && (
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                    <span className="font-semibold text-amber-900">
                      تصویر وکالت‌نامه، قیم‌نامه یا معرفی‌نامه
                    </span>
                    <label className="cursor-pointer rounded-lg bg-white px-3 py-1.5 font-bold text-amber-800 shadow-sm">
                      {repDocName || 'بارگذاری مدرک'}
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) =>
                          e.target.files?.[0] && setRepDocName(e.target.files[0].name)
                        }
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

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

                    return (
                      <div
                        key={spec.id}
                        className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-extrabold text-slate-900">{spec.title}</div>
                            <p className="mt-0.5 text-[11px] text-slate-600">{spec.reason}</p>
                          </div>
                          <span
                            className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${toneCls}`}
                          >
                            {spec.badgeText}
                          </span>
                        </div>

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
                    );
                  })}
                </div>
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
                  <strong className="font-bold">تعهد صحت اطلاعات:</strong> تایید می‌کنم همه اطلاعات
                  واردشده واقعی و درست است و از عواقب قانونی گزارش خلاف واقع آگاه هستم.
                </span>
              </label>

              {!pledged && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>برای ثبت نهایی، تیک تعهد صحت اطلاعات را بزنید.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Fixed Bottom Navigation Footer */}
      <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5)}
              className="flex h-12 items-center justify-center gap-1 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
              <span>قبلی</span>
            </button>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5)}
              className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1D5BF0] text-sm font-bold text-white shadow-sm transition hover:bg-[#174CD0]"
            >
              <span>مرحله بعد</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!pledged}
              onClick={handleSubmit}
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white shadow-sm transition ${
                pledged
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'cursor-not-allowed bg-slate-300 text-slate-500'
              }`}
            >
              <ShieldCheck className="h-4.5 w-4.5" />
              <span>تایید و ثبت پرونده در سپهر</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
