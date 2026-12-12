from flask import Blueprint, request, jsonify, session
import datetime
import os
from config import Config
from backend.database.db import query_db, execute_db, insert_db, transaction
from backend.utils.auth import role_required
from backend.utils.validation import is_valid_email
from backend.services.auth_service import change_user_password
from backend.services.notification_service import create_notification
from backend.services.certificate_service import issue_certificate
from backend.services.external_importer import (
    expire_outdated_external_listings,
    fetch_and_verify_swayam_listing,
    import_external_records,
    refresh_single_external_listing,
    sync_all_external_listings
)

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

@admin_bp.route('/dashboard', methods=['GET'])
@role_required('admin')
def dashboard():
    internship_counts = query_db("""
        SELECT COUNT(*) as total_internships,
               COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as active_internships
        FROM internships
    """, one=True)
    app_counts = query_db("""
        SELECT COUNT(*) as total_applications,
               COALESCE(SUM(CASE WHEN status IN ('approved', 'completed') THEN 1 ELSE 0 END), 0) as approved_placements
        FROM applications
    """, one=True)
    stats = {
        'total_students': query_db("SELECT COUNT(*) as c FROM students", one=True)['c'],
        'total_companies': query_db("SELECT COUNT(*) as c FROM companies", one=True)['c'],
        'total_internships': internship_counts['total_internships'],
        'active_internships': internship_counts['active_internships'],
        'total_applications': app_counts['total_applications'],
        'approved_placements': app_counts['approved_placements'],
        'completed_certificates': query_db("SELECT COUNT(*) as c FROM certificates", one=True)['c']
    }

    if stats['total_applications'] > 0:
        stats['placement_rate'] = round((stats['approved_placements'] / stats['total_applications']) * 100, 1)
    else:
        stats['placement_rate'] = 0.0

    recent_apps = query_db("""
        SELECT a.*, u.name as student_name, s.college, s.roll_no,
               i.title as internship_title, c.company_name
        FROM applications a
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN internships i ON a.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
        ORDER BY a.applied_at DESC
        LIMIT 6
    """)

    recent_users = query_db("""
        SELECT id, name, email, role, is_active, created_at
        FROM users
        WHERE role != 'admin'
        ORDER BY created_at DESC
        LIMIT 6
    """)

    return jsonify({
        'stats': stats,
        'recent_applications': recent_apps,
        'recent_users': recent_users
    })

@admin_bp.route('/students', methods=['GET'])
@role_required('admin')
def students():
    student_list = query_db("""
        SELECT s.*, u.name, u.email, u.is_active, u.created_at as joined_at,
               (SELECT COUNT(*) FROM applications WHERE student_id = s.id) as app_count,
               (SELECT COUNT(*) FROM certificates WHERE student_id = s.id) as cert_count
        FROM students s
        JOIN users u ON s.user_id = u.id
        ORDER BY u.created_at DESC
    """)
    return jsonify({'students': student_list})

@admin_bp.route('/students/<int:user_id>/toggle', methods=['POST'])
@role_required('admin')
def toggle_student(user_id):
    user = query_db("SELECT is_active FROM users WHERE id = %s AND role = 'student'", (user_id,), one=True)
    if not user:
        return jsonify({'error': 'Not Found', 'message': 'Student user not found.'}), 404

    new_status = 0 if user['is_active'] else 1
    execute_db("UPDATE users SET is_active = %s WHERE id = %s", (new_status, user_id))
    return jsonify({
        'message': f'Student account has been {"activated" if new_status else "deactivated"}.',
        'is_active': bool(new_status)
    })

@admin_bp.route('/companies', methods=['GET'])
@role_required('admin')
def companies():
    company_list = query_db("""
        SELECT c.*, u.name, u.email, u.is_active, u.created_at as joined_at,
               (SELECT COUNT(*) FROM internships WHERE company_id = c.id) as listings_count,
               (SELECT COUNT(*) FROM applications a JOIN internships i ON a.internship_id = i.id WHERE i.company_id = c.id) as applicants_count
        FROM companies c
        JOIN users u ON c.user_id = u.id
        ORDER BY u.created_at DESC
    """)
    return jsonify({'companies': company_list})

