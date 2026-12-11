# GB8 — Internship Management System (IMS)
## Complete Technical Documentation & College Project Report

**Evaluation Basis:** Direct source code inspection and functional verification of the decoupled React Frontend + Python Flask REST API + MySQL Database implementation.

---

## PART A: CORRECTED TECHNOLOGY STACK

* **Frontend Architecture:** React (Single Page Application via Vite)
* **Frontend Languages:** JavaScript (ES6+), HTML5, CSS3
* **Styling System:** Pure Vanilla CSS3 with global design tokens (`tokens.css`, `globals.css`, `public.css`, `dashboard.css`, `forms.css`, `responsive.css`), Inter typography, and refined glassmorphism (No Tailwind / No Bootstrap)
* **Package Management & Toolchain:** Node.js (v25.9.0) + npm (11.12.1) + Vite 8
* **Client-Side Routing:** `react-router-dom` (declarative routing with role-based guards)
* **Backend Framework:** Python 3 (3.14) + Flask 3.x REST Web API
* **CORS & Middleware:** `flask-cors` with session credential support
* **Database Management System:** MySQL 8.x (InnoDB Engine, Port 3306)
* **Database Driver:** PyMySQL (parameterized queries with Dictionary Cursor)
* **Password Encryption:** Werkzeug Security (`generate_password_hash` / `check_password_hash`)
* **Development Environment:** Visual Studio Code on Windows 11
* **Execution Ports:**
  * Backend Web API: `http://127.0.0.1:5000`
  * Frontend Dev Server: `http://127.0.0.1:5173` (with `/api` reverse proxy to 5000)

---

## PART B: CORRECTED DATABASE COUNT (8 TABLES)

The MySQL database (`internship_management`) contains **exactly 8 verified relational tables**:

```
+---------------------------------------------------------------------------------+
|                                 MySQL Tables                                    |
+----+--------------------+-------------------------------------------------------+
| 1  | users              | Core credentials, email, password hash, role, status   |
| 2  | students           | Academic profile, roll_no, college, course, resume    |
| 3  | companies          | Employer profile, company_name, website, industry, logo|
| 4  | internships        | Opportunity listings with category, stipend, deadline|
| 5  | applications       | Submissions [UNIQUE KEY (student_id, internship_id)]  |
| 6  | internship_records | Ongoing and completed placements linked to approvals  |
| 7  | certificates       | Issued credentials (format: GB8-CERT-YYYY-MMDDHHMMSS) |
| 8  | notifications      | In-app event alerts with read tracking                |
+----+--------------------+-------------------------------------------------------+
```

### Relational Schema & Constraints:
* **Primary Keys:** Auto-incrementing unsigned integers across all 8 tables.
* **Foreign Keys:** Cascading deletes on parent record removal (`ON DELETE CASCADE`).
* **Uniqueness Constraints:**
  * `users(email)`: Prevents duplicate account registrations.
  * `students(user_id)`: Enforces strict 1:1 user-to-student mapping.
  * `companies(user_id)`: Enforces strict 1:1 user-to-company mapping.
  * `applications(student_id, internship_id)`: Strict guarantee preventing a student from submitting duplicate applications to the same opportunity.
  * `certificates(certificate_no)`: Prevents collision of issued credentials.

---

## PART C: CORRECTED PAGE & COMPONENT COUNT

The application has transitioned from monolithic server-rendered templates into a modular React Single Page Application:

### 1. Route-Level Pages (27 Core Route Pages):
* **Public Pages (6):**
  * `Home.jsx` (`/`): Master landing page with floating glass capsule navbar, editorial hero, live database stats, featured opportunities, workflow steps, and SaaS footer.
  * `Internships.jsx` (`/internships`): Multi-filter catalog (keyword, category, location, duration).
  * `InternshipDetail.jsx` (`/internships/:id`): Deep opportunity specification and 1-click application modal.
  * `About.jsx` (`/about`): Institutional mission and platform overview.
  * `Contact.jsx` (`/contact`): Inquiry form with instant acknowledgement feedback.
  * `NotFound.jsx` (`/404` & `*`): Clean error boundary and navigation recovery.
