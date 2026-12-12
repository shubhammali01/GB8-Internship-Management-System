"""
GB8 Internship Management System - External Internship Importer CLI
Re-fetches official SWAYAM Plus listings (or reads a curated JSON file),
verifies live availability, and imports into external_internships without duplicates.

Usage:
  python scripts/import_external_internships.py --live-verify
  python scripts/import_external_internships.py --live-verify --approve
  python scripts/import_external_internships.py --json backend/database/swayam_plus_curated.json --no-live-verify
"""
import argparse
import os
import sys

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.app import app
from backend.database.db import detect_engine, get_db, query_db
from backend.database.migrations import apply_mysql_migrations, apply_sqlite_migrations
from backend.services.external_importer import import_from_json_file


def main():
    parser = argparse.ArgumentParser(description='Import verified external internships into GB8 IMS')
    parser.add_argument(
        '--json',
        default=os.path.join(PROJECT_ROOT, 'backend', 'database', 'swayam_plus_curated.json'),
        help='Path to curated JSON file'
    )
    parser.add_argument('--live-verify', dest='live_verify', action='store_true', default=True)
    parser.add_argument('--no-live-verify', dest='live_verify', action='store_false')
    parser.add_argument('--approve', action='store_true', default=False, help='Mark newly imported listings as approved')
    args = parser.parse_args()

    with app.app_context():
        engine = detect_engine()
        conn = get_db()
        if engine == 'mysql':
            apply_mysql_migrations(conn)
        else:
            apply_sqlite_migrations(conn)

        default_approval = 'approved' if args.approve else 'pending'
        print(f"[IMPORT] Engine: {engine.upper()} | Live Verify: {args.live_verify} | Default Approval: {default_approval}")
        res = import_from_json_file(
            args.json,
            default_approval=default_approval,
            live_verify=args.live_verify
        )
        print(f"[IMPORT] Processed={res['total_processed']} Inserted={res['inserted']} Updated={res['updated']} Skipped={res['skipped']} Status={res['status']}")
        if res['errors']:
            print("[IMPORT] Errors:")
            for err in res['errors']:
                print("  -", err)

        rows = query_db(
            "SELECT id, employer_name, internship_title, work_mode, location, stipend_display, "
            "duration, weekly_hours, openings, application_deadline, listing_status, admin_approval_status "
            "FROM external_internships ORDER BY id ASC"
        )
        print(f"\n[VERIFY] Total rows in external_internships: {len(rows)}")
        for r in rows:
            print(
                f"  #{r['id']} [{r['listing_status']}/{r['admin_approval_status']}] "
                f"{r['employer_name']} — {r['internship_title']} | {r['work_mode']} | {r['location']} | "
                f"{r['stipend_display']} | {r['duration']} | hrs={r['weekly_hours']} | open={r['openings']} | dl={r['application_deadline']}"
            )


if __name__ == '__main__':
    main()
