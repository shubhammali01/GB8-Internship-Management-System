from backend.database.db import query_db, insert_db, execute_db

def create_notification(user_id, message, link=None):
    """Insert an in-app notification for a user."""
    sql = "INSERT INTO notifications (user_id, message, link, is_read) VALUES (%s, %s, %s, 0)"
    return insert_db(sql, (user_id, message, link))

def get_user_notifications(user_id, limit=15):
    """Fetch notifications for a user."""
    sql = """
        SELECT id, message, link, is_read, created_at 
        FROM notifications 
        WHERE user_id = %s 
        ORDER BY created_at DESC 
        LIMIT %s
    """
    return query_db(sql, (user_id, limit))

def get_unread_notification_count(user_id):
    """Count unread notifications for a user."""
    sql = "SELECT COUNT(*) as count FROM notifications WHERE user_id = %s AND is_read = 0"
    res = query_db(sql, (user_id,), one=True)
    return res['count'] if res else 0

def mark_notification_read(notif_id, user_id):
    """Mark a single notification as read."""
    sql = "UPDATE notifications SET is_read = 1 WHERE id = %s AND user_id = %s"
    execute_db(sql, (notif_id, user_id))
    return get_unread_notification_count(user_id)

def mark_all_notifications_read(user_id):
    """Mark all notifications as read for a user."""
    sql = "UPDATE notifications SET is_read = 1 WHERE user_id = %s"
    execute_db(sql, (user_id,))
    return 0
