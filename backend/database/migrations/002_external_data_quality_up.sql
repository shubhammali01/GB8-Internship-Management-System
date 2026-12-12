-- Reversible Migration 002 (UP): Data Quality, Source Type & Deduplication Fingerprint
-- Preserves all existing tables and records.

ALTER TABLE external_internships
  ADD COLUMN source_type VARCHAR(30) NOT NULL DEFAULT 'Government' AFTER source_platform,
  ADD COLUMN data_fingerprint VARCHAR(64) NULL AFTER official_apply_url,
  ADD COLUMN posted_at DATE NULL AFTER application_deadline,
  ADD COLUMN stipend_min DECIMAL(10,2) NULL AFTER stipend_amount,
  ADD COLUMN stipend_max DECIMAL(10,2) NULL AFTER stipend_amount,
  ADD INDEX idx_ext_source_type (source_type),
  ADD INDEX idx_ext_fingerprint (data_fingerprint);
