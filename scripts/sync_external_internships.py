r"""
GB8 Internship Management System - Scheduled Synchronization Script
Safe to run via Windows Task Scheduler or cron to revalidate external listings
and automatically expire outdated opportunities.

Windows Task Scheduler example (every 6 hours):
  schtasks /create /tn "GB8_External_Sync" /tr "\"C:\...\Internship Management System\.venv\Scripts\python.exe\" \"C:\...\Internship Management System\scripts\sync_external_internships.py\"" /sc HOURLY /mo 6
"""
import os
import sys

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.app import app
from backend.services.external_importer import sync_all_external_listings


def main():
    json_path = os.path.join(PROJECT_ROOT, 'backend', 'database', 'swayam_plus_curated.json')
    with app.app_context():
        res, err = sync_all_external_listings(json_path, triggered_by=None, cooldown_seconds=0)
        if err:
            print(f"[SYNC ERROR] {err}")
            sys.exit(1)
        print(
            f"[SYNC OK] Processed={res['total_processed']} Inserted={res['inserted']} "
            f"Updated={res['updated']} ExpiredMarked={res.get('expired_marked', 0)} Status={res['status']}"
        )


if __name__ == '__main__':
    main()
