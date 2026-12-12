-- Reversible Migration 001 (DOWN): Rollback External Internship Tables Only
-- Never touches the original 11 core tables.

DROP TABLE IF EXISTS external_import_logs;
DROP TABLE IF EXISTS external_internships;
