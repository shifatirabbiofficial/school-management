const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// GET /api/teachers
const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const search = req.query.search ? `%${req.query.search}%` : null;
    const conditions = [], params = [];
    if (search) {
      conditions.push('(u.name LIKE ? OR u.email LIKE ? OR t.employee_id LIKE ? OR t.department LIKE ?)');
      params.push(search, search, search, search);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT t.id, t.employee_id, t.designation, t.designation_bn, t.department,
              t.qualification, t.experience_years, t.joining_date, t.salary,
              u.id AS user_id, u.name, u.name_bn, u.email, u.phone, u.avatar, u.is_active,
              COUNT(DISTINCT ts.subject_id) AS subject_count
       FROM teachers t
       JOIN users u ON u.id = t.user_id
       LEFT JOIN teacher_subjects ts ON ts.teacher_id = t.id
       ${where}
       GROUP BY t.id
       ORDER BY u.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM teachers t JOIN users u ON u.id = t.user_id ${where}`, params
    );
    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) { return sendError(res, 'Failed to fetch teachers', 500); }
};

// GET /api/teachers/:id
const getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, u.name, u.name_bn, u.email, u.phone, u.address, u.avatar, u.is_active
       FROM teachers t JOIN users u ON u.id = t.user_id WHERE t.id = ?`, [req.params.id]
    );
    if (!rows.length) return sendError(res, 'Teacher not found', 404);
    const [subjects] = await pool.query(
      `SELECT ts.*, s.name AS subject_name, s.name_bn AS subject_name_bn, c.name AS class_name
       FROM teacher_subjects ts
       JOIN subjects s ON s.id = ts.subject_id
       JOIN classes c ON c.id = ts.class_id
       WHERE ts.teacher_id = ?`, [rows[0].id]
    );
    return sendSuccess(res, { ...rows[0], subjects });
  } catch (err) { return sendError(res, 'Failed to fetch teacher', 500); }
};

// POST /api/teachers
const create = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { name, name_bn, email, password, phone, address,
            employee_id, designation, designation_bn, department,
            qualification, experience_years, joining_date, salary } = req.body;

    const [exists] = await conn.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (exists.length) return sendError(res, 'Email already registered', 409);

    const hashed = await bcrypt.hash(password || 'teacher123', 10);
    const [userRes] = await conn.query(
      `INSERT INTO users (name, name_bn, email, password, role, phone, address) VALUES (?,?,?,?,'teacher',?,?)`,
      [name, name_bn || null, email.toLowerCase(), hashed, phone || null, address || null]
    );
    const userId = userRes.insertId;
    const [tRes] = await conn.query(
      `INSERT INTO teachers (user_id, employee_id, designation, designation_bn, department, qualification, experience_years, joining_date, salary)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [userId, employee_id || null, designation || null, designation_bn || null,
       department || null, qualification || null, experience_years || 0,
       joining_date || null, salary || null]
    );
    await conn.commit();
    const [newT] = await pool.query(
      `SELECT t.*, u.name, u.email, u.phone FROM teachers t JOIN users u ON u.id = t.user_id WHERE t.id = ?`,
      [tRes.insertId]
    );
    return sendSuccess(res, newT[0], 'Teacher created successfully', 201);
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return sendError(res, 'Duplicate employee ID', 409);
    return sendError(res, 'Failed to create teacher', 500);
  } finally { conn.release(); }
};

// PUT /api/teachers/:id
const update = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { name, name_bn, phone, address, is_active,
            designation, designation_bn, department, qualification,
            experience_years, joining_date, salary } = req.body;
    const [t] = await conn.query('SELECT user_id FROM teachers WHERE id = ?', [req.params.id]);
    if (!t.length) return sendError(res, 'Teacher not found', 404);
    await conn.query(
      `UPDATE users SET name=?, name_bn=?, phone=?, address=?, is_active=? WHERE id=?`,
      [name, name_bn || null, phone || null, address || null, is_active !== undefined ? is_active : 1, t[0].user_id]
    );
    await conn.query(
      `UPDATE teachers SET designation=?, designation_bn=?, department=?, qualification=?,
       experience_years=?, joining_date=?, salary=? WHERE id=?`,
      [designation || null, designation_bn || null, department || null, qualification || null,
       experience_years || 0, joining_date || null, salary || null, req.params.id]
    );
    await conn.commit();
    const [updated] = await pool.query(
      `SELECT t.*, u.name, u.name_bn, u.email, u.phone, u.is_active FROM teachers t JOIN users u ON u.id = t.user_id WHERE t.id = ?`,
      [req.params.id]
    );
    return sendSuccess(res, updated[0], 'Teacher updated successfully');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed to update teacher', 500); }
  finally { conn.release(); }
};

// DELETE /api/teachers/:id
const remove = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [t] = await conn.query('SELECT user_id FROM teachers WHERE id = ?', [req.params.id]);
    if (!t.length) return sendError(res, 'Teacher not found', 404);
    await conn.query('DELETE FROM teachers WHERE id = ?', [req.params.id]);
    await conn.query('DELETE FROM users WHERE id = ?', [t[0].user_id]);
    await conn.commit();
    return sendSuccess(res, null, 'Teacher deleted successfully');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed to delete teacher', 500); }
  finally { conn.release(); }
};

// GET /api/teachers/list
const list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.id, u.name, u.name_bn, t.designation, t.department FROM teachers t
       JOIN users u ON u.id = t.user_id WHERE u.is_active = 1 ORDER BY u.name ASC`
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = { getAll, getOne, create, update, remove, list };
