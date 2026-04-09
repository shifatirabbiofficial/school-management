const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

// GET /api/notifications
const getAll = async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await pool.query(
      `SELECT * FROM notifications
       WHERE (user_id = ? OR user_id IS NULL)
       ORDER BY created_at DESC LIMIT 50`,
      [userId]
    );
    const unread = rows.filter(r => !r.is_read).length;
    return sendSuccess(res, { notifications: rows, unread });
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// PUT /api/notifications/:id/read
const markRead = async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read=1 WHERE id=? AND (user_id=? OR user_id IS NULL)', [req.params.id, req.user.id]);
    return sendSuccess(res, null, 'Marked as read');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// PUT /api/notifications/read-all
const markAllRead = async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read=1 WHERE user_id=? OR user_id IS NULL', [req.user.id]);
    return sendSuccess(res, null, 'All marked as read');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// POST /api/notifications (admin broadcast)
const create = async (req, res) => {
  try {
    const { title, message, type, user_id } = req.body;
    const [r] = await pool.query(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?,?,?,?)',
      [user_id || null, title, message, type || 'info']
    );
    return sendSuccess(res, { id: r.insertId }, 'Notification sent', 201);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// DELETE /api/notifications/:id
const remove = async (req, res) => {
  try {
    await pool.query('DELETE FROM notifications WHERE id=?', [req.params.id]);
    return sendSuccess(res, null, 'Deleted');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = { getAll, markRead, markAllRead, create, remove };
