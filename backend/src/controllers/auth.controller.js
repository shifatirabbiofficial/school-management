const bcrypt = require('bcryptjs');
const { pool }                = require('../config/database');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const { sendSuccess, sendError } = require('../utils/response');

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const [rows] = await pool.query(
      `SELECT id, name, name_bn, email, password, role, phone, avatar, is_active
       FROM users WHERE email = ? LIMIT 1`,
      [email.toLowerCase().trim()]
    );

    if (!rows.length) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const user = rows[0];

    if (!user.is_active) {
      return sendError(res, 'Your account has been deactivated. Please contact admin.', 403);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const { accessToken, refreshToken } = generateTokenPair(user);

    // Store refresh token hash
    await pool.query('UPDATE users SET refresh_token = ? WHERE id = ?', [refreshToken, user.id]);

    // Remove password from response
    delete user.password;

    // Fetch role-specific profile data
    let profileData = null;
    if (user.role === 'teacher') {
      const [t] = await pool.query(
        'SELECT id, employee_id, designation, department FROM teachers WHERE user_id = ?',
        [user.id]
      );
      profileData = t[0] || null;
    } else if (user.role === 'student') {
      const [s] = await pool.query(
        `SELECT s.id, s.student_id, s.roll_number, s.class_id, s.section_id,
                c.name AS class_name, sec.name AS section_name
         FROM students s
         LEFT JOIN classes c ON c.id = s.class_id
         LEFT JOIN sections sec ON sec.id = s.section_id
         WHERE s.user_id = ?`,
        [user.id]
      );
      profileData = s[0] || null;
    }

    return sendSuccess(res, {
      user,
      profile: profileData,
      accessToken,
      refreshToken,
    }, 'Login successful');

  } catch (err) {
    console.error('[Auth/login]', err);
    return sendError(res, 'Login failed', 500);
  }
};

// POST /api/auth/refresh
const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return sendError(res, 'Refresh token required', 400);

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      return sendError(res, 'Invalid or expired refresh token', 401);
    }

    // Validate stored token
    const [rows] = await pool.query(
      'SELECT id, name, name_bn, email, role, avatar, is_active, refresh_token FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!rows.length || rows[0].refresh_token !== refreshToken) {
      return sendError(res, 'Invalid refresh token', 401);
    }

    const user = rows[0];
    if (!user.is_active) return sendError(res, 'Account deactivated', 403);

    const tokens = generateTokenPair(user);
    await pool.query('UPDATE users SET refresh_token = ? WHERE id = ?', [tokens.refreshToken, user.id]);

    return sendSuccess(res, tokens, 'Token refreshed');
  } catch (err) {
    return sendError(res, 'Token refresh failed', 500);
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await pool.query(
        'UPDATE users SET refresh_token = NULL WHERE refresh_token = ?',
        [refreshToken]
      );
    }
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (err) {
    return sendError(res, 'Logout failed', 500);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, name_bn, email, role, phone, address, avatar, is_active, created_at
       FROM users WHERE id = ? LIMIT 1`,
      [req.user.id]
    );
    if (!rows.length) return sendError(res, 'User not found', 404);
    return sendSuccess(res, rows[0]);
  } catch (err) {
    return sendError(res, 'Failed to fetch profile', 500);
  }
};

// PUT /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return sendError(res, 'User not found', 404);

    const isMatch = await bcrypt.compare(currentPassword, rows[0].password);
    if (!isMatch) return sendError(res, 'Current password is incorrect', 400);

    const hashed = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);

    return sendSuccess(res, null, 'Password changed successfully');
  } catch (err) {
    return sendError(res, 'Failed to change password', 500);
  }
};

module.exports = { login, refresh, logout, getMe, changePassword };
