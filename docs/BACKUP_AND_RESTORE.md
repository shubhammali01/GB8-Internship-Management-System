# GB8 — Database Backup, Recovery & Maintenance Procedures

This guide provides operational runbooks for backup creation, point-in-time recovery, test verification, and full-stack deployment commands for the **GB8 Internship Management System**.

---

## 1. Automated SQLite Live Backup Utility

The application includes a specialized CLI backup manager located at `backup.py` (and `backend/database/backup.py`). 

It utilizes SQLite's native online backup API (`sqlite3.Connection.backup()`). This ensures that backups are **safe to perform while the application is actively serving read and write traffic**, without locking out users or risking database corruption from partial writes.

### 1.1 Creating a Backup
Backups are saved by default into `storage/backups/` and given a timestamped filename: `gb8_YYYY-MM-DD_HHMMSS.db`.

```powershell
# Run the backup tool using the project virtual environment
.\.venv\Scripts\python.exe backup.py create
```

**Output Example:**
```
[INFO] Backing up SQLite database from data\gb8.db to storage\backups\gb8_2026-10-25_195636.db...
[SUCCESS] Live SQLite backup successfully created: storage\backups\gb8_2026-10-25_195636.db (Size: 131,072 bytes)
[SUCCESS] Database integrity check passed: ok
```

### 1.2 Listing Existing Backups
To view all available backup snapshots along with their file sizes and timestamps:

```powershell
.\.venv\Scripts\python.exe backup.py list
```

**Output Example:**
```
Available Backups (1 found in storage\backups):
--------------------------------------------------------------------------------
Name                                     Size (KB)       Created
--------------------------------------------------------------------------------
gb8_2026-10-25_195636.db                 128.00 KB       2026-10-25 19:56:36
--------------------------------------------------------------------------------
```

---

## 2. Point-in-Time Database Restoration Procedure

> [!CAUTION]
> Restoring a backup overwrites the current active database (`data/gb8.db`). Always ensure the application backend server is stopped before performing a manual restore. The backup utility automatically takes a pre-restore safety snapshot before applying the restore.

### 2.1 Restoring from a Selected Backup File

To restore a specific backup snapshot:

```powershell
# 1. Stop the backend server if running (Ctrl+C in terminal)

# 2. Run the restore command with the backup file name
.\.venv\Scripts\python.exe backup.py restore gb8_2026-10-25_195636.db
```

**What the restore process does automatically:**
1. Verifies that the requested backup file exists and passes SQLite integrity checks (`PRAGMA integrity_check`).
2. Creates an automatic pre-restore safety copy of your current active database (`gb8_pre_restore_safety_YYYY-MM-DD_HHMMSS.db`).
3. Restores the database and removes stale SQLite journal/WAL files (`data/gb8.db-wal` and `data/gb8.db-shm`).
4. Re-enables WAL mode (`PRAGMA journal_mode = WAL`) and foreign key constraints on the restored database.

---

## 3. Production Database Backup Strategy (PostgreSQL / MySQL)

When deployed in production using `DATABASE_URL`:

### PostgreSQL (`pg_dump` & Managed Backups)
- **Managed Backups**: When hosting on AWS RDS, Supabase, Neon, or Heroku Postgres, automated daily snapshots and point-in-time recovery (PITR) should be enabled in the cloud console.
- **Manual Dump**:
  ```bash
  pg_dump "$DATABASE_URL" -F c -b -v -f storage/backups/gb8_postgres_$(date +%Y%m%d_%H%M%S).dump
  ```
- **Manual Restore**:
  ```bash
  pg_restore -d "$DATABASE_URL" -v storage/backups/gb8_postgres_<timestamp>.dump
  ```

### MySQL (`mysqldump`)
- **Manual Dump**:
  ```bash
  mysqldump -u <user> -p<password> -h <host> <dbname> --single-transaction --quick > storage/backups/gb8_mysql_$(date +%Y%m%d_%H%M%S).sql
  ```
- **Manual Restore**:
  ```bash
  mysql -u <user> -p<password> -h <host> <dbname> < storage/backups/gb8_mysql_<timestamp>.sql
  ```

### File Storage Backup (S3 / Persistent Volume)
- In production, uploaded files in `storage/uploads/` must be synchronized to an object storage bucket (e.g. AWS S3, Cloudflare R2, or GCP Cloud Storage) using versioning to prevent accidental deletions.

---

## 4. Complete Setup & Operation Commands on Windows

### 4.1 Prerequisites
- Python 3.10+ (installed at `.venv/`)
- Node.js 18+ & npm (for `frontend/`)

### 4.2 Installing Dependencies
```powershell
# Backend Python dependencies
.\.venv\Scripts\pip.exe install -r requirements.txt

# Frontend dependencies
cd frontend
npm install
cd ..
```

### 4.3 Database Initialization & Non-Destructive Migration
```powershell
# Run the idempotent database migration script (preserves all existing user records)
.\.venv\Scripts\python.exe backend/database/migrations.py
```

### 4.4 Running Automated Verification Tests
```powershell
# Run full data persistence test suite
.\.venv\Scripts\python.exe -m unittest tests/test_persistence.py -v
```

### 4.5 Starting the Application

#### Option A: Unified Launcher
```powershell
# Launch both frontend (port 5173) and backend (port 5000) concurrently
.\start_gb8.bat
```

#### Option B: Manual Two-Terminal Startup

**Terminal 1 (Backend API on port 5000):**
```powershell
.\.venv\Scripts\python.exe app.py
```

**Terminal 2 (Frontend Dev Server on port 5173):**
```powershell
cd frontend
npm run dev
```

The application is then accessible at:
- **Web App**: `http://127.0.0.1:5173`
- **API Health**: `http://127.0.0.1:5000/api/health`
- **Public Internships**: `http://127.0.0.1:5000/api/public/internships`