* **Authentication Pages (2):**
  * `Login.jsx` (`/login`): Split-composition screen with brand showcase, credentials form, and one-click demo login buttons.
  * `Register.jsx` (`/register`): Role-switchable registration form (Student vs. Employer).
* **Student Portal Pages (7):**
  * `Dashboard.jsx` (`/student/dashboard`): 4 KPI counters, active placement banner, recent applications.
  * `Browse.jsx` (`/student/internships`): Listings with active "Applied" status indicator.
  * `Applications.jsx` (`/student/applications`): Submission history with status filter tabs.
  * `MyInternship.jsx` (`/student/my-internship`): Placement milestone tracking and certificate access.
  * `Certificate.jsx` (`/student/certificate/:id`): Formal certificate view with browser print/PDF download.
  * `Profile.jsx` (`/student/profile`): Personal info editor, photo upload, and PDF resume upload/preview.
  * `Settings.jsx` (`/student/settings`): Account password change.
* **Employer Portal Pages (6):**
  * `Dashboard.jsx` (`/company/dashboard`): Recruitment metrics, recent applicants, active listings.
  * `Internships.jsx` (`/company/internships`): Manage postings with applicant counts and removal.
  * `CreateInternship.jsx` (`/company/create-internship`): New listing creator with mandatory Category field.
  * `EditInternship.jsx` (`/company/edit-internship/:id`): Update opportunity details or toggle active status.
  * `Applications.jsx` (`/company/applications`): Candidate pipeline review with resume viewer and Approve/Reject modal.
  * `SelectedStudents.jsx` (`/company/selected-students`): Active intern cohort with "Mark Complete" action.
  * `Profile.jsx` (`/company/profile`): Employer info editor and brand logo upload.
  * `Settings.jsx` (`/company/settings`): Password change.
* **Administrator Portal Pages (6):**
  * `Dashboard.jsx` (`/admin/dashboard`): 7 platform KPIs, placement rate percentage, recent feeds.
  * `Students.jsx` (`/admin/students`): Student directory with account activation toggles.
  * `Companies.jsx` (`/admin/companies`): Employer directory with account activation toggles.
  * `Internships.jsx` (`/admin/internships`): Global opportunity oversight and status toggles.
  * `Applications.jsx` (`/admin/applications`): Complete application audits with status overrides.
  * `Reports.jsx` (`/admin/reports`): College placement volume, industry distribution, status charts.
  * `Settings.jsx` (`/admin/settings`): System administrator name, email, and password controls.

### 2. Layouts & Shared UI Primitives (15 Components):
* **Layouts (5):** `PublicLayout.jsx`, `StudentLayout.jsx`, `CompanyLayout.jsx`, `AdminLayout.jsx`, `ProtectedRoute.jsx`.
* **Shared UI Components (10):** `Navbar.jsx`, `Footer.jsx`, `Sidebar.jsx`, `Topbar.jsx`, `Button.jsx`, `Badge.jsx`, `StatCard.jsx`, `InternshipCard.jsx`, `Modal.jsx`, `Toast.jsx`, `NotificationPanel.jsx`.

---

## PART D: CORRECTED ARCHITECTURE SUMMARY

```
+-------------------------------------------------------------------------+
|                              REACT SPA                                  |
|   Components • Layouts • AuthContext • Vanilla CSS Design System        |
+------------------------------------+------------------------------------+
                                     |  HTTP JSON API calls
                                     v
+-------------------------------------------------------------------------+
|                         FLASK REST WEB API                              |
|       Routes: /api/auth • /api/public • /api/student                    |
|               /api/company • /api/admin • /api/notifications            |
|       Services: auth_service • internship_service                       |
|                 application_service • certificate_service               |
+------------------------------------+------------------------------------+
                                     |  PyMySQL Connection Pool
                                     v
+-------------------------------------------------------------------------+
|                          MYSQL DATABASE                                 |
|            users • students • companies • internships                   |
|       applications • internship_records • certificates • notifications  |
+-------------------------------------------------------------------------+
```

