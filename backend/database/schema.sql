-- ============================================================
-- GB8 - Internship Management System (IMS)
-- Database Schema for Python / MySQL Architecture
-- ============================================================

CREATE DATABASE IF NOT EXISTS internship_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE internship_management;

-- ------------------------------------------------------------
-- TABLE: users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120)  NOT NULL,
  email       VARCHAR(180)  NOT NULL UNIQUE,
  password    VARCHAR(255)  NOT NULL,
  role        ENUM('admin','student','company') NOT NULL DEFAULT 'student',
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_role  (role),
  INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: students
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL UNIQUE,
  roll_no       VARCHAR(40),
  mobile        VARCHAR(20),
  college       VARCHAR(180),
  course        VARCHAR(100),
  year          VARCHAR(20),
  skills        TEXT,
  address       TEXT,
  profile_photo VARCHAR(255),
  resume        VARCHAR(255),
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY fk_student_user (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_college (college)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: companies
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS companies (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL UNIQUE,
  company_name  VARCHAR(180) NOT NULL,
  phone         VARCHAR(20),
  website       VARCHAR(255),
  industry      VARCHAR(100),
  address       TEXT,
  description   TEXT,
  logo          VARCHAR(255),
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY fk_company_user (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_industry (industry)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: internships
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS internships (
  id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  company_id           INT UNSIGNED NOT NULL,
  title                VARCHAR(200) NOT NULL,
  description          TEXT         NOT NULL,
  skills               VARCHAR(500),
  duration             VARCHAR(80),
  location             VARCHAR(150),
  start_date           DATE,
  end_date             DATE,
  application_deadline DATE,
  stipend              VARCHAR(80)  DEFAULT 'Unpaid',
  openings             SMALLINT     DEFAULT 1,
  category             VARCHAR(80)  NOT NULL DEFAULT 'Software Development',
  status               ENUM('active','inactive','completed') NOT NULL DEFAULT 'active',
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY fk_internship_company (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  INDEX idx_status   (status),
  INDEX idx_company  (company_id),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: applications
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS applications (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id    INT UNSIGNED NOT NULL,
  internship_id INT UNSIGNED NOT NULL,
  cover_letter  TEXT,
  status        ENUM('pending','approved','rejected','completed') NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  applied_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_internship (student_id, internship_id),
  FOREIGN KEY fk_app_student    (student_id)    REFERENCES students(id)    ON DELETE CASCADE,
  FOREIGN KEY fk_app_internship (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
  INDEX idx_app_status (status),
  INDEX idx_app_student (student_id),
  INDEX idx_app_internship (internship_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: internship_records
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS internship_records (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id     INT UNSIGNED NOT NULL,
  internship_id  INT UNSIGNED NOT NULL,
  application_id INT UNSIGNED NOT NULL,
  start_date     DATE,
  end_date       DATE,
  status         ENUM('ongoing','completed') NOT NULL DEFAULT 'ongoing',
  remarks        TEXT,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY fk_rec_student    (student_id)    REFERENCES students(id)    ON DELETE CASCADE,
  FOREIGN KEY fk_rec_internship (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
  FOREIGN KEY fk_rec_app        (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  INDEX idx_rec_student (student_id),
  INDEX idx_rec_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: certificates
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS certificates (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id      INT UNSIGNED NOT NULL,
  internship_id   INT UNSIGNED NOT NULL,
  application_id  INT UNSIGNED NOT NULL,
  certificate_no  VARCHAR(80)  UNIQUE,
  issue_date      DATE,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY fk_cert_student    (student_id)    REFERENCES students(id)    ON DELETE CASCADE,
  FOREIGN KEY fk_cert_internship (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
  FOREIGN KEY fk_cert_app        (application_id) REFERENCES applications(id) ON DELETE CASCADE,
  INDEX idx_cert_no (certificate_no),
  INDEX idx_cert_student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: notifications
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  message    VARCHAR(500) NOT NULL,
  link       VARCHAR(255),
  is_read    TINYINT(1)  NOT NULL DEFAULT 0,
  created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY fk_notif_user (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user (user_id),
  INDEX idx_notif_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: contact_messages
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  email      VARCHAR(180) NOT NULL,
  subject    VARCHAR(255),
  message    TEXT         NOT NULL,
  status     ENUM('new','read','archived') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_contact_status (status),
  INDEX idx_contact_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: file_records
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS file_records (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED,
  category      VARCHAR(50)  NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(255) NOT NULL,
  storage_path  VARCHAR(500) NOT NULL,
  mime_type     VARCHAR(100),
  file_size     INT UNSIGNED,
  is_public     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY fk_file_user (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_file_user (user_id),
  INDEX idx_file_cat (category),
  INDEX idx_file_stored (stored_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- TABLE: system_settings
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
  `key`       VARCHAR(100) PRIMARY KEY,
  `value`     TEXT NOT NULL,
  description VARCHAR(255),
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
