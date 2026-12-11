# GB8 — Internship Management System: Final MySQL Integration & Production Readiness Audit

**Date:** 2026-12-11  
**Official Requirement:** MySQL Database (`PyMySQL` driver)

---

## 1. Database Configuration Audit (Step 1)

| Audit Question | Observed Result |
|---|---|
| **Which database is selected by default?** | **SQLite** (`data/gb8.db`). `USE_MYSQL` defaults to `'0'` in [backend/database/db.py](file:///c:/Users/pradh/OneDrive/Desktop/Internship%20Management%20System/backend/database/db.py#L46), `DATABASE_URL` defaults to `''` in [config.py](file:///c:/Users/pradh/OneDrive/Desktop/Internship%20Management%20System/config.py), and no `.env` file exists in the project root. |
| **Which database is used by the running application?** | **SQLite** (`data/gb8.db`), verified via `GET /api/health` returning `"engine": "sqlite"`. |
| **Actual database driver used** | `sqlite3` (stdlib) for SQLite; `PyMySQL` (`>=1.1.0`) is installed in `.venv` for MySQL. |
| **Is MySQL configured correctly?** | `config.py` defines `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DB`. **Gap found & fixed:** `config.py` previously did not load `.env` files, so setting `USE_MYSQL=1` in `.env` had no effect unless exported in the shell. Added a `.env` loader in `config.py`. |
| **Does the application silently fall back to SQLite?** | **Yes.** In `backend/database/db.py` (`detect_engine()`), if `USE_MYSQL=1` and `pymysql.connect(...)` raises an exception, the app logs a warning and falls back to `_DB_ENGINE = 'sqlite'`. |
| **Are MySQL and SQLite schemas consistent?** | **Yes.** Both `backend/database/schema.sql` (MySQL) and `backend/database/schema_sqlite.sql` (SQLite) define the exact same 11 tables (`users`, `students`, `companies`, `internships`, `applications`, `internship_records`, `certificates`, `notifications`, `contact_messages`, `file_records`, `system_settings`) with matching columns, foreign keys, unique constraints, and indexes. |

### MySQL Code Fix Applied During Audit
- **Atomic MySQL Transactions (`backend/database/db.py`):** Previously, `get_db()` connected to MySQL with `autocommit=True` while `transaction()` yielded the connection without calling `conn.begin()`, `conn.commit()`, or `conn.rollback()`. Updated `transaction()` to disable autocommit, execute `conn.begin()`, commit on success, and rollback on exception before restoring autocommit.

---

## 2. MySQL Connection & Server Verification (Step 2)

- **MySQL Connection Test (`PyMySQL` to `localhost:3306`):** **FAILED / BLOCKED**
  - Error: `pymysql.err.OperationalError: (2003, "Can't connect to MySQL server on 'localhost' (timed out)")`
  - Environment check: No XAMPP (`C:\xampp\mysql\bin\mysqld.exe` not found), MySQL, or MariaDB server is installed or listening on port `3306` on this machine.
- **Tables, Foreign Keys, Indexes, Seed Data, and CRUD on Live MySQL:** **Not executed** because no MySQL server is available in this environment.
- **Tables & Constraints Verified in `backend/database/schema.sql` (Static Audit):**
  - 11 tables with `PRIMARY KEY`, `FOREIGN KEY ... ON DELETE CASCADE` (and `ON DELETE SET NULL` on `file_records.user_id`), `UNIQUE` constraints (`users.email`, `students.user_id`, `companies.user_id`, `uq_student_internship`, `certificates.certificate_no`), and 16 secondary indexes.

---

## 3. Data Persistence & End-to-End Testing (Step 3)

- **Live MySQL End-to-End Tests:** **Not executed** (blocked by absence of a running MySQL server).
- **SQLite Persistence & Regression Suite (`python -m unittest discover -s tests -v`):** **10/10 PASSED** (executed after final `config.py` and `backend/database/db.py` edits; covers record creation, retrieval, update, safe deactivation/deletion, invalid request rejection, restart persistence, session persistence, file upload metadata/retrieval, private file access control, and schema migration preservation).

---

## 4. Frontend / API Integration in Browser (Step 4)

- **Automated Chrome Browser Test:** **BLOCKED**
  - Flask backend (`http://127.0.0.1:5000`) and Vite frontend (`http://127.0.0.1:5174`) were started, and the `browser` subagent attempted to connect via Chrome DevTools.
  - Connection failed with: `Could not find DevToolsActivePort for chrome at C:\Users\pradh\AppData\Local\Google\Chrome\User Data\DevToolsActivePort (ENOENT)` (Chrome remote debugging is not enabled).
  - Note: Frontend `oxlint` (`0` warnings/errors) and `vite build` (`dist/` built cleanly) were verified in the previous cleanup pass, and Flask `test_client()` smoke checks passed for `/api/health`, `/api/public/stats`, `/api/internships`, and demo-login + dashboard endpoints for all 3 roles (`student`, `company`, `admin`).

---

## 5. Security Verification (Step 5)

| Control | Status | Details |
|---|---|---|
| **Secret Key from Environment** | Verified (with dev fallback) | `config.py` now loads `.env` if present and reads `SECRET_KEY` from `os.environ` (falls back to a dev-only placeholder for local startup). |
| **Debug Mode Disabled** | Verified | `app.py` runs with `debug=False`; `backend/app.py` defaults `FLASK_DEBUG` to `False`. |
| **Password Hashing** | Verified | `werkzeug.security.generate_password_hash` and `check_password_hash` used in `auth_service.py`. |
| **Role-Based Authorization** | Verified | `@role_required('student' | 'company' | 'admin')` and `@login_required` enforced across protected blueprints. |
| **SQL Parameterization** | Verified | All SQL queries in `routes/` and `services/` use `%s` parameterized arguments. |
| **CSRF Protection** | Partial | Session cookies enforce `HttpOnly=True`, `SameSite=Lax`, and CORS is restricted to `localhost`/`127.0.0.1` ports `5173`/`3000`. Explicit per-request CSRF tokens are not implemented. |
| **Upload Validation & Access Control** | Verified | `file_service.py` enforces extension allowlists, `secure_filename` + UUID prefixing, path traversal checks, `16 MB` max size, and `can_access_file()` ownership/role checks on `/api/uploads/...`. |
| **Safe Error Responses** | Verified | `/api/health` and registration errors log details server-side without returning raw exception strings to clients. |

---

## 6. Remaining Limitations & Action Items to Complete MySQL Sign-Off

1. **Install/Start MySQL (XAMPP):** Install or start XAMPP MySQL on `localhost:3306`.
2. **Create `.env`:** Copy `.env.example` to `.env` and set `USE_MYSQL=1` (plus `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB=internship_management`, and a strong `SECRET_KEY`).
3. **Initialize & Seed MySQL:** Run `mysql -u root < backend/database/schema.sql` and `.\.venv\Scripts\python.exe scripts\seed_demo_data.py`, then verify `GET /api/health` reports `"engine": "mysql"`.
4. **Run Live Browser Verification:** Enable Chrome remote debugging (`chrome://inspect/#remote-debugging`) and run the end-to-end React + Flask + MySQL browser walkthrough.
