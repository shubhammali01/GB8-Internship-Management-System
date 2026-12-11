-- ============================================================
-- GB8 - Internship Management System (IMS)
-- SQLite Schema Definition
-- Centralized persistent database for local development and testing
-- ============================================================

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- TABLE: users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL UNIQUE,
    password    TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'student', /* 'admin', 'student', 'company' */
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ------------------------------------------------------------
-- TABLE: students
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL UNIQUE,
    roll_no       TEXT,
    mobile        TEXT,
    college       TEXT,
    course        TEXT,
    year          TEXT,
    skills        TEXT,
    address       TEXT,
    profile_photo TEXT,
    resume        TEXT,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_students_college ON students(college);

-- ------------------------------------------------------------
-- TABLE: companies
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS companies (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER NOT NULL UNIQUE,
    company_name  TEXT NOT NULL,
    phone         TEXT,
    website       TEXT,
    industry      TEXT,
    address       TEXT,
    description   TEXT,
    logo          TEXT,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_companies_industry ON companies(industry);

-- ------------------------------------------------------------
-- TABLE: internships
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS internships (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    company_id           INTEGER NOT NULL,
    title                TEXT NOT NULL,
    description          TEXT NOT NULL,
    skills               TEXT,
    duration             TEXT,
    location             TEXT,
    start_date           DATE,
    end_date             DATE,
    application_deadline DATE,
    stipend              TEXT DEFAULT 'Unpaid',
    openings             INTEGER DEFAULT 1,
    category             TEXT NOT NULL DEFAULT 'Software Development',
    status               TEXT NOT NULL DEFAULT 'active', /* 'active', 'inactive', 'completed' */
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_internships_status ON internships(status);
CREATE INDEX IF NOT EXISTS idx_internships_company ON internships(company_id);
CREATE INDEX IF NOT EXISTS idx_internships_category ON internships(category);

-- ------------------------------------------------------------
-- TABLE: applications
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS applications (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id       INTEGER NOT NULL,
    internship_id    INTEGER NOT NULL,
    cover_letter     TEXT,
    status           TEXT NOT NULL DEFAULT 'pending', /* 'pending', 'approved', 'rejected', 'completed' */
    rejection_reason TEXT,
    applied_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, internship_id),
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id);
CREATE INDEX IF NOT EXISTS idx_applications_internship ON applications(internship_id);

-- ------------------------------------------------------------
-- TABLE: internship_records
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS internship_records (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     INTEGER NOT NULL,
    internship_id  INTEGER NOT NULL,
    application_id INTEGER NOT NULL,
    start_date     DATE,
    end_date       DATE,
    status         TEXT NOT NULL DEFAULT 'ongoing', /* 'ongoing', 'completed' */
    remarks        TEXT,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_records_student ON internship_records(student_id);
CREATE INDEX IF NOT EXISTS idx_records_status ON internship_records(status);

-- ------------------------------------------------------------
-- TABLE: certificates
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS certificates (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     INTEGER NOT NULL,
    internship_id  INTEGER NOT NULL,
    application_id INTEGER NOT NULL,
    certificate_no TEXT UNIQUE,
    issue_date     DATE,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_certificates_cert_no ON certificates(certificate_no);
CREATE INDEX IF NOT EXISTS idx_certificates_student ON certificates(student_id);

-- ------------------------------------------------------------
-- TABLE: notifications
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL,
    message    TEXT NOT NULL,
    link       TEXT,
    is_read    INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- ------------------------------------------------------------
-- TABLE: contact_messages (Persists contact form submissions)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    subject    TEXT,
    message    TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'new', /* 'new', 'read', 'archived' */
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);
CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);

-- ------------------------------------------------------------
-- TABLE: file_records (Centralized storage metadata)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS file_records (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id       INTEGER,
    category      TEXT NOT NULL, /* 'document', 'resume', 'avatar', 'logo', 'certificate', 'other' */
    original_name TEXT NOT NULL,
    stored_name   TEXT NOT NULL,
    storage_path  TEXT NOT NULL,
    mime_type     TEXT,
    file_size     INTEGER,
    is_public     INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_files_user ON file_records(user_id);
CREATE INDEX IF NOT EXISTS idx_files_category ON file_records(category);
CREATE INDEX IF NOT EXISTS idx_files_stored ON file_records(stored_name);

-- ------------------------------------------------------------
-- TABLE: system_settings (Application configuration)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
    key         TEXT PRIMARY KEY,
    value       TEXT NOT NULL,
    description TEXT,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
