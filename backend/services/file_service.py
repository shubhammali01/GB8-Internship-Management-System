"""
GB8 Internship Management System - Managed File Storage Service
Handles sanitized uploads, file metadata persistence in the centralized database,
date-partitioned storage keys, path traversal protection, and role-based file authorization.
"""
import os
import sys
import uuid
import mimetypes
import datetime
from werkzeug.utils import secure_filename

_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from config import Config
from backend.database.db import query_db, insert_db

# Category to folder mapping
CATEGORY_FOLDERS = {
    'resume': 'documents',
    'document': 'documents',
    'documents': 'documents',
    'avatar': 'images',
    'profile': 'images',
    'logo': 'images',
    'images': 'images',
    'certificate': 'certificates',
    'certificates': 'certificates',
    'other': 'other'
}

def get_allowed_extensions(category):
    """Retrieve permissible file extensions for a category."""
    cat = category.lower()
    if cat in ('resume', 'document', 'documents'):
        return Config.ALLOWED_DOCUMENT_EXTENSIONS
    elif cat in ('avatar', 'profile', 'logo', 'images'):
        return Config.ALLOWED_IMAGE_EXTENSIONS
    elif cat in ('certificate', 'certificates'):
        return Config.ALLOWED_CERTIFICATE_EXTENSIONS
    return Config.ALLOWED_DOCUMENT_EXTENSIONS.union(Config.ALLOWED_IMAGE_EXTENSIONS)

def is_allowed_file(filename, category):
    """Check if filename extension matches allowed set."""
    if '.' not in filename:
        return False
    ext = filename.rsplit('.', 1)[1].lower()
    return ext in get_allowed_extensions(category)

def save_uploaded_file(file, category='document', user_id=None, is_public=None):
    """
    Validate, safely store an uploaded file in dedicated partition,
    and persist file metadata into the centralized file_records table.

    Returns:
        dict: File metadata record containing stored_name, relative storage_path, url, etc.
        None: If validation fails.
    """
    if not file or not file.filename:
        return None

    if not is_allowed_file(file.filename, category):
        return None

    folder_category = CATEGORY_FOLDERS.get(category.lower(), 'other')
    now = datetime.datetime.now()
    year_str = now.strftime('%Y')
    month_str = now.strftime('%m')

    # Subdirectory partitioned by category/year/month
    rel_dir = os.path.join('uploads', folder_category, year_str, month_str)
    target_dir = os.path.join(Config.STORAGE_DIR, rel_dir)
    os.makedirs(target_dir, exist_ok=True)

    # Secure unique filename
    raw_name = secure_filename(file.filename)
    if not raw_name:
        raw_name = f"file_{uuid.uuid4().hex[:8]}"
    
    unique_id = uuid.uuid4().hex[:12]
    stored_name = f"{unique_id}_{raw_name}"
    abs_path = os.path.join(target_dir, stored_name)

    # Save to disk
    file.save(abs_path)
    file_size = os.path.getsize(abs_path)
    mime_type, _ = mimetypes.guess_type(raw_name)
    if not mime_type:
        mime_type = 'application/octet-stream'

    # Determine default visibility
    if is_public is None:
        is_public = 1 if folder_category == 'images' else 0

    storage_rel_path = os.path.join(rel_dir, stored_name).replace('\\', '/')

    # Persist metadata to database
    file_id = insert_db("""
        INSERT INTO file_records 
        (user_id, category, original_name, stored_name, storage_path, mime_type, file_size, is_public)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """, (user_id, category, file.filename, stored_name, storage_rel_path, mime_type, file_size, int(bool(is_public))))

    # Also maintain a flat copy in category folder for direct legacy URL compatibility if needed
    flat_target = os.path.join(Config.STORAGE_DIR, 'uploads', folder_category, stored_name)
    try:
        if not os.path.exists(flat_target):
            import shutil
            shutil.copyfile(abs_path, flat_target)
    except Exception:
        pass

    return {
        'id': file_id,
        'stored_name': stored_name,
        'original_name': file.filename,
        'storage_path': storage_rel_path,
        'mime_type': mime_type,
        'file_size': file_size,
        'is_public': is_public
    }

