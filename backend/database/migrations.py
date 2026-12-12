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

    # 6. Ensure external_internships table exists
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS external_internships (
        id                    INTEGER PRIMARY KEY AUTOINCREMENT,
        source_platform       TEXT NOT NULL,
        source_listing_id     TEXT NOT NULL,
        source_url            TEXT NOT NULL,
        employer_name         TEXT NOT NULL,
        internship_title      TEXT NOT NULL,
        category              TEXT NOT NULL DEFAULT 'Software Development',
        description           TEXT,
        responsibilities      TEXT,
        requirements          TEXT,
        skills                TEXT,
        location              TEXT,
        state                 TEXT,
        city                  TEXT,
        work_mode             TEXT,
        stipend_type          TEXT NOT NULL DEFAULT 'Unspecified',
        stipend_amount        REAL,
        stipend_currency      TEXT DEFAULT 'INR',
        stipend_display       TEXT,
        duration              TEXT,
        weekly_hours          INTEGER,
        openings              INTEGER,
        application_deadline  DATE,
        official_apply_url    TEXT NOT NULL,
        source_verified_at    TIMESTAMP,
        listing_status        TEXT NOT NULL DEFAULT 'active',
        admin_approval_status TEXT NOT NULL DEFAULT 'pending',
        verification_notes    TEXT,
        created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (source_platform, source_listing_id)
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_status ON external_internships(listing_status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_approval ON external_internships(admin_approval_status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_work_mode ON external_internships(work_mode);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_stipend_type ON external_internships(stipend_type);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_category ON external_internships(category);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_deadline ON external_internships(application_deadline);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_state_city ON external_internships(state, city);")

    # 7. Ensure external_import_logs table exists
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS external_import_logs (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        source_platform  TEXT NOT NULL,
        import_mode      TEXT NOT NULL,
        total_processed  INTEGER NOT NULL DEFAULT 0,
        inserted_count   INTEGER NOT NULL DEFAULT 0,
        updated_count    INTEGER NOT NULL DEFAULT 0,
        skipped_count    INTEGER NOT NULL DEFAULT 0,
        error_count      INTEGER NOT NULL DEFAULT 0,
        status           TEXT NOT NULL DEFAULT 'success',
        error_details    TEXT,
        triggered_by     INTEGER,
        created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_import_log_platform ON external_import_logs(source_platform);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_import_log_created ON external_import_logs(created_at);")

    # 8. Idempotent column additions for Migration 002 on SQLite
    existing_ext_cols = {
        row[1] for row in cursor.execute("PRAGMA table_info(external_internships);").fetchall()
    }
    sqlite_new_cols = {
        'source_type': "ALTER TABLE external_internships ADD COLUMN source_type TEXT NOT NULL DEFAULT 'Government';",
        'data_fingerprint': "ALTER TABLE external_internships ADD COLUMN data_fingerprint TEXT;",
        'posted_at': "ALTER TABLE external_internships ADD COLUMN posted_at DATE;",
        'stipend_min': "ALTER TABLE external_internships ADD COLUMN stipend_min REAL;",
        'stipend_max': "ALTER TABLE external_internships ADD COLUMN stipend_max REAL;",
    }
    for col, ddl in sqlite_new_cols.items():
        if col not in existing_ext_cols:
            cursor.execute(ddl)
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_source_type ON external_internships(source_type);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_ext_fingerprint ON external_internships(data_fingerprint);")

    conn.commit()
    print("[MIGRATION] SQLite schema migrations verified and applied successfully.")


def apply_mysql_migrations(conn):
    """Apply idempotent, non-destructive MySQL migrations (001 + 002)."""
    mig_file = os.path.join(os.path.dirname(__file__), 'migrations', '001_external_internships_up.sql')
    with open(mig_file, 'r', encoding='utf-8') as f:
        lines = [line for line in f.read().splitlines() if not line.strip().startswith('--')]
    statements = [s.strip() for s in '\n'.join(lines).split(';') if s.strip()]

    with conn.cursor() as cur:
        for stmt in statements:
            cur.execute(stmt)

        # Idempotent column checks for Migration 002
        cur.execute("SHOW COLUMNS FROM external_internships;")
        existing_cols = {row[0] if isinstance(row, tuple) else row['Field'] for row in cur.fetchall()}
        mysql_new_cols = [
            ('source_type', "ALTER TABLE external_internships ADD COLUMN source_type VARCHAR(30) NOT NULL DEFAULT 'Government' AFTER source_platform"),
            ('data_fingerprint', "ALTER TABLE external_internships ADD COLUMN data_fingerprint VARCHAR(64) NULL AFTER official_apply_url"),
            ('posted_at', "ALTER TABLE external_internships ADD COLUMN posted_at DATE NULL AFTER application_deadline"),
            ('stipend_min', "ALTER TABLE external_internships ADD COLUMN stipend_min DECIMAL(10,2) NULL AFTER stipend_amount"),
            ('stipend_max', "ALTER TABLE external_internships ADD COLUMN stipend_max DECIMAL(10,2) NULL AFTER stipend_amount"),
        ]
        for col, ddl in mysql_new_cols:
            if col not in existing_cols:
                cur.execute(ddl)

        cur.execute("SHOW INDEX FROM external_internships;")
        existing_idx = {row[2] if isinstance(row, tuple) else row['Key_name'] for row in cur.fetchall()}
        if 'idx_ext_source_type' not in existing_idx:
            cur.execute("ALTER TABLE external_internships ADD INDEX idx_ext_source_type (source_type)")
        if 'idx_ext_fingerprint' not in existing_idx:
            cur.execute("ALTER TABLE external_internships ADD INDEX idx_ext_fingerprint (data_fingerprint)")

    conn.commit()
    print("[MIGRATION] MySQL schema migrations verified and applied successfully.")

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
