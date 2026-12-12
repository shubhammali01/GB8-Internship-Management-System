from backend.database.db import query_db
from backend.services.external_importer import expire_outdated_external_listings


def get_platform_stats():
    """Retrieve real-time platform metrics queried directly from the active database."""
    expire_outdated_external_listings()
    internal_active = query_db("SELECT COUNT(*) as c FROM internships WHERE status = 'active'", one=True)['c']
    external_active = query_db(
        "SELECT COUNT(*) as c FROM external_internships WHERE listing_status = 'active' AND admin_approval_status = 'approved'",
        one=True
    )['c']
    return {
        'students': query_db("SELECT COUNT(*) as c FROM students", one=True)['c'],
        'companies': query_db("SELECT COUNT(*) as c FROM companies", one=True)['c'],
        'internships': internal_active + external_active,
        'internal_internships': internal_active,
        'external_internships': external_active,
        'applications': query_db("SELECT COUNT(*) as c FROM applications", one=True)['c'],
        'placements': query_db("SELECT COUNT(*) as c FROM applications WHERE status IN ('approved', 'completed')", one=True)['c']
    }


def get_companies_list():
    """Retrieve all verified partner companies."""
    sql = """
        SELECT c.id, c.company_name, c.industry, c.website, c.logo, c.description,
               (SELECT COUNT(*) FROM internships WHERE company_id = c.id AND status = 'active') as active_listings
        FROM companies c
        ORDER BY c.id ASC
    """
    return query_db(sql)


def _infer_work_mode(location_str):
    loc = (location_str or '').lower()
    if 'remote' in loc:
        return 'Remote'
    if 'hybrid' in loc:
        return 'Hybrid'
    if loc:
        return 'On-site'
    return None


def _infer_stipend_type(stipend_str):
    s = (stipend_str or '').strip().lower()
    if not s or s == 'unspecified':
        return 'Unspecified'
    if 'unpaid' in s:
        return 'Unpaid'
    return 'Paid'


def get_public_internships(
    category=None,
    keyword=None,
    location=None,
    duration=None,
    limit=None,
    work_mode=None,
    stipend_type=None,
    state=None,
    city=None,
    skills=None,
    source_type='all',
    source_sector=None,
    sort_by='latest'
):
    """Retrieve public active internal + approved external internships with unified filtering & sorting."""
    expire_outdated_external_listings()
    combined = []

    if source_type in (None, '', 'all', 'internal') and source_sector != 'Government':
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

        if skills:
            sql += " AND i.skills LIKE %s"
            params.append(f"%{skills}%")

        if work_mode:
            sql += " AND i.location LIKE %s"
            params.append(f"%{work_mode}%")

        if stipend_type == 'Unpaid':
            sql += " AND (i.stipend IS NULL OR LOWER(i.stipend) LIKE '%%unpaid%%')"
        elif stipend_type == 'Paid':
            sql += " AND i.stipend IS NOT NULL AND LOWER(i.stipend) NOT LIKE '%%unpaid%%'"

        if city:
            sql += " AND i.location LIKE %s"
            params.append(f"%{city}%")

        if state:
            sql += " AND i.location LIKE %s"
            params.append(f"%{state}%")

        sql += " ORDER BY i.created_at DESC"
        for row in query_db(sql, params):
            row['is_external'] = False
            row['listing_key'] = f"int-{row['id']}"
            row['source_platform'] = 'GB8 Partner'
            row['source_type'] = 'Private'
            row['work_mode'] = _infer_work_mode(row.get('location'))
            row['stipend_type'] = _infer_stipend_type(row.get('stipend'))
            combined.append(row)

    if source_type in (None, '', 'all', 'external'):
        ext_sql = """
            SELECT *
            FROM external_internships
            WHERE listing_status = 'active' AND admin_approval_status = 'approved'
        """
        ext_params = []

        if category and category != 'All':
            ext_sql += " AND category = %s"
            ext_params.append(category)

        if keyword:
            ext_sql += " AND (internship_title LIKE %s OR description LIKE %s OR skills LIKE %s OR employer_name LIKE %s)"
            k_term = f"%{keyword}%"
            ext_params.extend([k_term, k_term, k_term, k_term])

        if location:
            ext_sql += " AND location LIKE %s"
            ext_params.append(f"%{location}%")

        if duration:
            ext_sql += " AND duration LIKE %s"
            ext_params.append(f"%{duration}%")

        if skills:
            ext_sql += " AND skills LIKE %s"
            ext_params.append(f"%{skills}%")

        if work_mode:
            ext_sql += " AND work_mode = %s"
            ext_params.append(work_mode)

        if stipend_type in ('Paid', 'Unpaid'):
            ext_sql += " AND stipend_type = %s"
            ext_params.append(stipend_type)

        if state:
            ext_sql += " AND (state LIKE %s OR location LIKE %s)"
            ext_params.extend([f"%{state}%", f"%{state}%"])

        if city:
            ext_sql += " AND (city LIKE %s OR location LIKE %s)"
            ext_params.extend([f"%{city}%", f"%{city}%"])

        if source_sector in ('Government', 'Private'):
            ext_sql += " AND source_type = %s"
            ext_params.append(source_sector)

        ext_sql += " ORDER BY COALESCE(source_verified_at, created_at) DESC"
        for ext in query_db(ext_sql, ext_params):
            combined.append({
                'id': ext['id'],
                'listing_key': f"ext-{ext['id']}",
                'is_external': True,
                'title': ext['internship_title'],
                'company_name': ext['employer_name'],
                'description': ext['description'],
                'responsibilities': ext['responsibilities'],
                'requirements': ext['requirements'],
                'skills': ext['skills'],
                'location': ext['location'] or (ext['work_mode'] or 'India'),
                'state': ext['state'],
                'city': ext['city'],
                'work_mode': ext['work_mode'],
                'stipend': ext['stipend_display'] or ('Unpaid' if ext['stipend_type'] == 'Unpaid' else 'Not disclosed'),
                'stipend_amount': ext.get('stipend_amount') or 0,
                'stipend_type': ext['stipend_type'],
                'duration': ext['duration'],
                'weekly_hours': ext['weekly_hours'],
                'openings': ext['openings'],
                'application_deadline': ext['application_deadline'],
                'category': ext['category'],
                'status': ext['listing_status'],
                'source_platform': ext['source_platform'],
                'source_type': ext.get('source_type') or 'Government',
                'source_url': ext['source_url'],
                'official_apply_url': ext['official_apply_url'],
                'source_verified_at': ext['source_verified_at'],
                'created_at': ext['created_at'],
                'logo': None
            })

    if sort_by == 'deadline':
        combined.sort(key=lambda item: (item.get('application_deadline') is None, str(item.get('application_deadline') or '9999-12-31')))
    elif sort_by == 'stipend_high':
        def _stipend_num(item):
            if item.get('stipend_amount') is not None:
                return float(item['stipend_amount'])
            s = str(item.get('stipend') or '')
            digits = ''.join(ch for ch in s if ch.isdigit())
            return float(digits) if digits else 0.0
        combined.sort(key=_stipend_num, reverse=True)
    else:
        combined.sort(key=lambda item: str(item.get('created_at') or ''), reverse=True)
    if limit is not None:
        try:
            limit_val = max(1, min(int(limit), 100))
            combined = combined[:limit_val]
        except (TypeError, ValueError):
            pass

    return combined


