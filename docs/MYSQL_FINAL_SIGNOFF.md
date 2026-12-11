# GB8 — Internship Management System: MySQL Finalization Sign-Off

**Date:** 2026-12-11  
**Status:** **CODE READY — LIVE MYSQL VERIFICATION PENDING (No MySQL Server Running on `localhost:3306`)**

---

## 1. Mandatory MySQL Enforcement (Requirements 1–4, 9)

- **No Silent Fallback (`backend/database/db.py` & `backend/database/seed.py`):**
  - `detect_engine(force_refresh=False)` now checks `DATABASE_URL` first (for explicit test overrides such as `sqlite:///...`), then checks `USE_MYSQL`.
  - When `USE_MYSQL=1` (or `true`/`yes`), `detect_engine()` returns `'mysql'` unconditionally and **never** falls back to SQLite.
  - If `pymysql.connect(...)` fails in `get_db()` or `run_seed()`, a clear `RuntimeError` is raised detailing the target host, port, database, and `.env` / XAMPP troubleshooting guidance.
  - `create_app()` in `backend/app.py` fails fast on startup if `detect_engine() == 'mysql'` and the database connection fails.
- **SQLite Preservation:**
  - `data/gb8.db` was not deleted, truncated, or overwritten. SQLite remains available when `USE_MYSQL=0` or `DATABASE_URL=sqlite:///...` (used by `tests/test_persistence.py`).

---

## 2. Explicit CSRF Protection (Requirement 11)

- **Backend (`backend/app.py` & `backend/routes/auth.py`):**
  - `_set_user_session()` generates a per-session `secrets.token_urlsafe(32)` `csrf_token`.
  - `GET /api/auth/csrf-token` issues/returns a session CSRF token; `after_request` syncs a `SameSite=Lax` `csrf_token` cookie; `login`, `register`, `demo-login`, and `/me` also include `csrf_token` in their JSON response.
  - `before_request` (`verify_csrf_token`) validates `X-CSRF-Token` using `secrets.compare_digest` on all cookie-authenticated (`'user_id' in session`) `POST`, `PUT`, `PATCH`, and `DELETE` requests to `/api/*`, returning `403` (`CSRF Error`) if missing or invalid.
- **Frontend (`frontend/src/services/api.js`):**
  - `request()` automatically attaches `X-CSRF-Token` (from memory, `csrf_token` cookie, or `GET /api/auth/csrf-token`) on all `POST`, `PUT`, `PATCH`, and `DELETE` calls.
- **Design Preservation (Requirement 10):** Zero UI, layout, or CSS changes were made.

---

## 3. Automated Test & Build Results (Requirement 12)

All checks below were executed after the final code edits:

| Check | Command | Result |
|---|---|---|
| Python syntax check | `.\.venv\Scripts\python.exe -m compileall -q app.py config.py backup.py backend scripts tests` | **Passed** (exit code `0`) |
| Persistence, CSRF & MySQL-mode unit tests | `.\.venv\Scripts\python.exe -m unittest discover -s tests -v` | **12/12 Passed** (`OK` in 4.710s), including `test_11_csrf_protection_enforced` and `test_12_mandatory_mysql_no_silent_fallback` |
| Frontend linter | `cd frontend && npm run lint` (`oxlint`) | **Passed** (`0` warnings, `0` errors across 53 files) |
| Frontend production build | `cd frontend && npm run build` (`vite build`) | **Passed** (`77 modules transformed` in 190ms) |

---

## 4. Live MySQL & Browser Verification Status (Requirements 5–8)

**Live MySQL integration is NOT signed off yet** because no MySQL/XAMPP server is installed or running in this environment:

- **MySQL Connectivity Test (`PyMySQL` -> `localhost:3306`):** Failed with `pymysql.err.OperationalError: (2003, "Can't connect to MySQL server on 'localhost' (timed out)")`.
- **Requirements 5–7 (Verify 11 MySQL tables, run live MySQL CRUD, and verify full workflows against MySQL):** **Not executed** (blocked by missing MySQL server).
- **Requirement 8 (Live React + Flask browser verification):** **Blocked** (`DevToolsActivePort` missing because Chrome remote debugging is not enabled).

### Exact Steps to Complete Final Live Sign-Off on Target Machine
1. Start XAMPP MySQL on `localhost:3306`.
2. Copy `.env.example` to `.env`, set `USE_MYSQL=1`, and configure `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB=internship_management`, and `SECRET_KEY`.
3. Import schema & seed demo data:
   ```powershell
   mysql -u root < backend\database\schema.sql
   .\.venv\Scripts\python.exe scripts\seed_demo_data.py
   ```
4. Start the app (`start_gb8.bat`) and verify `GET http://127.0.0.1:5000/api/health` returns `"engine": "mysql"`.
5. Run through Student, Company, and Admin flows in the browser at `http://127.0.0.1:5173`.
