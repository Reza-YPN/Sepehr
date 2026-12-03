import { BlockId, CaseWitnessInfo } from '../types/sepehr';

export const WIZARD_DRAFT_STORAGE_KEY = 'sepehr_wizard_draft_v1';

export interface SepehrWizardDraft {
  activeCaseCode: string;
  activeCaseTitle: string;
  relatedCaseCodes: string[];
  forOther: boolean;
  selfFacePhotoDataUrl?: string;
  selfFacePhotoName?: string;
  selfFaceVideoDataUrl?: string;
  selfFaceVideoReadPrompt?: string;
  otherPerson: {
    fullName: string;
    nationalId: string;
    birthDate: string;
    contactPhone: string;
    facePhotoDataUrl?: string;
    facePhotoName?: string;
    faceVideoDataUrl?: string;
    faceVideoReadPrompt?: string;
  };
  otherVerified: boolean;
  step: 1 | 2 | 3 | 4 | 5;
  isUrgentOngoing: boolean;
  selectedZoneId: string;
  addressDetail: string;
  destZoneId?: string;
  destAddress?: string;
  routeDate?: string;
  locationType: string;
  locationTypeOther?: string;
  timeStart: string;
  timeEnd: string;
  methodChoice: string;
  methodOther: string;
  fieldValues: Record<string, any>;
  plateValues: Record<string, Record<string, string>>;
  enabledBlocks: BlockId[];
  storyText: string;
  voiceRecorded: boolean;
  suspectStatus: 'known' | 'suspected' | 'unknown';
  knownSuspect: {
    name: string;
    nationalId: string;
    mobile: string;
    relation: string;
  };
  unknownSuspectDesc: string;
  witnessInfo: string;
  witness1?: CaseWitnessInfo;
  witness2?: CaseWitnessInfo;
  cctvChoice: 'yes' | 'no' | 'unsure';
  cctvPlace: string;
  uploadedDocs: Record<string, string>;
  certFormValues?: Record<string, any>;
  citizenAddress: string;
  citizenPostal: string;
  roleId: string;
  repDocName: string;
  notifyChannel: 'app' | 'sms';
  pledged: boolean;
  updatedAt: string;
}

export function loadWizardDraft(): SepehrWizardDraft | null {
  try {
    const raw = localStorage.getItem(WIZARD_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.activeCaseCode) return null;
    return parsed as SepehrWizardDraft;
  } catch {
    return null;
  }
}

export function saveWizardDraft(draft: SepehrWizardDraft): void {
  try {
    localStorage.setItem(WIZARD_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore quota or storage access errors
  }
}

export function clearWizardDraft(): void {
  try {
    localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage removal errors
  }
}
