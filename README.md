# GB8 — Internship Management System

A full-stack **Internship Management System (IMS)** built as a BCA Capstone Project, connecting **Students**, **Companies (Employers)**, and **Administrators** across the complete internship lifecycle — from opportunity discovery and applications to active placement tracking and verifiable completion certificates.

---

## 1. Project Overview

GB8 Internship Management System streamlines institutional internship coordination by replacing manual spreadsheets and email threads with a centralized, role-based web platform. It uses a decoupled **React + Vite** single-page frontend communicating with a **Python Flask** REST API backed by **MySQL** (`PyMySQL`), with optional **SQLite** support for isolated local development and automated testing.

---

## 2. Project Objectives

- Centralize student profiles, resumes, company listings, and internship applications in a normalized relational database.
- Enforce role-based access control (Student, Company, Admin) with secure session authentication and CSRF protection.
- Automate status notifications across application submission, approval/rejection, and internship completion.
- Generate verifiable completion certificates with unique `GB8-CERT-YYYY-...` identifiers and print-ready output.
- Provide administrators with real-time institutional KPIs, placement rates, and oversight tools.

---

## 3. Main Features

- **Public Portal:** Landing page with live platform statistics, internship catalog with category/keyword/location/duration filters, detailed listing pages, About, and Contact inquiry submission.
- **Authentication & Security:** Student and Company registration, Login, one-click Demo Login, Logout, Werkzeug password hashing, `HttpOnly` / `SameSite=Lax` session cookies, and explicit `X-CSRF-Token` validation for authenticated state-changing API requests.
- **Managed File Uploads:** Resume (`PDF`/`DOC`/`DOCX`), profile avatar, and company logo uploads with extension validation, `secure_filename` + UUID naming, path traversal protection, and role-based access control on `/api/uploads/...`.
- **In-App Notifications:** Event-driven notifications for new applications, approvals/rejections, and issued certificates with 30-second polling and mark-as-read support.
- **Certificate Workflow:** Automatic certificate issuance upon internship completion with dedicated printable certificate view.

---

## 4. User Roles

| Role | Capabilities |
|---|---|
| **Student** | Manage profile & skills, upload avatar and resume, browse/search/filter internships, apply (with duplicate prevention), track application statuses, view active placement, view/print completion certificates, change password. |
| **Company** | Manage company profile & logo, create/edit/deactivate internship listings, review applicants & download resumes, approve or reject applications, mark ongoing placements complete (auto-issuing certificates), change password. |
| **Admin** | View institutional KPIs & placement rate, activate/deactivate student and company accounts, toggle internship listings, audit/override application statuses, view college/industry analytics reports, manage contact messages & admin settings. |

---

## 5. Technology Stack

- **Frontend:** React 19, JavaScript (ES6+), HTML5, CSS3
- **Build & Tooling:** Node.js, npm, Vite 8, Oxlint
- **Backend:** Python 3, Flask 3, Flask-CORS, Werkzeug, REST API
- **Database:** MySQL (`PyMySQL` driver); SQLite (`sqlite3`) supported for local testing/dev (`USE_MYSQL=0`)

---

## 6. Application Architecture

```text
+-------------------------------------------------------------------+
|                        Browser Client                             |
|        React 19 SPA  •  Vite  •  HTML5 / CSS3  •  JavaScript      |
+---------------------------------+---------------------------------+
                                  |
             HTTP / JSON REST API (/api/*, Session + X-CSRF-Token)
                                  |
+---------------------------------v---------------------------------+
|                   Python Flask Web API Backend                    |
|     Blueprints (auth, public, student, company, admin, notif)     |
+---------------------------------+---------------------------------+
                                  |
                    PyMySQL (Production) / sqlite3 (Dev/Test)
                                  |
+---------------------------------v---------------------------------+
|                 Relational Database (11 Tables)                   |
|        MySQL (USE_MYSQL=1, mandatory) / SQLite (USE_MYSQL=0)      |
+-------------------------------------------------------------------+
```

---

## 7. Project Structure

```text
Internship Management System/
├── app.py                          # Root Flask entrypoint
├── backup.py                       # Database backup & restore CLI wrapper
├── config.py                       # Centralized config & .env loader
├── requirements.txt                # Python dependencies
├── start_gb8.bat                   # Windows startup launcher (backend + frontend)
├── .env.example                    # Environment configuration template
├── .gitignore                      # Git exclusion rules
├── backend/
│   ├── app.py                      # Flask app factory, CORS, CSRF, /api/health, /api/uploads
│   ├── config.py                   # Proxy loader for root config.py
│   ├── database/
│   │   ├── backup.py               # SQLite atomic backup & restore engine
│   │   ├── db.py                   # Unified MySQL (PyMySQL) / SQLite database layer
│   │   ├── migrations.py           # Idempotent schema migrations
│   │   ├── schema.sql              # Canonical MySQL schema (11 tables)
│   │   ├── schema_sqlite.sql       # Canonical SQLite schema (11 tables)
│   │   └── seed.py                 # Database seeder
│   ├── routes/                     # REST API blueprints (auth, public, student, company, admin, notifications)
│   ├── services/                   # Business logic services
│   └── utils/                      # Auth decorators, upload helpers, input validation
├── frontend/
│   ├── package.json                # npm manifest & scripts
│   ├── vite.config.js              # Vite config & /api proxy to 127.0.0.1:5000
│   ├── index.html
│   ├── public/                     # Favicon & company SVG logos
│   └── src/
│       ├── components/             # Reusable UI components
│       ├── context/                # AuthContext
│       ├── layouts/                # PublicLayout, PortalLayout, ProtectedRoute
│       ├── pages/                  # Public, Auth, Student, Company, Admin pages
│       ├── services/               # api.js REST client with CSRF support
│       └── styles/                 # CSS tokens, globals, public, dashboard, forms, responsive
├── scripts/
│   └── seed_demo_data.py           # Idempotent demo data seeder (MySQL & SQLite)
├── tests/
│   └── test_persistence.py         # 12-criterion persistence, CSRF & MySQL-mode test suite
├── docs/                           # Architecture, schema, backup & audit documentation
├── data/                           # Local SQLite runtime directory (ignored in Git)
└── storage/                        # Managed uploads & backups (ignored in Git)
```

