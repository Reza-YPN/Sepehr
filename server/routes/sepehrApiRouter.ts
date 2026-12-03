import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import type {
  AttendanceEventType,
  CaseAttendanceRecord,
  CaseSurveyResponse,
  SepehrTrackedCase,
  StationAdminSettings,
  StationNewsItem,
  UserRole,
} from '../../src/types/sepehr.ts';
import { SepehrServerDatabase } from '../store/sepehrDatabase.ts';

const VALID_ATTENDANCE_TYPES = new Set<AttendanceEventType>([
  'officer_in_person_request',
  'officer_phone_call',
  'citizen_reported_visit',
  'citizen_confirmed_remote',
]);

const VALID_ROLES = new Set<UserRole>([
  'citizen',
  'station_chief',
  'deputy_chief',
  'deputy_judicial',
  'officer_110',
  'duty_officer',
  'referral_officer',
  'investigation_officer',
  'dept_judicial',
  'dept_prevention',
  'dept_intelligence',
  'dept_social',
  'dept_admin_support',
  'dept_investigation',
]);

function cleanString(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createSepehrApiRouter(db: SepehrServerDatabase) {
  const router = express.Router();

  // Optional CORS control configured via ALLOWED_ORIGIN (no wildcard on authenticated routes)
  router.use((req: Request, res: Response, next: NextFunction) => {
    const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim();
    const requestOrigin = req.headers.origin;
    if (allowedOrigin && requestOrigin && requestOrigin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Optional API Bearer token guard when SEPEHR_API_TOKEN is configured in production environment
  router.use((req: Request, res: Response, next: NextFunction) => {
    const configuredToken = process.env.SEPEHR_API_TOKEN?.trim();
    if (!configuredToken || req.path === '/health') {
      next();
      return;
    }
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer || !timingSafeCompare(bearer, configuredToken)) {
      res.status(401).json({ error: 'توکن احراز هویت معتبر نیست.' });
      return;
    }
    next();
  });

  // 1. Health & Database Diagnostics
  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'sepehr-backend-v1',
      ...db.getHealthInfo(),
    });
  });

  // 2. Cases Collection & Sync
  router.get('/sepehr/cases', (req: Request, res: Response) => {
    const station = cleanString(req.query.station, 160) || undefined;
    const status = cleanString(req.query.status, 32) || undefined;
    const q = cleanString(req.query.q, 120) || undefined;
    res.json(db.listCases({ station, status, q }));
  });

  router.get('/sepehr/cases/:caseId', (req: Request, res: Response) => {
    const caseId = cleanString(req.params.caseId, 96);
    const found = db.getCaseById(caseId);
    if (!found) {
      res.status(404).json({ error: 'پرونده مورد نظر در سرور یافت نشد.' });
      return;
    }
    res.json(found);
  });

  router.post('/sepehr/cases', (req: Request, res: Response) => {
    const body = req.body as Partial<SepehrTrackedCase>;
    const id = cleanString(body?.id, 96);
    const trackingCode = cleanString(body?.trackingCode, 64);
    const title = cleanString(body?.title, 255);
    const station = cleanString(body?.station, 160);
    if (!id || !trackingCode || !title || !station) {
      res.status(400).json({ error: 'شناسه، شماره کلاسه، عنوان و کلانتری پرونده الزامی است.' });
      return;
    }

    const saved = db.upsertCase({
      ...(body as SepehrTrackedCase),
      id,
      trackingCode,
      title,
      station,
      status: body.status === 'closed' || body.status === 'withdrawn' ? body.status : 'active',
      stageLabel: cleanString(body.stageLabel, 400) || 'ثبت شده در سامانه سپهر',
      createdAt: cleanString(body.createdAt, 32) || '۱۴۰۵/۰۸/۲۵',
      createdAtTimestamp:
        typeof body.createdAtTimestamp === 'number' ? body.createdAtTimestamp : Date.now(),
      source: body.source === 'manual' ? 'manual' : 'app',
    });
    res.status(201).json(saved);
  });

  router.post('/sepehr/cases/sync', (req: Request, res: Response) => {
    const list = (req.body as { cases?: unknown })?.cases;
    if (!Array.isArray(list)) {
      res.status(400).json({ error: 'فهرست پرونده‌ها نامعتبر است.' });
      return;
    }
    const validCases = list.filter(
      (c): c is SepehrTrackedCase =>
        Boolean(c) &&
        typeof c === 'object' &&
        typeof (c as SepehrTrackedCase).id === 'string' &&
        typeof (c as SepehrTrackedCase).trackingCode === 'string'
    );
    const total = db.syncCasesBulk(validCases);
    res.json({ ok: true, syncedCount: validCases.length, totalCasesInStore: total });
  });

  router.post('/sepehr/cases/:caseId/survey', (req: Request, res: Response) => {
    const caseId = cleanString(req.params.caseId, 96);
    const existing = db.getCaseById(caseId);
    if (!existing) {
      res.status(404).json({ error: 'پرونده یافت نشد.' });
      return;
    }
    const body = req.body as { target?: 'final' | 'in_progress'; survey?: CaseSurveyResponse };
    if (
      !body?.survey ||
      typeof body.survey.rating !== 'number' ||
      body.survey.rating < 1 ||
      body.survey.rating > 5
    ) {
      res.status(400).json({ error: 'داده‌های نظرسنجی معتبر نیست.' });
      return;
    }
    const updated: SepehrTrackedCase =
      body.target === 'in_progress'
        ? { ...existing, inProgressSurvey: body.survey }
        : { ...existing, survey: body.survey };
    res.json(db.upsertCase(updated));
  });

  // 3. In-Person Attendance & Phone Call Calculation Endpoints
  router.get('/attendance/summary', (_req: Request, res: Response) => {
    res.json(db.getAttendanceAnalytics());
  });

  router.get('/attendance/cases/:caseId', (req: Request, res: Response) => {
    const caseId = cleanString(req.params.caseId, 96);
    const stats = db.getCaseAttendance(caseId);
    if (!stats) {
      res.json({
        officerInPersonCount: 0,
        phoneOnlyCallCount: 0,
        citizenReportedVisitCount: 0,
        confirmedRemoteCount: 0,
        totalVisitsCount: 0,
        shouldPromptCitizenSurvey: false,
        records: [],
      });
      return;
    }
    res.json(stats);
  });

  router.post('/attendance/events', (req: Request, res: Response) => {
    const body = req.body as Partial<CaseAttendanceRecord> & {
      surveyStatusUpdate?: 'confirmed_visit' | 'confirmed_remote';
    };

    const caseId = cleanString(body?.caseId, 96);
    const trackingCode = cleanString(body?.trackingCode, 64);
    const stationName = cleanString(body?.stationName, 160);
    const eventType = body?.eventType;
    const reasonCategory = cleanString(body?.reasonCategory, 180);

    if (!caseId || !trackingCode || !stationName || !eventType || !VALID_ATTENDANCE_TYPES.has(eventType)) {
      res.status(400).json({ error: 'اطلاعات ثبت مراجعه حضوری یا تماس تلفنی ناقص یا نامعتبر است.' });
      return;
    }
    if (!reasonCategory) {
      res.status(400).json({ error: 'علت ثبت رویداد مراجعه حضوری/تماس الزامی است.' });
      return;
    }

    const role: UserRole =
      body.recordedByRole && VALID_ROLES.has(body.recordedByRole)
        ? body.recordedByRole
        : eventType === 'citizen_reported_visit' || eventType === 'citizen_confirmed_remote'
        ? 'citizen'
        : 'referral_officer';

    const event: CaseAttendanceRecord = {
      id: cleanString(body.id, 96) || `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      caseId,
      trackingCode,
      stationName,
      eventType,
      reasonCategory,
      reasonDetail: cleanString(body.reasonDetail, 600) || undefined,
      recordedByRole: role,
      recordedByName: cleanString(body.recordedByName, 160) || 'ثبت در سامانه',
      recordedByUnit: cleanString(body.recordedByUnit, 180) || stationName,
      date: cleanString(body.date, 24) || '۱۴۰۵/۰۸/۲۵',
      time: cleanString(body.time, 16) || '۱۲:۰۰',
      timestamp: typeof body.timestamp === 'number' ? body.timestamp : Date.now(),
    };

    const surveyStatusUpdate =
      body.surveyStatusUpdate === 'confirmed_visit' || body.surveyStatusUpdate === 'confirmed_remote'
        ? body.surveyStatusUpdate
        : eventType === 'citizen_reported_visit'
        ? 'confirmed_visit'
        : eventType === 'citizen_confirmed_remote'
        ? 'confirmed_remote'
        : undefined;

    const result = db.recordAttendanceEvent(event, surveyStatusUpdate);
    res.status(201).json(result);
  });

  // 4. Station News & Admin Settings Endpoints
  router.get('/station/news', (_req: Request, res: Response) => {
    res.json(db.listNews());
  });

  router.post('/station/news', (req: Request, res: Response) => {
    const body = req.body as Partial<StationNewsItem>;
    const title = cleanString(body?.title, 255);
    const summary = cleanString(body?.summary, 1000);
    if (!title || !summary) {
      res.status(400).json({ error: 'عنوان و شرح خبر الزامی است.' });
      return;
    }
    const item: StationNewsItem = {
      id: cleanString(body.id, 96) || `news-${Date.now()}`,
      kind: body.kind === 'normal' ? 'normal' : 'important',
      title,
      summary,
      location: cleanString(body.location, 255) || undefined,
      reportedBy: cleanString(body.reportedBy, 180) || 'واحد کلانتری',
      createdAt: cleanString(body.createdAt, 48) || '۱۴۰۵/۰۸/۲۵',
      status:
        body.status === 'referred_judicial' || body.status === 'archived'
          ? body.status
          : 'new_chief',
      referredToJudicialAt: cleanString(body.referredToJudicialAt, 48) || undefined,
      referredBy: cleanString(body.referredBy, 180) || undefined,
      judicialNote: cleanString(body.judicialNote, 600) || undefined,
    };
    res.status(201).json(db.saveNewsItem(item));
  });

  router.put('/station/news/:newsId/refer-judicial', (req: Request, res: Response) => {
    const newsId = cleanString(req.params.newsId, 96);
    const existing = db.listNews().find((n) => n.id === newsId);
    if (!existing) {
      res.status(404).json({ error: 'خبر مورد نظر یافت نشد.' });
      return;
    }
    const body = req.body as Partial<StationNewsItem>;
    const updated: StationNewsItem = {
      ...existing,
      status: 'referred_judicial',
      referredToJudicialAt: cleanString(body?.referredToJudicialAt, 48) || existing.referredToJudicialAt,
      referredBy: cleanString(body?.referredBy, 180) || existing.referredBy,
      judicialNote:
        cleanString(body?.judicialNote, 600) ||
        'جهت بررسی فوری قضایی و هماهنگی دادسرا ارجاع شد.',
    };
    res.json(db.saveNewsItem(updated));
  });

  router.get('/station/settings', (_req: Request, res: Response) => {
    res.json(db.getAdminSettings());
  });

  router.put('/station/settings', (req: Request, res: Response) => {
    const body = req.body as StationAdminSettings;
    if (!body || typeof body.chiefPresent !== 'boolean') {
      res.status(400).json({ error: 'ساختار تنظیمات کلانتری معتبر نیست.' });
      return;
    }
    res.json(db.saveAdminSettings(body));
  });

  return router;
}
