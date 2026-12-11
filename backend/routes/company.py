from flask import Blueprint, request, jsonify, session
from backend.database.db import query_db, insert_db, execute_db, transaction
from backend.utils.auth import role_required
from backend.utils.uploads import save_uploaded_file
from backend.services.auth_service import change_user_password
from backend.services.application_service import (
    get_company_applications,
    update_application_status,
    get_company_selected_students,
    complete_internship_placement
)

company_bp = Blueprint('company', __name__, url_prefix='/api/company')

def get_current_company_record():
    user_id = session.get('user_id')
    return query_db("SELECT * FROM companies WHERE user_id = %s", (user_id,), one=True)

@company_bp.route('/dashboard', methods=['GET'])
@role_required('company')
def dashboard():
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404

    c_id = company['id']
    listing_counts = query_db("""
        SELECT COUNT(*) as total_listings,
               COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as active_listings
        FROM internships
        WHERE company_id = %s
    """, (c_id,), one=True)
    app_counts = query_db("""
        SELECT COUNT(*) as total_applicants,
               COALESCE(SUM(CASE WHEN a.status IN ('approved', 'completed') THEN 1 ELSE 0 END), 0) as selected_candidates
        FROM applications a
        JOIN internships i ON a.internship_id = i.id
        WHERE i.company_id = %s
    """, (c_id,), one=True)
    metrics = {
        'total_listings': listing_counts['total_listings'],
        'active_listings': listing_counts['active_listings'],
        'total_applicants': app_counts['total_applicants'],
        'selected_candidates': app_counts['selected_candidates']
    }

    recent_applicants = query_db("""
        SELECT a.*, u.name as student_name, u.email as student_email, s.college, s.course, s.roll_no, s.resume, s.profile_photo,
               i.title as internship_title
        FROM applications a
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN internships i ON a.internship_id = i.id
        WHERE i.company_id = %s
        ORDER BY a.applied_at DESC
        LIMIT 6
    """, (c_id,))

    active_internships = query_db("""
        SELECT i.*, (SELECT COUNT(*) FROM applications WHERE internship_id = i.id) as app_count
        FROM internships i
        WHERE i.company_id = %s AND i.status = 'active'
        ORDER BY i.created_at DESC
        LIMIT 4
    """, (c_id,))

    return jsonify({
        'company': company,
        'metrics': metrics,
        'recent_applicants': recent_applicants,
        'active_internships': active_internships
    })

@company_bp.route('/internships', methods=['GET', 'POST'])
@role_required('company')
def internships():
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404

    if request.method == 'GET':
        listings = query_db("""
            SELECT i.*, 
                   (SELECT COUNT(*) FROM applications WHERE internship_id = i.id) as total_apps,
                   (SELECT COUNT(*) FROM applications WHERE internship_id = i.id AND status = 'pending') as pending_apps,
                   (SELECT COUNT(*) FROM applications WHERE internship_id = i.id AND status = 'approved') as approved_apps
            FROM internships i
            WHERE i.company_id = %s
            ORDER BY i.created_at DESC
        """, (company['id'],))
        return jsonify({'internships': listings})

    # POST: create listing
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    skills = data.get('skills', '').strip()
    duration = data.get('duration', '').strip()
    location = data.get('location', '').strip()
    start_date = data.get('start_date') or None
    end_date = data.get('end_date') or None
    deadline = data.get('application_deadline') or None
    stipend = data.get('stipend', 'Unpaid').strip()
    try:
        openings = int(data.get('openings', 1))
        if openings < 1:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({'error': 'Validation Error', 'message': 'Openings must be a positive integer.'}), 400
    category = data.get('category', 'Software Development').strip()

    if not title or not description:
        return jsonify({'error': 'Validation Error', 'message': 'Title and description are required.'}), 400

    new_id = insert_db("""
        INSERT INTO internships 
        (company_id, title, description, skills, duration, location, start_date, end_date, application_deadline, stipend, openings, category, status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'active')
    """, (company['id'], title, description, skills, duration, location, start_date, end_date, deadline, stipend, openings, category))

    return jsonify({
        'message': 'Internship created successfully.',
        'internship_id': new_id
    }), 201

@company_bp.route('/internships/<int:internship_id>', methods=['GET', 'PUT', 'DELETE'])
@role_required('company')
def single_internship(internship_id):
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404
    item = query_db("SELECT * FROM internships WHERE id = %s AND company_id = %s", (internship_id, company['id']), one=True)
    if not item:
        return jsonify({'error': 'Not Found', 'message': 'Listing not found or unauthorized.'}), 404

    if request.method == 'GET':
        return jsonify({'internship': item})

    if request.method == 'PUT':
        data = request.get_json() or {}
        title = data.get('title', item['title']).strip()
        description = data.get('description', item['description']).strip()
        skills = data.get('skills', item['skills']).strip()
        duration = data.get('duration', item['duration']).strip()
        location = data.get('location', item['location']).strip()
        start_date = data.get('start_date') or item['start_date']
        end_date = data.get('end_date') or item['end_date']
        deadline = data.get('application_deadline') or item['application_deadline']
        stipend = data.get('stipend', item['stipend']).strip()
        try:
            openings = int(data.get('openings', item['openings']))
            if openings < 1:
                raise ValueError()
        except (TypeError, ValueError):
            return jsonify({'error': 'Validation Error', 'message': 'Openings must be a positive integer.'}), 400
        category = data.get('category', item['category']).strip()
        status = data.get('status', item['status']).strip()

        execute_db("""
            UPDATE internships 
            SET title = %s, description = %s, skills = %s, duration = %s, location = %s,
                start_date = %s, end_date = %s, application_deadline = %s, stipend = %s,
                openings = %s, category = %s, status = %s
            WHERE id = %s AND company_id = %s
        """, (title, description, skills, duration, location, start_date, end_date, deadline, stipend, openings, category, status, internship_id, company['id']))

        return jsonify({'message': 'Internship updated successfully.'})

    if request.method == 'DELETE':
        # Check if applications exist
        app_count = query_db("SELECT COUNT(*) as c FROM applications WHERE internship_id = %s", (internship_id,), one=True)['c']
        if app_count > 0:
            # Safely mark as inactive rather than deleting foreign keys
            execute_db("UPDATE internships SET status = 'inactive' WHERE id = %s AND company_id = %s", (internship_id, company['id']))
            return jsonify({'message': 'Listing has applications; it was marked inactive instead of deleted.'})
        else:
            execute_db("DELETE FROM internships WHERE id = %s AND company_id = %s", (internship_id, company['id']))
            return jsonify({'message': 'Internship listing removed successfully.'})

