from flask import Blueprint, jsonify, session
from backend.utils.auth import login_required
from backend.services.notification_service import (
    get_user_notifications,
    get_unread_notification_count,
    mark_notification_read,
    mark_all_notifications_read
)

notifications_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')

@notifications_bp.route('', methods=['GET'])
@login_required
def list_notifications():
    user_id = session.get('user_id')
    notifs = get_user_notifications(user_id, limit=20)
    unread_count = get_unread_notification_count(user_id)
    return jsonify({
        'notifications': notifs,
        'unread_count': unread_count
    })

@notifications_bp.route('/<int:notif_id>/read', methods=['POST'])
@login_required
def read_single(notif_id):
    user_id = session.get('user_id')
    unread_count = mark_notification_read(notif_id, user_id)
    return jsonify({
        'message': 'Notification marked as read.',
        'unread_count': unread_count
    })

@notifications_bp.route('/read-all', methods=['POST'])
@login_required
def read_all():
    user_id = session.get('user_id')
    unread_count = mark_all_notifications_read(user_id)
    return jsonify({
        'message': 'All notifications marked as read.',
        'unread_count': unread_count
    })
