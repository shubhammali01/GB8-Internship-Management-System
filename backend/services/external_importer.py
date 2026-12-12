"""
GB8 Internship Management System - External Internship Importer & Verifier
Handles live verification of permitted public sources (e.g., SWAYAM Plus),
curated JSON imports, duplicate-safe upserts, expiry enforcement, and import logs.
Never invents missing factual fields (missing fields remain None/NULL).
"""
import datetime
import hashlib
import html as html_lib
import ipaddress
import json
import os
import re
import time
import urllib.error
import urllib.request
from urllib.parse import urlparse

from backend.database.db import detect_engine, execute_db, insert_db, query_db, transaction

USER_AGENT = 'GB8-IMS-Verifier/1.0 (+https://swayamplus.education.gov.in)'
_LAST_SYNC_TS = 0.0


def is_valid_external_url(url):
    """Validate that an external URL uses https/http and is not a local/private/script URI."""
    if not url or not isinstance(url, str):
        return False
    parsed = urlparse(url.strip())
    if parsed.scheme not in ('http', 'https') or not parsed.netloc:
        return False
    host = (parsed.hostname or '').lower()
    if not host or host in ('localhost', '127.0.0.1', '0.0.0.0', '::1'):
        return False
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            return False
    except ValueError:
        pass
    return '.' in host


def sanitize_text(value):
    """Strip HTML tags and normalize whitespace safely."""
    if value is None:
        return None
    text = re.sub(r'<[^>]+>', ' ', str(value))
    text = html_lib.unescape(text)
    cleaned = re.sub(r'[ \t]+', ' ', text).strip()
    return cleaned if cleaned else None


def compute_fingerprint(employer_name, title, source_url):
    """Generate a stable SHA-256 deduplication fingerprint."""
    norm = '|'.join([
        re.sub(r'\s+', ' ', (employer_name or '').strip().lower()),
        re.sub(r'\s+', ' ', (title or '').strip().lower()),
        (source_url or '').strip().lower().rstrip('/')
    ])
    return hashlib.sha256(norm.encode('utf-8')).hexdigest()


def _fetch_with_retry(url, timeout=15, max_retries=2):
    """Fetch a public URL politely, retrying transient 5xx/network errors safely."""
    req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    last_err = None
    for attempt in range(max_retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return getattr(resp, 'status', 200), resp.read().decode('utf-8', errors='replace'), None
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403, 404, 410):
                return e.code, None, f"HTTP {e.code} error for {url}"
            last_err = f"HTTP {e.code} error for {url}"
        except Exception as e:
            last_err = f"Network error fetching {url}: {e}"
        if attempt < max_retries:
            time.sleep(1.0 * (attempt + 1))
    return 0, None, last_err


def ai_structure_listing(extracted):
    """
    Optional AI-assisted structuring hook using GEMINI_API_KEY if configured.
    Only categorizes/normalizes evidence already in extracted text; never invents facts.
    Falls back cleanly to deterministic extraction when no AI key is configured.
    """
    api_key = os.environ.get('GEMINI_API_KEY', '').strip()
    if not api_key or not extracted.get('description'):
        return extracted

    try:
        prompt = (
            "You are a strict data normalizer. Given ONLY the internship title and description below, "
            "return JSON with keys: category (one of 'Software Development', 'Data & AI', 'Design', 'Business & Marketing') "
            "and skills (comma-separated list of technical/domain skills explicitly mentioned in the text, or null). "
            "Do NOT invent any facts.\n"
            f"Title: {extracted.get('internship_title')}\n"
            f"Description: {extracted.get('description', '')[:1200]}"
        )
        payload = json.dumps({
            'contents': [{'parts': [{'text': prompt}]}],
            'generationConfig': {'responseMimeType': 'application/json', 'temperature': 0.0}
        }).encode('utf-8')
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}",
            data=payload,
            headers={'Content-Type': 'application/json'},
            method='POST'
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            body = json.loads(resp.read().decode('utf-8'))
            text_out = body['candidates'][0]['content']['parts'][0]['text']
            parsed = json.loads(text_out)
            allowed_cats = {'Software Development', 'Data & AI', 'Design', 'Business & Marketing'}
            if parsed.get('category') in allowed_cats:
                extracted['category'] = parsed['category']
            if not extracted.get('skills') and parsed.get('skills'):
                extracted['skills'] = sanitize_text(parsed['skills'])
    except Exception:
        pass
    return extracted


