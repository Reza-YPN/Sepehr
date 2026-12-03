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
  facePhotoDataUrl?: string;
  facePhotoName?: string;
  faceVideoDataUrl?: string;
  faceVideoName?: string;
  faceVideoReadPrompt?: string;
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
  previousExpiryDate?: string;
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
  | 'investigation'
  | 'judicial_order'
  | 'judicial_referral'
  | 'return_and_action'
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

export type StationDepartmentId =
  | 'judicial'
  | 'prevention'
  | 'intelligence'
  | 'social'
  | 'admin_support'
  | 'investigation';

export type CaseClassificationType = 'class_21' | 'class_7' | 'specialized_police';

export type UserRole =
  | 'citizen'
  | 'station_chief'
  | 'deputy_chief'
  | 'deputy_judicial'
  | 'duty_officer'
  | 'referral_officer'
  | 'officer_110'
  | 'investigation_officer'
  | 'dept_judicial'
  | 'dept_prevention'
  | 'dept_intelligence'
  | 'dept_social'
  | 'dept_admin_support'
  | 'dept_investigation';

export interface StationAdminSettings {
  chiefPresent: boolean;
  deputyPresent: boolean;
  fallbackIntakeRole: Exclude<UserRole, 'citizen'>;
  dutyOfficerActsForAll: boolean;
  caseClassLabels: {
    class_21: string;
    class_7: string;
    specialized_police: string;
  };
  newsSectionTitles: {
    normal: string;
    important: string;
  };
}

export interface StationNewsItem {
  id: string;
  kind: 'normal' | 'important';
  title: string;
  summary: string;
  location?: string;
  reportedBy: string;
  createdAt: string;
  status: 'new_chief' | 'referred_judicial' | 'archived';
  referredToJudicialAt?: string;
  referredBy?: string;
  judicialNote?: string;
}

export interface OfficerSession {
  nationalId: string;
  fullName: string;
  personnelCode?: string;
  rankTitle: string;
  role: UserRole;
  departmentId?: StationDepartmentId;
  assignedUnit: string;
  stationName: string;
  isAuthorizedOfficer: boolean;
  authSource: 'national_id_rbac' | 'quick_switch';
}

export type CaseHandlingScope = 'internal' | 'outsourced';

export type OutsourceAuthority =
  | 'forensic'
  | 'judicial'
  | 'fata'
  | 'agahi'
  | 'rahvar_sanhab'
  | 'welfare_municipality';

export type OfficerPriorityLevel = 'urgent' | 'high' | 'normal';

export type JudicialActionCategory =
  | 'execution_of_judgments'
  | 'service_of_papers'
  | 'judicial_orders';

export interface JudicialActionRecord {
  id: string;
  category: JudicialActionCategory;
  categoryLabel: string;
  subType: string;
  result: string;
  executorOfficer?: string;
  executionLocation?: string;
  executionDate?: string;
  crimeSubject?: string;
  directiveNumber?: string;
  attachmentName?: string;
  recordedBy: string;
  recordedAt: string;
}

export interface OfficerNoteRecord {
  id: string;
  author: string;
  unit: string;
  date: string;
  time: string;
  text: string;
  kind: 'note' | 'judicial_order' | 'outsource';
  refCode?: string;
  judicialRecord?: JudicialActionRecord;
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
}

export interface AssistantContextPayload {
  portalMode: 'citizen' | 'officer';
  screen: string;
  section?: string;
  uiMode: 'classic' | 'simple';
  officerRole?: string;
  officerUnit?: string;
  officerStation?: string;
  activeCaseCode?: string;
  activeCaseTitle?: string;
  selectedCaseTrackingCode?: string;
  selectedCaseSummary?: string;
  handlingScope?: string;
  outsourceTarget?: string;
  wizardStep?: number;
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
  assignedDepartmentId?: StationDepartmentId;
  assignedDepartmentLabel?: string;
  assignedOfficerRole?: Exclude<UserRole, 'citizen'>;
  assignedInvestigatorName?: string;
  caseClass?: CaseClassificationType;
  is110Report?: boolean;
  case110NewsCode?: string;
  sms110SentAt?: string;
  forensicStage?: 'none' | 'code_sms_sent' | 'citizen_uploaded_cert' | 'sent_to_prosecutor';
  forensicCertFileName?: string;
  forensicUploadedAt?: string;
  prosecutorSentAt?: string;
  subjectMismatchReturn?: {
    reason: string;
    suggestedCaseCode?: string;
    suggestedCaseTitle?: string;
    returnedBy: string;
    returnedAt: string;
  };
  referredByName?: string;
  referredAt?: string;
  referralNote?: string;
  viewedByRoles?: string[];
  returnedToReferral?: boolean;
  returnFromDeptReason?: string;
  status: 'active' | 'closed' | 'withdrawn';
  preliminaryStatus?: 'pending_station' | 'approved' | 'returned_to_citizen' | 'withdrawn';
  stageLabel: string;
  createdAt: string;
  createdAtTimestamp?: number;
  source: 'app' | 'manual';
  note?: string;
  withdrawalReason?: string;
  returnedQuestion?: string;
  officeCode?: string;
  amayeshCode?: string;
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
  handlingScopeOverride?: CaseHandlingScope;
  outsourcedAuthorityLabel?: string;
  outsourceRefCode?: string;
  judicialDirectiveNumber?: string;
  judicialConfirmed?: boolean;
  judicialConfirmedAt?: string;
  judicialConfirmedBy?: string;
  judicialRecords?: JudicialActionRecord[];
  officerNotes?: OfficerNoteRecord[];
  closingSummary?: string;
  attendanceRecords?: CaseAttendanceRecord[];
  citizenAttendanceSurveyStatus?: 'pending' | 'confirmed_visit' | 'confirmed_remote';
  witnesses?: CaseWitnessInfo[];
}

export interface CaseWitnessInfo {
  fullName: string;
  nationalId?: string;
  mobile?: string;
  relationOrDesc?: string;
}

export type AttendanceEventType =
  | 'officer_in_person_request'
  | 'officer_phone_call'
  | 'citizen_reported_visit'
  | 'citizen_confirmed_remote';

export interface CaseAttendanceRecord {
  id: string;
  caseId: string;
  trackingCode: string;
  stationName: string;
  eventType: AttendanceEventType;
  reasonCategory: string;
  reasonDetail?: string;
  recordedByRole: UserRole;
  recordedByName: string;
  recordedByUnit: string;
  date: string;
  time: string;
  timestamp: number;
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
