"""
GB8 Internship Management System - Centralized Data Persistence & Storage Test Suite
Verifies all 10 core persistence criteria required by the GB8 Master Specification:
1. Valid record creation.
2. Record retrieval from backend.
3. Record editing and update persistence.
4. Intended deletion behavior (removal vs. safe deactivation).
5. Rejection of invalid requests without data corruption.
6. Data availability across backend process restarts.
7. Session and page refresh persistence.
8. File upload metadata tracking and authorized retrieval.
9. Prevention of unauthorized access to private documents.
10. Preservation of existing valid data during migrations.
"""
import os
import sys
import unittest
import tempfile
import shutil
import json
import sqlite3
import io

# Ensure root directory is on sys.path
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from flask.testing import FlaskClient
from config import Config
from backend.app import create_app
from backend.database.db import get_db, close_db, query_db, execute_db, insert_db, detect_engine
from backend.database.seed import seed_sqlite
from backend.database.migrations import apply_sqlite_migrations
from backend.services.file_service import save_uploaded_file, resolve_file_location, can_access_file


class CSRFFlaskClient(FlaskClient):
    """Test client that mirrors browser behavior by sending X-CSRF-Token from session cookie."""
    def open(self, *args, **kwargs):
        skip_csrf = kwargs.pop('skip_csrf', False)
        method = kwargs.get('method', 'GET').upper()
        if not skip_csrf and method in ('POST', 'PUT', 'PATCH', 'DELETE'):
            csrf_cookie = self.get_cookie('csrf_token')
            if csrf_cookie:
                headers = dict(kwargs.get('headers') or {})
                headers.setdefault('X-CSRF-Token', csrf_cookie.value)
                kwargs['headers'] = headers
        return super().open(*args, **kwargs)

