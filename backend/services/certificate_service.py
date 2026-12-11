import datetime
import uuid
from backend.database.db import query_db, insert_db

def generate_certificate_number():
    """Generate a unique formal certificate identifier: GB8-CERT-YYYY-MMDDHHMMSS-XXXX."""
    now = datetime.datetime.now()
    year = now.strftime('%Y')
    suffix = now.strftime('%m%d%H%M%S')
    rand_hex = uuid.uuid4().hex[:4].upper()
    return f"GB8-CERT-{year}-{suffix}-{rand_hex}"

def issue_certificate(student_id, internship_id, application_id):
    """Generate and store certificate for a completed internship."""
    existing = query_db("SELECT id, certificate_no FROM certificates WHERE application_id = %s", (application_id,), one=True)
    if existing:
        return existing['id'], existing['certificate_no']

    cert_no = generate_certificate_number()
    today = datetime.date.today()
    cert_id = insert_db("""
        INSERT INTO certificates (student_id, internship_id, application_id, certificate_no, issue_date)
        VALUES (%s, %s, %s, %s, %s)
    """, (student_id, internship_id, application_id, cert_no, today))
    return cert_id, cert_no

def get_certificate_data(cert_id, student_id=None):
    """Retrieve full certificate details for rendering or preview."""
    sql = """
        SELECT cert.*, u.name as student_name, s.college, s.course, s.roll_no,
               i.title as internship_title, i.duration,
               c.company_name, c.logo as company_logo
        FROM certificates cert
        JOIN students s ON cert.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN internships i ON cert.internship_id = i.id
        JOIN companies c ON i.company_id = c.id
        WHERE cert.id = %s
    """
    params = [cert_id]
    if student_id:
        sql += " AND cert.student_id = %s"
        params.append(student_id)

    return query_db(sql, params, one=True)
