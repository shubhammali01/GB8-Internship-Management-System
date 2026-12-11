"""
GB8 Internship Management System - Controlled Database Migration Engine
Applies idempotent schema upgrades and structural enhancements while
guaranteeing complete preservation of existing user and business records.
"""
import os
import sys
import sqlite3
import datetime

# Ensure project root is on sys.path
_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from config import Config

def apply_sqlite_migrations(conn):
    """
    Apply non-destructive schema migrations and ensure all tables,
    columns, and indexes exist in the target SQLite database.
    """
    cursor = conn.cursor()
    cursor.execute("PRAGMA foreign_keys = ON;")

    # 1. Ensure contact_messages table exists
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS contact_messages (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL,
        email      TEXT NOT NULL,
        subject    TEXT,
        message    TEXT NOT NULL,
        status     TEXT NOT NULL DEFAULT 'new',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at);")

    # 2. Ensure file_records table exists
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS file_records (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id       INTEGER,
        category      TEXT NOT NULL,
        original_name TEXT NOT NULL,
        stored_name   TEXT NOT NULL,
        storage_path  TEXT NOT NULL,
        mime_type     TEXT,
        file_size     INTEGER,
        is_public     INTEGER NOT NULL DEFAULT 0,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_files_user ON file_records(user_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_files_category ON file_records(category);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_files_stored ON file_records(stored_name);")

    # 3. Ensure system_settings table exists
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS system_settings (
        key         TEXT PRIMARY KEY,
        value       TEXT NOT NULL,
        description TEXT,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 4. Populate default system settings if not already present
    default_settings = [
        ('site_name', 'GB8 Internship Management System', 'Platform display name'),
        ('allow_registration', '1', 'Permit public student and employer registration'),
        ('contact_email', 'support@ims.com', 'Official platform contact email'),
        ('max_upload_size_mb', '16', 'Maximum uploaded file size in MB'),
        ('maintenance_mode', '0', 'System maintenance mode toggle')
    ]
    for key, val, desc in default_settings:
        cursor.execute("""
            INSERT OR IGNORE INTO system_settings (key, value, description)
            VALUES (?, ?, ?)
        """, (key, val, desc))

    # 5. Populate file_records for legacy pre-existing uploads if not already recorded
    # Inspect students table for resumes
    cursor.execute("SELECT user_id, resume, profile_photo FROM students WHERE resume IS NOT NULL OR profile_photo IS NOT NULL")
    for user_id, resume, photo in cursor.fetchall():
        if resume:
            cursor.execute("SELECT id FROM file_records WHERE stored_name = ?", (resume,))
            if not cursor.fetchone():
                cursor.execute("""
                    INSERT INTO file_records (user_id, category, original_name, stored_name, storage_path, mime_type, is_public)
                    VALUES (?, 'resume', ?, ?, ?, 'application/pdf', 0)
                """, (user_id, resume, resume, f"uploads/documents/{resume}"))
        if photo:
            cursor.execute("SELECT id FROM file_records WHERE stored_name = ?", (photo,))
            if not cursor.fetchone():
                cursor.execute("""
                    INSERT INTO file_records (user_id, category, original_name, stored_name, storage_path, mime_type, is_public)
                    VALUES (?, 'avatar', ?, ?, ?, 'image/jpeg', 1)
                """, (user_id, photo, photo, f"uploads/images/{photo}"))

    # Inspect companies table for logos
    cursor.execute("SELECT user_id, logo FROM companies WHERE logo IS NOT NULL")
    for user_id, logo in cursor.fetchall():
        if logo:
            cursor.execute("SELECT id FROM file_records WHERE stored_name = ?", (logo,))
            if not cursor.fetchone():
                cursor.execute("""
                    INSERT INTO file_records (user_id, category, original_name, stored_name, storage_path, mime_type, is_public)
                    VALUES (?, 'logo', ?, ?, ?, 'image/png', 1)
                """, (user_id, logo, logo, f"uploads/images/{logo}"))

    conn.commit()
    print("[MIGRATION] SQLite schema migrations verified and applied successfully.")

def run_migrations(db_path=None):
    """Run migrations on the specified or default SQLite database file."""
    if not db_path:
        db_path = Config.SQLITE_PATH

    os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
    conn = sqlite3.connect(db_path)
    try:
        apply_sqlite_migrations(conn)
    finally:
        conn.close()

if __name__ == '__main__':
    run_migrations()
