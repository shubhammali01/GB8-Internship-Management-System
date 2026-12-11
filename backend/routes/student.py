from flask import Blueprint, request, jsonify, session
from backend.database.db import query_db, execute_db, transaction
from backend.utils.auth import role_required
from backend.utils.uploads import save_uploaded_file
from backend.services.auth_service import change_user_password
from backend.services.application_service import submit_application, get_student_applications, get_student_placement
from backend.services.certificate_service import get_certificate_data

student_bp = Blueprint('student', __name__, url_prefix='/api/student')

def get_current_student_record():
    user_id = session.get('user_id')
    return query_db("SELECT * FROM students WHERE user_id = %s", (user_id,), one=True)

@student_bp.route('/dashboard', methods=['GET'])
@role_required('student')
def dashboard():
    student = get_current_student_record()
    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    s_id = student['id']
    app_counts = query_db("""
        SELECT COUNT(*) as total_applied,
               COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) as pending,
               COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) as approved,
               COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) as completed
        FROM applications
        WHERE student_id = %s
    """, (s_id,), one=True)
    cert_count = query_db("SELECT COUNT(*) as c FROM certificates WHERE student_id = %s", (s_id,), one=True)['c']
    metrics = {
        'total_applied': app_counts['total_applied'],
        'pending': app_counts['pending'],
        'approved': app_counts['approved'],
        'completed': app_counts['completed'],
        'certificates': cert_count
    }

    recent_apps = query_db("""
        SELECT a.*, i.title, i.location, i.stipend, i.duration, c.company_name, c.logo
        FROM applications a
        JOIN internships i ON a.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
        WHERE a.student_id = %s
        ORDER BY a.applied_at DESC
        LIMIT 5
    """, (s_id,))

    active_placement = query_db("""
        SELECT r.*, i.title, i.duration, c.company_name, c.website
        FROM internship_records r
        JOIN internships i ON r.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
        WHERE r.student_id = %s AND r.status = 'ongoing'
        ORDER BY r.created_at DESC
        LIMIT 1
    """, (s_id,), one=True)

    return jsonify({
        'metrics': metrics,
        'recent_applications': recent_apps,
        'active_placement': active_placement
    })

@student_bp.route('/internships', methods=['GET'])
@role_required('student')
def internships():
    student = get_current_student_record()
    s_id = student['id'] if student else 0

    keyword = request.args.get('q', '').strip()
    category = request.args.get('category', '').strip()
    location = request.args.get('location', '').strip()

    sql = """
        SELECT i.*, c.company_name, c.logo, c.industry,
               (SELECT id FROM applications WHERE student_id = %s AND internship_id = i.id) as user_app_id,
               (SELECT status FROM applications WHERE student_id = %s AND internship_id = i.id) as user_app_status
        FROM internships i
        JOIN companies c ON i.company_id = c.id
        WHERE i.status = 'active'
    """
    params = [s_id, s_id]

    if category and category != 'All':
        sql += " AND i.category = %s"
        params.append(category)

    if keyword:
        sql += " AND (i.title LIKE %s OR i.description LIKE %s OR i.skills LIKE %s OR c.company_name LIKE %s)"
        term = f"%{keyword}%"
        params.extend([term, term, term, term])

    if location:
        sql += " AND i.location LIKE %s"
        params.append(f"%{location}%")

    sql += " ORDER BY i.created_at DESC"
    all_internships = query_db(sql, params)

    return jsonify({'internships': all_internships})

@student_bp.route('/apply/<int:internship_id>', methods=['POST'])
@role_required('student')
def apply(internship_id):
    student = get_current_student_record()
    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    data = request.get_json() or {}
    cover_letter = data.get('cover_letter', '').strip()
    student_name = session.get('user_name', 'Student')

    app_id, error = submit_application(student['id'], student_name, internship_id, cover_letter)
    if error:
        return jsonify({'error': 'Application Error', 'message': error}), 400

    return jsonify({
        'message': 'Your application has been submitted successfully!',
        'application_id': app_id
    }), 201

