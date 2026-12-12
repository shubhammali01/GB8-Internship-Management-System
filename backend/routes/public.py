from flask import Blueprint, request, jsonify, session
from backend.services.internship_service import (
    get_platform_stats,
    get_companies_list,
    get_public_internships,
    get_public_filter_options,
    get_internship_detail,
    get_external_internship_detail
)
from backend.database.db import insert_db
from backend.utils.validation import is_valid_email

public_bp = Blueprint('public', __name__, url_prefix='/api')

@public_bp.route('/public/stats', methods=['GET'])
def stats():
    return jsonify(get_platform_stats())

@public_bp.route('/public/companies', methods=['GET'])
def companies():
    return jsonify({'companies': get_companies_list()})

@public_bp.route('/internships', methods=['GET'])
def internships():
    category = request.args.get('category')
    keyword = request.args.get('q')
    location = request.args.get('location')
    duration = request.args.get('duration')
    limit = request.args.get('limit')
    work_mode = request.args.get('work_mode')
    stipend_type = request.args.get('stipend_type')
    state = request.args.get('state')
    city = request.args.get('city')
    skills = request.args.get('skills')
    source_type = request.args.get('source_type', 'all')
    source_sector = request.args.get('source_sector')
    sort_by = request.args.get('sort', 'latest')

    items = get_public_internships(
        category=category,
        keyword=keyword,
        location=location,
        duration=duration,
        limit=limit,
        work_mode=work_mode,
        stipend_type=stipend_type,
        state=state,
        city=city,
        skills=skills,
        source_type=source_type,
        source_sector=source_sector,
        sort_by=sort_by
    )

    total = len(items)
    page_raw = request.args.get('page')
    per_page_raw = request.args.get('per_page')
    if page_raw is not None:
        try:
            page = max(1, int(page_raw))
            per_page = max(1, min(int(per_page_raw or 12), 50))
        except (TypeError, ValueError):
            page, per_page = 1, 12
        total_pages = max(1, (total + per_page - 1) // per_page)
        start = (page - 1) * per_page
        paged_items = items[start:start + per_page]
    else:
        page = 1
        per_page = total or 12
        total_pages = 1
        paged_items = items

    filter_opts = get_public_filter_options()
    return jsonify({
        'internships': paged_items,
        'total': total,
        'page': page,
        'per_page': per_page,
        'total_pages': total_pages,
        'locations': filter_opts['locations'],
        'states': filter_opts['states'],
        'cities': filter_opts['cities']
    })

@public_bp.route('/internships/<int:internship_id>', methods=['GET'])
def internship_detail(internship_id):
    student_id = session.get('student_id')
    detail = get_internship_detail(internship_id, student_id=student_id)
    if not detail:
        return jsonify({'error': 'Not Found', 'message': 'Internship listing not found.'}), 404

    return jsonify({'internship': detail})

@public_bp.route('/external-internships/<int:ext_id>', methods=['GET'])
def external_internship_detail(ext_id):
    detail = get_external_internship_detail(ext_id)
    if not detail:
        return jsonify({'error': 'Not Found', 'message': 'External internship listing not found or not currently active.'}), 404

    return jsonify({'internship': detail})

@public_bp.route('/public/contact', methods=['POST'])
def contact():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    subject = data.get('subject', '').strip()
    message = data.get('message', '').strip()

    if not name or not email or not message:
        return jsonify({'error': 'Validation Error', 'message': 'Please fill out all required fields.'}), 400

    if not is_valid_email(email):
        return jsonify({'error': 'Validation Error', 'message': 'Please provide a valid email address.'}), 400

    msg_id = insert_db("""
        INSERT INTO contact_messages (name, email, subject, message, status)
        VALUES (%s, %s, %s, %s, 'new')
    """, (name, email, subject, message))

    return jsonify({
        'message': 'Thank you for reaching out! Our team has received your message and will respond shortly.',
        'contact_id': msg_id
    })