def get_public_filter_options():
    """Return distinct filter options across active internal and approved external listings."""
    int_locs = [
        r['location'] for r in query_db(
            "SELECT DISTINCT location FROM internships WHERE status = 'active' AND location IS NOT NULL AND location != '' ORDER BY location"
        )
    ]
    ext_locs = [
        r['location'] for r in query_db(
            "SELECT DISTINCT location FROM external_internships WHERE listing_status = 'active' AND admin_approval_status = 'approved' AND location IS NOT NULL AND location != '' ORDER BY location"
        )
    ]
    states = [
        r['state'] for r in query_db(
            "SELECT DISTINCT state FROM external_internships WHERE listing_status = 'active' AND admin_approval_status = 'approved' AND state IS NOT NULL AND state != '' ORDER BY state"
        )
    ]
    cities = [
        r['city'] for r in query_db(
            "SELECT DISTINCT city FROM external_internships WHERE listing_status = 'active' AND admin_approval_status = 'approved' AND city IS NOT NULL AND city != '' ORDER BY city"
        )
    ]
    return {
        'locations': sorted(set(int_locs + ext_locs)),
        'states': states,
        'cities': cities
    }


def get_internship_detail(internship_id, student_id=None):
    """Retrieve full single internal internship details with application status if user is a student."""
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

    item['is_external'] = False
    item['source_platform'] = 'GB8 Partner'
    item['work_mode'] = _infer_work_mode(item.get('location'))
    item['stipend_type'] = _infer_stipend_type(item.get('stipend'))

    if student_id:
        app = query_db(
            "SELECT id, status, applied_at FROM applications WHERE student_id = %s AND internship_id = %s",
            (student_id, internship_id),
            one=True
        )
        item['has_applied'] = bool(app)
        item['user_application'] = app
    else:
        item['has_applied'] = False
        item['user_application'] = None

    return item


def get_external_internship_detail(ext_id):
    """Retrieve a single approved, active external internship."""
    expire_outdated_external_listings()
    ext = query_db(
        "SELECT * FROM external_internships WHERE id = %s AND listing_status = 'active' AND admin_approval_status = 'approved'",
        (ext_id,),
        one=True
    )
    if not ext:
        return None

    return {
        'id': ext['id'],
        'is_external': True,
        'title': ext['internship_title'],
        'company_name': ext['employer_name'],
        'description': ext['description'],
        'responsibilities': ext['responsibilities'],
        'requirements': ext['requirements'],
        'skills': ext['skills'],
        'location': ext['location'] or (ext['work_mode'] or 'India'),
        'state': ext['state'],
        'city': ext['city'],
        'work_mode': ext['work_mode'],
        'stipend': ext['stipend_display'] or ('Unpaid' if ext['stipend_type'] == 'Unpaid' else 'Unspecified'),
        'stipend_type': ext['stipend_type'],
        'duration': ext['duration'],
        'weekly_hours': ext['weekly_hours'],
        'openings': ext['openings'],
        'application_deadline': ext['application_deadline'],
        'category': ext['category'],
        'status': ext['listing_status'],
        'source_platform': ext['source_platform'],
        'source_url': ext['source_url'],
        'official_apply_url': ext['official_apply_url'],
        'source_verified_at': ext['source_verified_at'],
        'verification_notes': ext['verification_notes'],
        'created_at': ext['created_at'],
        'logo': None
    }
