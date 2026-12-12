"""
GB8 Internship Management System - External Internships Import, Approval & Expiry Tests
"""
import os
import sys
import unittest
import tempfile
import shutil
import json
import sqlite3
import datetime

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from config import Config
from backend.app import create_app
from backend.database.db import detect_engine
from backend.database.seed import seed_sqlite
from backend.database.migrations import apply_sqlite_migrations
from backend.services.external_importer import import_external_records
from tests.test_persistence import CSRFFlaskClient


class TestExternalInternships(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.prev_use_mysql = os.environ.get('USE_MYSQL')
        cls.prev_url = Config.DATABASE_URL
        cls.prev_sqlite = Config.SQLITE_PATH
        os.environ['USE_MYSQL'] = '0'
        cls.test_dir = tempfile.mkdtemp(prefix="gb8_ext_test_")
        cls.test_db_path = os.path.join(cls.test_dir, "test_ext_gb8.db")

        Config.SQLITE_PATH = cls.test_db_path
        Config.DATABASE_URL = f"sqlite:///{cls.test_db_path}"
        detect_engine(force_refresh=True)

        seed_sqlite(cls.test_db_path, force=True)
        conn = sqlite3.connect(cls.test_db_path)
        apply_sqlite_migrations(conn)
        conn.close()

        cls.app = create_app()
        cls.app.config['TESTING'] = True
        cls.app.config['SECRET_KEY'] = 'test-secret-ext-1234'
        cls.app.test_client_class = CSRFFlaskClient
        cls.client = cls.app.test_client()

    @classmethod
    def tearDownClass(cls):
        Config.DATABASE_URL = cls.prev_url
        Config.SQLITE_PATH = cls.prev_sqlite
        if cls.prev_use_mysql is None:
            os.environ.pop('USE_MYSQL', None)
        else:
            os.environ['USE_MYSQL'] = cls.prev_use_mysql
        detect_engine(force_refresh=True)
        if os.path.exists(cls.test_dir):
            shutil.rmtree(cls.test_dir, ignore_errors=True)

    def test_01_import_and_duplicate_prevention(self):
        """Importing external records prevents duplicates and updates existing rows."""
        sample = [{
            'source_platform': 'SWAYAM Plus',
            'source_listing_id': 'test-uuid-001',
            'source_url': 'https://swayamplus.education.gov.in/internships/test-uuid-001',
            'employer_name': 'Neurosense Labs Private Limited',
            'internship_title': 'AI Engineer Intern',
            'work_mode': 'Remote',
            'stipend_type': 'Unpaid',
            'stipend_display': 'Unpaid',
            'duration': '4 Months',
            'weekly_hours': 40,
            'openings': 1,
            'application_deadline': '2027-06-30',
            'official_apply_url': 'https://swayamplus.education.gov.in/internships/test-uuid-001'
        }]

        with self.app.app_context():
            res1 = import_external_records(sample, default_approval='pending')
            self.assertEqual(res1['inserted'], 1)
            self.assertEqual(res1['updated'], 0)

            # Re-import same source_listing_id with updated openings -> must update, not duplicate
            sample[0]['openings'] = 3
            res2 = import_external_records(sample, default_approval='pending')
            self.assertEqual(res2['inserted'], 0)
            self.assertEqual(res2['updated'], 1)

    def test_02_approval_gates_public_visibility(self):
        """Pending external listings stay hidden publicly until approved by admin."""
        # Ensure pending listing is not visible publicly
        pub_before = self.client.get('/api/internships?source_type=external')
        self.assertEqual(pub_before.status_code, 200)
        titles_before = [i['title'] for i in json.loads(pub_before.data)['internships']]
        self.assertNotIn('AI Engineer Intern', titles_before)

        # Admin logs in and approves
        self.assertEqual(self.client.post('/api/auth/demo-login/admin').status_code, 200)
        ext_list = json.loads(self.client.get('/api/admin/external-internships').data)['external_internships']
        target = next(x for x in ext_list if x['source_listing_id'] == 'test-uuid-001')

        approve_res = self.client.post(f"/api/admin/external-internships/{target['id']}/approve")
        self.assertEqual(approve_res.status_code, 200)

        # Now visible publicly and via detail endpoint
        pub_after = self.client.get('/api/internships?source_type=external&work_mode=Remote&stipend_type=Unpaid')
        items_after = json.loads(pub_after.data)['internships']
        self.assertTrue(any(i['title'] == 'AI Engineer Intern' and i['is_external'] for i in items_after))

        detail_res = self.client.get(f"/api/external-internships/{target['id']}")
        self.assertEqual(detail_res.status_code, 200)
        self.assertEqual(json.loads(detail_res.data)['internship']['openings'], 3)

    def test_03_expired_listings_auto_deactivate(self):
        """Expired external listings automatically mark as expired and leave public catalog."""
        yesterday = (datetime.date.today() - datetime.timedelta(days=1)).strftime('%Y-%m-%d')
        expired_rec = [{
            'source_platform': 'SWAYAM Plus',
            'source_listing_id': 'test-uuid-expired',
            'source_url': 'https://swayamplus.education.gov.in/internships/test-uuid-expired',
            'employer_name': 'SmartBridge Educational Services Private Limited',
            'internship_title': 'Expired Test Intern',
            'work_mode': 'On-site',
            'location': 'Noida, Uttar Pradesh',
            'stipend_type': 'Paid',
            'stipend_display': '₹10,000/month',
            'application_deadline': yesterday,
            'official_apply_url': 'https://swayamplus.education.gov.in/internships/test-uuid-expired'
        }]

        with self.app.app_context():
            import_external_records(expired_rec, default_approval='approved')

        pub_res = self.client.get('/api/internships?source_type=external')
        items = json.loads(pub_res.data)['internships']
        self.assertFalse(any(i['title'] == 'Expired Test Intern' for i in items))

        self.client.post('/api/auth/demo-login/admin')
        admin_items = json.loads(self.client.get('/api/admin/external-internships').data)['external_internships']
        exp_row = next(x for x in admin_items if x['source_listing_id'] == 'test-uuid-expired')
        self.assertEqual(exp_row['listing_status'], 'expired')

    def test_04_admin_edit_and_close(self):
        """Admin can edit extracted fields and close/reject listings."""
        self.client.post('/api/auth/demo-login/admin')
        admin_items = json.loads(self.client.get('/api/admin/external-internships').data)['external_internships']
        target = next(x for x in admin_items if x['source_listing_id'] == 'test-uuid-001')

        edit_res = self.client.put(f"/api/admin/external-internships/{target['id']}", json={
            'duration': '4 months',
            'skills': 'Python, NumPy, TensorFlow'
        })
        self.assertEqual(edit_res.status_code, 200)
        self.assertEqual(json.loads(edit_res.data)['listing']['duration'], '4 months')

        close_res = self.client.post(f"/api/admin/external-internships/{target['id']}/status", json={'listing_status': 'closed'})
        self.assertEqual(close_res.status_code, 200)
        self.assertEqual(self.client.get(f"/api/external-internships/{target['id']}").status_code, 404)


if __name__ == '__main__':
    unittest.main()