---

## 8. Database Overview

Both [schema.sql](backend/database/schema.sql) (MySQL) and [schema_sqlite.sql](backend/database/schema_sqlite.sql) (SQLite) define **11 normalized tables** with foreign keys, unique constraints, and secondary indexes:

1. `users` — User credentials, role (`admin`, `student`, `company`), and `is_active` state
2. `students` — Student academic details, skills, profile photo, and resume reference (`1:1` with `users`)
3. `companies` — Employer profile, industry, website, and logo (`1:1` with `users`)
4. `internships` — Internship postings, stipend, openings, dates, and status (`1:N` with `companies`)
5. `applications` — Student applications with `UNIQUE(student_id, internship_id)` constraint
6. `internship_records` — Active (`ongoing`) and `completed` placement tracking
7. `certificates` — Issued completion certificates with unique `certificate_no`
8. `notifications` — In-app user notifications with read tracking
9. `contact_messages` — Public contact form submissions
10. `file_records` — Centralized upload metadata, storage path, MIME type, and visibility
11. `system_settings` — Platform configuration key-value pairs

---

## 9. Installation Instructions

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & **npm**
- **MySQL 8.x / MariaDB** (e.g., XAMPP MySQL on port `3306`)

### Clone Repository
```bash
git clone https://github.com/shubhammali01/GB8-Internship-Management-System.git
cd GB8-Internship-Management-System
```

---

## 10. Environment Configuration

Copy `.env.example` to `.env` in the project root and configure your values:

```bash
cp .env.example .env
```

Key variables in `.env`:
- `SECRET_KEY` — Strong random secret key for Flask sessions
- `FLASK_DEBUG` — Keep `False` in production
- `USE_MYSQL` — Set `1` to require MySQL (no silent fallback to SQLite), or `0` for local SQLite development
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB`

---

## 11. Backend Setup

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The Flask REST API runs at `http://127.0.0.1:5000` (health check: `GET /api/health`).

---

## 12. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs at `http://127.0.0.1:5173` and proxies `/api/*` requests to `http://127.0.0.1:5000`.

For a production build:
```bash
cd frontend
npm run build
```

On Windows, you can also launch both servers together using `start_gb8.bat`.

---

## 13. MySQL Setup

1. Start your MySQL server (e.g., XAMPP Control Panel -> Start **MySQL** on port `3306`).
2. Import the canonical MySQL schema:
   ```bash
   mysql -u root -p < backend/database/schema.sql
   ```
3. Set `USE_MYSQL=1` and your MySQL credentials in `.env`.
4. Seed demo data safely (idempotent):
   ```bash
   python scripts/seed_demo_data.py
   ```
5. Verify `/api/health` returns `"engine": "mysql"`.

---

## 14. Demo Credentials

Demo accounts created by `scripts/seed_demo_data.py` (also available via one-click Demo Login buttons on `/login`):

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@ims.com` | `Admin@123` |
| **Student** | `student@ims.com` | `Student@123` |
| **Company** | `company@ims.com` | `Company@123` |

---

## 15. Testing Commands

```bash
# Python syntax check
python -m compileall -q app.py config.py backup.py backend scripts tests

# Automated persistence, CSRF & MySQL-mode tests (runs on isolated temp SQLite DB)
python -m unittest discover -s tests -v

# Frontend linter
cd frontend
npm run lint

# Frontend production build
npm run build
```

---

## 16. Screenshots

*Screenshots of the Public Catalog, Student Portal, Company Portal, Admin Dashboard, and Official Certificate view can be added to `docs/screenshots/` after deployment.*

---

## 17. Current Limitations & Future Enhancements

### Current Limitations
- **Live MySQL Verification Pending:** When `USE_MYSQL=1`, the backend strictly requires MySQL and raises a `RuntimeError` if unreachable; however, live MySQL execution against a running XAMPP/MySQL server has not yet been executed in the current development environment (automated tests currently verify SQLite persistence and MySQL-mode error handling).
- **Live Browser E2E Verification Pending:** Automated Chrome DevTools browser verification is pending remote debugging setup.
- **WSGI Server:** `app.py` uses Flask's built-in server for local development; production deployments should use Gunicorn or Waitress behind HTTPS.

### Future Enhancements
- Live MySQL CI/integration test pipeline
- Email notifications (SMTP) alongside in-app notifications
- Automated PDF generation for internship offer letters and certificates on the server

---

## 18. Team Members

- **Shubham Mali** (`shubhammali01`) — Project Lead & Full-Stack Developer (Group GB8)

---

## 19. Project Guide

- **BCA Capstone Project Guide** — Department of Computer Applications