@admin_bp.route('/companies/<int:user_id>/toggle', methods=['POST'])
@role_required('admin')
def toggle_company(user_id):
    user = query_db("SELECT is_active FROM users WHERE id = %s AND role = 'company'", (user_id,), one=True)
    if not user:
        return jsonify({'error': 'Not Found', 'message': 'Company user not found.'}), 404

    new_status = 0 if user['is_active'] else 1
    execute_db("UPDATE users SET is_active = %s WHERE id = %s", (new_status, user_id))
    return jsonify({
        'message': f'Company account has been {"activated" if new_status else "deactivated"}.',
        'is_active': bool(new_status)
    })

@admin_bp.route('/internships', methods=['GET'])
@role_required('admin')
def internships():
    all_internships = query_db("""
        SELECT i.*, c.company_name,
               (SELECT COUNT(*) FROM applications WHERE internship_id = i.id) as app_count
        FROM internships i
        JOIN companies c ON i.company_id = c.id
        ORDER BY i.created_at DESC
    """)
    return jsonify({'internships': all_internships})

@admin_bp.route('/internships/<int:internship_id>/toggle', methods=['POST'])
@role_required('admin')
def toggle_internship(internship_id):
    item = query_db("SELECT status FROM internships WHERE id = %s", (internship_id,), one=True)
    if not item:
        return jsonify({'error': 'Not Found', 'message': 'Listing not found.'}), 404

    new_status = 'inactive' if item['status'] == 'active' else 'active'
    execute_db("UPDATE internships SET status = %s WHERE id = %s", (new_status, internship_id))
    return jsonify({
        'message': f'Internship listing status set to {new_status}.',
        'status': new_status
    })

@admin_bp.route('/applications', methods=['GET'])
@role_required('admin')
def applications():
    status_filter = request.args.get('status', '').strip()

    sql = """
        SELECT a.*, u.name as student_name, u.email as student_email, s.roll_no, s.college, s.resume,
               i.title as internship_title, c.company_name
        FROM applications a
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN internships i ON a.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
    """
    params = []
    if status_filter in ('pending', 'approved', 'rejected', 'completed'):
        sql += " WHERE a.status = %s"
        params.append(status_filter)

    sql += " ORDER BY a.applied_at DESC"
    all_apps = query_db(sql, params)
    return jsonify({'applications': all_apps})

@admin_bp.route('/applications/<int:app_id>/override', methods=['POST'])
@role_required('admin')
def override_application(app_id):
    data = request.get_json() or {}
    new_status = data.get('status')
    if new_status not in ('pending', 'approved', 'rejected', 'completed'):
        return jsonify({'error': 'Validation Error', 'message': 'Invalid status.'}), 400

    app_record = query_db("""
        SELECT a.*, i.title as internship_title, i.start_date, i.end_date, s.user_id as student_user_id, c.company_name
        FROM applications a
        JOIN internships i ON a.internship_id = i.id
        JOIN students s ON a.student_id = s.id
        JOIN companies c ON i.company_id = c.id
        WHERE a.id = %s
    """, (app_id,), one=True)
    if not app_record:
        return jsonify({'error': 'Not Found', 'message': 'Application not found.'}), 404

    with transaction():
        execute_db("UPDATE applications SET status = %s WHERE id = %s", (new_status, app_id))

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
                f"🎉 Your application for \"{app_record['internship_title']}\" at {app_record['company_name']} has been approved by the administrator.",
                "/student/my-internship"
            )
        elif new_status == 'completed':
            rec = query_db("SELECT id FROM internship_records WHERE application_id = %s", (app_id,), one=True)
            if rec:
                execute_db("UPDATE internship_records SET status = 'completed' WHERE id = %s", (rec['id'],))
            else:
                start_d = app_record['start_date'] or datetime.date.today()
                end_d = app_record['end_date'] or datetime.date.today()
                insert_db("""
                    INSERT INTO internship_records (student_id, internship_id, application_id, start_date, end_date, status)
                    VALUES (%s, %s, %s, %s, %s, 'completed')
                """, (app_record['student_id'], app_record['internship_id'], app_id, start_d, end_d))

            cert_id, cert_no = issue_certificate(app_record['student_id'], app_record['internship_id'], app_id)
            create_notification(
                app_record['student_user_id'],
                f"🎓 Your internship \"{app_record['internship_title']}\" was marked completed by administrator. Official certificate ({cert_no}) is ready.",
                f"/student/certificate/{cert_id}"
            )
        elif new_status == 'rejected':
            execute_db("DELETE FROM internship_records WHERE application_id = %s", (app_id,))
            create_notification(
                app_record['student_user_id'],
                f"Status update: Your application for \"{app_record['internship_title']}\" was updated to rejected by administrator.",
                "/student/applications"
            )

    return jsonify({'message': f'Application status updated to {new_status} by administrator.'})

