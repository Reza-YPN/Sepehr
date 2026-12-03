/**
 * ============================================================================
 * SEPEHR / POLICE-E MAN — CENTRALIZED EXTERNAL API INTEGRATION BLUEPRINT
 * ============================================================================
 * این فایل نقشه متمرکز تمام نقاط اتصال به وب‌سرویس‌ها (API) در سامانه کلانتری
 * مجازی (سپهر) است. هرجا در پروژه نیاز به دریافت یا ارسال داده واقعی از
 * سامانه‌های بیرونی (راهور، بیمه مرکزی/سنهاب، سخا، همتا، ثبت احوال، شاهکار،
 * حوزه استحفاظی GIS و هسته پرونده‌های سپهر) باشد، کلید جستجوی زیر در کد قرار
 * داده شده است:
 *
 *   [API_INTEGRATION_POINT]
 *
 * نحوه فعال‌سازی در محیط عملیاتی:
 * 1. آدرس پایه سرور (API Gateway / Proxy) را در متغیر محیطی VITE_API_BASE_URL
 *    قرار دهید (فراخوانی سرویس‌های حساس دولتی باید از طریق Backend Proxy انجام شود).
 * 2. توابع محلی فعلی (شبیه‌سازی‌شده) در smartSystems.ts، stations.ts، App.tsx،
 *    LicensePlateInput.tsx و SepehrWizard.tsx را با توابع async همین فایل جایگزین کنید.
 */

import type {
  CaseAttendanceRecord,
  CaseSurveyResponse,
  SepehrNotification,
  SepehrTrackedCase,
  SmartVehicleLookupResult,
  StationAdminSettings,
  StationNewsItem,
} from '../types/sepehr';
import type { RegisteredVehiclePreset, SakhaRegisteredAddress } from '../utils/smartSystems';
import type { GlobalAttendanceAnalytics } from '../utils/attendanceAnalytics';

export const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL ||
  '/api/v1';

/**
 * فهرست کامل آدرس‌های سرویس (Endpoint Map) جهت اتصال آینده به بک‌اند فراجا / دولت هوشمند
 */