def get_file_record(identifier):
    """
    Retrieve file metadata by integer ID or stored_name string.
    """
    if str(identifier).isdigit():
        return query_db("SELECT * FROM file_records WHERE id = %s", (int(identifier),), one=True)
    return query_db("SELECT * FROM file_records WHERE stored_name = %s", (str(identifier),), one=True)

def resolve_file_location(folder, filename):
    """
    Resolve file location safely while strictly preventing path traversal attacks.
    Checks new managed storage hierarchy first, then checks backward-compatible legacy paths.

    Returns:
        tuple: (absolute_file_path, mime_type) or (None, None)
    """
    # Prevent path traversal
    clean_filename = os.path.basename(filename)
    if clean_filename != filename or '..' in filename or '..' in folder:
        return None, None

    # Check 1: Lookup in file_records
    record = get_file_record(filename)
    if record and record.get('storage_path'):
        target = os.path.join(Config.STORAGE_DIR, record['storage_path'])
        if os.path.exists(target):
            return target, record.get('mime_type')

    # Check 2: Direct lookup in managed storage folder
    folder_cat = CATEGORY_FOLDERS.get(folder.lower(), folder)
    target_direct = os.path.join(Config.STORAGE_DIR, 'uploads', folder_cat, filename)
    if os.path.exists(target_direct):
        mime, _ = mimetypes.guess_type(filename)
        return target_direct, mime

    # Check 3: Check all partitioned subdirectories in managed storage
    search_root = os.path.join(Config.STORAGE_DIR, 'uploads', folder_cat)
    if os.path.exists(search_root):
        for root, _, files in os.walk(search_root):
            if filename in files:
                found_path = os.path.join(root, filename)
                mime, _ = mimetypes.guess_type(filename)
                return found_path, mime

    # Check 4: Fallback to legacy upload folders for backward compatibility
    for legacy_base in Config.LEGACY_UPLOAD_FOLDERS:
        for sub in (folder, folder_cat, 'profile', 'resumes', 'logos', 'certificates'):
            candidate = os.path.join(legacy_base, sub, filename)
            if os.path.exists(candidate):
                mime, _ = mimetypes.guess_type(filename)
                return candidate, mime

    return None, None

def can_access_file(user_session, folder, filename):
    """
    Authorize file access:
    - Public assets (images, logos, avatars) are accessible to all.
    - Private assets (resumes, documents) require authentication and authorization:
      - Admin can access any file.
      - Student can access their own resume/document.
      - Company can access resumes of students who applied to company listings.
    """
    folder_cat = CATEGORY_FOLDERS.get(folder.lower(), folder)
    if folder_cat == 'images':
        return True

    # User must be logged in for documents/resumes
    user_id = user_session.get('user_id')
    user_role = user_session.get('user_role')
    if not user_id:
        return False

    if user_role == 'admin':
        return True

    # Check if student owns the resume
    if user_role == 'student':
        student = query_db("SELECT id, resume, profile_photo FROM students WHERE user_id = %s", (user_id,), one=True)
        if student and (student['resume'] == filename or student['profile_photo'] == filename):
            return True
        # Check via file_records
        record = get_file_record(filename)
        if record and record['user_id'] == user_id:
            return True

    # Check if employer has an active application from this student
    if user_role == 'company':
        company = query_db("SELECT id FROM companies WHERE user_id = %s", (user_id,), one=True)
        if company:
            match = query_db("""
                SELECT a.id FROM applications a
                JOIN internships i ON a.internship_id = i.id
                JOIN students s ON a.student_id = s.id
                WHERE i.company_id = %s AND (s.resume = %s OR a.cover_letter LIKE %s)
            """, (company['id'], filename, f"%{filename}%"), one=True)
            if match:
                return True

            # Also check file_records
            record = get_file_record(filename)
            if record and record['user_id']:
                owner_app = query_db("""
                    SELECT a.id FROM applications a
                    JOIN internships i ON a.internship_id = i.id
                    JOIN students s ON a.student_id = s.id
                    WHERE i.company_id = %s AND s.user_id = %s
                """, (company['id'], record['user_id']), one=True)
                if owner_app:
                    return True

    return False
