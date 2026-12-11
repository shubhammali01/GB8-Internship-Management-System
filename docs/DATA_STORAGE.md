# GB8 — Centralized Data Storage & Persistence Architecture

This document details the centralized storage architecture, data flow, file management, and environment configurations for the **GB8 Internship Management System**.

---

## 1. Data Storage Categories & Locations

All application data is strictly partitioned into structured relational data, managed uploaded files, and point-in-time database backups.

| Category | Storage Path / Engine | Purpose | Description |
|---|---|---|---|
| **Relational Database** | `data/gb8.db` (Local SQLite)<br>`DATABASE_URL` (Prod Postgres/MySQL) | Structured Entities | Stores users, profiles, internships, applications, placement logs, certificates, contact inquiries, and file metadata. |
| **Document Uploads** | `storage/uploads/documents/YYYY/MM/` | Private Resumes & Contracts | Uploaded student resumes (PDF/DOC/DOCX). Accessible only by authorized students, reviewing employers, and admins. |
| **Image Uploads** | `storage/uploads/images/YYYY/MM/` | Public Logos & Photos | Profile avatars and company branding logos (PNG, JPG, WEBP). |
| **Certificate Uploads** | `storage/uploads/certificates/YYYY/MM/` | Official Records | Verification certificates generated upon completion of internships. |
| **Uncategorized Uploads**| `storage/uploads/other/YYYY/MM/` | Miscellaneous Files | Supplemental documentation or attachments. |
| **Database Backups** | `storage/backups/` | Point-in-Time Recovery | Timestamped database copies created via the live SQLite backup API (`gb8_YYYY-MM-DD_HHMMSS.db`). |

---

## 2. Request Data Flow & Architecture

All data operations follow a unidirectional, verified transactional pattern between the React frontend, Flask API, and the persistence engine:

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant FE as React Frontend (Vite)
    participant API as Flask Backend (/api/*)
    participant FS as Managed File Service (storage/)
    participant DB as Centralized Database (data/gb8.db)

    User->>FE: Submits Form or Action
    FE->>FE: Client-side validation (types, required fields)
    FE->>API: HTTP Request (JSON or multipart/form-data) with Session Cookie
    API->>API: Authenticate & Authorize (RBAC via session)
    API->>API: Backend validation & sanitization
    alt File Upload Present
        API->>FS: Validate MIME, sanitize filename, write to storage/uploads/<category>/YYYY/MM/<uuid>_<name>
        FS-->>API: Relative storage path & metadata
        API->>DB: INSERT INTO file_records (id, original_name, storage_path, mime_type, file_size, user_id)
    end
    API->>DB: Execute Query / with transaction()
    DB-->>API: Confirmation / Rows
    API-->>FE: Return JSON Response {success: true, data, message}
    FE->>FE: Update React State / Display Feedback (Toast/Alert)
    FE-->>User: Visual Confirmation (Persisted across refreshes & restarts)
```

### Key Principles Enforced:
1. **No Client-Side In-Memory Persistence**: Browser memory (`useState`) and `localStorage` are strictly reflection caches, never the source of truth.
2. **Transaction Atomicity (`transaction()`)**: Multi-step operations (e.g. user creation + student profile insertion, or application status override + placement record insertion) execute inside an atomic context manager. If any query fails, all changes rollback automatically.
3. **Foreign Keys & WAL Mode**: SQLite runs with `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 30000`, and `PRAGMA journal_mode = WAL` to permit high-concurrency read operations while writes are serialized without database locks.

---

## 3. Managed File Storage & Metadata Tracking

### File Storage Pipeline (`backend/services/file_service.py`)
1. **Filename Sanitization**: Original filenames are stripped of dangerous characters and path traversal sequences (`..`, `/`, `\`) using `secure_filename`.
2. **Collision Prevention**: A collision-proof UUID v4 prefix is prepended:
   ```
   <uuid4>_<sanitized_original_filename>
   ```
3. **Partitioned Storage**: Files are categorized and organized into year/month directories:
   ```
   storage/uploads/{category}/{YYYY}/{MM}/{uuid}_{filename}
   ```
4. **Database Record**: Every upload registers an entry in `file_records`:
   - `id`: Unique file UUID.
   - `user_id`: Owning user ID.
   - `original_name`: Safe display name.
   - `storage_path`: Relative portable path (e.g. `storage/uploads/documents/2026/10/...`).
   - `category`: `documents`, `images`, `certificates`, or `other`.
   - `mime_type`: Validated MIME type (e.g., `application/pdf`, `image/png`).
   - `file_size`: Size in bytes.
   - `is_public`: Boolean (`0` for private documents, `1` for public images/logos).
5. **Role-Based File Access (`/api/uploads/<folder>/<filename>`)**:
   - **Public files** (logos, avatars) are served directly.
   - **Private files** (resumes, contracts) require an authenticated session. The server checks that the requester is:
     - The student who owns the resume, OR
     - An employer whose internship the student applied for, OR
     - A system administrator.
   - Direct directory browsing is disabled. Unauthorized requests receive `403 Forbidden`.

---

## 4. Local Development vs. Production Configuration

Configuration is managed dynamically via environment variables (`backend/config.py`):

| Variable | Local Development Default | Production Recommended |
|---|---|---|
| `DATABASE_URL` | Unset (uses SQLite `data/gb8.db`) | `postgresql://user:pass@host:5432/gb8_db` |
| `SECRET_KEY` | `dev-insecure-secret-key-...` | High-entropy 64-character random string |
| `SESSION_COOKIE_SECURE` | `False` (allows HTTP on localhost) | `True` (enforces HTTPS) |
| `SESSION_COOKIE_HTTPONLY` | `True` | `True` |
| `SESSION_COOKIE_SAMESITE` | `Lax` | `Lax` or `Strict` |
| `PERMANENT_SESSION_LIFETIME` | 604800 seconds (7 days) | 604800 seconds (7 days) |
| `STORAGE_BACKEND` | `local` (`storage/uploads`) | `s3` / Managed Object Storage |

---

## 5. Safe Inspection of Stored Data

### Inspecting Local SQLite Database
To safely view records in `data/gb8.db` without corrupting active WAL checkpoints:

```powershell
# Check total record count across key tables
.\.venv\Scripts\python.exe -c "from backend.database.db import query_db; print({t: query_db(f'SELECT COUNT(*) as c FROM {t}')[0]['c'] for t in ['users', 'students', 'companies', 'internships', 'applications', 'contact_messages', 'file_records']})"

# Inspect recent user registrations
.\.venv\Scripts\python.exe -c "from backend.database.db import query_db; print(query_db('SELECT id, email, role, created_at FROM users ORDER BY id DESC LIMIT 5'))"

# Inspect contact messages
.\.venv\Scripts\python.exe -c "from backend.database.db import query_db; print(query_db('SELECT id, name, email, subject, status, created_at FROM contact_messages ORDER BY id DESC LIMIT 5'))"
```

### Inspecting Uploaded Files
```powershell
# List uploaded files
Get-ChildItem -Path storage\uploads -Recurse -File
```
