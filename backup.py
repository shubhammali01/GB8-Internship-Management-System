"""
GB8 Internship Management System - Root Backup & Restore Command
Usage:
  python backup.py create
  python backup.py list
  python backup.py restore <backup_filename_or_path>
"""
import os
import sys

_ROOT = os.path.abspath(os.path.dirname(__file__))
if _ROOT not in sys.path:
    sys.path.insert(0, _ROOT)

from backend.database.backup import main

if __name__ == '__main__':
    main()
