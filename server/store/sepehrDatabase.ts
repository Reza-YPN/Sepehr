import fs from 'fs';
import path from 'path';
import type {
  CaseAttendanceRecord,
  SepehrTrackedCase,
  StationAdminSettings,
  StationNewsItem,
} from '../../src/types/sepehr.ts';
import {
  computeStationAttendanceAnalytics,
  getCaseAttendanceStats,
  type CaseAttendanceStats,
  type GlobalAttendanceAnalytics,
} from '../../src/utils/attendanceAnalytics.ts';

export interface SepehrAuditLogEntry {
  id: string;
  actorRole: string;
  actorName: string;
  action: string;
  targetCaseId?: string;
  metadata?: Record<string, unknown>;
  createdAtTs: number;
}

export interface SepehrDatabaseSnapshot {
  version: number;
  updatedAtTs: number;
  cases: SepehrTrackedCase[];
  attendanceEvents: CaseAttendanceRecord[];
  stationNews: StationNewsItem[];
  adminSettings: StationAdminSettings | null;
  auditLogs: SepehrAuditLogEntry[];
}

const DEFAULT_SNAPSHOT: SepehrDatabaseSnapshot = {
  version: 1,
  updatedAtTs: Date.now(),
  cases: [],
  attendanceEvents: [],
  stationNews: [],
  adminSettings: null,
  auditLogs: [],
};

/**
 * مخزن پایدار سمت سرور (قابل اتصال به PostgreSQL / MySQL / SQLite از طریق schema.sql)
 * در حالت پیش‌فرض داده‌ها را به‌صورت اتمیک و با کنترل مسیر امن در ./data/sepehr-db.json ذخیره می‌کند.
 */
export class SepehrServerDatabase {
  private readonly baseDir: string;
  private readonly dbFilePath: string;
  private state: SepehrDatabaseSnapshot;

