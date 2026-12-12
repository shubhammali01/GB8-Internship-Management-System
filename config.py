"""
GB8 Internship Management System - Unified Configuration Module
Provides centralized settings for database connection, storage directories,
file uploads, and application security across local development and production.
"""
import os

# Base directory points to the project root
PROJECT_ROOT = os.path.abspath(os.path.dirname(__file__))

# Load .env file if present (without overriding existing OS environment variables)
_env_path = os.path.join(PROJECT_ROOT, '.env')
if os.path.exists(_env_path):
    with open(_env_path, 'r', encoding='utf-8') as _ef:
        for _line in _ef:
            _line = _line.strip()
            if not _line or _line.startswith('#') or '=' not in _line:
                continue
            _k, _v = _line.split('=', 1)
            _k = _k.strip()
            _v = _v.strip().strip('"').strip("'")
            if _k and _k not in os.environ:
                os.environ[_k] = _v

class Config:
    # Application Security
    SECRET_KEY = os.environ.get('SECRET_KEY', 'gb8-ims-dev-secret-key-change-in-production')
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    PERMANENT_SESSION_LIFETIME = 7 * 24 * 3600  # 7 days

    # Project Root and Core Directories
    BASE_DIR = PROJECT_ROOT
    _IS_VERCEL = os.environ.get('VERCEL') == '1'
    DATA_DIR = os.environ.get('DATA_DIR', '/tmp/gb8_data' if _IS_VERCEL else os.path.join(PROJECT_ROOT, 'data'))
    STORAGE_DIR = os.environ.get('STORAGE_DIR', '/tmp/gb8_storage' if _IS_VERCEL else os.path.join(PROJECT_ROOT, 'storage'))

    # SQLite Database Location
    SQLITE_PATH = os.environ.get('SQLITE_PATH', os.path.join(DATA_DIR, 'gb8.db'))

    # Unified DATABASE_URL (supports SQLite, PostgreSQL, MySQL)
    DATABASE_URL = os.environ.get('DATABASE_URL', '')

    # MySQL Database Settings (supports Railway MYSQL* and standard MYSQL_* env vars)
    MYSQL_HOST = os.environ.get('MYSQLHOST') or os.environ.get('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.environ.get('MYSQLUSER') or os.environ.get('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.environ.get('MYSQLPASSWORD') if 'MYSQLPASSWORD' in os.environ else os.environ.get('MYSQL_PASSWORD', '')
    MYSQL_DB = os.environ.get('MYSQLDATABASE') or os.environ.get('MYSQL_DB', 'internship_management')
    MYSQL_PORT = int(os.environ.get('MYSQLPORT') or os.environ.get('MYSQL_PORT', 3306))

    # Frontend / CORS Origins (comma-separated in CORS_ORIGINS or single FRONTEND_URL)
    FRONTEND_URL = os.environ.get('FRONTEND_URL', '').strip().rstrip('/')
    CORS_ORIGINS = [
        o.strip().rstrip('/')
        for o in os.environ.get('CORS_ORIGINS', '').split(',')
        if o.strip()
    ]

    # Dedicated Managed Storage Structure
    UPLOAD_FOLDER = os.path.join(STORAGE_DIR, 'uploads')
    DOCUMENTS_FOLDER = os.path.join(UPLOAD_FOLDER, 'documents')
    IMAGES_FOLDER = os.path.join(UPLOAD_FOLDER, 'images')
    CERTIFICATES_FOLDER = os.path.join(UPLOAD_FOLDER, 'certificates')
    OTHER_FOLDER = os.path.join(UPLOAD_FOLDER, 'other')
    BACKUPS_FOLDER = os.path.join(STORAGE_DIR, 'backups')

    # Backward-compatible folder aliases
    RESUMES_FOLDER = DOCUMENTS_FOLDER
    AVATARS_FOLDER = IMAGES_FOLDER
    LOGOS_FOLDER = IMAGES_FOLDER

    # Legacy upload folders checked during fallback lookups
    LEGACY_UPLOAD_FOLDERS = [
        os.path.join(PROJECT_ROOT, 'backend', 'uploads'),
        os.path.join(PROJECT_ROOT, 'uploads')
    ]

    # File Upload Limits & Permissions
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB max limit
    ALLOWED_RESUME_EXTENSIONS = {'pdf', 'doc', 'docx'}
    ALLOWED_DOCUMENT_EXTENSIONS = {'pdf', 'doc', 'docx', 'txt', 'rtf'}
    ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'svg'}
    ALLOWED_CERTIFICATE_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg'}
