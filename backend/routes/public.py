from flask import Blueprint, request, jsonify, session
from backend.services.internship_service import get_platform_stats, get_companies_list, get_public_internships, get_internship_detail
from backend.database.db import query_db, insert_db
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

    items = get_public_internships(
        category=category,
        keyword=keyword,
        location=location,
        duration=duration,
        limit=limit
    )

    # Locations list for filter dropdown
    locations = query_db("SELECT DISTINCT location FROM internships WHERE status = 'active' AND location IS NOT NULL AND location != '' ORDER BY location")

    return jsonify({
        'internships': items,
        'locations': [l['location'] for l in locations]
    })

@public_bp.route('/internships/<int:internship_id>', methods=['GET'])
def internship_detail(internship_id):
    student_id = session.get('student_id')
    detail = get_internship_detail(internship_id, student_id=student_id)
    if not detail:
        return jsonify({'error': 'Not Found', 'message': 'Internship listing not found.'}), 404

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

    # Persist message into contact_messages table
    msg_id = insert_db("""
        INSERT INTO contact_messages (name, email, subject, message, status)
        VALUES (%s, %s, %s, %s, 'new')
    """, (name, email, subject, message))

    return jsonify({
        'message': 'Thank you for reaching out! Our team has received your message and will respond shortly.',
        'contact_id': msg_id
    })