@admin_bp.route('/contact-messages', methods=['GET'])
@role_required('admin')
def get_contact_messages():
    """Retrieve all submitted contact inquiries."""
    messages = query_db("SELECT * FROM contact_messages ORDER BY created_at DESC")
    return jsonify({'messages': messages})

@admin_bp.route('/contact-messages/<int:msg_id>/read', methods=['POST'])
@role_required('admin')
def mark_contact_message_read(msg_id):
    """Mark a contact message as read."""
    execute_db("UPDATE contact_messages SET status = 'read' WHERE id = %s", (msg_id,))
    return jsonify({'message': 'Contact inquiry marked as read.'})

@admin_bp.route('/reports', methods=['GET'])
@role_required('admin')
def reports():
    college_stats = query_db("""
        SELECT s.college, COUNT(a.id) as total_apps, 
               SUM(CASE WHEN a.status IN ('approved', 'completed') THEN 1 ELSE 0 END) as placed_count
        FROM students s
        LEFT JOIN applications a ON s.id = a.student_id
        WHERE s.college IS NOT NULL AND s.college != ''
        GROUP BY s.college
        ORDER BY total_apps DESC
        LIMIT 10
    """)

    industry_stats = query_db("""
        SELECT c.industry, COUNT(i.id) as listings_count,
               COUNT(a.id) as applications_count
        FROM companies c
        LEFT JOIN internships i ON c.id = i.company_id
        LEFT JOIN applications a ON i.id = a.internship_id
        WHERE c.industry IS NOT NULL AND c.industry != ''
        GROUP BY c.industry
        ORDER BY listings_count DESC
    """)

    status_breakdown = query_db("""
        SELECT status, COUNT(*) as count
        FROM applications
        GROUP BY status
    """)

    return jsonify({
        'college_stats': college_stats,
        'industry_stats': industry_stats,
        'status_breakdown': status_breakdown
    })

@admin_bp.route('/settings', methods=['POST'])
@role_required('admin')
def settings():
    user_id = session.get('user_id')
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    current_pw = data.get('current_password', '')
    new_pw = data.get('new_password', '')

    user = query_db("SELECT * FROM users WHERE id = %s", (user_id,), one=True)
    if not user:
        return jsonify({'error': 'Not Found', 'message': 'Admin user record not found.'}), 404

    if email:
        if not is_valid_email(email):
            return jsonify({'error': 'Validation Error', 'message': 'Please provide a valid email address.'}), 400
        if email.lower() != user['email'].lower():
            existing = query_db("SELECT id FROM users WHERE email = %s AND id != %s", (email.lower(), user_id), one=True)
            if existing:
                return jsonify({'error': 'Validation Error', 'message': 'Email address already in use by another account.'}), 400

    if name:
        execute_db("UPDATE users SET name = %s WHERE id = %s", (name, user_id))
        session['user_name'] = name

    if email:
        execute_db("UPDATE users SET email = %s WHERE id = %s", (email.lower(), user_id))
        session['user_email'] = email.lower()

    if new_pw:
        ok, error = change_user_password(user_id, current_pw, new_pw)
        if not ok:
            return jsonify({'error': 'Password Error', 'message': error}), 400

    return jsonify({'message': 'Administrator settings saved successfully.'})


