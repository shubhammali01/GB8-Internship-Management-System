# GB8 Internship Management System — Demo Accounts Reference

This document provides credentials for pre-configured fictional demo accounts available in the local development and testing environment.

> [!WARNING]
> **DEVELOPMENT / STAGING USE ONLY**
> These accounts and default credentials are intended exclusively for local evaluation, QA testing, and demonstration.
> Never deploy default demo credentials into a production environment. In production, disable demo login endpoints (`/api/auth/demo-login/*`) and enforce strong, unique administrator passwords.

---

## 1. Quick One-Click Demo Logins

On the login page (`http://127.0.0.1:5173/login`), one-click demo login buttons are provided for each primary role:

| Role | Button Label | Associated Demo User | Target Dashboard |
| :--- | :--- | :--- | :--- |
| **Student** | Student Demo | `student@ims.com` | `/student/dashboard` |
| **Employer** | Employer Demo | `company@ims.com` | `/company/dashboard` |
| **Administrator** | Admin Demo | `admin@ims.com` | `/admin/dashboard` |

---

## 2. Manual Login Credentials

You can also authenticate manually via the login form using email and password:

### Administrator Account
- **Role:** `admin`
- **Name:** IMS Administrator
- **Email:** `admin@ims.com`
- **Password:** `Admin@123`
- **Permissions:** Full access to all platform oversight, student directory, company directory, active internships, application overrides, database audit logs, reports, and system settings.

### Student Account (Primary Demo)
- **Role:** `student`
- **Name:** Arjun Sharma
- **Email:** `student@ims.com`
- **Password:** `Student@123`
- **College:** Government College of Science & Tech (BCA, 3rd Year)
- **Skills:** HTML5, CSS3, JavaScript, Python, MySQL, Git
- **Permissions:** Browse internships, submit applications, view application statuses, track ongoing placements, download verified completion certificates, and manage profile/resume.

### Employer / Company Account (Primary Demo)
- **Role:** `company`
- **Name:** TechNova Solutions
- **Email:** `company@ims.com`
- **Password:** `Company@123`
- **Industry:** Information Technology (HITEC City, Hyderabad)
- **Status:** Active (Verified Partner)
- **Permissions:** Post internship listings, manage active listings, review candidate submissions, shortlist or reject applicants, mark internships as completed, and manage company profile/branding.

---

## 3. Additional Student Accounts for Multi-User Testing

The seed dataset includes 11 additional realistic student accounts for testing concurrent submissions, varied application statuses, and search filtering:

| Name | Email | Password | College / Degree | Primary Skills |
| :--- | :--- | :--- | :--- | :--- |
| Priya Patel | `priya@student.com` | `Student@123` | Pune Institute of Technology (BCA, 2nd Year) | Figma, UI/UX, CSS3 |
| Rahul Verma | `rahul@student.com` | `Student@123` | Delhi Tech Institute (BCA, 3rd Year) | Python, Flask, SQL |
| Sneha Joshi | `sneha@student.com` | `Student@123` | Mumbai Univ. of Engineering (MCA, 1st Year) | Node.js, Express, Vue |
| Rohan Mehta | `rohan@student.com` | `Student@123` | Ahmedabad College (BSc CS, 3rd Year) | C++, ML, TensorFlow |
| Ananya Gupta | `ananya@student.com` | `Student@123` | Hyderabad Inst. of Tech (B.Tech CS, 3rd Year) | Python, Pandas, Power BI |
| Vikram Singh | `vikram@student.com` | `Student@123` | Chandigarh Univ. (B.Tech IT, 4th Year) | Linux, Docker, AWS |
| Meera Nambiar | `meera@student.com` | `Student@123` | National Design Inst. (B.Des, 3rd Year) | Design Systems, UX |
| Aditya Roy | `aditya@student.com` | `Student@123` | Kolkata Eng. College (MCA, 2nd Year) | React, TypeScript, APIs |
| Divya Menon | `divya@student.com` | `Student@123` | Chennai Math Inst. (BSc Stats, 3rd Year) | R, Statistics, SQL |
| Kabir Das | `kabir@student.com` | `Student@123` | IIT Kanpur Tech Ext. (B.Tech CS, 3rd Year) | Security, Cryptography |
| Tanya Kapoor | `tanya@student.com` | `Student@123` | Symbiosis Management (BBA Analytics, 3rd Year)| Product Analytics, SEO |

---

## 4. Additional Employer Accounts

| Company Name | Contact Email | Password | Industry | Location |
| :--- | :--- | :--- | :--- | :--- |
| DataSphere Analytics | `company2@ims.com` | `Company@123` | Data & AI Services | Gurugram, Haryana |
| GreenLeaf Studios | `company3@ims.com` | `Company@123` | Digital Design & UX | Mumbai, Maharashtra |
| CloudForge Systems | `cloudforge@ims.com` | `Company@123` | Cloud & DevOps | Bengaluru, Karnataka |
| Apex Quant Labs | `apex@ims.com` | `Company@123` | FinTech & Quant | Mumbai, Maharashtra |
| CypherSec Technologies | `cyphersec@ims.com` | `Company@123` | Cybersecurity | Pune, Maharashtra |
| Pulse Dynamics | `pulse@ims.com` | `Company@123` | Mobile & HealthTech | Chennai, Tamil Nadu |
| BrightPath Digital | `brightpath@ims.com` | `Company@123` | Growth & Marketing | Noida, Uttar Pradesh |

---

## 5. Security & Password Hashing Verification

- All passwords are encrypted with `werkzeug.security.generate_password_hash` using the secure `scrypt` hashing algorithm.
- Plaintext passwords are never stored in the database or returned by any API endpoint.
- Authentication state is maintained via secure HTTP-only cookies (`SameSite=Lax`).
- User role authorization is strictly validated on the backend via `@role_required` decorators.
