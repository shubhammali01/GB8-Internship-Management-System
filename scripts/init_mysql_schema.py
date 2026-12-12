"""
GB8 Internship Management System - Safe One-Time Production MySQL Schema Initializer
Applies backend/database/schema.sql table definitions idempotently (CREATE TABLE IF NOT EXISTS)
against the configured MySQL database (MYSQLDATABASE / MYSQL_DB) without dropping tables
or seeding fake demo data.
"""
import os
import sys

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import pymysql
from config import Config


def init_mysql_schema():
    schema_path = os.path.join(PROJECT_ROOT, 'backend', 'database', 'schema.sql')
    if not os.path.exists(schema_path):
        raise FileNotFoundError(f"Canonical MySQL schema not found at {schema_path}")

    with open(schema_path, 'r', encoding='utf-8') as f:
        raw_sql = f.read()

    # Strip SQL comments and skip database-level CREATE DATABASE / USE statements
    # so the script targets Railway's MYSQLDATABASE (or MYSQL_DB) directly.
    lines = [
        line for line in raw_sql.splitlines()
        if not line.strip().startswith('--')
    ]
    cleaned_sql = '\n'.join(lines)
    statements = []
    for stmt in cleaned_sql.split(';'):
        s = stmt.strip()
        if not s:
            continue
        upper = s.upper()
        if upper.startswith('CREATE DATABASE') or upper.startswith('USE '):
            continue
        statements.append(s)

    print(f"[MYSQL INIT] Connecting to {Config.MYSQL_HOST}:{Config.MYSQL_PORT}/{Config.MYSQL_DB}...")
    conn = pymysql.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=Config.MYSQL_DB,
        charset='utf8mb4',
        autocommit=False,
        connect_timeout=10
    )

    try:
        with conn.cursor() as cur:
            for stmt in statements:
                cur.execute(stmt)
        conn.commit()
        print(f"[MYSQL INIT] Verified/created {len(statements)} schema table(s) successfully. No demo data seeded.")
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == '__main__':
    init_mysql_schema()