@admin_bp.route('/external-internships', methods=['GET'])
@role_required('admin')
def list_external_internships():
    """List imported external opportunities and import history logs."""
    expire_outdated_external_listings()
    approval_filter = request.args.get('approval_status', '').strip()
    listing_filter = request.args.get('listing_status', '').strip()

    sql = "SELECT * FROM external_internships WHERE 1=1"
    params = []
    if approval_filter in ('pending', 'approved', 'rejected'):
        sql += " AND admin_approval_status = %s"
        params.append(approval_filter)
    if listing_filter in ('active', 'expired', 'closed', 'unavailable'):
        sql += " AND listing_status = %s"
        params.append(listing_filter)
    sql += " ORDER BY created_at DESC, id DESC"

    listings = query_db(sql, params)
    import_logs = query_db("SELECT * FROM external_import_logs ORDER BY created_at DESC LIMIT 15")

    counts = query_db("""
        SELECT COUNT(*) as total_imported,
               COALESCE(SUM(CASE WHEN admin_approval_status = 'approved' AND listing_status = 'active' THEN 1 ELSE 0 END), 0) as verified_count,
               COALESCE(SUM(CASE WHEN admin_approval_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_count,
               COALESCE(SUM(CASE WHEN listing_status = 'expired' THEN 1 ELSE 0 END), 0) as expired_count,
               COALESCE(SUM(CASE WHEN admin_approval_status = 'rejected' THEN 1 ELSE 0 END), 0) as rejected_count,
               COALESCE(SUM(CASE WHEN listing_status = 'unavailable' THEN 1 ELSE 0 END), 0) as unavailable_count
        FROM external_internships
    """, one=True)
    failed_logs = query_db("SELECT COUNT(*) as c FROM external_import_logs WHERE status = 'failed'", one=True)['c']
    last_sync = query_db(
        "SELECT created_at FROM external_import_logs WHERE status IN ('success', 'partial') ORDER BY created_at DESC LIMIT 1",
        one=True
    )
    source_counts = query_db(
        "SELECT source_platform, source_type, COUNT(*) as count FROM external_internships GROUP BY source_platform, source_type"
    )

    return jsonify({
        'external_internships': listings,
        'import_logs': import_logs,
        'summary': {
            **counts,
            'failed_imports': failed_logs,
            'last_successful_sync': last_sync['created_at'] if last_sync else None,
            'source_counts': source_counts
        }
    })


@admin_bp.route('/external-internships/import', methods=['POST'])
@role_required('admin')
def trigger_external_import():
    """Import a single official URL or run rate-limited full synchronization."""
    data = request.get_json() or {}
    single_url = (data.get('url') or '').strip()

    if single_url:
        extracted, err = fetch_and_verify_swayam_listing(single_url)
        if err:
            return jsonify({'error': 'Extraction Failed', 'message': err}), 400
        res = import_external_records(
            [extracted],
            source_platform=extracted['source_platform'],
            import_mode='single_url',
            triggered_by=session.get('user_id'),
            default_approval='pending'
        )
        return jsonify({
            'message': f"Extracted & staged \"{extracted['internship_title']}\" ({res['inserted']} inserted, {res['updated']} updated).",
            'result': res
        })

    json_path = os.path.join(Config.BASE_DIR, 'backend', 'database', 'swayam_plus_curated.json')
    try:
        res, err = sync_all_external_listings(
            json_path,
            triggered_by=session.get('user_id'),
            cooldown_seconds=20
        )
        if err:
            return jsonify({'error': 'Rate Limited', 'message': err}), 429
        return jsonify({
            'message': f"Sync completed: {res['inserted']} inserted, {res['updated']} updated, {res.get('expired_marked', 0)} expired.",
            'result': res
        })
    except Exception as e:
        return jsonify({'error': 'Import Error', 'message': str(e)}), 500