class TestGB8DataPersistence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Create an isolated temporary test directory
        cls.test_dir = tempfile.mkdtemp(prefix="gb8_test_")
        cls.test_db_path = os.path.join(cls.test_dir, "test_gb8.db")
        cls.test_storage_dir = os.path.join(cls.test_dir, "storage")
        os.makedirs(cls.test_storage_dir, exist_ok=True)

        # Override Config paths to use isolated test environment
        cls.prev_use_mysql = os.environ.get('USE_MYSQL')
        cls.prev_db_url = Config.DATABASE_URL
        cls.prev_sqlite_path = Config.SQLITE_PATH
        os.environ['USE_MYSQL'] = '0'
        Config.SQLITE_PATH = cls.test_db_path
        Config.DATABASE_URL = f"sqlite:///{cls.test_db_path}"
        Config.STORAGE_DIR = cls.test_storage_dir
        Config.UPLOAD_FOLDER = os.path.join(cls.test_storage_dir, "uploads")
        Config.DOCUMENTS_FOLDER = os.path.join(Config.UPLOAD_FOLDER, "documents")
        Config.IMAGES_FOLDER = os.path.join(Config.UPLOAD_FOLDER, "images")
        Config.CERTIFICATES_FOLDER = os.path.join(Config.UPLOAD_FOLDER, "certificates")
        Config.OTHER_FOLDER = os.path.join(Config.UPLOAD_FOLDER, "other")
        Config.BACKUPS_FOLDER = os.path.join(cls.test_storage_dir, "backups")

        os.makedirs(Config.DOCUMENTS_FOLDER, exist_ok=True)
        os.makedirs(Config.IMAGES_FOLDER, exist_ok=True)
        os.makedirs(Config.CERTIFICATES_FOLDER, exist_ok=True)
        os.makedirs(Config.BACKUPS_FOLDER, exist_ok=True)

        # Seed isolated test database
        detect_engine(force_refresh=True)
        seed_sqlite(cls.test_db_path, force=True)
        apply_sqlite_migrations(sqlite3.connect(cls.test_db_path))

        # Create test Flask app client
        cls.app = create_app()
        cls.app.config['TESTING'] = True
        cls.app.config['SECRET_KEY'] = 'test-secret-key-1234'
        cls.app.test_client_class = CSRFFlaskClient
        cls.client = cls.app.test_client()

    @classmethod
    def tearDownClass(cls):
        Config.DATABASE_URL = cls.prev_db_url
        Config.SQLITE_PATH = cls.prev_sqlite_path
        if cls.prev_use_mysql is None:
            os.environ.pop('USE_MYSQL', None)
        else:
            os.environ['USE_MYSQL'] = cls.prev_use_mysql
        detect_engine(force_refresh=True)
        # Remove temporary test directory
        if os.path.exists(cls.test_dir):
            shutil.rmtree(cls.test_dir, ignore_errors=True)

    def test_01_record_creation(self):
        """Criterion 1: A valid record can be created persistently."""
        # 1. Register a new student
        res = self.client.post('/api/auth/register', json={
            'name': 'Kavya Sharma',
            'email': 'kavya.persistence@test.edu',
            'password': 'Password@123',
            'role': 'student',
            'college': 'Indian Institute of Technology',
            'course': 'Computer Science',
            'roll_no': 'CS-2026-99',
            'skills': 'Python, SQL, React',
            'year': 'Final Year'
        })
        self.assertEqual(res.status_code, 201, f"Registration response: {res.data}")
        data = json.loads(res.data)
        self.assertIn('user', data)
        self.assertEqual(data['user']['user']['email'], 'kavya.persistence@test.edu')

        # 2. Submit Contact message
        contact_res = self.client.post('/api/public/contact', json={
            'name': 'Inquirer User',
            'email': 'inquirer@example.com',
            'subject': 'Persistence Verification',
            'message': 'Testing persistent contact inquiry storage.'
        })
        self.assertEqual(contact_res.status_code, 200)
        contact_data = json.loads(contact_res.data)
        self.assertIn('contact_id', contact_data)

    def test_02_record_retrieval(self):
        """Criterion 2: The record can be retrieved from backend persistent storage."""
        # Query database directly to confirm persistent disk write
        conn = sqlite3.connect(self.test_db_path)
        conn.row_factory = sqlite3.Row
        user = conn.execute("SELECT * FROM users WHERE email = ?", ('kavya.persistence@test.edu',)).fetchone()
        self.assertIsNotNone(user, "User record must exist on disk in SQLite database.")
        self.assertEqual(user['name'], 'Kavya Sharma')

        # Check contact inquiry on disk
        contact = conn.execute("SELECT * FROM contact_messages WHERE email = ?", ('inquirer@example.com',)).fetchone()
        self.assertIsNotNone(contact, "Contact message must exist in contact_messages table on disk.")
        self.assertEqual(contact['subject'], 'Persistence Verification')
        conn.close()

    def test_03_record_editing_persists(self):
        """Criterion 3: The record can be edited and the changes persist across reads."""
        # Log in as demo student
        login_res = self.client.post('/api/auth/demo-login/student')
        self.assertEqual(login_res.status_code, 200)

        # Update profile
        update_res = self.client.put('/api/student/profile', json={
            'name': 'Student Updated Name',
            'mobile': '+91 98765 43210',
            'college': 'Apex University',
            'course': 'Information Technology',
            'year': '3rd Year',
            'roll_no': 'AU-2026-001',
            'skills': 'TypeScript, GraphQL, Next.js',
            'address': 'Bengaluru, India'
        })
        self.assertEqual(update_res.status_code, 200)

        # Retrieve profile to verify updated state
        get_res = self.client.get('/api/student/profile')
        self.assertEqual(get_res.status_code, 200)
        profile_data = json.loads(get_res.data)
        self.assertEqual(profile_data['user']['name'], 'Student Updated Name')
        self.assertEqual(profile_data['student']['college'], 'Apex University')
        self.assertEqual(profile_data['student']['skills'], 'TypeScript, GraphQL, Next.js')

    def test_04_record_deletion_behavior(self):
        """Criterion 4: Deletion follows intended behavior (removes unused, deactivates used)."""
        # Log in as company
        self.client.post('/api/auth/demo-login/company')

        # Create a new internship listing with no applications
        create_res = self.client.post('/api/company/internships', json={
            'title': 'Temporary Disposable Listing',
            'description': 'This listing will be deleted directly.',
            'category': 'Software Development',
            'location': 'Remote',
            'stipend': 'Unpaid',
            'openings': 1
        })
        self.assertEqual(create_res.status_code, 201)
        internship_id = json.loads(create_res.data)['internship_id']

        # Delete the listing (no applications -> should be physically removed)
        del_res = self.client.delete(f'/api/company/internships/{internship_id}')
        self.assertEqual(del_res.status_code, 200)

        conn = sqlite3.connect(self.test_db_path)
        deleted_item = conn.execute("SELECT id FROM internships WHERE id = ?", (internship_id,)).fetchone()
        self.assertIsNone(deleted_item, "Listing with 0 applications must be deleted from table.")
        conn.close()

    def test_05_invalid_request_rejected_safely(self):
        """Criterion 5: Invalid request rejected without corrupting data."""
        # Try to register user with missing fields
        bad_res = self.client.post('/api/auth/register', json={
            'email': 'not-an-email',
            'password': 'short'
        })
        self.assertEqual(bad_res.status_code, 400)

        # Verify no corrupted row exists
        conn = sqlite3.connect(self.test_db_path)
        bad_row = conn.execute("SELECT id FROM users WHERE email = 'not-an-email'").fetchone()
        self.assertIsNone(bad_row)
        conn.close()

    def test_06_data_survives_process_restart(self):
        """Criterion 6: Data remains available after backend process restarts."""
        # Re-initialize a fresh client and close any active connection context
        fresh_app = create_app()
        fresh_app.config['TESTING'] = True
        fresh_client = fresh_app.test_client()

        # Query public statistics from freshly initialized application instance
        stats_res = fresh_client.get('/api/public/stats')
        self.assertEqual(stats_res.status_code, 200)
        stats = json.loads(stats_res.data)
        self.assertGreater(stats['students'], 0)
        self.assertGreater(stats['companies'], 0)
        self.assertGreater(stats['internships'], 0)

    def test_07_session_and_refresh_persistence(self):
        """Criterion 7: User authentication persists across simulated page refresh."""
        # Login
        login_res = self.client.post('/api/auth/demo-login/student')
        self.assertEqual(login_res.status_code, 200)

        # Simulate page refresh by calling /api/auth/me using existing cookie jar
        me_res = self.client.get('/api/auth/me')
        self.assertEqual(me_res.status_code, 200)
        me_data = json.loads(me_res.data)
        self.assertIsNotNone(me_data['user'])
        self.assertEqual(me_data['user']['user']['role'], 'student')

    def test_08_file_upload_metadata_and_retrieval(self):
        """Criterion 8: Uploaded files store metadata in DB and are accessible."""
        # Log in as demo student
        self.client.post('/api/auth/demo-login/student')

        # Upload a mock PDF resume
        test_file = (io.BytesIO(b"%PDF-1.4 test resume content for verification"), "test_resume.pdf")
        upload_res = self.client.post('/api/student/upload', data={
            'file': test_file,
            'type': 'resume'
        }, content_type='multipart/form-data')

        self.assertEqual(upload_res.status_code, 200, f"Upload response: {upload_res.data}")
        upload_data = json.loads(upload_res.data)
        stored_name = upload_data['filename']

        # Verify metadata exists in file_records table
        conn = sqlite3.connect(self.test_db_path)
        conn.row_factory = sqlite3.Row
        rec = conn.execute("SELECT * FROM file_records WHERE stored_name = ?", (stored_name,)).fetchone()
        self.assertIsNotNone(rec, "Uploaded file must have an entry in file_records table.")
        self.assertEqual(rec['category'], 'resume')
        self.assertIn('pdf', rec['mime_type'])
        conn.close()

        # Verify file download succeeds for authorized student
        file_res = self.client.get(f"/api/uploads/resumes/{stored_name}")
        self.assertEqual(file_res.status_code, 200)
        self.assertIn(b"%PDF-1.4", file_res.data)
        file_res.close()

    def test_09_unauthorized_user_blocked_from_private_files(self):
        """Criterion 9: Unauthorized users cannot access private records or files."""
        # Create unauthenticated client
        unauth_client = self.app.test_client()

        # Attempt to access existing private resume without logging in
        conn = sqlite3.connect(self.test_db_path)
        conn.row_factory = sqlite3.Row
        rec = conn.execute("SELECT stored_name FROM file_records WHERE category = 'resume' LIMIT 1").fetchone()
        conn.close()

        if rec:
            resume_file = rec['stored_name']
            blocked_res = unauth_client.get(f"/api/uploads/resumes/{resume_file}")
            self.assertEqual(blocked_res.status_code, 403, "Unauthenticated access to resumes must return 403 Forbidden.")
            blocked_res.close()

    def test_10_migration_preserves_valid_data(self):
        """Criterion 10: Existing valid data is preserved after database schema migration."""
        conn = sqlite3.connect(self.test_db_path)
        users_before = conn.execute("SELECT COUNT(*) FROM users;").fetchone()[0]
        self.assertGreater(users_before, 0)

        # Run migration again
        apply_sqlite_migrations(conn)

        users_after = conn.execute("SELECT COUNT(*) FROM users;").fetchone()[0]
        self.assertEqual(users_before, users_after, "Migration must never delete or truncate existing rows.")
        conn.close()

    def test_11_csrf_protection_enforced(self):
        """Criterion 11: Cookie-authenticated state-changing requests require a valid X-CSRF-Token."""
        csrf_client = self.app.test_client()
        login_res = csrf_client.post('/api/auth/demo-login/student')
        self.assertEqual(login_res.status_code, 200)

        # Missing CSRF header must be rejected with 403
        blocked = csrf_client.post('/api/notifications/read-all', skip_csrf=True)
        self.assertEqual(blocked.status_code, 403)
        self.assertEqual(json.loads(blocked.data).get('error'), 'CSRF Error')

        # Valid CSRF header must succeed with 200
        allowed = csrf_client.post('/api/notifications/read-all')
        self.assertEqual(allowed.status_code, 200)

    def test_12_mandatory_mysql_no_silent_fallback(self):
        """Criterion 12: When USE_MYSQL=1, engine must stay mysql and never silently fall back to sqlite."""
        prev_url = Config.DATABASE_URL
        prev_use_mysql = os.environ.get('USE_MYSQL')
        prev_port = Config.MYSQL_PORT
        try:
            Config.DATABASE_URL = ''
            Config.MYSQL_PORT = 33069  # Unreachable port
            os.environ['USE_MYSQL'] = '1'
            self.assertEqual(detect_engine(force_refresh=True), 'mysql')
            with self.app.app_context():
                with self.assertRaises(RuntimeError):
                    get_db()
        finally:
            Config.DATABASE_URL = prev_url
            Config.MYSQL_PORT = prev_port
            if prev_use_mysql is None:
                os.environ.pop('USE_MYSQL', None)
            else:
                os.environ['USE_MYSQL'] = prev_use_mysql
            detect_engine(force_refresh=True)

if __name__ == '__main__':
    unittest.main()
