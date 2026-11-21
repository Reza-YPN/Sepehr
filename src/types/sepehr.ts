export type CategoryId =
  | 'theft'
  | 'assault'
  | 'fraud'
  | 'harassment'
  | 'property'
  | 'family'
  | 'services';

export type CaseKind = 'crime' | 'service';

export type RequirementLevel = 'required' | 'conditional' | 'optional';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'currency'
  | 'select'
  | 'multiselect'
  | 'plate_car'
  | 'plate_moto'
  | 'plate_any'
  | 'imei'
  | 'card'
  | 'shaba'
  | 'sayadi'
  | 'national_id'
  | 'mobile'
  | 'postal_code'
  | 'boolean'
  | 'date'
  | 'time';

export type BlockId =
  | 'phone'
  | 'bank_card'
  | 'lost_docs'
  | 'injury'
  | 'cyberspace'
  | 'movable_goods';

export interface FieldOptionRule {
  whenLocationAny?: string[];
  whenField?: {
    fieldId: string;
    equalsAny?: string[];
    includesAny?: string[];
  };
  hideOptions?: string[];
  onlyOptions?: string[];
}

export interface CaseFieldDef {
  id: string;
  label: string;
  placeholder?: string;
  helper?: string;
  type: FieldType;
  level: RequirementLevel;
  conditionLabel?: string;
  options?: string[];
  allowOtherText?: boolean;
  /** Optional contextual filtering of options based on locationType or sibling fields */
  optionRules?: FieldOptionRule[];
  /** Optional conditional visibility rule based on another field in the same case */
  visibleWhen?: {
    fieldId: string;
    equalsAny?: string[];
    includesAny?: string[];
    notEmpty?: boolean;
  };
  /** Show only when Step 2 locationType matches one of these */
  visibleWhenLocation?: string[];
  /** Hide when Step 2 locationType matches one of these */
  hiddenWhenLocation?: string[];
  /** Which step this belongs to: 2 = کجا و چگونه, 3 = مشخصات موضوع */
  step?: 2 | 3;
}

export interface CaseDocDef {
  id: string;
  title: string;
  helper?: string;
  level: RequirementLevel;
  conditionLabel?: string;
}

export type ServiceFlowMode =
  | 'complaint_incident'
  | 'service_route'
  | 'service_station'
  | 'service_incident';

export interface ServiceFormConfig {
  flowMode: ServiceFlowMode;
  allowCrossCutting?: boolean;
  showUrgencyCheck?: boolean;
  showLocationType?: boolean;
  showTimeRange?: boolean;
  showSuspectSection?: boolean;
  showWitnessCctv?: boolean;
  step2Title?: string;
  step2Subtitle?: string;
  addressLabel?: string;
  addressPlaceholder?: string;
  addressRequired?: boolean;
  originTitle?: string;
  originAddressLabel?: string;
  destTitle?: string;
  destAddressLabel?: string;
  routeDateLabel?: string;
  routeDatePlaceholder?: string;
  storyLabel?: string;
  storyPlaceholder?: string;
  storyOptional?: boolean;
}

export interface SepehrCaseDef {
  code: string; // e.g., CR-01, SV-01
  categoryId: CategoryId;
  kind: CaseKind;
  shortTitle: string; // Simple citizen-friendly sub-tab title
  citizenQuestionTitle: string; // Simple plain-language full title
  plainSummary: string; // 1-sentence everyday explanation
  handlingUnit: string; // کلانتری / پلیس آگاهی / پلیس فتا / پلیس ۱۰+ / ارجاع
  commonEntry: string;
  urgent110Note?: string;
  confidentialNote?: string;
  autoRahvarLookup?: boolean;
  hideLocationTimeForCrime?: boolean;
  /** Contextually valid location types for Step 2 */
  allowedLocationTypes?: string[];
  /** Smart default location type when starting this case */
  defaultLocationType?: string;
  /** Service-specific wizard behavior & tailored Step 1/2/4 configuration */
  serviceConfig?: ServiceFormConfig;
  /** Optional theft/incident method choices specific to this case */
  methodField?: CaseFieldDef;
  /** Case-specific fields rendered in Step 3 */
  fields: CaseFieldDef[];
  /** Optional dynamic blocks citizen can toggle on (e.g., stolen phone inside snatch theft) */
  optionalBlocks?: {
    blockId: BlockId;
    toggleLabel: string;
  }[];
  /** Required/conditional/optional documents */
  documents: CaseDocDef[];
  /** Category C/D/E transparency preview */
  systemInquiries: string[];
  officerTasks: string[];
  smartMatching: string[];
}

