import logging
from werkzeug.security import generate_password_hash, check_password_hash
from backend.database.db import query_db, insert_db, execute_db, transaction

logger = logging.getLogger('gb8.auth')

def get_user_profile(user_id):
    """Retrieve full user details including student or company record."""
    user = query_db("SELECT id, name, email, role, is_active, created_at FROM users WHERE id = %s", (user_id,), one=True)
    if not user:
        return None

    profile_data = {'user': user}
    if user['role'] == 'student':
        student = query_db("SELECT * FROM students WHERE user_id = %s", (user_id,), one=True)
        profile_data['student'] = student
    elif user['role'] == 'company':
        company = query_db("SELECT * FROM companies WHERE user_id = %s", (user_id,), one=True)
        profile_data['company'] = company

    return profile_data

def authenticate_user(email, password):
    """Authenticate user with email and password."""
    user = query_db("SELECT * FROM users WHERE email = %s", (email,), one=True)
    if not user:
        return None, "Invalid email address or password."
    
    if not check_password_hash(user['password'], password):
        return None, "Invalid email address or password."

    if not user['is_active']:
        return None, "Your account has been deactivated. Please contact administrator."

    return get_user_profile(user['id']), None

def authenticate_demo_user(role):
    """Authenticate via one-click demo credentials."""
    role = role.lower()
    email_map = {
        'admin': 'admin@ims.com',
        'student': 'student@ims.com',
        'company': 'company@ims.com'
    }
    if role not in email_map:
        return None, "Invalid demo role."

    user = query_db("SELECT * FROM users WHERE email = %s", (email_map[role],), one=True)
    if not user:
        return None, f"Demo account for {role} not found. Please run seed script."

    return get_user_profile(user['id']), None

def register_new_user(data):
    """Register a new student or company user in an atomic transaction."""
    role = data.get('role', 'student')
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    existing = query_db("SELECT id FROM users WHERE email = %s", (email,), one=True)
    if existing:
        return None, "An account with this email address already exists."

    hashed = generate_password_hash(password)
    
    try:
        with transaction():
            user_id = insert_db(
                "INSERT INTO users (name, email, password, role) VALUES (%s, %s, %s, %s)",
                (name, email, hashed, role)
            )

            if role == 'student':
                college = data.get('college', '').strip()
                course = data.get('course', '').strip()
                roll_no = data.get('roll_no', '').strip()
                skills = data.get('skills', '').strip()
                mobile = data.get('mobile', '').strip()
                year = data.get('year', '').strip()

                insert_db(
                    "INSERT INTO students (user_id, college, course, roll_no, skills, mobile, year) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    (user_id, college, course, roll_no, skills, mobile, year)
                )
            elif role == 'company':
                company_name = data.get('company_name', '').strip() or name
                website = data.get('website', '').strip()
                industry = data.get('industry', '').strip()
                phone = data.get('phone', '').strip()
                address = data.get('address', '').strip()

                insert_db(
                    "INSERT INTO companies (user_id, company_name, website, industry, phone, address) VALUES (%s, %s, %s, %s, %s, %s)",
                    (user_id, company_name, website, industry, phone, address)
                )

        return get_user_profile(user_id), None
    except Exception as e:
        logger.error(f"Database registration failed: {e}")
        return None, "Registration failed due to a server error. Please try again."


def change_user_password(user_id, current_password, new_password):
    """Verify current password and update to a new hashed password."""
    user = query_db("SELECT password FROM users WHERE id = %s", (user_id,), one=True)
    if not user or not check_password_hash(user['password'], current_password):
        return False, "Current password is incorrect."

    if len(new_password) < 6:
        return False, "New password must be at least 6 characters long."

    hashed = generate_password_hash(new_password)
    execute_db("UPDATE users SET password = %s WHERE id = %s", (hashed, user_id))
    return True, None
