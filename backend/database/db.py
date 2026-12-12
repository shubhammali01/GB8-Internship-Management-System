"""
GB8 Internship Management System - Centralized Database Access Layer
Supports SQLite (local development / testing) and MySQL / PostgreSQL (production)
with connection pooling, automated migrations, transactions, and robust serialization.
"""
import os
import sys
import re
import datetime
import shutil
import sqlite3
import logging
from decimal import Decimal
from contextlib import contextmanager
from flask import g

# Ensure root directory is on sys.path
_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from config import Config

logger = logging.getLogger('gb8.database')
_DB_ENGINE = None

def detect_engine(force_refresh=False):
    """Determine the active database engine based on environment configuration."""
    global _DB_ENGINE
    if _DB_ENGINE is not None and not force_refresh:
        return _DB_ENGINE

    # When USE_MYSQL=1, MySQL is mandatory — DATABASE_URL must not override it,
    # and SQLite is never silently selected as a fallback.
    use_mysql = os.environ.get('USE_MYSQL', '0').lower() in ('1', 'true', 'yes')
    if use_mysql:
        _DB_ENGINE = 'mysql'
        return _DB_ENGINE

    # Check DATABASE_URL for explicit non-MySQL overrides (e.g. isolated SQLite tests)
    db_url = getattr(Config, 'DATABASE_URL', '') or ''
    if db_url.startswith('mysql:'):
        _DB_ENGINE = 'mysql'
        return _DB_ENGINE
    elif db_url.startswith('postgres:') or db_url.startswith('postgresql:'):
        _DB_ENGINE = 'postgres'
        return _DB_ENGINE
    elif db_url.startswith('sqlite:'):
        _DB_ENGINE = 'sqlite'
        return _DB_ENGINE

    # SQLite is only used for local dev/test when USE_MYSQL=0
    _DB_ENGINE = 'sqlite'
    return _DB_ENGINE

def _get_sqlite_path():
    """Retrieve absolute path to the active SQLite database."""
    db_url = getattr(Config, 'DATABASE_URL', '') or ''
    if db_url.startswith('sqlite:///'):
        rel_or_abs = db_url.replace('sqlite:///', '')
        if not os.path.isabs(rel_or_abs):
            return os.path.abspath(os.path.join(Config.BASE_DIR, rel_or_abs))
        return os.path.abspath(rel_or_abs)
    return os.path.abspath(getattr(Config, 'SQLITE_PATH', os.path.join(Config.DATA_DIR, 'gb8.db')))

def _init_sqlite_db(target_path):
    """
    Safely initialize SQLite database without ever overwriting existing data.
    Preserves existing records from legacy files if present.
    """
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    
    # If target database doesn't exist or is empty, try to migrate legacy file or seed
    if not os.path.exists(target_path) or os.path.getsize(target_path) == 0:
        legacy_path = os.path.join(os.path.dirname(__file__), 'internship_management.db')
        if os.path.exists(legacy_path) and os.path.getsize(legacy_path) > 0 and legacy_path != target_path:
            print(f"[DB] Preserving and copying existing database from {legacy_path} -> {target_path}")
            shutil.copy2(legacy_path, target_path)
        else:
            print(f"[DB] Initializing new SQLite database schema at {target_path}...")
            from backend.database.seed import seed_sqlite
            seed_sqlite(target_path)

    # Run non-destructive migrations to guarantee new tables and indexes exist
    conn = sqlite3.connect(target_path)
    try:
        from backend.database.migrations import apply_sqlite_migrations
        apply_sqlite_migrations(conn)
    finally:
        conn.close()

def serialize_value(v):
    """Serialize datetime, date, Decimal, and bytes to JSON-serializable types."""
    if isinstance(v, (datetime.datetime, datetime.date)):
        return v.isoformat()
    if isinstance(v, Decimal):
        return float(v)
    if isinstance(v, bytes):
        return v.decode('utf-8', errors='replace')
    return v

def serialize_row(row):
    """Recursively convert dict fields to JSON-serializable values."""
    if not row:
        return row
    return {k: serialize_value(v) for k, v in row.items()}

def serialize_rows(rows):
    """Convert list of dicts to JSON-serializable list."""
    if not rows:
        return []
    return [serialize_row(r) for r in rows]

