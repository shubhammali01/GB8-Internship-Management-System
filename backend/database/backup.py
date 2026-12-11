"""
GB8 Internship Management System - Database Backup & Restoration Engine
Implements atomic, online SQLite backups via sqlite3.Connection.backup(),
timestamped retention in storage/backups/, integrity verification, and safe restoration.
"""
import os
import sys
import sqlite3
import datetime
import argparse

# Ensure project root is on sys.path
_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from config import Config

def get_db_path(custom_path=None):
    """Retrieve absolute path to current SQLite database."""
    if custom_path:
        return os.path.abspath(custom_path)
    return os.path.abspath(getattr(Config, 'SQLITE_PATH', os.path.join(Config.DATA_DIR, 'gb8.db')))

def get_backup_dir(custom_dir=None):
    """Retrieve absolute path to storage/backups directory."""
    if custom_dir:
        b_dir = os.path.abspath(custom_dir)
    else:
        b_dir = os.path.abspath(getattr(Config, 'BACKUPS_FOLDER', os.path.join(Config.STORAGE_DIR, 'backups')))
    os.makedirs(b_dir, exist_ok=True)
    return b_dir

def create_backup(db_path=None, backup_dir=None):
    """
    Perform an online, live SQLite backup using the official SQLite backup API.
    Handles active reader and writer locks safely without table truncation.
    """
    source_path = get_db_path(db_path)
    target_dir = get_backup_dir(backup_dir)

    if not os.path.exists(source_path):
        raise FileNotFoundError(f"Source database not found at {source_path}")

    timestamp = datetime.datetime.now().strftime('%Y-%m-%d_%H%M%S')
    backup_filename = f"gb8_{timestamp}.db"
    dest_path = os.path.join(target_dir, backup_filename)

    print(f"[BACKUP] Initiating live SQLite backup: {source_path} -> {dest_path}")
    source_conn = sqlite3.connect(source_path, timeout=30.0)
    dest_conn = sqlite3.connect(dest_path)

    try:
        # Perform incremental atomic backup
        source_conn.backup(dest_conn, pages=100)
    finally:
        dest_conn.close()
        source_conn.close()

    # Verify backup integrity
    verify_conn = sqlite3.connect(dest_path)
    try:
        check = verify_conn.execute("PRAGMA integrity_check;").fetchone()
        if check and check[0] != 'ok':
            os.remove(dest_path)
            raise RuntimeError(f"Backup integrity verification failed: {check[0]}")
    finally:
        verify_conn.close()

    size_bytes = os.path.getsize(dest_path)
    print(f"[BACKUP] Successfully created verified backup ({size_bytes} bytes): {dest_path}")
    return {
        'status': 'success',
        'filename': backup_filename,
        'path': dest_path,
        'size_bytes': size_bytes,
        'timestamp': timestamp,
        'integrity': 'ok'
    }

def list_backups(backup_dir=None):
    """List all available database backups in order of newest first."""
    target_dir = get_backup_dir(backup_dir)
    backups = []
    for f in os.listdir(target_dir):
        if f.endswith('.db') and f.startswith('gb8_'):
            full_path = os.path.join(target_dir, f)
            size = os.path.getsize(full_path)
            mtime = os.path.getmtime(full_path)
            backups.append({
                'filename': f,
                'path': full_path,
                'size_bytes': size,
                'modified': datetime.datetime.fromtimestamp(mtime).isoformat()
            })
    backups.sort(key=lambda x: x['filename'], reverse=True)
    return backups

def restore_backup(backup_path, target_path=None):
    """
    Safely restore a database from an existing verified backup file.
    Takes a pre-restoration safety snapshot of the target database before overwriting.
    """
    if not os.path.exists(backup_path):
        # Check if user passed just the filename
        alt_path = os.path.join(get_backup_dir(), backup_path)
        if os.path.exists(alt_path):
            backup_path = alt_path
        else:
            raise FileNotFoundError(f"Backup file not found at {backup_path}")

    # Verify source backup integrity before proceeding
    verify_conn = sqlite3.connect(backup_path)
    try:
        check = verify_conn.execute("PRAGMA integrity_check;").fetchone()
        if not check or check[0] != 'ok':
            raise RuntimeError(f"Source backup at {backup_path} is corrupt: {check}")
    finally:
        verify_conn.close()

    dest_db = get_db_path(target_path)
    os.makedirs(os.path.dirname(dest_db), exist_ok=True)

    # If current target database exists, take an emergency pre-restore snapshot
    if os.path.exists(dest_db) and os.path.getsize(dest_db) > 0:
        pre_restore_ts = datetime.datetime.now().strftime('%Y-%m-%d_%H%M%S')
        pre_restore_file = os.path.join(get_backup_dir(), f"gb8_pre_restore_safety_{pre_restore_ts}.db")
        print(f"[RESTORE] Creating safety snapshot of existing database -> {pre_restore_file}")
        shutil_backup_conn = sqlite3.connect(dest_db)
        shutil_dest_conn = sqlite3.connect(pre_restore_file)
        try:
            shutil_backup_conn.backup(shutil_dest_conn)
        finally:
            shutil_dest_conn.close()
            shutil_backup_conn.close()

    # Perform restoration using SQLite backup API
    b_conn = sqlite3.connect(backup_path)
    t_conn = sqlite3.connect(dest_db)
    try:
        b_conn.backup(t_conn)
    finally:
        t_conn.close()
        b_conn.close()

    # Final integrity check on restored database
    final_conn = sqlite3.connect(dest_db)
    try:
        final_check = final_conn.execute("PRAGMA integrity_check;").fetchone()
        if not final_check or final_check[0] != 'ok':
            raise RuntimeError("Restored database failed integrity check.")
    finally:
        final_conn.close()

    print(f"[RESTORE] Database successfully restored from {backup_path} -> {dest_db}")
    return {
        'status': 'success',
        'restored_from': backup_path,
        'target': dest_db,
        'integrity': 'ok'
    }

def main():
    parser = argparse.ArgumentParser(description="GB8 IMS Database Backup & Restore Utility")
    subparsers = parser.add_subparsers(dest='command', required=True)

    subparsers.add_parser('create', help="Create a timestamped live backup")
    subparsers.add_parser('list', help="List all available backups")

    restore_p = subparsers.add_parser('restore', help="Restore database from a backup")
    restore_p.add_argument('backup_path', help="Path or filename of backup to restore")

    args = parser.parse_args()

    if args.command == 'create':
        res = create_backup()
        print(f"Created: {res['filename']} ({res['size_bytes']} bytes)")
    elif args.command == 'list':
        items = list_backups()
        if not items:
            print("No backups found in storage/backups/.")
        else:
            print(f"Found {len(items)} backup(s):")
            for b in items:
                print(f"  {b['filename']}  |  {b['size_bytes'] / 1024:.1f} KB  |  {b['modified']}")
    elif args.command == 'restore':
        restore_backup(args.backup_path)

if __name__ == '__main__':
    main()