export interface SepehrCategoryDef {
  id: CategoryId;
  rank: number; // Ordered by frequency of police station visits
  title: string;
  shortSubtitle: string;
  frequencyNote: string;
  accentColor: string;
  bgTint: string;
  borderTint: string;
  subGroups?: {
    id: string;
    title: string;
    caseCodes: string[];
  }[];
}

export interface CarPlateValue {
  plateKind: 'national' | 'free_zone' | 'temporary';
  part1: string; // 2 digits
  letter: string; // e.g., ب
  part2: string; // 3 digits
  iranCode: string; // 2 digits
  freeZoneText?: string;
}

export interface MotoPlateValue {
  topDigits: string; // 3 digits
  bottomDigits: string; // 5 digits
}

export interface CaseBeneficiary {
  isSelf: boolean;
  fullName: string;
  nationalId: string;
  birthDate: string;
  contactPhone?: string;
  verified: boolean;
}

export interface FilledDetailSection {
  section: string;
  items: { label: string; value: string }[];
}

export interface CaseCertificateRecord {
  id: string;
  title: string;
  reason: string;
  statusLabel: string;
  summaryLines: { label: string; value: string }[];
  attachedFileName?: string;
  requested?: boolean;
  issued?: boolean;
  issuedAt?: string;
  certificateCode?: string;
  recipientAuthority?: string;
  survey?: CaseSurveyResponse;
}

export interface SmartVehicleInsuranceInfo {
  hasInsurance: boolean;
  companyName?: string;
  policyNumber?: string;
  expiryDate?: string;
  coverageType?: string;
  alertMessage: string;
}

export interface SmartVehicleLookupResult {
  plateText: string;
  vehicleCategory: 'car' | 'moto';
  brandModel: string;
  color: string;
  year: string;
  vin: string;
  engineNo: string;
  ownerName: string;
  ownerMatch: boolean;
  fromRegisteredList: boolean;
  insurance: SmartVehicleInsuranceInfo;
}

export type TimelineActionStatus =
  | 'preliminary'
  | 'approved'
  | 'accepted'
  | 'transferred'
  | 'judicial_referral'
  | 'certificate_issued'
  | 'returned_question'
  | 'citizen_replied'
  | 'withdrawn'
  | 'closed';

export interface CaseTimelineEvent {
  id: string;
  date: string;
  time: string;
  title: string;
  unit: string;
  actionStatus: TimelineActionStatus;
  description: string;
  questionFromStation?: string;
  citizenReply?: string;
}

export interface CaseSurveyResponse {
  rating: 1 | 2 | 3 | 4 | 5;
  emoji: string;
  ratingLabel: string;
  quickTags: string[];
  comment?: string;
  submittedAt: string;
  stageContext?: string;
}

export interface SepehrTrackedCase {
  id: string;
  trackingCode: string;
  caseTypeCode?: string;
  relatedCaseCodes?: string[];
  relatedCaseTitles?: string[];
  title: string;
  station: string;
  currentUnit?: string;
  targetReferralUnit?: string;
  status: 'active' | 'closed' | 'withdrawn';
  preliminaryStatus?: 'pending_station' | 'approved' | 'returned_to_citizen' | 'withdrawn';
  stageLabel: string;
  createdAt: string;
  createdAtTimestamp?: number;
  source: 'app' | 'manual';
  note?: string;
  withdrawalReason?: string;
  returnedQuestion?: string;
  beneficiary?: CaseBeneficiary;
  submitter?: {
    fullName: string;
    mobile: string;
    fatherName?: string;
  };
  vehicleSmartInfo?: SmartVehicleLookupResult;
  filledDetails?: FilledDetailSection[];
  certificates?: CaseCertificateRecord[];
  timeline?: CaseTimelineEvent[];
  survey?: CaseSurveyResponse;
  inProgressSurvey?: CaseSurveyResponse;
}

export interface SepehrNotification {
  id: string;
  caseId: string;
  trackingCode: string;
  caseTitle: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  kind: 'preliminary' | 'approved' | 'transferred' | 'question' | 'withdrawn' | 'closed';
}

export interface SocialWorkRequest {
  id: string;
  trackingCode: string;
  kind: 'counseling' | 'question';
  topicId: string;
  topicTitle: string;
  sessionMode?: 'in_person' | 'phone' | 'welfare_referral';
  station: string;
  preferredTime?: string;
  mutualConsent?: string;
  contactPhone?: string;
  anonymous?: boolean;
  description: string;
  matchedGuidance?: string;
  statusLabel: string;
  createdAt: string;
}
