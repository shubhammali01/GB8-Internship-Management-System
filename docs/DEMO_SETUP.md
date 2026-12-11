# GB8 Internship Management System — Setup & Administration Guide

Comprehensive operational guide for running, configuring, seeding, and troubleshooting the GB8 Internship Management System across development and production environments.

---

## 1. Quick Start (Windows)

The simplest way to start the complete GB8 system (Backend API on `127.0.0.1:5000` + Frontend React on `127.0.0.1:5173`) is to execute the root launcher:

```bat
start_gb8.bat
```

### What `start_gb8.bat` Does:
1. Validates the Python virtual environment at `.venv\Scripts\python.exe`.
2. Validates core project files (`app.py`, `config.py`, `frontend\package.json`) and ensures storage directories exist.
3. Checks if port `5000` is already in use. If not, spawns the backend process and runs a 15-second bounded health check against `/api/health`.
4. Checks if port `5173` is already in use. If not, checks `node_modules` (installs via `npm install` if missing) and spawns the Vite development server.
5. Displays confirmed access URLs and demo credentials.

---

## 2. Manual Startup Commands

If you prefer to start components individually in separate terminals:

### Step A: Virtual Environment & Backend
```powershell
# 1. Activate or invoke virtual environment
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 2. Run database seeding / migration check (idempotent)
.\.venv\Scripts\python.exe scripts\seed_demo_data.py

# 3. Start Backend Flask API on 127.0.0.1:5000
.\.venv\Scripts\python.exe app.py
```

### Step B: Frontend React SPA
```powershell
# Open a second terminal window
cd frontend

# Install Node dependencies (first time only)
npm install

# Start Vite dev server on 127.0.0.1:5173
npm run dev -- --host 127.0.0.1 --port 5173
```

---

## 3. Database Configuration

GB8 features a centralized database architecture with dual-engine support:

### Default Local Development: SQLite
- **Database Engine:** SQLite 3 (WAL mode enabled, foreign keys enforced)
- **Active Path:** `data/gb8.db`
- **Default Config:** Automatically selected when `USE_MYSQL=0` and `DATABASE_URL` is unset or points to SQLite.
- **Initialization:** Non-destructive migrations run automatically on startup (`backend/database/migrations.py`).

### Production / Local MySQL Setup:
To connect GB8 to a MySQL instance (e.g. MySQL 8.0, MariaDB, or XAMPP):

1. **Create the Database:**
   ```sql
   CREATE DATABASE internship_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'gb8_user'@'localhost' IDENTIFIED BY 'YourSecurePassword123!';
   GRANT ALL PRIVILEGES ON internship_management.* TO 'gb8_user'@'localhost';
   FLUSH PRIVILEGES;
   ```

2. **Initialize the Schema:**
   Import the production schema file located at `backend/database/schema.sql`:
   ```bash
   mysql -u gb8_user -p internship_management < backend/database/schema.sql
   ```

3. **Configure Environment Variables (`.env`):**
   Create a `.env` file in the project root:
   ```env
   USE_MYSQL=1
   MYSQL_HOST=localhost
   MYSQL_PORT=3306
   MYSQL_USER=gb8_user
   MYSQL_PASSWORD=YourSecurePassword123!
   MYSQL_DB=internship_management
   ```
   Or specify a unified connection URL:
   ```env
   DATABASE_URL=mysql://gb8_user:YourSecurePassword123!@localhost:3306/internship_management
   ```

4. **Seed Baseline Data:**
   ```bash
   .\.venv\Scripts\python.exe scripts\seed_demo_data.py
   ```

---

## 4. Database Seeding & Schema Migrations

The demo seeder is strictly **idempotent and non-destructive**:
- Safely checks for existing records by unique constraints (user email, company user_id, application student+internship pair).
- Will **never** delete existing records or overwrite user passwords.
- Can be re-executed at any time:

```bash
.\.venv\Scripts\python.exe scripts\seed_demo_data.py
```

### Generated Starter Dataset:
- **1 Administrator:** `admin@ims.com`
- **12 Fictional Students:** Profiles, college affiliations, and technical skill sets.
- **8 Demo Companies:** Across IT, Data & AI, UX Design, DevOps, FinTech, Cybersecurity, Mobile, and Growth Marketing.
- **16 Active Internships:** Across 4 categories ('Software Development', 'Data & AI', 'Design', 'Business & Marketing').
- **32 Applications:** With realistic distribution of `pending`, `approved`, `rejected`, and `completed` statuses.
- **8 Placements:** 4 ongoing internships and 4 completed internships.
- **4 Verified Certificates:** Formally linked to completed placements with unique certificate verification IDs.
- **8 System Notifications:** Role-tailored application alerts and audit summaries.

---

## 5. Health Check Endpoint

GB8 provides a dedicated health check endpoint at `GET /api/health`:

**Success Response (`200 OK`):**
```json
{
  "status": "healthy",
  "database": "connected",
  "engine": "sqlite",
  "timestamp": "2026-10-26T08:08:52.972978+00:00"
}
```

**Unhealthy Response (`503 Service Unavailable`):**
```json
{
  "status": "unhealthy",
  "database": "disconnected",
  "error": "connection refused / database file locked",
  "timestamp": "2026-10-26T08:08:52.972978+00:00"
}
```

---

## 6. Troubleshooting Common Issues

### Issue 1: `ECONNREFUSED 127.0.0.1:5000` in Frontend Terminal
- **Root Cause:** The backend server process is not running on port 5000.
- **Remedy:** 
  1. Open a terminal and run `.\.venv\Scripts\python.exe app.py`.
  2. If an error appears, verify that `config.py` is accessible and `data/gb8.db` is not open in exclusive write-lock by an external editor.
  3. Verify port 5000 is not blocked by another process using `Get-NetTCPConnection -LocalPort 5000`.

### Issue 2: Login Fails with "Invalid email address or password"
- **Remedy:** Ensure the demo seed script has run:
  ```bash
  .\.venv\Scripts\python.exe scripts\seed_demo_data.py
  ```
- Refer to `docs/DEMO_ACCOUNTS.md` for exact credentials (`Student@123`, `Company@123`, `Admin@123`).

### Issue 3: Company Login Shows "Account has been deactivated"
- **Remedy:** Ensure `is_active = 1` for the company account. The seed script automatically resets demo accounts to active status upon execution.

### Issue 4: Vite Proxy Fails
- Ensure Vite is proxying to `http://127.0.0.1:5000` (defined in `frontend/vite.config.js`).
- Verify backend is listening on `127.0.0.1:5000` rather than `localhost` exclusively.

---

## 7. Switching to Production Safely

Before deploying to a public server or staging environment:

1. **Set `SECRET_KEY`:** Set a cryptographically random string (e.g., `openssl rand -hex 32`) in `.env`.
2. **Disable Debug Mode:** Ensure `FLASK_DEBUG=False`.
3. **Use a Production WSGI Server:** Replace `app.run()` with a WSGI server like `gunicorn` (Linux) or `waitress` (Windows):
   ```bash
   pip install waitress
   waitress-serve --port=5000 app:app
   ```
4. **Build Frontend Bundle:**
   ```bash
   cd frontend
   npm run build
   ```
   Deploy the `frontend/dist` folder to Nginx, Apache, or serve it via a static web server.
5. **Secure Cookies:** In production with HTTPS, enable `SESSION_COOKIE_SECURE = True`.
6. **Disable Demo Login Routes:** Remove or comment out the `/api/auth/demo-login/<role>` route or guard it with `FLASK_ENV == 'development'`.