export const API_ENDPOINTS = {
  // ۱. پلیس راهور — دریافت خودروها و موتورسیکلت‌های ثبت‌شده به نام شهروند و استعلام پلاک
  RAHVAR_MY_VEHICLES: `${API_BASE_URL}/rahvar/vehicles/me`, // GET
  RAHVAR_PLATE_INQUIRY: `${API_BASE_URL}/rahvar/plate-inquiry`, // POST { plate, vehicleCategory }

  // ۲. بیمه مرکزی (سامانه سنهاب) — استعلام بیمه‌نامه شخص ثالث و بدنه بر اساس پلاک / کد ملی
  SANHAB_INSURANCE_INQUIRY: `${API_BASE_URL}/sanhab/insurance-inquiry`, // POST { plate, nationalId? }

  // ۳. سامانه سخا و شرکت ملی پست — دریافت کدهای پستی ثبت‌شده و استعلام نشانی محل سکونت
  SAKHA_MY_ADDRESSES: `${API_BASE_URL}/sakha/addresses/me`, // GET
  SAKHA_POSTAL_LOOKUP: `${API_BASE_URL}/sakha/postal-lookup`, // POST { postalCode }

  // ۴. سامانه همتا — استعلام اصالت شناسه ۱۵ رقمی IMEI و ثبت وضعیت سرقتی/مفقودی
  HAMTA_IMEI_INQUIRY: `${API_BASE_URL}/hamta/imei-inquiry`, // POST { imei }

  // ۵. ثبت احوال و شاهکار — احراز هویت کاربر و استعلام مشخصات «ثبت به جای فرد دیگر»
  AUTH_MY_PROFILE: `${API_BASE_URL}/auth/profile`, // GET
  SABT_AHVAL_VERIFY_PERSON: `${API_BASE_URL}/sabt-ahval/verify-person`, // POST { nationalId, birthDate, mobile? }

  // ۶. سامانه مکانی و حوزه استحفاظی کلانتری‌ها (GIS)
  GIS_JURISDICTION_STATION: `${API_BASE_URL}/gis/jurisdiction-station`, // POST { addressText, lat?, lng?, direction? }

  // ۷. هسته پرونده‌ها، گواهی‌ها، اعلان‌ها و نظرسنجی‌های کلانتری مجازی (سپهر)
  SEPEHR_CASES_LIST: `${API_BASE_URL}/sepehr/cases`, // GET
  SEPEHR_CASES_SYNC: `${API_BASE_URL}/sepehr/cases/sync`, // POST { cases }
  SEPEHR_CASE_CREATE: `${API_BASE_URL}/sepehr/cases`, // POST
  SEPEHR_CASE_REPLY: (caseId: string) => `${API_BASE_URL}/sepehr/cases/${caseId}/reply`, // POST
  SEPEHR_CASE_WITHDRAW: (caseId: string) => `${API_BASE_URL}/sepehr/cases/${caseId}/withdraw`, // POST
  SEPEHR_CASE_SURVEY: (caseId: string) => `${API_BASE_URL}/sepehr/cases/${caseId}/survey`, // POST
  SEPEHR_CERT_SURVEY: (caseId: string, certId: string) =>
    `${API_BASE_URL}/sepehr/cases/${caseId}/certificates/${certId}/survey`, // POST
  SEPEHR_NOTIFICATIONS: `${API_BASE_URL}/sepehr/notifications`, // GET

  // ۸. سامانه محاسبه و پایگاه داده مراجعات حضوری و تماس‌های مأمور
  ATTENDANCE_SUMMARY: `${API_BASE_URL}/attendance/summary`, // GET
  ATTENDANCE_CASE: (caseId: string) => `${API_BASE_URL}/attendance/cases/${caseId}`, // GET
  ATTENDANCE_EVENTS: `${API_BASE_URL}/attendance/events`, // POST

  // ۹. اخبار کلانتری، تنظیمات ادمین کل، احراز نقش پرسنلی (RBAC) و دستیار هوشمند
  STATION_NEWS: `${API_BASE_URL}/station/news`, // GET / POST
  STATION_SETTINGS: `${API_BASE_URL}/station/settings`, // GET / PUT
  AUTH_OFFICER_PROFILE: `${API_BASE_URL}/auth/officer-profile`, // GET (تشخیص نقش مأمور از روی کد ملی توکن)
  OFFICER_CASES_QUEUE: `${API_BASE_URL}/officer/cases`, // GET (صف اولویت‌دار پرونده‌های حوزه/یگان)
  OFFICER_CASE_APPROVE: (caseId: string) => `${API_BASE_URL}/officer/cases/${caseId}/approve`, // POST
  OFFICER_CASE_RETURN: (caseId: string) => `${API_BASE_URL}/officer/cases/${caseId}/return-question`, // POST
  OFFICER_CASE_OUTSOURCE: (caseId: string) => `${API_BASE_URL}/officer/cases/${caseId}/outsource`, // POST
  OFFICER_CASE_ISSUE_CERT: (caseId: string) => `${API_BASE_URL}/officer/cases/${caseId}/issue-certificates`, // POST
  OFFICER_CASE_CLOSE: (caseId: string) => `${API_BASE_URL}/officer/cases/${caseId}/close`, // POST
  OFFICER_AI_ASSISTANT: '/api/officer-assistant/chat', // POST (پروکسی سمت سرور جمنای / قابل تعویض با API سازمانی)
} as const;

export interface RahvarPlateInquiryPayload {
  vehicleCategory: 'car' | 'moto';
  carKind?: 'national' | 'free_zone' | 'temporary';
  part1?: string;
  letter?: string;
  part2?: string;
  iranCode?: string;
  motoTop?: string;
  motoBottom?: string;
  freeZoneText?: string;
  forOther?: boolean;
}

export interface SanhabInsuranceResponse {
  hasInsurance: boolean;
  companyName?: string;
  policyNumber?: string;
  expiryDate?: string;
  coverageType?: string;
  alertMessage: string;
}

export interface SabtAhvalVerifyPayload {
  fullName: string;
  nationalId: string;
  birthDate: string;
  contactPhone?: string;
  facePhotoBase64?: string;
}

export interface SabtAhvalVerifyResponse {
  verified: boolean;
  registeredFullName?: string;
  shahkarMobileMatch?: boolean;
  errorMessage?: string;
}

export interface HamtaImeiResponse {
  statusLabel: string;
  brandHint: string;
  registryState: string;
}

