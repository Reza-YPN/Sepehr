-- ============================================================================
-- SEPEHR / POLICE-E MAN — RELATIONAL DATABASE SCHEMA (PostgreSQL / SQLite)
-- ============================================================================
-- قابل اجرا روی PostgreSQL 15+ (با قابلیت تغییر جزئی نوع‌ها برای MySQL / SQLite)
-- شامل جداول پرونده‌ها، محاسبه و ثبت مراجعات حضوری/تماس‌ها، تاریخچه، گواهی‌ها،
-- اخبار کلانتری، تنظیمات ادمین کل و ثبت وقایع حسابرسی (Audit Log).

CREATE TABLE IF NOT EXISTS sepehr_cases (
  id VARCHAR(96) PRIMARY KEY,
  tracking_code VARCHAR(64) NOT NULL UNIQUE,
  case_type_code VARCHAR(16),
  title VARCHAR(255) NOT NULL,
  station_name VARCHAR(160) NOT NULL,
  current_unit VARCHAR(200),
  target_referral_unit VARCHAR(200),
  assigned_department_id VARCHAR(64),
  assigned_department_label VARCHAR(160),
  assigned_officer_role VARCHAR(64),
  case_class VARCHAR(32), -- 'class_21' | 'class_7' | 'specialized_police'
  is_110_report BOOLEAN NOT NULL DEFAULT FALSE,
  case_110_news_code VARCHAR(48),
  forensic_stage VARCHAR(48),
  citizen_attendance_survey_status VARCHAR(32), -- 'pending' | 'confirmed_visit' | 'confirmed_remote'
  status VARCHAR(24) NOT NULL DEFAULT 'active', -- 'active' | 'closed' | 'withdrawn'
  preliminary_status VARCHAR(32) NOT NULL DEFAULT 'pending_station',
  stage_label TEXT NOT NULL,
  source VARCHAR(16) NOT NULL DEFAULT 'app', -- 'app' | 'manual'
  citizen_national_id VARCHAR(20),
  citizen_full_name VARCHAR(160),
  citizen_mobile VARCHAR(32),
  payload_json TEXT NOT NULL,
  created_at_persian VARCHAR(24) NOT NULL,
  created_at_ts BIGINT NOT NULL,
  updated_at_ts BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sepehr_cases_tracking ON sepehr_cases(tracking_code);
CREATE INDEX IF NOT EXISTS idx_sepehr_cases_station ON sepehr_cases(station_name);
CREATE INDEX IF NOT EXISTS idx_sepehr_cases_nid ON sepehr_cases(citizen_national_id);
CREATE INDEX IF NOT EXISTS idx_sepehr_cases_status ON sepehr_cases(status, preliminary_status);

-- جدول کلیدی محاسبه و ثبت مراجعات حضوری و تماس‌های تلفنی مأمور و شهروند
CREATE TABLE IF NOT EXISTS case_attendance_events (
  id VARCHAR(96) PRIMARY KEY,
  case_id VARCHAR(96) NOT NULL REFERENCES sepehr_cases(id) ON DELETE CASCADE,
  tracking_code VARCHAR(64) NOT NULL,
  station_name VARCHAR(160) NOT NULL,
  event_type VARCHAR(40) NOT NULL, -- 'officer_in_person_request' | 'officer_phone_call' | 'citizen_reported_visit' | 'citizen_confirmed_remote'
  reason_category VARCHAR(180) NOT NULL,
  reason_detail TEXT,
  recorded_by_role VARCHAR(64) NOT NULL,
  recorded_by_name VARCHAR(160) NOT NULL,
  recorded_by_unit VARCHAR(180) NOT NULL,
  persian_date VARCHAR(24) NOT NULL,
  persian_time VARCHAR(16) NOT NULL,
  created_at_ts BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_attendance_case ON case_attendance_events(case_id);
CREATE INDEX IF NOT EXISTS idx_attendance_type ON case_attendance_events(event_type);
CREATE INDEX IF NOT EXISTS idx_attendance_station ON case_attendance_events(station_name);
CREATE INDEX IF NOT EXISTS idx_attendance_reason ON case_attendance_events(reason_category);

CREATE TABLE IF NOT EXISTS case_timeline_events (
  id VARCHAR(96) PRIMARY KEY,
  case_id VARCHAR(96) NOT NULL REFERENCES sepehr_cases(id) ON DELETE CASCADE,
  persian_date VARCHAR(24) NOT NULL,
  persian_time VARCHAR(16) NOT NULL,
  title VARCHAR(255) NOT NULL,
  unit VARCHAR(180) NOT NULL,
  action_status VARCHAR(48) NOT NULL,
  description TEXT NOT NULL,
  created_at_ts BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS case_certificates (
  id VARCHAR(96) NOT NULL,
  case_id VARCHAR(96) NOT NULL REFERENCES sepehr_cases(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  requested BOOLEAN NOT NULL DEFAULT TRUE,
  issued BOOLEAN NOT NULL DEFAULT FALSE,
  certificate_code VARCHAR(64),
  issued_at VARCHAR(32),
  recipient_authority VARCHAR(200),
  PRIMARY KEY (id, case_id)
);

CREATE TABLE IF NOT EXISTS station_news (
  id VARCHAR(96) PRIMARY KEY,
  kind VARCHAR(16) NOT NULL, -- 'normal' | 'important'
  title VARCHAR(255) NOT NULL,
  summary TEXT NOT NULL,
  location VARCHAR(255),
  reported_by VARCHAR(180) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'new_chief',
  judicial_note TEXT,
  created_at_persian VARCHAR(48) NOT NULL,
  created_at_ts BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS station_admin_settings (
  station_id VARCHAR(64) PRIMARY KEY,
  chief_present BOOLEAN NOT NULL DEFAULT TRUE,
  deputy_present BOOLEAN NOT NULL DEFAULT TRUE,
  duty_officer_acting_all BOOLEAN NOT NULL DEFAULT FALSE,
  fallback_routing_role VARCHAR(64) NOT NULL DEFAULT 'referral_officer',
  settings_json TEXT NOT NULL,
  updated_at_ts BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(96) PRIMARY KEY,
  actor_role VARCHAR(64) NOT NULL,
  actor_name VARCHAR(160) NOT NULL,
  action VARCHAR(96) NOT NULL,
  target_case_id VARCHAR(96),
  metadata_json TEXT,
  created_at_ts BIGINT NOT NULL
);