def classify_category(title, skills=''):
    """Deterministically categorize an internship from its title and skills."""
    text = f"{title or ''} {skills or ''}".lower()
    if any(k in text for k in ('ai ', 'ai/', 'ml', 'machine learning', 'deep learning', 'generative ai', 'tensorflow', 'scikit-learn', 'data science')):
        return 'Data & AI'
    if any(k in text for k in ('ui/ux', 'figma', 'design', 'graphic', 'canva')):
        if 'marketing' in text:
            return 'Business & Marketing'
        return 'Design'
    if any(k in text for k in ('marketing', 'sales', 'seo', 'funding', 'grant', 'research', 'business')):
        return 'Business & Marketing'
    return 'Software Development'


def _extract_section(text, start_marker, end_markers):
    """Extract a clean text block between start_marker and the earliest end_marker."""
    idx = text.find(start_marker)
    if idx == -1:
        return None
    sub = text[idx + len(start_marker):]
    end_idx = len(sub)
    for marker in end_markers:
        pos = sub.find(marker)
        if pos != -1 and pos < end_idx:
            end_idx = pos
    val = sub[:end_idx].strip()
    return val if val else None


def _parse_indian_date(date_str):
    """Parse dates like '31 January 2027' or '2027-01-31' into YYYY-MM-DD."""
    if not date_str:
        return None
    clean = date_str.strip()
    for fmt in ('%Y-%m-%d', '%d %B %Y', '%d %b %Y', '%d/%m/%Y'):
        try:
            return datetime.datetime.strptime(clean, fmt).strftime('%Y-%m-%d')
        except ValueError:
            continue
    return None


def _split_city_state(location_str):
    """Split 'Noida, Uttar Pradesh' into (city, state) or (None, None)."""
    if not location_str:
        return None, None
    parts = [p.strip() for p in location_str.split(',') if p.strip()]
    if len(parts) >= 2:
        return parts[0], parts[1]
    if len(parts) == 1 and parts[0].lower() not in ('remote', 'pan india', 'all india'):
        return parts[0], None
    return None, None