/* ============================================================================
 * توابع آماده اتصال به API واقعی (فعلاً برای راهنمایی تیم بک‌اند و اتصال آتی)
 * ============================================================================ */

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      // Authorization: `Bearer ${getAccessToken()}`, // توکن احراز هویت پلیس من (پنجره ملی خدمات دولت)
      ...(options?.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API request failed (${res.status}) for ${url}`);
  }
  return (await res.json()) as T;
}

/** [API_INTEGRATION_POINT: RAHVAR] دریافت فهرست وسایل نقلیه ثبت‌شده به نام شهروند */
export async function fetchMyRegisteredVehiclesApi(): Promise<RegisteredVehiclePreset[]> {
  return apiRequest<RegisteredVehiclePreset[]>(API_ENDPOINTS.RAHVAR_MY_VEHICLES, {
    method: 'GET',
  });
}

/** [API_INTEGRATION_POINT: RAHVAR + SANHAB] استعلام مشخصات پلاک از راهور + وضعیت بیمه از بیمه مرکزی */
export async function fetchVehicleAndInsuranceByPlateApi(
  payload: RahvarPlateInquiryPayload
): Promise<SmartVehicleLookupResult> {
  // در پیاده‌سازی واقعی می‌توان هم‌زمان راهور (RAHVAR_PLATE_INQUIRY) و سنهاب (SANHAB_INSURANCE_INQUIRY) را فراخوانی کرد:
  return apiRequest<SmartVehicleLookupResult>(API_ENDPOINTS.RAHVAR_PLATE_INQUIRY, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** [API_INTEGRATION_POINT: SANHAB] استعلام مستقل بیمه‌نامه شخص ثالث و بدنه از بیمه مرکزی */
export async function fetchInsuranceByPlateApi(
  plate: RahvarPlateInquiryPayload
): Promise<SanhabInsuranceResponse> {
  return apiRequest<SanhabInsuranceResponse>(API_ENDPOINTS.SANHAB_INSURANCE_INQUIRY, {
    method: 'POST',
    body: JSON.stringify(plate),
  });
}

/** [API_INTEGRATION_POINT: SAKHA] دریافت کدهای پستی ثبت‌شده شهروند از سامانه سخا */
export async function fetchMySakhaAddressesApi(): Promise<SakhaRegisteredAddress[]> {
  return apiRequest<SakhaRegisteredAddress[]>(API_ENDPOINTS.SAKHA_MY_ADDRESSES, {
    method: 'GET',
  });
}

/** [API_INTEGRATION_POINT: SAKHA] استعلام نشانی کامل با کد پستی ۱۰ رقمی از سامانه سخا و پست */
export async function fetchSakhaAddressByPostalCodeApi(
  postalCode: string
): Promise<SakhaRegisteredAddress | null> {
  return apiRequest<SakhaRegisteredAddress | null>(API_ENDPOINTS.SAKHA_POSTAL_LOOKUP, {
    method: 'POST',
    body: JSON.stringify({ postalCode }),
  });
}

/** [API_INTEGRATION_POINT: HAMTA] استعلام اصالت گوشی با شناسه IMEI از سامانه همتا */
export async function fetchHamtaByImeiApi(imei: string): Promise<HamtaImeiResponse> {
  return apiRequest<HamtaImeiResponse>(API_ENDPOINTS.HAMTA_IMEI_INQUIRY, {
    method: 'POST',
    body: JSON.stringify({ imei }),
  });
}

/** [API_INTEGRATION_POINT: SABT_AHVAL + SHAHKAR] استعلام هویت فرد دیگر هنگام ثبت به نیابت */
export async function verifyOtherPersonIdentityApi(
  payload: SabtAhvalVerifyPayload
): Promise<SabtAhvalVerifyResponse> {
  return apiRequest<SabtAhvalVerifyResponse>(API_ENDPOINTS.SABT_AHVAL_VERIFY_PERSON, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** [API_INTEGRATION_POINT: SEPEHR_CASES] دریافت لیست پرونده‌ها و اعلان‌ها از سرور مرکزی سپهر */
export async function fetchSepehrCasesApi(): Promise<SepehrTrackedCase[]> {
  return apiRequest<SepehrTrackedCase[]>(API_ENDPOINTS.SEPEHR_CASES_LIST, { method: 'GET' });
}

export async function fetchSepehrNotificationsApi(): Promise<SepehrNotification[]> {
  return apiRequest<SepehrNotification[]>(API_ENDPOINTS.SEPEHR_NOTIFICATIONS, { method: 'GET' });
}

/** [API_INTEGRATION_POINT: SEPEHR_SURVEY] ثبت نظرسنجی پرونده یا گواهی در سرور */
export async function submitCaseSurveyApi(
  caseId: string,
  survey: CaseSurveyResponse,
  target: 'final' | 'in_progress' = 'final'
): Promise<void> {
  await apiRequest<void>(API_ENDPOINTS.SEPEHR_CASE_SURVEY(caseId), {
    method: 'POST',
    body: JSON.stringify({ target, survey }),
  });
}

/** [API_INTEGRATION_POINT: SEPEHR_CASES_SYNC] همگام‌سازی یک پرونده با پایگاه داده سرور */
export async function syncCaseToServerApi(
  trackedCase: SepehrTrackedCase
): Promise<{ ok: boolean } | null> {
  try {
    return await apiRequest<{ ok: boolean }>(API_ENDPOINTS.SEPEHR_CASE_CREATE, {
      method: 'POST',
      body: JSON.stringify(trackedCase),
    });
  } catch {
    return null;
  }
}

/** [API_INTEGRATION_POINT: SEPEHR_CASES_BULK_SYNC] همگام‌سازی گروهی پرونده‌ها با پایگاه داده سرور */
export async function syncCasesBulkApi(
  cases: SepehrTrackedCase[]
): Promise<{ ok: boolean; syncedCount?: number } | null> {
  try {
    return await apiRequest<{ ok: boolean; syncedCount?: number }>(
      API_ENDPOINTS.SEPEHR_CASES_SYNC,
      {
        method: 'POST',
        body: JSON.stringify({ cases }),
      }
    );
  } catch {
    return null;
  }
}

/** [API_INTEGRATION_POINT: ATTENDANCE_EVENTS] ثبت رویداد مراجعه حضوری / تماس تلفنی / پاسخ شهروند در سرور */
export async function recordAttendanceEventApi(
  payload: CaseAttendanceRecord & {
    surveyStatusUpdate?: 'confirmed_visit' | 'confirmed_remote';
  }
): Promise<{
  ok: boolean;
  event?: CaseAttendanceRecord;
  globalAnalytics?: GlobalAttendanceAnalytics;
} | null> {
  try {
    return await apiRequest<{
      ok: boolean;
      event?: CaseAttendanceRecord;
      globalAnalytics?: GlobalAttendanceAnalytics;
    }>(API_ENDPOINTS.ATTENDANCE_EVENTS, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    return null;
  }
}

/** [API_INTEGRATION_POINT: ATTENDANCE_SUMMARY] دریافت محاسبات تجمیعی مراجعات حضوری از پایگاه داده سرور */
export async function fetchAttendanceSummaryApi(): Promise<GlobalAttendanceAnalytics | null> {
  try {
    return await apiRequest<GlobalAttendanceAnalytics>(API_ENDPOINTS.ATTENDANCE_SUMMARY, {
      method: 'GET',
    });
  } catch {
    return null;
  }
}

/** [API_INTEGRATION_POINT: STATION_NEWS] دریافت و ذخیره اخبار عادی/مهم کلانتری */
export async function fetchStationNewsApi(): Promise<StationNewsItem[] | null> {
  try {
    return await apiRequest<StationNewsItem[]>(API_ENDPOINTS.STATION_NEWS, {
      method: 'GET',
    });
  } catch {
    return null;
  }
}

export async function saveStationNewsApi(
  item: StationNewsItem
): Promise<StationNewsItem | null> {
  try {
    return await apiRequest<StationNewsItem>(API_ENDPOINTS.STATION_NEWS, {
      method: 'POST',
      body: JSON.stringify(item),
    });
  } catch {
    return null;
  }
}

/** [API_INTEGRATION_POINT: STATION_SETTINGS] دریافت و ذخیره تنظیمات ادمین کل (رئیس کلانتری) */
export async function fetchStationSettingsApi(): Promise<StationAdminSettings | null> {
  try {
    return await apiRequest<StationAdminSettings | null>(API_ENDPOINTS.STATION_SETTINGS, {
      method: 'GET',
    });
  } catch {
    return null;
  }
}

export async function saveStationSettingsApi(
  settings: StationAdminSettings
): Promise<StationAdminSettings | null> {
  try {
    return await apiRequest<StationAdminSettings>(API_ENDPOINTS.STATION_SETTINGS, {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  } catch {
    return null;
  }
}