@company_bp.route('/applications', methods=['GET'])
@role_required('company')
def applications():
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404
    internship_filter = request.args.get('internship_id')
    status_filter = request.args.get('status')

    apps = get_company_applications(company['id'], internship_filter, status_filter)
    all_listings = query_db("SELECT id, title FROM internships WHERE company_id = %s ORDER BY title", (company['id'],))

    return jsonify({
        'applications': apps,
        'listings': all_listings
    })

@company_bp.route('/applications/<int:app_id>/status', methods=['POST'])
@role_required('company')
def change_application_status(app_id):
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404
    data = request.get_json() or {}
    new_status = data.get('status')
    reason = data.get('rejection_reason', '').strip()

    success, error = update_application_status(company['id'], company['company_name'], app_id, new_status, reason)
    if not success:
        return jsonify({'error': 'Update Failed', 'message': error}), 400

    return jsonify({'message': f'Application has been {new_status}.'})

@company_bp.route('/selected-students', methods=['GET'])
@role_required('company')
def selected_students():
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404
    records = get_company_selected_students(company['id'])
    return jsonify({'records': records})

@company_bp.route('/complete-internship/<int:record_id>', methods=['POST'])
@role_required('company')
def complete_internship(record_id):
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404
    cert_id, error = complete_internship_placement(company['id'], record_id)
    if error:
        return jsonify({'error': 'Completion Error', 'message': error}), 400

    return jsonify({
        'message': 'Internship marked complete and certificate issued!',
        'certificate_id': cert_id
    })

@company_bp.route('/profile', methods=['GET', 'PUT'])
@role_required('company')
def profile():
    user_id = session.get('user_id')
    company = get_current_company_record()
    user = query_db("SELECT id, name, email FROM users WHERE id = %s", (user_id,), one=True)

    if not company:
        # Auto-create company record if missing for this company user
        c_id = insert_db("INSERT INTO companies (user_id, company_name) VALUES (%s, %s)", (user_id, user['name'] if user else 'Company'))
        company = query_db("SELECT * FROM companies WHERE id = %s", (c_id,), one=True)

    if request.method == 'GET':
        return jsonify({'user': user, 'company': company})

    # PUT update
    data = request.get_json() or {}
    company_name = data.get('company_name', '').strip()
    phone = data.get('phone', '').strip()
    website = data.get('website', '').strip()
    industry = data.get('industry', '').strip()
    address = data.get('address', '').strip()
    description = data.get('description', '').strip()

    with transaction():
        if company_name:
            execute_db("UPDATE users SET name = %s WHERE id = %s", (company_name, user_id))
            session['user_name'] = company_name

        execute_db("""
            UPDATE companies 
            SET company_name = %s, phone = %s, website = %s, industry = %s, address = %s, description = %s
            WHERE id = %s
        """, (company_name, phone, website, industry, address, description, company['id']))

    updated_company = get_current_company_record()
    updated_user = query_db("SELECT id, name, email FROM users WHERE id = %s", (user_id,), one=True)
    return jsonify({
        'message': 'Company profile updated successfully.',
        'user': updated_user,
        'company': updated_company
    })

@company_bp.route('/upload-logo', methods=['POST'])
@role_required('company')
def upload_logo():
    user_id = session.get('user_id')
    company = get_current_company_record()
    if not company:
        return jsonify({'error': 'Not Found', 'message': 'Company profile not found.'}), 404

    file = request.files.get('logo')
    if not file or not file.filename:
        return jsonify({'error': 'Validation Error', 'message': 'No logo uploaded.'}), 400

    filename = save_uploaded_file(file, 'logo', user_id=user_id)
    if not filename:
        return jsonify({'error': 'Validation Error', 'message': 'Invalid image format.'}), 400

    execute_db("UPDATE companies SET logo = %s WHERE id = %s", (filename, company['id']))
    return jsonify({
        'message': 'Company logo updated successfully.',
        'logo': filename,
        'url': f"/api/uploads/logos/{filename}"
    })

@company_bp.route('/change-password', methods=['POST'])
@role_required('company')
def change_password():
    user_id = session.get('user_id')
    data = request.get_json() or {}
    current_pw = data.get('current_password', '')
    new_pw = data.get('new_password', '')

    ok, error = change_user_password(user_id, current_pw, new_pw)
    if not ok:
        return jsonify({'error': 'Password Error', 'message': error}), 400
    return jsonify({'message': 'Password updated successfully.'})
