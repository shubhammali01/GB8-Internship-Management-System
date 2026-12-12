-- Reversible Migration 002 (DOWN): Rollback Migration 002 Columns & Indexes

ALTER TABLE external_internships
  DROP INDEX idx_ext_fingerprint,
  DROP INDEX idx_ext_source_type,
  DROP COLUMN stipend_max,
  DROP COLUMN stipend_min,
  DROP COLUMN posted_at,
  DROP COLUMN data_fingerprint,
  DROP COLUMN source_type;