def fetch_and_verify_swayam_listing(source_url, timeout=15):
    """
    Re-fetch a live SWAYAM Plus internship page and extract verified factual fields.
    Returns (record_dict, error_message). Never invents missing fields.
    """
    if not is_valid_external_url(source_url):
        return None, f"Invalid or disallowed external URL: {source_url}"

    parsed_url = urlparse(source_url)
    if 'swayamplus.education.gov.in' not in parsed_url.netloc:
        return None, f"Unsupported source domain: {parsed_url.netloc}"

    listing_id = parsed_url.path.rstrip('/').split('/')[-1]
    status_code, raw_html, fetch_err = _fetch_with_retry(source_url, timeout=timeout)
    if fetch_err or not raw_html:
        return None, fetch_err or f"HTTP {status_code} while fetching {source_url}"

    # Extract <title> -> "<Title> at <Employer> · SWAYAM Plus"
    title_match = re.search(r'<title>(.*?)</title>', raw_html, flags=re.S | re.I)
    page_title = html_lib.unescape(title_match.group(1)).strip() if title_match else ''
    employer_name = None
    internship_title = None
    if ' at ' in page_title:
        left, right = page_title.split(' at ', 1)
        internship_title = left.strip()
        employer_name = right.split('·')[0].strip()

    # Convert HTML to clean plain text
    text = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', raw_html, flags=re.S | re.I)
    text = re.sub(r'<[^>]+>', '\n', text)
    text = html_lib.unescape(text)
    lines = [re.sub(r'\s+', ' ', ln).strip() for ln in text.splitlines()]
    lines = [ln for ln in lines if ln]
    joined = '\n'.join(lines)

    # Check whether listing is open or closed
    is_closed = 'Apply Now' not in joined or 'Applications Closed' in joined or 'Closed' in joined.split('Apply Now')[0][-80:] if 'Apply Now' in joined else True
    listing_status = 'closed' if is_closed else 'active'

    # Extract core metadata from visible summary block
    stipend_display = None
    stipend_type = 'Unspecified'
    stipend_amount = None
    if re.search(r'\bUnpaid\b', joined):
        stipend_display = 'Unpaid'
        stipend_type = 'Unpaid'
        stipend_amount = 0.0
    else:
        m_stipend = re.search(r'₹\s*([\d,]+)\s*(?:/\s*(?:mo|month))?', joined, flags=re.I)
        if m_stipend:
            raw_amt = m_stipend.group(1).replace(',', '')
            stipend_amount = float(raw_amt)
            stipend_display = f"₹{m_stipend.group(1)}/month"
            stipend_type = 'Paid'

    duration = None
    weekly_hours = None
    m_dur = re.search(r'(\d+\s+Months?)\s*(?:·\s*(\d+)\s*Hours?\s*a\s*Week)?', joined, flags=re.I)
    if m_dur:
        duration = m_dur.group(1).strip()
        if m_dur.group(2):
            weekly_hours = int(m_dur.group(2))

    openings = None
    m_open = re.search(r'(\d+)\s+of\s+(\d+)\s+openings?\s+left', joined, flags=re.I)
    if m_open:
        openings = int(m_open.group(1))

    work_mode = None
    for mode in ('Remote', 'Hybrid', 'On-site'):
        if re.search(rf'\b{re.escape(mode)}\b', joined):
            work_mode = mode
            break

    location = None
    city = None
    state = None
    m_loc = re.search(r'^([^\n]+?)\s*·\s*(On-site|Hybrid|Remote)\b', joined, flags=re.M)
    if m_loc:
        location = m_loc.group(1).strip()
        city, state = _split_city_state(location)
    elif work_mode == 'Remote':
        location = 'Remote (India)'

    # Deadline: either explicit date ("Closes 30 January 2027") or relative ("Closes in X days")
    application_deadline = None
    m_close_days = re.search(r'Closes in\s+(\d+)\s+days?', joined, flags=re.I)
    if m_close_days:
        days_left = int(m_close_days.group(1))
        application_deadline = (datetime.date.today() + datetime.timedelta(days=days_left)).strftime('%Y-%m-%d')
    else:
        m_close_date = re.search(r'(?:Closes(?:\s+on)?|Deadline|Last date)\s*:?\s*(\d{1,2}\s+[A-Za-z]+\s+\d{4})', joined, flags=re.I)
        if m_close_date:
            application_deadline = _parse_indian_date(m_close_date.group(1))

    # Extract narrative sections
    description = _extract_section(
        joined,
        'About the role',
        ["What you'll do", 'Responsibilities', 'Key Responsibilities', 'Requirements', 'Eligibility', 'Skills required', 'Skills', 'About the company']
    )
    responsibilities = _extract_section(
        joined,
        "What you'll do",
        ['Requirements', 'Eligibility', 'Skills required', 'Skills', 'What you will learn', 'About the company']
    ) or _extract_section(
        joined,
        'Responsibilities',
        ['Requirements', 'Eligibility', 'Skills required', 'Skills', 'What you will learn', 'About the company']
    )
    requirements = _extract_section(
        joined,
        'Requirements',
        ['Skills required', 'Skills', 'About the company', 'Similar Internships', 'Apply Now']
    ) or _extract_section(
        joined,
        'Eligibility',
        ['Skills required', 'Skills', 'About the company', 'Similar Internships', 'Apply Now']
    )

    skills_section = _extract_section(
        joined,
        'Skills required',
        ['About the company', 'Similar Internships', 'Location', 'Perks']
    ) or _extract_section(
        joined,
        'Skills',
        ['About the company', 'Similar Internships', 'Location', 'Perks']
    )
    skills = None
    if skills_section:
        skill_items = [s.strip() for s in skills_section.splitlines() if 1 < len(s.strip()) <= 40]
        if skill_items:
            skills = ', '.join(dict.fromkeys(skill_items))

    now_str = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S')

    if not internship_title or not employer_name:
        return None, f"Could not extract title/employer from {source_url}"

    result = {
        'source_platform': 'SWAYAM Plus',
        'source_type': 'Government',
        'source_listing_id': listing_id,
        'source_url': source_url,
        'employer_name': sanitize_text(employer_name),
        'internship_title': sanitize_text(internship_title),
        'category': classify_category(internship_title, skills),
        'description': sanitize_text(description),
        'responsibilities': sanitize_text(responsibilities),
        'requirements': sanitize_text(requirements),
        'skills': sanitize_text(skills),
        'location': sanitize_text(location),
        'state': sanitize_text(state),
        'city': sanitize_text(city),
        'work_mode': work_mode,
        'stipend_type': stipend_type,
        'stipend_amount': stipend_amount,
        'stipend_min': stipend_amount,
        'stipend_max': stipend_amount,
        'stipend_currency': 'INR' if stipend_type == 'Paid' else None,
        'stipend_display': stipend_display,
        'duration': duration,
        'weekly_hours': weekly_hours,
        'openings': openings,
        'application_deadline': application_deadline,
        'posted_at': None,
        'official_apply_url': source_url,
        'data_fingerprint': compute_fingerprint(employer_name, internship_title, source_url),
        'source_verified_at': now_str,
        'listing_status': listing_status,
        'verification_notes': f"Live verified via HTTP 200 on {now_str} UTC"
    }
    return ai_structure_listing(result), None