1. **Decoupled Architecture:** React runs as an independent Single Page Application communicating exclusively via JSON REST endpoints. No server-side HTML rendering occurs.
2. **Reverse Proxy:** Vite transparently proxies `/api` and `/api/uploads` requests to `http://127.0.0.1:5000`, eliminating cross-origin cookie friction.
3. **Session Management:** Secure cookie sessions established upon login, verified via `/api/auth/me`.
4. **Static File Serving:** Uploaded resumes and images are stored securely on the filesystem and served via the `/api/uploads/<folder>/<filename>` endpoint.

---

## PART E: FUNCTIONALITY AUDIT & TECHNICAL CLARIFICATIONS

1. **Status Tracking Reality:**
   * Wording corrected: The application uses **database-driven status tracking with periodic 30-second in-app notification polling**. WebSocket/SSE streaming is not used; all notifications and pipeline statuses are queried reliably from MySQL.
2. **Digital Certificate Issuance:**
   * Certificate generation is **HTML-based**.
   * It renders in a formal frame displaying student name, college, course, roll number, opportunity title, company signature, and unique ID (`GB8-CERT-YYYY-MMDDHHMMSS`).
   * Browser-native PDF generation is supported directly via the **"Print / Save as PDF"** action (`window.print()`). Backend PDF compilation libraries (e.g. ReportLab) are not utilized to avoid server bloat.
3. **Contact Form Behavior:**
   * The contact form on `/contact` provides direct frontend and API acknowledgement (`/api/public/contact`). It validates user input and returns a success confirmation. External SMTP email delivery is **not implemented**.
4. **Category Field Integration:**
   * The Create Internship form (`CreateInternship.jsx`) now explicitly includes the **Category** dropdown (Software Development, Data & AI, Design, Business & Marketing, Cybersecurity, Cloud & DevOps). It is stored in MySQL and used for filtering.
5. **Resume Access:**
   * Students can upload, view, download, and replace their PDF resume directly from their Profile page (`/student/profile`).
   * Employers can review and download applicant resumes directly from their candidate pipeline (`/company/applications`).
6. **Security & Configuration Enhancements:**
   * Flask `debug=False` is set by default in production.
   * `SECRET_KEY` is loaded from environment variables with fallback.
   * Parameterized SQL queries are used universally across all services to prevent SQL injection.
   * File upload sanitization enforces allowed extensions (`.pdf`, `.doc`, `.docx` for resumes; `.png`, `.jpg`, `.jpeg`, `.webp` for photos) and generates unique UUID prefixes.

---

## PART F: REMAINING LIMITATIONS

1. **SMTP Email Notifications:** All system notifications are currently in-app and database-backed; transactional emails are not sent.
2. **Password Recovery:** "Forgot Password" self-service via email token is not implemented; password changes are performed securely through authenticated portal settings.
3. **Real-Time Push Sockets:** Notifications use polling every 30 seconds rather than a WebSocket/SSE socket server.
4. **External Payment Gateway:** Stipends are displayed for record and informational purposes; no payment processing gateway is integrated.

---

## PART G: FINAL PROJECT SUMMARY FOR COLLEGE DOCUMENTATION

**Project Title:** GB8 — Modern Internship Management Platform  
**Degree / Academic Level:** Bachelor of Computer Applications (BCA) Capstone Project  
**Synopsis Alignment:**
GB8 IMS fulfills the university capstone mandate for a multi-tier web application. Built using a modern React frontend, Python Flask REST API, and MySQL relational database, the system replaces manual internship coordination with an automated digital workflow:
1. **Student Module:** Profile curation, resume hosting, opportunity search, single-click application, and digital credential viewing.
2. **Employer Module:** Listing publication, candidate pipeline evaluation, one-click applicant approvals, active cohort tracking, and internship completion certification.
3. **Admin Module:** Institutional operations oversight, placement rate calculation, account governance, and cross-college analytics.
4. **Lifecycle Integrity:** Strict prevention of duplicate applications, automated placement record generation, and automated verifiable certificate issuance upon completion.