@admin_bp.route('/external-internships/<int:ext_id>', methods=['PUT'])
@role_required('admin')
def update_external_internship(ext_id):
    """Edit extracted fields on an external internship listing."""
    existing = query_db("SELECT * FROM external_internships WHERE id = %s", (ext_id,), one=True)
    if not existing:
        return jsonify({'error': 'Not Found', 'message': 'External listing not found.'}), 404

    data = request.get_json() or {}
    openings_val = data.get('openings', existing['openings'])
    if openings_val in ('', None):
        openings_val = None
    else:
        try:
            openings_val = int(openings_val)
            if openings_val < 0:
                raise ValueError()
        except (TypeError, ValueError):
            return jsonify({'error': 'Validation Error', 'message': 'Openings must be a non-negative integer.'}), 400

    weekly_hours_val = data.get('weekly_hours', existing['weekly_hours'])
    if weekly_hours_val in ('', None):
        weekly_hours_val = None
    else:
        try:
            weekly_hours_val = int(weekly_hours_val)
        except (TypeError, ValueError):
            return jsonify({'error': 'Validation Error', 'message': 'Weekly hours must be an integer.'}), 400

    deadline_val = data.get('application_deadline', existing['application_deadline']) or None
    listing_status = data.get('listing_status', existing['listing_status'])
    if listing_status not in ('active', 'expired', 'closed'):
        listing_status = existing['listing_status']

    execute_db("""
        UPDATE external_internships
        SET employer_name = %s,
            internship_title = %s,
            category = %s,
            description = %s,
            responsibilities = %s,
            requirements = %s,
            skills = %s,
            location = %s,
            state = %s,
            city = %s,
            work_mode = %s,
            stipend_type = %s,
            stipend_display = %s,
            duration = %s,
            weekly_hours = %s,
            openings = %s,
            application_deadline = %s,
            official_apply_url = %s,
            listing_status = %s
        WHERE id = %s
    """, (
        (data.get('employer_name') or existing['employer_name']).strip(),
        (data.get('internship_title') or existing['internship_title']).strip(),
        (data.get('category') or existing['category']).strip(),
        data.get('description', existing['description']),
        data.get('responsibilities', existing['responsibilities']),
        data.get('requirements', existing['requirements']),
        data.get('skills', existing['skills']),
        data.get('location', existing['location']),
        data.get('state', existing['state']),
        data.get('city', existing['city']),
        data.get('work_mode', existing['work_mode']),
        data.get('stipend_type', existing['stipend_type']),
        data.get('stipend_display', existing['stipend_display']),
        data.get('duration', existing['duration']),
        weekly_hours_val,
        openings_val,
        deadline_val,
        (data.get('official_apply_url') or existing['official_apply_url']).strip(),
        listing_status,
        ext_id
    ))
    updated = query_db("SELECT * FROM external_internships WHERE id = %s", (ext_id,), one=True)
    return jsonify({'message': 'External internship updated successfully.', 'listing': updated})


@admin_bp.route('/external-internships/<int:ext_id>/approve', methods=['POST'])
@role_required('admin')
def approve_external_internship(ext_id):
    existing = query_db("SELECT id FROM external_internships WHERE id = %s", (ext_id,), one=True)
    if not existing:
        return jsonify({'error': 'Not Found', 'message': 'External listing not found.'}), 404
    execute_db("UPDATE external_internships SET admin_approval_status = 'approved' WHERE id = %s", (ext_id,))
    return jsonify({'message': 'External listing approved for public discovery.'})


@admin_bp.route('/external-internships/<int:ext_id>/reject', methods=['POST'])
@role_required('admin')
def reject_external_internship(ext_id):
    existing = query_db("SELECT id FROM external_internships WHERE id = %s", (ext_id,), one=True)
    if not existing:
        return jsonify({'error': 'Not Found', 'message': 'External listing not found.'}), 404
    execute_db("UPDATE external_internships SET admin_approval_status = 'rejected' WHERE id = %s", (ext_id,))
    return jsonify({'message': 'External listing rejected.'})


@admin_bp.route('/external-internships/<int:ext_id>/status', methods=['POST'])
@role_required('admin')
def set_external_listing_status(ext_id):
    existing = query_db("SELECT id FROM external_internships WHERE id = %s", (ext_id,), one=True)
    if not existing:
        return jsonify({'error': 'Not Found', 'message': 'External listing not found.'}), 404
    data = request.get_json() or {}
    new_status = data.get('listing_status', '')
    if new_status not in ('active', 'closed', 'expired', 'unavailable'):
        return jsonify({'error': 'Validation Error', 'message': 'Invalid listing status.'}), 400
    execute_db("UPDATE external_internships SET listing_status = %s WHERE id = %s", (new_status, ext_id))
    return jsonify({'message': f'External listing marked as {new_status}.'})


@admin_bp.route('/external-internships/<int:ext_id>', methods=['DELETE'])
@role_required('admin')
def delete_external_internship(ext_id):
    existing = query_db("SELECT id FROM external_internships WHERE id = %s", (ext_id,), one=True)
    if not existing:
        return jsonify({'error': 'Not Found', 'message': 'External listing not found.'}), 404
    execute_db("DELETE FROM external_internships WHERE id = %s", (ext_id,))
    return jsonify({'message': 'External listing removed.'})


@admin_bp.route('/external-internships/<int:ext_id>/refresh', methods=['POST'])
@role_required('admin')
def refresh_external_internship(ext_id):
    res, err = refresh_single_external_listing(ext_id, triggered_by=session.get('user_id'))
    if err:
        return jsonify({'error': 'Verification Failed', 'message': err}), 400
    return jsonify({
        'message': 'Source verification refreshed successfully.',
        'listing': res['listing']
    })
