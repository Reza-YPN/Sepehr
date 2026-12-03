import type { CaseAttendanceRecord, SepehrTrackedCase } from '../types/sepehr.ts';

export const OFFICER_IN_PERSON_REASONS = [
  'اخذ امضا و تکمیل برگ اظهارات رسمی',
  'احراز اصالت مدارک / اموال کشف‌شده',
  'معاینه یا اخذ معرفی‌نامه پزشکی قانونی',
  'جلسه مواجهه یا صلح و سازش',
  'تکمیل پرونده ترخیص خودرو یا موتورسیکلت',
  'تحویل یا تطبیق اقلام مسروقه',
  'سایر',
] as const;

export const CITIZEN_IN_PERSON_REASONS = [
  'تماس تلفنی مأمور و درخواست حضور در کلانتری',
  'تکمیل مدارک، امضا یا ارائه اصل مستندات',
  'دریافت معرفی‌نامه پزشکی قانونی / نامه یا گواهی',
  'ترخیص خودرو یا موتورسیکلت از پارکینگ',
  'پیگیری علت تأخیر یا روند پرونده',
  'سایر',
] as const;

export interface CaseAttendanceStats {
  officerInPersonCount: number;
  phoneOnlyCallCount: number;
  citizenReportedVisitCount: number;
  confirmedRemoteCount: number;
  totalVisitsCount: number;
  shouldPromptCitizenSurvey: boolean;
  latestOfficerRequest?: CaseAttendanceRecord;
  latestPhoneCall?: CaseAttendanceRecord;
  latestCitizenReport?: CaseAttendanceRecord;
  records: CaseAttendanceRecord[];
}

/**
 * محاسبه آمار مراجعه حضوری و تماس تلفنی برای یک پرونده مشخص
 * قانون کلیدی: اگر مأمور تنها تماس تلفنی ثبت کرده باشد و هیچ درخواست حضوری ثبت نشده باشد،
 * نظرسنجی بالای پرونده شهروند فعال می‌شود تا مشخص شود آیا حضوری مراجعه کرده و علت آن چیست.
 */