@student_bp.route('/applications', methods=['GET'])
@role_required('student')
def applications():
    student = get_current_student_record()
    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    status_filter = request.args.get('status', '').strip()
    apps = get_student_applications(student['id'], status_filter)
    return jsonify({'applications': apps})

@student_bp.route('/my-internship', methods=['GET'])
@role_required('student')
def my_internship():
    student = get_current_student_record()
    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    placements = get_student_placement(student['id'])
    return jsonify({'placements': placements})

@student_bp.route('/certificate/<int:cert_id>', methods=['GET'])
@role_required('student')
def certificate(cert_id):
    student = get_current_student_record()
    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    cert = get_certificate_data(cert_id, student_id=student['id'])
    if not cert:
        return jsonify({'error': 'Not Found', 'message': 'Certificate not found or unauthorized.'}), 404

    return jsonify({'certificate': cert})

@student_bp.route('/profile', methods=['GET', 'PUT'])
@role_required('student')
def profile():
    user_id = session.get('user_id')
    student = get_current_student_record()
    user = query_db("SELECT id, name, email FROM users WHERE id = %s", (user_id,), one=True)

    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    if request.method == 'GET':
        return jsonify({'user': user, 'student': student})

    # PUT update
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    mobile = data.get('mobile', '').strip()
    college = data.get('college', '').strip()
    course = data.get('course', '').strip()
    year = data.get('year', '').strip()
    roll_no = data.get('roll_no', '').strip()
    skills = data.get('skills', '').strip()
    address = data.get('address', '').strip()

    with transaction():
        if name:
            execute_db("UPDATE users SET name = %s WHERE id = %s", (name, user_id))
            session['user_name'] = name

        execute_db("""
            UPDATE students 
            SET mobile = %s, college = %s, course = %s, year = %s, roll_no = %s, skills = %s, address = %s
            WHERE id = %s
        """, (mobile, college, course, year, roll_no, skills, address, student['id']))

    updated_student = get_current_student_record()
    updated_user = query_db("SELECT id, name, email FROM users WHERE id = %s", (user_id,), one=True)
    return jsonify({
        'message': 'Profile updated successfully.',
        'user': updated_user,
        'student': updated_student
    })

@student_bp.route('/upload', methods=['POST'])
@role_required('student')
def upload_file():
    user_id = session.get('user_id')
    student = get_current_student_record()
    if not student:
        return jsonify({'error': 'Not Found', 'message': 'Student profile not found.'}), 404

    upload_type = request.form.get('type')  # 'avatar' or 'resume'
    if upload_type not in ('avatar', 'resume'):
        return jsonify({'error': 'Validation Error', 'message': 'Invalid upload type.'}), 400

    file = request.files.get('file')
    if not file or not file.filename:
        return jsonify({'error': 'Validation Error', 'message': 'No file uploaded.'}), 400

    filename = save_uploaded_file(file, upload_type, user_id=user_id)
    if not filename:
        return jsonify({'error': 'Validation Error', 'message': 'Invalid file format or size.'}), 400

    if upload_type == 'avatar':
        execute_db("UPDATE students SET profile_photo = %s WHERE id = %s", (filename, student['id']))
    elif upload_type == 'resume':
        execute_db("UPDATE students SET resume = %s WHERE id = %s", (filename, student['id']))

    return jsonify({
        'message': f'{"Profile photo" if upload_type == "avatar" else "Resume"} uploaded successfully.',
        'filename': filename,
        'url': f"/api/uploads/{'profile' if upload_type == 'avatar' else 'resumes'}/{filename}"
    })

@student_bp.route('/change-password', methods=['POST'])
@role_required('student')
def change_password():
    user_id = session.get('user_id')
    data = request.get_json() or {}
    current_pw = data.get('current_password', '')
    new_pw = data.get('new_password', '')

    ok, error = change_user_password(user_id, current_pw, new_pw)
    if not ok:
        return jsonify({'error': 'Password Error', 'message': error}), 400
    return jsonify({'message': 'Password updated successfully.'})