  constructor(rootDir: string, customDbPath?: string) {
    this.baseDir = path.resolve(rootDir, 'data');
    const resolved = customDbPath
      ? path.resolve(rootDir, customDbPath)
      : path.resolve(this.baseDir, 'sepehr-db.json');

    // Path confinement check: ensure DB file remains strictly inside rootDir
    const normalizedRoot = path.resolve(rootDir) + path.sep;
    if (!resolved.startsWith(normalizedRoot)) {
      throw new Error('مسیر فایل پایگاه داده خارج از محدوده مجاز سرور است.');
    }

    this.dbFilePath = resolved;
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): SepehrDatabaseSnapshot {
    try {
      const dir = path.dirname(this.dbFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (!fs.existsSync(this.dbFilePath)) {
        return { ...DEFAULT_SNAPSHOT, updatedAtTs: Date.now() };
      }
      const raw = fs.readFileSync(this.dbFilePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<SepehrDatabaseSnapshot>;
      return {
        version: parsed.version || 1,
        updatedAtTs: parsed.updatedAtTs || Date.now(),
        cases: Array.isArray(parsed.cases) ? parsed.cases : [],
        attendanceEvents: Array.isArray(parsed.attendanceEvents) ? parsed.attendanceEvents : [],
        stationNews: Array.isArray(parsed.stationNews) ? parsed.stationNews : [],
        adminSettings: parsed.adminSettings || null,
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      };
    } catch (err) {
      console.error('[SepehrServerDatabase] failed to load snapshot, initializing fresh:', err);
      return { ...DEFAULT_SNAPSHOT, updatedAtTs: Date.now() };
    }
  }

  private persistToDisk(): void {
    const dir = path.dirname(this.dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.state.updatedAtTs = Date.now();
    const tmpPath = `${this.dbFilePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.dbFilePath);
  }

  public getHealthInfo() {
    return {
      engine: process.env.DATABASE_URL ? 'sql-ready-adapter' : 'persistent-json-store',
      dbFile: path.basename(this.dbFilePath),
      casesCount: this.state.cases.length,
      attendanceEventsCount: this.state.attendanceEvents.length,
      newsCount: this.state.stationNews.length,
      updatedAtTs: this.state.updatedAtTs,
    };
  }

  public listCases(filters?: {
    station?: string;
    status?: string;
    q?: string;
  }): SepehrTrackedCase[] {
    let items = [...this.state.cases];
    if (filters?.station) {
      items = items.filter((c) => c.station === filters.station);
    }
    if (filters?.status) {
      items = items.filter((c) => c.status === filters.status);
    }
    if (filters?.q) {
      const q = filters.q.trim().toLowerCase();
      items = items.filter(
        (c) =>
          c.trackingCode.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          (c.beneficiary?.nationalId || '').includes(q)
      );
    }
    return items.sort((a, b) => (b.createdAtTimestamp || 0) - (a.createdAtTimestamp || 0));
  }

  public getCaseById(caseId: string): SepehrTrackedCase | undefined {
    return this.state.cases.find((c) => c.id === caseId);
  }

  public upsertCase(trackedCase: SepehrTrackedCase): SepehrTrackedCase {
    const idx = this.state.cases.findIndex((c) => c.id === trackedCase.id);
    const existingRecords = idx >= 0 ? this.state.cases[idx].attendanceRecords || [] : [];
    const incomingRecords = trackedCase.attendanceRecords || [];

    // Merge attendance records deduplicated by id
    const mergedMap = new Map<string, CaseAttendanceRecord>();
    for (const r of existingRecords) mergedMap.set(r.id, r);
    for (const r of incomingRecords) mergedMap.set(r.id, r);
    const mergedAttendance = [...mergedMap.values()].sort(
      (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
    );

    const recordToSave: SepehrTrackedCase = {
      ...trackedCase,
      attendanceRecords: mergedAttendance,
    };

    if (idx >= 0) {
      this.state.cases[idx] = recordToSave;
    } else {
      this.state.cases.unshift(recordToSave);
    }

    // Keep global attendanceEvents table synchronized
    for (const ev of mergedAttendance) {
      if (!this.state.attendanceEvents.some((e) => e.id === ev.id)) {
        this.state.attendanceEvents.unshift(ev);
      }
    }

    this.persistToDisk();
    return recordToSave;
  }

  public syncCasesBulk(casesList: SepehrTrackedCase[]): number {
    for (const item of casesList) {
      const idx = this.state.cases.findIndex((c) => c.id === item.id);
      if (idx >= 0) {
        const existingRecs = this.state.cases[idx].attendanceRecords || [];
        const incomingRecs = item.attendanceRecords || [];
        const merged = new Map<string, CaseAttendanceRecord>();
        for (const r of existingRecs) merged.set(r.id, r);
        for (const r of incomingRecs) merged.set(r.id, r);
        this.state.cases[idx] = {
          ...item,
          attendanceRecords: [...merged.values()],
        };
      } else {
        this.state.cases.push(item);
      }
      for (const ev of item.attendanceRecords || []) {
        if (!this.state.attendanceEvents.some((e) => e.id === ev.id)) {
          this.state.attendanceEvents.push(ev);
        }
      }
    }
    this.persistToDisk();
    return this.state.cases.length;
  }

  public recordAttendanceEvent(
    event: CaseAttendanceRecord,
    surveyStatusUpdate?: 'confirmed_visit' | 'confirmed_remote'
  ): {
    event: CaseAttendanceRecord;
    caseStats?: CaseAttendanceStats;
    globalAnalytics: GlobalAttendanceAnalytics;
  } {
    if (!this.state.attendanceEvents.some((e) => e.id === event.id)) {
      this.state.attendanceEvents.unshift(event);
    }

    let updatedCase: SepehrTrackedCase | undefined;
    const idx = this.state.cases.findIndex((c) => c.id === event.caseId);
    if (idx >= 0) {
      const prev = this.state.cases[idx];
      const existing = prev.attendanceRecords || [];
      const nextRecords = existing.some((r) => r.id === event.id)
        ? existing
        : [event, ...existing];
      updatedCase = {
        ...prev,
        attendanceRecords: nextRecords,
        ...(surveyStatusUpdate ? { citizenAttendanceSurveyStatus: surveyStatusUpdate } : {}),
      };
      this.state.cases[idx] = updatedCase;
    }

    this.state.auditLogs.unshift({
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorRole: event.recordedByRole,
      actorName: event.recordedByName,
      action: `attendance:${event.eventType}`,
      targetCaseId: event.caseId,
      metadata: {
        trackingCode: event.trackingCode,
        reasonCategory: event.reasonCategory,
      },
      createdAtTs: Date.now(),
    });
    if (this.state.auditLogs.length > 500) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 500);
    }

    this.persistToDisk();

    return {
      event,
      caseStats: updatedCase ? getCaseAttendanceStats(updatedCase) : undefined,
      globalAnalytics: this.getAttendanceAnalytics(),
    };
  }

  public getCaseAttendance(caseId: string): CaseAttendanceStats | null {
    const found = this.getCaseById(caseId);
    if (found) return getCaseAttendanceStats(found);

    const orphanEvents = this.state.attendanceEvents.filter((e) => e.caseId === caseId);
    if (orphanEvents.length === 0) return null;

    const syntheticCase: SepehrTrackedCase = {
      id: caseId,
      trackingCode: orphanEvents[0].trackingCode,
      title: 'پرونده کلانتری',
      station: orphanEvents[0].stationName,
      status: 'active',
      stageLabel: '',
      createdAt: orphanEvents[0].date,
      source: 'app',
      attendanceRecords: orphanEvents,
    };
    return getCaseAttendanceStats(syntheticCase);
  }

  public getAttendanceAnalytics(): GlobalAttendanceAnalytics {
    if (this.state.cases.length > 0) {
      return computeStationAttendanceAnalytics(this.state.cases);
    }
    const syntheticCases: SepehrTrackedCase[] = [];
    const grouped = new Map<string, CaseAttendanceRecord[]>();
    for (const ev of this.state.attendanceEvents) {
      const list = grouped.get(ev.caseId) || [];
      list.push(ev);
      grouped.set(ev.caseId, list);
    }
    for (const [cid, recs] of grouped.entries()) {
      syntheticCases.push({
        id: cid,
        trackingCode: recs[0].trackingCode,
        title: 'پرونده',
        station: recs[0].stationName,
        status: 'active',
        stageLabel: '',
        createdAt: recs[0].date,
        source: 'app',
        attendanceRecords: recs,
      });
    }
    return computeStationAttendanceAnalytics(syntheticCases);
  }

  public listNews(): StationNewsItem[] {
    return [...this.state.stationNews];
  }

  public saveNewsItem(item: StationNewsItem): StationNewsItem {
    const idx = this.state.stationNews.findIndex((n) => n.id === item.id);
    if (idx >= 0) {
      this.state.stationNews[idx] = item;
    } else {
      this.state.stationNews.unshift(item);
    }
    this.persistToDisk();
    return item;
  }

  public getAdminSettings(): StationAdminSettings | null {
    return this.state.adminSettings;
  }

  public saveAdminSettings(next: StationAdminSettings): StationAdminSettings {
    this.state.adminSettings = next;
    this.persistToDisk();
    return next;
  }
}
