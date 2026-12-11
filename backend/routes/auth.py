import secrets
from flask import Blueprint, request, jsonify, session
from backend.services.auth_service import authenticate_user, authenticate_demo_user, register_new_user, get_user_profile
from backend.utils.validation import is_valid_email, validate_required_fields

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


def _set_user_session(profile):
    """Populate Flask session cookies from an authenticated user profile."""
    u = profile['user']
    session.clear()
    session.permanent = True
    session['user_id'] = u['id']
    session['user_name'] = u['name']
    session['user_email'] = u['email']
    session['user_role'] = u['role']
    session['csrf_token'] = secrets.token_urlsafe(32)
    if u['role'] == 'student' and profile.get('student'):
        session['student_id'] = profile['student']['id']
    elif u['role'] == 'company' and profile.get('company'):
        session['company_id'] = profile['company']['id']
    return session['csrf_token']


@auth_bp.route('/csrf-token', methods=['GET'])
def get_csrf_token():
    if 'csrf_token' not in session:
        session['csrf_token'] = secrets.token_urlsafe(32)
    return jsonify({'csrf_token': session['csrf_token']})


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    
    required = ['name', 'email', 'password']
    missing = validate_required_fields(data, required)
    if missing:
        return jsonify({'error': 'Validation Error', 'message': f'Missing required fields: {", ".join(missing)}'}), 400

    if not is_valid_email(data.get('email', '')):
        return jsonify({'error': 'Validation Error', 'message': 'Please provide a valid email address.'}), 400

    if len(data.get('password', '')) < 6:
        return jsonify({'error': 'Validation Error', 'message': 'Password must be at least 6 characters long.'}), 400

    profile, error = register_new_user(data)
    if error:
        return jsonify({'error': 'Registration Failed', 'message': error}), 400

    csrf_token = _set_user_session(profile)

    return jsonify({
        'message': 'Registration successful.',
        'user': profile,
        'csrf_token': csrf_token
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Validation Error', 'message': 'Email and password are required.'}), 400

    profile, error = authenticate_user(email, password)
    if error:
        return jsonify({'error': 'Authentication Failed', 'message': error}), 401

    csrf_token = _set_user_session(profile)

    return jsonify({
        'message': 'Logged in successfully.',
        'user': profile,
        'csrf_token': csrf_token
    })

@auth_bp.route('/demo-login/<role>', methods=['POST'])
def demo_login(role):
    profile, error = authenticate_demo_user(role)
    if error:
        return jsonify({'error': 'Demo Login Failed', 'message': error}), 400

    csrf_token = _set_user_session(profile)

    return jsonify({
        'message': f'Logged in as demo {role}.',
        'user': profile,
        'csrf_token': csrf_token
    })

@auth_bp.route('/me', methods=['GET'])
def get_current_user():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'user': None}), 200

    profile = get_user_profile(user_id)
    if not profile or not profile['user']['is_active']:
        session.clear()
        return jsonify({'user': None}), 200

    if 'csrf_token' not in session:
        session['csrf_token'] = secrets.token_urlsafe(32)
    return jsonify({'user': profile, 'csrf_token': session['csrf_token']})

@auth_bp.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out successfully.'})
