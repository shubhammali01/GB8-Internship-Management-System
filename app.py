"""
GB8 Internship Management System - Root Entrypoint
Delegates execution to backend/app.py
"""
import os
import sys

PROJECT_ROOT = os.path.abspath(os.path.dirname(__file__))
if PROJECT_ROOT in sys.path:
    sys.path.remove(PROJECT_ROOT)
sys.path.insert(0, PROJECT_ROOT)

backend_dir = os.path.join(PROJECT_ROOT, 'backend')
if backend_dir not in sys.path:
    sys.path.insert(1, backend_dir)


from backend.app import app

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    host = os.environ.get('HOST', '0.0.0.0' if 'PORT' in os.environ else '127.0.0.1')
    print(f"Starting GB8 Internship Management System Web API on http://{host}:{port}")
    app.run(debug=False, host=host, port=port)
