from backend.database.db import query_db

def get_platform_stats():
    """Retrieve real-time platform metrics queried directly from MySQL."""
    stats = {
        'students': query_db("SELECT COUNT(*) as c FROM students", one=True)['c'],
        'companies': query_db("SELECT COUNT(*) as c FROM companies", one=True)['c'],
        'internships': query_db("SELECT COUNT(*) as c FROM internships WHERE status = 'active'", one=True)['c'],
        'applications': query_db("SELECT COUNT(*) as c FROM applications", one=True)['c'],
        'placements': query_db("SELECT COUNT(*) as c FROM applications WHERE status IN ('approved', 'completed')", one=True)['c']
    }
    return stats

def get_companies_list():
    """Retrieve all verified demo companies for trust strip and employer browsing."""
    sql = """
        SELECT c.id, c.company_name, c.industry, c.website, c.logo, c.description,
               (SELECT COUNT(*) FROM internships WHERE company_id = c.id AND status = 'active') as active_listings
        FROM companies c
        ORDER BY c.id ASC
    """
    return query_db(sql)

def get_public_internships(category=None, keyword=None, location=None, duration=None, limit=None):
    """Retrieve public active internships with full company info and filtering."""
    sql = """
        SELECT i.*, c.company_name, c.logo, c.industry, c.website,
               (SELECT COUNT(*) FROM applications WHERE internship_id = i.id) as applicants_count
        FROM internships i
        JOIN companies c ON i.company_id = c.id
        WHERE i.status = 'active'
    """
    params = []

    if category and category != 'All':
        sql += " AND i.category = %s"
        params.append(category)

    if keyword:
        sql += " AND (i.title LIKE %s OR i.description LIKE %s OR i.skills LIKE %s OR c.company_name LIKE %s)"
        k_term = f"%{keyword}%"
        params.extend([k_term, k_term, k_term, k_term])

    if location:
        sql += " AND i.location LIKE %s"
        params.append(f"%{location}%")

    if duration:
        sql += " AND i.duration LIKE %s"
        params.append(f"%{duration}%")

    sql += " ORDER BY i.created_at DESC"
    if limit is not None:
        try:
            limit_val = max(1, min(int(limit), 100))
            sql += " LIMIT %s"
            params.append(limit_val)
        except (TypeError, ValueError):
            pass

    return query_db(sql, params)

def get_internship_detail(internship_id, student_id=None):
    """Retrieve full single internship details with application status if user is a student."""
    sql = """
        SELECT i.*, c.company_name, c.logo, c.industry, c.website, c.description as company_desc, c.address as company_address,
               (SELECT COUNT(*) FROM applications WHERE internship_id = i.id) as applicants_count
        FROM internships i
        JOIN companies c ON i.company_id = c.id
        WHERE i.id = %s
    """
    item = query_db(sql, (internship_id,), one=True)
    if not item:
        return None

    if student_id:
        app = query_db("SELECT id, status, applied_at FROM applications WHERE student_id = %s AND internship_id = %s", (student_id, internship_id), one=True)
        item['has_applied'] = bool(app)
        item['user_application'] = app
    else:
        item['has_applied'] = False
        item['user_application'] = None

    return item