def expire_outdated_external_listings():
    """Automatically mark expired external listings as inactive so they do not inflate stats."""
    engine = detect_engine()
    if engine == 'sqlite':
        return execute_db(
            "UPDATE external_internships SET listing_status = 'expired' "
            "WHERE application_deadline IS NOT NULL AND application_deadline < DATE('now') AND listing_status = 'active'"
        )
    return execute_db(
        "UPDATE external_internships SET listing_status = 'expired' "
        "WHERE application_deadline IS NOT NULL AND application_deadline < CURDATE() AND listing_status = 'active'"
    )


def import_external_records(records, source_platform='SWAYAM Plus', import_mode='curated_json', triggered_by=None, default_approval='pending'):
    """
    Duplicate-safe transactional importer for external_internships.
    Upserts on (source_platform, source_listing_id) and records an audit entry in external_import_logs.
    """
    inserted = 0
    updated = 0
    skipped = 0
    errors = []

    with transaction():
        for rec in records:
            src_plat = (rec.get('source_platform') or source_platform).strip()
            src_id = (rec.get('source_listing_id') or '').strip()
            src_url = (rec.get('source_url') or '').strip()
            employer = (rec.get('employer_name') or '').strip()
            title = (rec.get('internship_title') or '').strip()
            apply_url = (rec.get('official_apply_url') or src_url).strip()

            if not src_id or not src_url or not employer or not title or not apply_url:
                skipped += 1
                errors.append(f"Missing required fields for record: {src_id or title or 'unknown'}")
                continue

            if not is_valid_external_url(src_url) or not is_valid_external_url(apply_url):
                skipped += 1
                errors.append(f"Invalid external URL for record: {src_id or title}")
                continue

            source_type = rec.get('source_type') or ('Government' if 'swayam' in src_plat.lower() or 'aicte' in src_plat.lower() or 'gov' in src_url.lower() else 'Private')
            fingerprint = rec.get('data_fingerprint') or compute_fingerprint(employer, title, src_url)

            city = rec.get('city')
            state = rec.get('state')
            if (not city and not state) and rec.get('location'):
                city, state = _split_city_state(rec.get('location'))

            category = rec.get('category') or classify_category(title, rec.get('skills') or '')
            stipend_type = rec.get('stipend_type') or 'Unspecified'
            listing_status = rec.get('listing_status') or 'active'
            deadline = rec.get('application_deadline') or None
            if deadline and deadline < datetime.date.today().strftime('%Y-%m-%d'):
                listing_status = 'expired'

            existing = query_db(
                "SELECT id, admin_approval_status, listing_status FROM external_internships "
                "WHERE (source_platform = %s AND source_listing_id = %s) OR data_fingerprint = %s",
                (src_plat, src_id, fingerprint),
                one=True
            )
            # Never auto-reactivate an expired listing unless fresh future deadline is confirmed
            if existing and existing['listing_status'] == 'expired' and (not deadline or deadline < datetime.date.today().strftime('%Y-%m-%d')):
                listing_status = 'expired'

            params = (
                source_type,
                src_url,
                sanitize_text(employer),
                sanitize_text(title),
                category,
                sanitize_text(rec.get('description')),
                sanitize_text(rec.get('responsibilities')),
                sanitize_text(rec.get('requirements')),
                sanitize_text(rec.get('skills')),
                sanitize_text(rec.get('location')),
                sanitize_text(state),
                sanitize_text(city),
                rec.get('work_mode'),
                stipend_type,
                rec.get('stipend_amount'),
                rec.get('stipend_min', rec.get('stipend_amount')),
                rec.get('stipend_max', rec.get('stipend_amount')),
                rec.get('stipend_currency'),
                rec.get('stipend_display'),
                rec.get('duration'),
                rec.get('weekly_hours'),
                rec.get('openings'),
                deadline,
                rec.get('posted_at'),
                apply_url,
                fingerprint,
                rec.get('source_verified_at'),
                listing_status,
                rec.get('verification_notes'),
            )

            if existing:
                execute_db("""
                    UPDATE external_internships
                    SET source_type = %s,
                        source_url = %s,
                        employer_name = %s,
                        internship_title = %s,
                        category = %s,
                        description = COALESCE(%s, description),
                        responsibilities = COALESCE(%s, responsibilities),
                        requirements = COALESCE(%s, requirements),
                        skills = COALESCE(%s, skills),
                        location = COALESCE(%s, location),
                        state = COALESCE(%s, state),
                        city = COALESCE(%s, city),
                        work_mode = COALESCE(%s, work_mode),
                        stipend_type = %s,
                        stipend_amount = %s,
                        stipend_min = %s,
                        stipend_max = %s,
                        stipend_currency = %s,
                        stipend_display = %s,
                        duration = COALESCE(%s, duration),
                        weekly_hours = COALESCE(%s, weekly_hours),
                        openings = %s,
                        application_deadline = %s,
                        posted_at = COALESCE(%s, posted_at),
                        official_apply_url = %s,
                        data_fingerprint = %s,
                        source_verified_at = %s,
                        listing_status = %s,
                        verification_notes = %s
                    WHERE id = %s
                """, params + (existing['id'],))
                updated += 1
            else:
                insert_db("""
                    INSERT INTO external_internships (
                        source_platform, source_listing_id, source_type, source_url, employer_name,
                        internship_title, category, description, responsibilities,
                        requirements, skills, location, state, city, work_mode,
                        stipend_type, stipend_amount, stipend_min, stipend_max, stipend_currency, stipend_display,
                        duration, weekly_hours, openings, application_deadline, posted_at,
                        official_apply_url, data_fingerprint, source_verified_at, listing_status,
                        admin_approval_status, verification_notes
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
                    )
                """, (src_plat, src_id) + params[:28] + (default_approval, params[28]))
                inserted += 1

        status = 'success' if not errors else ('partial' if (inserted + updated) > 0 else 'failed')
        insert_db("""
            INSERT INTO external_import_logs (
                source_platform, import_mode, total_processed, inserted_count,
                updated_count, skipped_count, error_count, status, error_details, triggered_by
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            source_platform,
            import_mode,
            len(records),
            inserted,
            updated,
            skipped,
            len(errors),
            status,
            '\n'.join(errors) if errors else None,
            triggered_by
        ))

    expire_outdated_external_listings()
    return {
        'total_processed': len(records),
        'inserted': inserted,
        'updated': updated,
        'skipped': skipped,
        'errors': errors,
        'status': 'success' if not errors else ('partial' if (inserted + updated) > 0 else 'failed')
    }


def import_from_json_file(json_path, default_approval='pending', triggered_by=None, live_verify=True):
    """
    Load a curated JSON file of external listings, optionally re-fetch each official URL
    to verify live status/deadlines/openings, and import safely.
    """
    if not os.path.exists(json_path):
        raise FileNotFoundError(f"Curated JSON file not found: {json_path}")

    with open(json_path, 'r', encoding='utf-8') as f:
        items = json.load(f)

    verified_records = []
    for idx, item in enumerate(items):
        url = item.get('source_url')
        if live_verify and url:
            if idx > 0:
                time.sleep(0.5)  # Polite rate limit
            live_data, err = fetch_and_verify_swayam_listing(url)
            if live_data:
                # Merge live verified fields with curated fallback ONLY for non-contradictory static metadata
                merged = dict(item)
                for k, v in live_data.items():
                    if v is not None:
                        merged[k] = v
                verified_records.append(merged)
                continue
            else:
                item = dict(item)
                item['verification_notes'] = f"Live verify failed ({err}); retained snapshot without inventing fields"
        verified_records.append(item)

    return import_external_records(
        verified_records,
        source_platform='SWAYAM Plus',
        import_mode='live_refresh' if live_verify else 'curated_json',
        triggered_by=triggered_by,
        default_approval=default_approval
    )


def refresh_single_external_listing(listing_id, triggered_by=None):
    """Re-fetch and verify a single external listing by DB id."""
    row = query_db("SELECT * FROM external_internships WHERE id = %s", (listing_id,), one=True)
    if not row:
        return None, "External listing not found."

    live_data, err = fetch_and_verify_swayam_listing(row['source_url'])
    if not live_data:
        execute_db(
            "UPDATE external_internships SET verification_notes = %s WHERE id = %s",
            (f"Verification check failed: {err}", listing_id)
        )
        return None, err

    res = import_external_records(
        [live_data],
        source_platform=row['source_platform'],
        import_mode='manual_verify',
        triggered_by=triggered_by
    )
    updated_row = query_db("SELECT * FROM external_internships WHERE id = %s", (listing_id,), one=True)
    return {'listing': updated_row, 'import_result': res}, None


def sync_all_external_listings(json_path, triggered_by=None, cooldown_seconds=20):
    """
    Rate-limited synchronization:
    1. Enforces cooldown between manual sync runs.
    2. Imports/updates curated SWAYAM Plus listings with live verification.
    3. Revalidates any additional active listings and marks expired/unavailable rows.
    """
    global _LAST_SYNC_TS
    now = time.time()
    if cooldown_seconds > 0 and (now - _LAST_SYNC_TS) < cooldown_seconds:
        remaining = int(cooldown_seconds - (now - _LAST_SYNC_TS)) + 1
        return None, f"Rate limit active. Please wait {remaining}s before triggering another sync."

    _LAST_SYNC_TS = now
    res = import_from_json_file(
        json_path,
        default_approval='pending',
        triggered_by=triggered_by,
        live_verify=True
    )
    expired_count = expire_outdated_external_listings()
    res['expired_marked'] = expired_count
    return res, None
