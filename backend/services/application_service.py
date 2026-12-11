import datetime
from backend.database.db import query_db, insert_db, execute_db, transaction
from backend.services.notification_service import create_notification
from backend.services.certificate_service import issue_certificate

def submit_application(student_id, student_name, internship_id, cover_letter=""):
    """Submit a new application. Enforces uniqueness and creates notification."""
    # Verify internship is active
    internship = query_db("""
        SELECT i.*, c.user_id as company_user_id, c.company_name 
        FROM internships i 
        JOIN companies c ON i.company_id = c.id 
        WHERE i.id = %s AND i.status = 'active'
    """, (internship_id,), one=True)
    if not internship:
        return None, "This internship position is not currently accepting applications."

    # Check for duplicate
    existing = query_db("SELECT id FROM applications WHERE student_id = %s AND internship_id = %s", (student_id, internship_id), one=True)
    if existing:
        return None, "You have already submitted an application for this position."

    app_id = insert_db(
        "INSERT INTO applications (student_id, internship_id, cover_letter, status) VALUES (%s, %s, %s, 'pending')",
        (student_id, internship_id, cover_letter)
    )

    # Notify employer
    create_notification(
        internship['company_user_id'],
        f"New application received for \"{internship['title']}\" from {student_name}.",
        f"/company/applications?internship_id={internship_id}"
    )

    return app_id, None

def get_student_applications(student_id, status_filter=None):
    """Retrieve all applications submitted by a student."""
    sql = """
        SELECT a.*, i.title, i.duration, i.location, i.stipend, i.category,
               c.company_name, c.logo, c.website
        FROM applications a
        JOIN internships i ON a.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
        WHERE a.student_id = %s
    """
    params = [student_id]
    if status_filter in ('pending', 'approved', 'rejected', 'completed'):
        sql += " AND a.status = %s"
        params.append(status_filter)

    sql += " ORDER BY a.applied_at DESC"
    return query_db(sql, params)

def get_student_placement(student_id):
    """Retrieve placement records and associated certificate for a student."""
    sql = """
        SELECT r.*, i.title, i.description, i.skills, i.duration, i.location, i.stipend,
               c.company_name, c.logo, c.phone, c.website, c.address as company_address,
               cert.id as certificate_id, cert.certificate_no
        FROM internship_records r
        JOIN internships i ON r.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
        LEFT JOIN certificates cert ON cert.application_id = r.application_id
        WHERE r.student_id = %s
        ORDER BY r.created_at DESC
    """
    return query_db(sql, (student_id,))

def get_company_applications(company_id, internship_filter=None, status_filter=None):
    """Retrieve all applications for an employer's listings."""
    sql = """
        SELECT a.*, u.name as student_name, u.email as student_email, 
               s.college, s.course, s.year, s.roll_no, s.skills as student_skills, s.resume, s.profile_photo, s.mobile,
               i.title as internship_title, i.duration, i.location
        FROM applications a
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN internships i ON a.internship_id = i.id
        WHERE i.company_id = %s
    """
    params = [company_id]
    if internship_filter and str(internship_filter).isdigit():
        sql += " AND a.internship_id = %s"
        params.append(int(internship_filter))

    if status_filter in ('pending', 'approved', 'rejected', 'completed'):
        sql += " AND a.status = %s"
        params.append(status_filter)

    sql += " ORDER BY a.applied_at DESC"
    return query_db(sql, params)

def update_application_status(company_id, company_name, app_id, new_status, rejection_reason=None):
    """Approve or reject an application. Handles placement record creation and notification."""
    app_record = query_db("""
        SELECT a.*, i.title as internship_title, i.duration, i.start_date, i.end_date, s.user_id as student_user_id
        FROM applications a
        JOIN internships i ON a.internship_id = i.id
        JOIN students s ON a.student_id = s.id
        WHERE a.id = %s AND i.company_id = %s
    """, (app_id, company_id), one=True)
    if not app_record:
        return False, "Application record not found or access denied."

    if new_status not in ('pending', 'approved', 'rejected', 'completed'):
        return False, "Invalid application status specified."

    with transaction():
        execute_db(
            "UPDATE applications SET status = %s, rejection_reason = %s WHERE id = %s",
            (new_status, rejection_reason if new_status == 'rejected' else None, app_id)
        )

        if new_status == 'approved':
            existing_record = query_db("SELECT id FROM internship_records WHERE application_id = %s", (app_id,), one=True)
            if not existing_record:
                start_d = app_record['start_date'] or datetime.date.today()
                end_d = app_record['end_date'] or (datetime.date.today() + datetime.timedelta(days=90))
                insert_db("""
                    INSERT INTO internship_records (student_id, internship_id, application_id, start_date, end_date, status)
                    VALUES (%s, %s, %s, %s, %s, 'ongoing')
                """, (app_record['student_id'], app_record['internship_id'], app_id, start_d, end_d))

            create_notification(
                app_record['student_user_id'],
                f"🎉 Congratulations! Your application for \"{app_record['internship_title']}\" has been approved by {company_name}.",
                "/student/my-internship"
            )
        elif new_status == 'rejected':
            execute_db("DELETE FROM internship_records WHERE application_id = %s", (app_id,))
            create_notification(
                app_record['student_user_id'],
                f"Status update: Your application for \"{app_record['internship_title']}\" was reviewed by {company_name}.",
                "/student/applications"
            )

    return True, None

def get_company_selected_students(company_id):
    """Retrieve all interns for a company along with placement and certificate details."""
    sql = """
        SELECT r.*, u.name as student_name, u.email as student_email, s.mobile, s.college, s.course, s.roll_no, s.profile_photo,
               i.title as internship_title, i.duration,
               cert.id as certificate_id, cert.certificate_no
        FROM internship_records r
        JOIN students s ON r.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN internships i ON r.internship_id = i.id
        LEFT JOIN certificates cert ON cert.application_id = r.application_id
        WHERE i.company_id = %s
        ORDER BY r.created_at DESC
    """
    return query_db(sql, (company_id,))

def complete_internship_placement(company_id, record_id):
    """Mark an ongoing internship as completed and issue certificate."""
    record = query_db("""
        SELECT r.*, s.user_id as student_user_id, i.title as internship_title
        FROM internship_records r
        JOIN internships i ON r.internship_id = i.id
        JOIN students s ON r.student_id = s.id
        WHERE r.id = %s AND i.company_id = %s
    """, (record_id, company_id), one=True)
    if not record:
        return None, "Placement record not found or access denied."

    with transaction():
        execute_db("UPDATE internship_records SET status = 'completed' WHERE id = %s", (record_id,))
        execute_db("UPDATE applications SET status = 'completed' WHERE id = %s", (record['application_id'],))

        cert_id, cert_no = issue_certificate(record['student_id'], record['internship_id'], record['application_id'])

        create_notification(
            record['student_user_id'],
            f"🎓 Outstanding accomplishment! You have completed your internship \"{record['internship_title']}\" and your official certificate ({cert_no}) is ready.",
            f"/student/certificate/{cert_id}"
        )

    return cert_id, None