export function getCaseAttendanceStats(trackedCase: SepehrTrackedCase): CaseAttendanceStats {
  const records = [...(trackedCase.attendanceRecords || [])].sort(
    (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
  );

  const officerRequests = records.filter(
    (r) => r.eventType === 'officer_in_person_request'
  );
  const phoneCalls = records.filter((r) => r.eventType === 'officer_phone_call');
  const citizenVisits = records.filter(
    (r) => r.eventType === 'citizen_reported_visit'
  );
  const remoteConfirmations = records.filter(
    (r) => r.eventType === 'citizen_confirmed_remote'
  );

  const officerInPersonCount = officerRequests.length;
  const phoneOnlyCallCount = phoneCalls.length;
  const citizenReportedVisitCount = citizenVisits.length;
  const confirmedRemoteCount = remoteConfirmations.length;

  const alreadyAnswered =
    trackedCase.citizenAttendanceSurveyStatus === 'confirmed_visit' ||
    trackedCase.citizenAttendanceSurveyStatus === 'confirmed_remote';

  const shouldPromptCitizenSurvey =
    phoneOnlyCallCount > 0 &&
    officerInPersonCount === 0 &&
    citizenReportedVisitCount === 0 &&
    !alreadyAnswered;

  return {
    officerInPersonCount,
    phoneOnlyCallCount,
    citizenReportedVisitCount,
    confirmedRemoteCount,
    totalVisitsCount: officerInPersonCount + citizenReportedVisitCount,
    shouldPromptCitizenSurvey,
    latestOfficerRequest: officerRequests[0],
    latestPhoneCall: phoneCalls[0],
    latestCitizenReport: citizenVisits[0],
    records,
  };
}

export interface AttendanceReasonStat {
  reason: string;
  officerCount: number;
  citizenCount: number;
  totalCount: number;
}

export interface AttendanceStationStat {
  stationName: string;
  officerRequests: number;
  phoneCalls: number;
  citizenReportedVisits: number;
}

export interface GlobalAttendanceAnalytics {
  totalCasesWithContact: number;
  totalOfficerInPersonRequests: number;
  totalPhoneOnlyCalls: number;
  totalCitizenReportedVisits: number;
  totalConfirmedRemote: number;
  totalCombinedVisits: number;
  unloggedVisitSharePercent: number;
  byReason: AttendanceReasonStat[];
  byStation: AttendanceStationStat[];
  recentEvents: CaseAttendanceRecord[];
}

/**
 * محاسبه تجمیعی آمار مراجعات حضوری، تماس‌های تلفنی و تفکیک علت‌ها جهت گزارش و ذخیره در پایگاه داده
 */
export function computeStationAttendanceAnalytics(
  cases: SepehrTrackedCase[]
): GlobalAttendanceAnalytics {
  const allEvents: CaseAttendanceRecord[] = [];
  let totalCasesWithContact = 0;

  for (const c of cases) {
    const recs = c.attendanceRecords || [];
    if (recs.length > 0) {
      totalCasesWithContact += 1;
      allEvents.push(...recs);
    }
  }

  let totalOfficerInPersonRequests = 0;
  let totalPhoneOnlyCalls = 0;
  let totalCitizenReportedVisits = 0;
  let totalConfirmedRemote = 0;

  const reasonMap = new Map<string, AttendanceReasonStat>();
  const stationMap = new Map<string, AttendanceStationStat>();

  for (const ev of allEvents) {
    const stName = ev.stationName || 'نامشخص';
    const stEntry = stationMap.get(stName) || {
      stationName: stName,
      officerRequests: 0,
      phoneCalls: 0,
      citizenReportedVisits: 0,
    };

    if (ev.eventType === 'officer_in_person_request') {
      totalOfficerInPersonRequests += 1;
      stEntry.officerRequests += 1;
      const reason = ev.reasonCategory || 'سایر';
      const rEntry = reasonMap.get(reason) || {
        reason,
        officerCount: 0,
        citizenCount: 0,
        totalCount: 0,
      };
      rEntry.officerCount += 1;
      rEntry.totalCount += 1;
      reasonMap.set(reason, rEntry);
    } else if (ev.eventType === 'officer_phone_call') {
      totalPhoneOnlyCalls += 1;
      stEntry.phoneCalls += 1;
    } else if (ev.eventType === 'citizen_reported_visit') {
      totalCitizenReportedVisits += 1;
      stEntry.citizenReportedVisits += 1;
      const reason = ev.reasonCategory || 'سایر';
      const rEntry = reasonMap.get(reason) || {
        reason,
        officerCount: 0,
        citizenCount: 0,
        totalCount: 0,
      };
      rEntry.citizenCount += 1;
      rEntry.totalCount += 1;
      reasonMap.set(reason, rEntry);
    } else if (ev.eventType === 'citizen_confirmed_remote') {
      totalConfirmedRemote += 1;
    }

    stationMap.set(stName, stEntry);
  }

  const totalCombinedVisits = totalOfficerInPersonRequests + totalCitizenReportedVisits;
  const unloggedVisitSharePercent =
    totalCombinedVisits > 0
      ? Math.round((totalCitizenReportedVisits / totalCombinedVisits) * 100)
      : 0;

  const byReason = [...reasonMap.values()].sort((a, b) => b.totalCount - a.totalCount);
  const byStation = [...stationMap.values()].sort(
    (a, b) =>
      b.officerRequests +
      b.citizenReportedVisits +
      b.phoneCalls -
      (a.officerRequests + a.citizenReportedVisits + a.phoneCalls)
  );
  const recentEvents = [...allEvents].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  return {
    totalCasesWithContact,
    totalOfficerInPersonRequests,
    totalPhoneOnlyCalls,
    totalCitizenReportedVisits,
    totalConfirmedRemote,
    totalCombinedVisits,
    unloggedVisitSharePercent,
    byReason,
    byStation,
    recentEvents: recentEvents.slice(0, 40),
  };
}
