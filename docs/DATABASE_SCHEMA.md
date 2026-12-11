# GB8 — Database Schema & Entity Relationship Documentation

This document describes the relational database schema implemented in **GB8 Internship Management System** (located locally at `data/gb8.db` and compatible with MySQL / PostgreSQL for production deployments).

---

## 1. Schema Overview & Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o| students : "1:1 profile"
    users ||--o| companies : "1:1 profile"
    users ||--o{ notifications : "receives"
    users ||--o{ file_records : "owns"
    companies ||--o{ internships : "publishes"
    students ||--o{ applications : "submits"
    internships ||--o{ applications : "receives"
    students ||--o{ internship_records : "participates in"
    internships ||--o{ internship_records : "placed in"
    students ||--o{ certificates : "awarded to"
    internships ||--o{ certificates : "certified for"
    users ||--o{ contact_messages : "submits (optional)"
```

---

## 2. Table Specifications & Application Feature Mapping

### 2.1 `users`
*Core authentication and role-based access control table.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique user identifier. |
| `email` | VARCHAR(120) | UNIQUE, NOT NULL | Login email address. |
| `password_hash` | VARCHAR(255) | NOT NULL | Werkzeug scrypt salted password hash. |
| `role` | VARCHAR(20) | NOT NULL | User role: `'admin'`, `'student'`, `'company'`. |
| `is_active` | BOOLEAN / TINYINT | DEFAULT 1 | Account active/disabled status flag. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Account creation timestamp. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last profile update timestamp. |

*Used by:*
- Authentication (`/api/auth/login`, `/api/auth/register`, `/api/auth/me`)
- Admin user management (`/api/admin/users`, `/api/admin/users/<id>/status`)
- Demo access switchers (`/api/auth/demo-login`)

---

### 2.2 `students`
*Extended personal and academic profiles for student users.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique student profile record ID. |
| `user_id` | INTEGER / INT | UNIQUE, NOT NULL, FK -> `users(id)` ON DELETE CASCADE | Associated user account. |
| `first_name` | VARCHAR(60) | NOT NULL | First name. |
| `last_name` | VARCHAR(60) | NOT NULL | Last name. |
| `roll_number` | VARCHAR(30) | UNIQUE, NOT NULL | University student roll / registration number. |
| `department` | VARCHAR(80) | NOT NULL | Academic branch (e.g. Computer Science, Mechanical). |
| `batch` | VARCHAR(20) | NOT NULL | Graduation batch year (e.g., `'2025'`). |
| `cgpa` | DECIMAL(3,2) | NOT NULL | Cumulative Grade Point Average (0.00 - 10.00). |
| `resume_url` | VARCHAR(255) | NULL | Relative storage key to the latest uploaded resume. |
| `skills` | TEXT | NULL | Comma-separated or serialized list of technical skills. |
| `phone` | VARCHAR(20) | NULL | Contact phone number. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation timestamp. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Modification timestamp. |

*Used by:*
- Student profile editor (`/api/student/profile`)
- Internship application verification (`/api/student/applications`)
- Admin student directories & employer applicant reviews

---

### 2.3 `companies`
*Corporate partner profiles and contact details.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique company record ID. |
| `user_id` | INTEGER / INT | UNIQUE, NOT NULL, FK -> `users(id)` ON DELETE CASCADE | Associated user account. |
| `company_name` | VARCHAR(120) | NOT NULL | Registered name of the company. |
| `website` | VARCHAR(200) | NULL | Official website URL. |
| `location` | VARCHAR(120) | NOT NULL | Corporate headquarters or office city. |
| `industry` | VARCHAR(80) | NOT NULL | Domain/industry sector (e.g. Fintech, Healthcare). |
| `description` | TEXT | NULL | Company overview and mission. |
| `logo_url` | VARCHAR(255) | NULL | Relative storage key to the uploaded corporate logo. |
| `contact_person` | VARCHAR(80) | NOT NULL | Primary hiring contact representative. |
| `contact_phone` | VARCHAR(20) | NULL | HR contact phone number. |
| `status` | VARCHAR(20) | DEFAULT 'pending' | Verification status: `'pending'`, `'approved'`, `'rejected'`. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation timestamp. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Modification timestamp. |

*Used by:*
- Company registration & profile updates (`/api/company/profile`)
- Admin employer approval workflow (`/api/admin/companies/<id>/verify`)
- Public recruiter directories

---

### 2.4 `internships`
*Internship opportunity postings published by companies.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique opportunity ID. |
| `company_id` | INTEGER / INT | NOT NULL, FK -> `companies(id)` ON DELETE CASCADE | Publishing company ID. |
| `title` | VARCHAR(150) | NOT NULL | Role title (e.g., Software Engineering Intern). |
| `description` | TEXT | NOT NULL | Detailed role description and responsibilities. |
| `requirements` | TEXT | NULL | Minimum qualifications and skill criteria. |
| `location` | VARCHAR(120) | NOT NULL | Work location (e.g. Remote, Hybrid, Bangalore). |
| `stipend` | VARCHAR(60) | DEFAULT 'Unpaid' | Monthly stipend or compensation info. |
| `duration` | VARCHAR(60) | NOT NULL | Program length (e.g., 3 Months, 6 Months). |
| `type` | VARCHAR(20) | DEFAULT 'full-time' | Work commitment (`'full-time'`, `'part-time'`). |
| `deadline` | DATE | NOT NULL | Application deadline date. |
| `openings` | INT | DEFAULT 1 | Total candidate quota. |
| `status` | VARCHAR(20) | DEFAULT 'open' | Status: `'open'`, `'closed'`, `'archived'`. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Posting timestamp. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Modification timestamp. |

*Used by:*
- Public opportunity discovery (`/api/public/internships`, `/api/public/internships/<id>`)
- Company opportunity management (`/api/company/internships`)
- Student application workflow

---

### 2.5 `applications`
*Student applications submitted for internships.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique application submission ID. |
| `student_id` | INTEGER / INT | NOT NULL, FK -> `students(id)` ON DELETE CASCADE | Applying student. |
| `internship_id`| INTEGER / INT | NOT NULL, FK -> `internships(id)` ON DELETE CASCADE | Target opportunity. |
| `resume_url` | VARCHAR(255) | NOT NULL | Specific resume version submitted with application. |
| `cover_letter`| TEXT | NULL | Statement of interest. |
| `status` | VARCHAR(20) | DEFAULT 'pending' | Status: `'pending'`, `'reviewing'`, `'shortlisted'`, `'accepted'`, `'rejected'`. |
| `notes` | TEXT | NULL | Reviewer notes or remarks. |
| `applied_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Submission timestamp. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Status change timestamp. |

*Constraints:* `UNIQUE(student_id, internship_id)` ensures a student cannot apply twice to the same posting.

*Used by:*
- Student application tracking (`/api/student/applications`)
- Employer candidate review & status changes (`/api/company/applications/<id>/status`)
- Admin application override (`/api/admin/applications/<id>/override`)

---

### 2.6 `internship_records`
*Active and completed placement tracking records.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique record ID. |
| `student_id` | INTEGER / INT | NOT NULL, FK -> `students(id)` ON DELETE CASCADE | Placed student. |
| `internship_id`| INTEGER / INT | NOT NULL, FK -> `internships(id)` ON DELETE CASCADE | Associated opportunity. |
| `start_date` | DATE | NOT NULL | Official start date. |
| `end_date` | DATE | NOT NULL | Scheduled or actual end date. |
| `status` | VARCHAR(20) | DEFAULT 'active' | Placement status: `'active'`, `'completed'`, `'terminated'`. |
| `performance_score` | DECIMAL(3,2) | NULL | Evaluation score out of 5.0 or 10.0. |
| `feedback` | TEXT | NULL | Employer performance evaluation. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation timestamp. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last update timestamp. |

*Used by:*
- Student "My Internship" live progress view (`/api/student/internship-record`)
- Employer evaluation submission (`/api/company/internships/<id>/complete`)
- Placement office tracking & reporting

---

### 2.7 `certificates`
*Verified credentials issued upon successful internship completion.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Unique certificate record ID. |
| `student_id` | INTEGER / INT | NOT NULL, FK -> `students(id)` ON DELETE CASCADE | Recipient student. |
| `internship_id`| INTEGER / INT | NOT NULL, FK -> `internships(id)` ON DELETE CASCADE | Associated internship. |
| `certificate_number` | VARCHAR(60) | UNIQUE, NOT NULL | Verifiable serial identifier (e.g. `CERT-2026-XXXX`). |
| `issue_date` | DATE | NOT NULL | Issuance date. |
| `certificate_url` | VARCHAR(255) | NOT NULL | Secure storage path to generated certificate document. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Creation timestamp. |

*Used by:*
- Student certificate download & portfolio (`/api/student/certificates`)
- Public verification portal (`/api/public/verify/<cert_number>`)

---

### 2.8 `notifications`
*System alerts and activity updates dispatched to users.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Notification ID. |
| `user_id` | INTEGER / INT | NOT NULL, FK -> `users(id)` ON DELETE CASCADE | Recipient user ID. |
| `title` | VARCHAR(120) | NOT NULL | Short summary header. |
| `message` | TEXT | NOT NULL | Body text describing event. |
| `type` | VARCHAR(20) | DEFAULT 'info' | Alert style: `'info'`, `'success'`, `'warning'`, `'alert'`. |
| `is_read` | BOOLEAN / TINYINT | DEFAULT 0 | Read receipt flag. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp sent. |

*Used by:*
- Top navigation notification bell & drawer (`/api/public/notifications`, `/api/public/notifications/<id>/read`)

---

### 2.9 `contact_messages`
*Inquiries and messages submitted from the public contact form.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER / INT | PRIMARY KEY AUTOINCREMENT | Inbound inquiry ID. |
| `name` | VARCHAR(120) | NOT NULL | Contact person's full name. |
| `email` | VARCHAR(120) | NOT NULL | Contact person's return email. |
| `subject` | VARCHAR(200) | NOT NULL | Inquiry subject. |
| `message` | TEXT | NOT NULL | Message body. |
| `status` | VARCHAR(20) | DEFAULT 'new' | Management status: `'new'`, `'read'`, `'resolved'`. |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Submission timestamp. |

*Used by:*
- Public contact form (`/api/public/contact`)
- Admin inquiries dashboard (`/api/admin/contact-messages`)

---

### 2.10 `file_records`
*Centralized registry and metadata index for all uploaded files.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | VARCHAR(36) | PRIMARY KEY | Unique UUID v4 identifying the file. |
| `user_id` | INTEGER / INT | NULL, FK -> `users(id)` ON DELETE SET NULL | Uploader / owner user ID. |
| `original_name`| VARCHAR(255) | NOT NULL | Original sanitized client filename. |
| `storage_path`| VARCHAR(500) | NOT NULL | Relative storage path (`storage/uploads/...`). |
| `category` | VARCHAR(50) | NOT NULL | Upload category (`documents`, `images`, `certificates`, `other`). |
| `mime_type` | VARCHAR(100) | NOT NULL | Validated MIME type (e.g. `application/pdf`). |
| `file_size` | INTEGER / BIGINT | NOT NULL | File size in bytes. |
| `is_public` | BOOLEAN / TINYINT | DEFAULT 0 | Access control flag (`0` = private, `1` = public). |
| `created_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Upload timestamp. |

*Used by:*
- Managed file upload pipeline (`backend/services/file_service.py`)
- Authorized file retrieval endpoint (`/api/uploads/<folder>/<filename>`)

---

### 2.11 `system_settings`
*Persistent key-value configuration repository for the application.*

| Column | Type | Constraints | Description |
|---|---|---|---|
| `key` | VARCHAR(100) | PRIMARY KEY | Configuration setting name (e.g. `site_name`, `allow_registrations`). |
| `value` | TEXT | NOT NULL | Value or JSON configuration payload. |
| `description` | VARCHAR(255) | NULL | Human-readable explanation of setting. |
| `updated_at` | DATETIME / TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Last modification timestamp. |

*Used by:*
- Admin system settings panel (`/api/admin/settings`)
