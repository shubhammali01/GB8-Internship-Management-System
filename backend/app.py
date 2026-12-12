import os
import sys
import datetime
import secrets
import threading
import time

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(BASE_DIR, '..'))

# Ensure project root is first on sys.path
if PROJECT_ROOT in sys.path:
    sys.path.remove(PROJECT_ROOT)
sys.path.insert(0, PROJECT_ROOT)

if BASE_DIR not in sys.path:
    sys.path.insert(1, BASE_DIR)

from flask import Flask, jsonify, send_file, session, request
from flask_cors import CORS
from config import Config
from backend.database.db import close_db, get_db, detect_engine
from backend.services.file_service import resolve_file_location, can_access_file


# Import Blueprints
from backend.routes.auth import auth_bp
from backend.routes.public import public_bp
from backend.routes.student import student_bp
from backend.routes.company import company_bp
from backend.routes.admin import admin_bp
from backend.routes.notifications import notifications_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Session & Cookie Security (Cross-origin HTTPS requires SameSite=None + Secure)
    is_production = bool(
        os.environ.get('RAILWAY_ENVIRONMENT')
        or os.environ.get('VERCEL') == '1'
        or os.environ.get('FLASK_ENV') == 'production'
    )
    app.config['SESSION_COOKIE_HTTPONLY'] = True
    app.config['SESSION_COOKIE_SAMESITE'] = 'None' if is_production else 'Lax'
    app.config['SESSION_COOKIE_SECURE'] = is_production
    app.config['PERMANENT_SESSION_LIFETIME'] = datetime.timedelta(days=7)

    # Enable Cross-Origin Resource Sharing with credentials for React SPA
    cors_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]
    if Config.FRONTEND_URL:
        cors_origins.append(Config.FRONTEND_URL)
    for origin in Config.CORS_ORIGINS:
        if origin not in cors_origins:
            cors_origins.append(origin)
    vercel_url = os.environ.get('VERCEL_URL')
    if vercel_url:
        cors_origins.append(f"https://{vercel_url}")
    CORS(
        app,
        supports_credentials=True,
        origins=cors_origins,
        allow_headers=['Content-Type', 'X-CSRF-Token']
    )

    # Ensure centralized data and storage folders exist
    os.makedirs(Config.DATA_DIR, exist_ok=True)
    os.makedirs(Config.DOCUMENTS_FOLDER, exist_ok=True)
    os.makedirs(Config.IMAGES_FOLDER, exist_ok=True)
    os.makedirs(Config.CERTIFICATES_FOLDER, exist_ok=True)
    os.makedirs(Config.OTHER_FOLDER, exist_ok=True)
    os.makedirs(Config.BACKUPS_FOLDER, exist_ok=True)

    # Initialize database connection on startup
    with app.app_context():
        engine = detect_engine()
        try:
            get_db()
        except Exception as e:
            if engine == 'mysql':
                app.logger.error(f"Mandatory MySQL startup connection failed: {e}")
                raise
            app.logger.warning(f"Initial DB check deferred: {e}")

    # Teardown database connection
    app.teardown_appcontext(close_db)

    # Explicit CSRF Protection for cookie-authenticated state-changing requests
    @app.before_request
    def verify_csrf_token():
        if request.method in ('POST', 'PUT', 'PATCH', 'DELETE') and request.path.startswith('/api/'):
            if 'user_id' in session:
                session_token = session.get('csrf_token')
                header_token = request.headers.get('X-CSRF-Token', '')
                if not session_token or not header_token or not secrets.compare_digest(session_token, header_token):
                    return jsonify({
                        'error': 'CSRF Error',
                        'message': 'Missing or invalid CSRF token.'
                    }), 403

    @app.after_request
    def sync_csrf_cookie(response):
        token = session.get('csrf_token')
        if token and request.cookies.get('csrf_token') != token:
            response.set_cookie(
                'csrf_token',
                token,
                httponly=False,
                samesite='None' if is_production else 'Lax',
                secure=is_production
            )
        return response

    # Register Blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(public_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(company_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(notifications_bp)

    # Health Check Endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        try:
            db_conn = get_db()
            engine = detect_engine()
            # Perform query test to verify active read access
            if engine == 'sqlite':
                cur = db_conn.cursor()
                cur.execute("SELECT 1;")
                cur.fetchone()
            else:
                with db_conn.cursor() as cur:
                    cur.execute("SELECT 1;")
                    cur.fetchone()

            return jsonify({
                'status': 'healthy',
                'database': 'connected',
                'engine': engine,
                'timestamp': datetime.datetime.now(datetime.timezone.utc).isoformat()
            }), 200
        except Exception as e:
            app.logger.error(f"Health check database failure: {e}")
            return jsonify({
                'status': 'unhealthy',
                'database': 'disconnected',
                'timestamp': datetime.datetime.now(datetime.timezone.utc).isoformat()
            }), 503

    @app.route('/api/health/db', methods=['GET'])
    def db_health_check():
        try:
            db_conn = get_db()
            engine = detect_engine()
            if engine == 'sqlite':
                cur = db_conn.cursor()
                cur.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table';")
                table_count = cur.fetchone()[0]
            else:
                with db_conn.cursor() as cur:
                    cur.execute("SELECT COUNT(*) AS c FROM information_schema.tables WHERE table_schema = DATABASE();")
                    row = cur.fetchone()
                    table_count = row['c'] if isinstance(row, dict) else row[0]

            return jsonify({
                'status': 'connected',
                'engine': engine,
                'tables_count': table_count,
                'timestamp': datetime.datetime.now(datetime.timezone.utc).isoformat()
            }), 200
        except Exception as e:
            app.logger.error(f"DB health check failure: {e}")
            return jsonify({
                'status': 'disconnected',
                'timestamp': datetime.datetime.now(datetime.timezone.utc).isoformat()
            }), 503


    # Authorized Managed File Serving
    @app.route('/api/uploads/<path:folder>/<path:filename>')
    def serve_upload(folder, filename):
        # 1. Authorize access based on file category and user session
        if not can_access_file(session, folder, filename):
            return jsonify({
                'error': 'Forbidden',
                'message': 'You do not have authorization to view or download this private document.'
            }), 403

        # 2. Resolve physical location while strictly preventing traversal
        abs_path, mime_type = resolve_file_location(folder, filename)
        if not abs_path or not os.path.exists(abs_path):
            return jsonify({
                'error': 'Not Found',
                'message': 'The requested file could not be located in storage.'
            }), 404

        return send_file(abs_path, mimetype=mime_type or 'application/octet-stream')

    # JSON Error Handlers
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({'error': 'Bad Request', 'message': getattr(e, 'description', 'Invalid request payload.')}), 400

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({'error': 'Unauthorized', 'message': getattr(e, 'description', 'Authentication required.')}), 401

    @app.errorhandler(403)
    def forbidden(e):
        return jsonify({'error': 'Forbidden', 'message': getattr(e, 'description', 'Permission denied.')}), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({'error': 'Not Found', 'message': 'Resource not found.'}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({'error': 'Internal Server Error', 'message': 'An unexpected database or server error occurred.'}), 500

    # Optional scheduled background sync for hosted deployments (ENABLE_BACKGROUND_SYNC=1)
    if os.environ.get('ENABLE_BACKGROUND_SYNC', '0').lower() in ('1', 'true', 'yes') and not app.config.get('TESTING'):
        interval_hours = max(1, int(os.environ.get('SYNC_INTERVAL_HOURS', 6)))
        json_path = os.path.join(Config.BASE_DIR, 'backend', 'database', 'swayam_plus_curated.json')

        def _bg_sync_loop():
            from backend.services.external_importer import sync_all_external_listings
            while True:
                time.sleep(interval_hours * 3600)
                with app.app_context():
                    try:
                        sync_all_external_listings(json_path, cooldown_seconds=0)
                    except Exception as exc:
                        app.logger.error(f"Background external sync failed: {exc}")

        sync_thread = threading.Thread(target=_bg_sync_loop, daemon=True, name='gb8-external-sync')
        sync_thread.start()

    return app

app = create_app()

if __name__ == '__main__':
    debug_mode = os.environ.get('FLASK_DEBUG', 'False').lower() in ('true', '1')
    print("Starting GB8 Internship Management System API on http://127.0.0.1:5000")
    app.run(debug=debug_mode, host='127.0.0.1', port=5000)