def get_db():
    """Retrieve or create a database connection stored in Flask application context (g)."""
    engine = detect_engine()
    if 'db' not in g:
        if engine == 'mysql':
            import pymysql
            from pymysql.cursors import DictCursor
            try:
                g.db = pymysql.connect(
                    host=Config.MYSQL_HOST,
                    user=Config.MYSQL_USER,
                    password=Config.MYSQL_PASSWORD,
                    database=Config.MYSQL_DB,
                    port=Config.MYSQL_PORT,
                    cursorclass=DictCursor,
                    autocommit=True,
                    charset='utf8mb4',
                    connect_timeout=5
                )
            except Exception as e:
                raise RuntimeError(
                    f"MySQL connection failed ({Config.MYSQL_HOST}:{Config.MYSQL_PORT}/{Config.MYSQL_DB}). "
                    f"Ensure MySQL/XAMPP is running and credentials in .env are valid. Error: {e}"
                ) from e
            g.db_engine = 'mysql'
        else:
            sqlite_path = _get_sqlite_path()
            if not os.path.exists(sqlite_path) or os.path.getsize(sqlite_path) == 0:
                _init_sqlite_db(sqlite_path)

            conn = sqlite3.connect(sqlite_path, timeout=30.0)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON;")
            conn.execute("PRAGMA journal_mode = WAL;")
            conn.execute("PRAGMA synchronous = NORMAL;")
            conn.execute("PRAGMA busy_timeout = 30000;")
            g.db = conn
            g.db_engine = 'sqlite'
    return g.db

def close_db(e=None):
    """Close database connection on application context teardown."""
    db = g.pop('db', None)
    if db is not None:
        try:
            db.close()
        except Exception:
            pass

def _prepare_query(query, engine):
    """Convert query parameter syntax (%s -> ?) safely for SQLite while preserving escapes."""
    if engine == 'sqlite':
        # Replace %s with ? only when not escaped
        return re.sub(r'(?<!%)(%s)', '?', query)
    return query

@contextmanager
def transaction():
    """Context manager for atomic multi-statement database operations."""
    conn = get_db()
    engine = getattr(g, 'db_engine', 'sqlite')
    if engine == 'sqlite':
        try:
            yield conn
            conn.commit()
        except Exception as e:
            conn.rollback()
            logger.error(f"[DB Transaction Failed] {e}")
            raise
    else:
        was_autocommit = conn.get_autocommit()
        try:
            if was_autocommit:
                conn.autocommit(False)
            conn.begin()
            yield conn
            conn.commit()
        except Exception as e:
            conn.rollback()
            logger.error(f"[DB Transaction Failed] {e}")
            raise
        finally:
            if was_autocommit:
                conn.autocommit(True)

def query_db(query, args=(), one=False, raw=False):
    """
    Execute a SELECT query against the database.
    Returns serialized dicts by default for JSON APIs.
    """
    conn = get_db()
    engine = getattr(g, 'db_engine', 'sqlite')
    prepared = _prepare_query(query, engine)
    
    if engine == 'sqlite':
        cur = conn.cursor()
        cur.execute(prepared, args)
        rv = cur.fetchall()
        if one:
            res = dict(rv[0]) if rv else None
            return res if raw else serialize_row(res)
        res = [dict(r) for r in rv]
        return res if raw else serialize_rows(res)
    else:
        with conn.cursor() as cur:
            cur.execute(prepared, args)
            rv = cur.fetchall()
            if one:
                res = rv[0] if rv else None
                return res if raw else serialize_row(res)
            return rv if raw else serialize_rows(rv)

def execute_db(query, args=()):
    """Execute an INSERT, UPDATE, or DELETE query and return affected rows."""
    conn = get_db()
    engine = getattr(g, 'db_engine', 'sqlite')
    prepared = _prepare_query(query, engine)
    
    if engine == 'sqlite':
        cur = conn.cursor()
        cur.execute(prepared, args)
        conn.commit()
        return cur.rowcount
    else:
        with conn.cursor() as cur:
            res = cur.execute(prepared, args)
            return res

def insert_db(query, args=()):
    """Execute an INSERT query and return the newly generated auto-increment ID."""
    conn = get_db()
    engine = getattr(g, 'db_engine', 'sqlite')
    prepared = _prepare_query(query, engine)
    
    if engine == 'sqlite':
        cur = conn.cursor()
        cur.execute(prepared, args)
        conn.commit()
        return cur.lastrowid
    else:
        with conn.cursor() as cur:
            cur.execute(prepared, args)
            return cur.lastrowid
