const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// GET /api/users  (admin only - all users with role filter)
const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { role, search, is_active } = req.query;
    const conditions = [], params = [];
    if (role)      { conditions.push('role = ?');   params.push(role); }
    if (is_active !== undefined) { conditions.push('is_active = ?'); params.push(is_active); }
    if (search) {
      conditions.push('(name LIKE ? OR email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT id, name, name_bn, email, role, phone, is_active, created_at
       FROM users ${where} ORDER BY role ASC, name ASC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users ${where}`, params);
    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) { return sendError(res, 'Failed to fetch users', 500); }
};

// PUT /api/users/:id/toggle-active
const toggleActive = async (req, res) => {
  try {
    const [user] = await pool.query('SELECT id, is_active FROM users WHERE id=?', [req.params.id]);
    if (!user.length) return sendError(res, 'User not found', 404);
    const newStatus = user[0].is_active ? 0 : 1;
    await pool.query('UPDATE users SET is_active=? WHERE id=?', [newStatus, req.params.id]);
    return sendSuccess(res, { is_active: newStatus }, newStatus ? 'User activated' : 'User deactivated');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// PUT /api/users/:id/reset-password  (admin resets any user's password)
const resetPassword = async (req, res) => {
  try {
    const { new_password } = req.body;
    if (!new_password || new_password.length < 4) return sendError(res, 'Password min 4 characters', 400);
    const hashed = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password=?, refresh_token=NULL WHERE id=?', [hashed, req.params.id]);
    return sendSuccess(res, null, 'Password reset successfully');
  } catch (err) { return sendError(res, 'Failed to reset password', 500); }
};

module.exports = { getAll, toggleActive, resetPassword };
