"""
GB8 Internship Management System - Upload Helpers
Provides unified helpers delegating to file_service.
"""
import os
import sys

_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from backend.services.file_service import (
    save_uploaded_file as service_save_file,
    is_allowed_file,
    resolve_file_location,
    can_access_file,
    get_file_record
)

def allowed_file(filename, allowed_set):
    """Check if filename has an allowed extension."""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_set

def save_uploaded_file(file, folder_type='resume', user_id=None):
    """
    Save uploaded file safely with unique ID and persist metadata to database.
    folder_type: 'resume', 'avatar', 'profile', 'logo', 'certificate'
    Returns saved stored filename (str) or None if invalid.
    """
    res = service_save_file(file, category=folder_type, user_id=user_id)
    if res and 'stored_name' in res:
        return res['stored_name']
    return None

__all__ = [
    'allowed_file',
    'save_uploaded_file',
    'is_allowed_file',
    'resolve_file_location',
    'can_access_file',
    'get_file_record'
]
