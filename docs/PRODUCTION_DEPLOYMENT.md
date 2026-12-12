# GB8 — Production Deployment Guide (Vercel + Railway + MySQL 8.0)

## 1. Architecture Overview

- **Frontend:** React + Vite SPA hosted on **Vercel** (`Root Directory: frontend`)
- **Backend:** Python Flask REST API hosted on **Railway** (`Root Directory: .`, WSGI target: `app:app` via Gunicorn)
- **Database:** **MySQL 8.0** (Railway MySQL plugin, `USE_MYSQL=1` mandatory — no SQLite fallback)
- **Storage:** Railway Persistent Volume mounted at `/data` (`STORAGE_DIR=/data/storage`)

---

## 2. Railway Backend Configuration

| Setting | Value |
|---|---|
| **Root Directory** | `.` |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `gunicorn --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 120 app:app` *(also defined in `Procfile`)* |
| **Health Check Path** | `/api/health` (and `/api/health/db` for table-count verification) |
| **Volume Mount Path** | `/data` (with `STORAGE_DIR=/data/storage`) |

### Required Railway Environment Variables
```ini
USE_MYSQL=1
FLASK_ENV=production
FLASK_DEBUG=False
SECRET_KEY=<generate-strong-64-char-random-secret>
FRONTEND_URL=https://<your-exact-vercel-domain>
STORAGE_DIR=/data/storage

# Optional: Scheduled external internship sync inside backend (or use Railway Cron)
ENABLE_BACKGROUND_SYNC=1
SYNC_INTERVAL_HOURS=6

# Optional: AI-assisted categorization/skill normalization (deterministic fallback if omitted)
# GEMINI_API_KEY=<your-key>
```
Link the Railway MySQL plugin so `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, and `MYSQLDATABASE` are injected automatically.

---

## 3. Vercel Frontend Configuration

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:**
  - `VITE_API_URL` = `https://<your-railway-backend-domain>` *(no trailing `/api` or `/`)*

---

## 4. Safe MySQL Database Export, Import & Migration Procedure

### Option A — Migrate Existing Local `internship_management` Data (Preserving IDs, FKs & Password Hashes)
1. **Export from local MySQL 8.0 (Windows PowerShell):**
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe" `
     -h 127.0.0.1 -P 3306 -u root -p `
     --single-transaction --routines --triggers --set-gtid-purged=OFF `
     --no-create-db internship_management > "storage\backups\local_export.sql"
   ```
2. **Import into Railway MySQL (using Railway public/private MySQL credentials):**
   ```powershell
   mysql -h <MYSQLHOST> -P <MYSQLPORT> -u <MYSQLUSER> -p<MYSQLPASSWORD> <MYSQLDATABASE> < "storage\backups\local_export.sql"
   ```
3. **Verify schema migrations (idempotent):**
   ```bash
   railway run python -c "from backend.database.db import get_db; from backend.database.migrations import apply_mysql_migrations; from backend.app import app; app.app_context().push(); apply_mysql_migrations(get_db())"
   ```

### Option B — Fresh Production Schema Setup (No Demo Data)
```bash
railway run python scripts/init_mysql_schema.py
railway run python -c "from backend.database.db import get_db; from backend.database.migrations import apply_mysql_migrations; from backend.app import app; app.app_context().push(); apply_mysql_migrations(get_db())"
```

---

## 5. Scheduled External Internship Sync (Independent of Laptop)

Either:
- **In-Process Scheduler:** Set `ENABLE_BACKGROUND_SYNC=1` and `SYNC_INTERVAL_HOURS=6` on the Railway backend service, **or**
- **Railway Cron Service:** Create a scheduled job running every 6 hours (`0 */6 * * *`) with command:
  ```bash
  python scripts/sync_external_internships.py
  ```

---

## 6. Verification Checklist (Post-Deploy)

1. `GET https://<railway-domain>/api/health` → `200` with `"engine": "mysql"`, `"status": "healthy"`.
2. `GET https://<railway-domain>/api/health/db` → `200` with `"engine": "mysql"`, `"tables_count": 13`.
3. Open `https://<vercel-domain>/internships` → confirm approved listings load from Railway MySQL.
4. Register / login / upload resume / apply → verify persistence across page refresh and admin dashboard counts.

---

## 7. Rollback Procedure

1. **Application Rollback:** In Railway / Vercel dashboard, redeploy the previous working deployment snapshot.
2. **Schema Rollback (External Tables Only — Preserves Core 11 Tables):**
   - Roll back Migration 002: execute `backend/database/migrations/002_external_data_quality_down.sql`.
   - Roll back Migration 001: execute `backend/database/migrations/001_external_internships_down.sql`.
3. **Database Data Rollback:** Restore from your pre-deployment `mysqldump` snapshot (`storage/backups/local_export.sql`).

---

## 8. Troubleshooting

- **Cookies / Auth Not Persisting Across Vercel & Railway:** Verify `FLASK_ENV=production` is set on Railway (enables `SESSION_COOKIE_SAMESITE=None` and `SESSION_COOKIE_SECURE=True`) and `FRONTEND_URL` matches your exact `https://...vercel.app` origin without a trailing slash.
- **`403 CSRF Error` on Mutations:** Ensure `CORS_ORIGINS` / `FRONTEND_URL` is set and `X-CSRF-Token` is allowed (`allow_headers=['Content-Type', 'X-CSRF-Token']` is already configured in `backend/app.py`).
- **Startup Crash When MySQL Is Unreachable:** Intentional — when `USE_MYSQL=1`, the backend refuses to fall back to SQLite. Verify `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, and `MYSQLDATABASE` in Railway.
