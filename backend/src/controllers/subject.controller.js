const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// GET /api/subjects?class_id=x
const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const classId = req.query.class_id;
    const search  = req.query.search ? `%${req.query.search}%` : null;

    const conditions = [];
    const params = [];

    if (classId) { conditions.push('sub.class_id = ?'); params.push(classId); }
    if (search)   { conditions.push('(sub.name LIKE ? OR sub.name_bn LIKE ?)'); params.push(search, search); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT sub.*, c.name AS class_name, c.name_bn AS class_name_bn,
              COUNT(DISTINCT ts.teacher_id) AS teacher_count
       FROM subjects sub
       JOIN classes c ON c.id = sub.class_id
       LEFT JOIN teacher_subjects ts ON ts.subject_id = sub.id
       ${where}
       GROUP BY sub.id
       ORDER BY c.numeric_level ASC, sub.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM subjects sub ${where}`, params
    );

    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    return sendError(res, 'Failed to fetch subjects', 500);
  }
};

// GET /api/subjects/:id
const getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT sub.*, c.name AS class_name, c.name_bn AS class_name_bn
       FROM subjects sub
       JOIN classes c ON c.id = sub.class_id
       WHERE sub.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (!rows.length) return sendError(res, 'Subject not found', 404);

    // Get assigned teachers
    const [teachers] = await pool.query(
      `SELECT t.id, u.name, u.name_bn, u.email, ts.section_id
       FROM teacher_subjects ts
       JOIN teachers t ON t.id = ts.teacher_id
       JOIN users u ON u.id = t.user_id
       WHERE ts.subject_id = ?`,
      [req.params.id]
    );

    return sendSuccess(res, { ...rows[0], teachers });
  } catch (err) {
    return sendError(res, 'Failed to fetch subject', 500);
  }
};

// POST /api/subjects
const create = async (req, res) => {
  try {
    const { class_id, name, name_bn, subject_code, type, full_marks, pass_marks, credit_hours } = req.body;

    const [cls] = await pool.query('SELECT id FROM classes WHERE id = ?', [class_id]);
    if (!cls.length) return sendError(res, 'Class not found', 404);

    const [result] = await pool.query(
      `INSERT INTO subjects (class_id, name, name_bn, subject_code, type, full_marks, pass_marks, credit_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [class_id, name.trim(), name_bn?.trim() || null, subject_code?.trim() || null,
       type || 'mandatory', full_marks || 100, pass_marks || 33, credit_hours || null]
    );

    const [newSub] = await pool.query(
      `SELECT sub.*, c.name AS class_name FROM subjects sub
       JOIN classes c ON c.id = sub.class_id WHERE sub.id = ?`,
      [result.insertId]
    );

    return sendSuccess(res, newSub[0], 'Subject created successfully', 201);
  } catch (err) {
    return sendError(res, 'Failed to create subject', 500);
  }
};

// PUT /api/subjects/:id
const update = async (req, res) => {
  try {
    const { name, name_bn, subject_code, type, full_marks, pass_marks, credit_hours, is_active } = req.body;
    const { id } = req.params;

    const [check] = await pool.query('SELECT id FROM subjects WHERE id = ?', [id]);
    if (!check.length) return sendError(res, 'Subject not found', 404);

    await pool.query(
      `UPDATE subjects SET name=?, name_bn=?, subject_code=?, type=?, full_marks=?,
       pass_marks=?, credit_hours=?, is_active=?, updated_at=NOW() WHERE id=?`,
      [name.trim(), name_bn?.trim() || null, subject_code?.trim() || null,
       type || 'mandatory', full_marks || 100, pass_marks || 33,
       credit_hours || null, is_active !== undefined ? is_active : 1, id]
    );

    const [updated] = await pool.query(
      `SELECT sub.*, c.name AS class_name FROM subjects sub
       JOIN classes c ON c.id = sub.class_id WHERE sub.id = ?`,
      [id]
    );

    return sendSuccess(res, updated[0], 'Subject updated successfully');
  } catch (err) {
    return sendError(res, 'Failed to update subject', 500);
  }
};

// DELETE /api/subjects/:id
const remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [check] = await pool.query('SELECT id FROM subjects WHERE id = ?', [id]);
    if (!check.length) return sendError(res, 'Subject not found', 404);

    await pool.query('DELETE FROM subjects WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Subject deleted successfully');
  } catch (err) {
    return sendError(res, 'Failed to delete subject', 500);
  }
};

// POST /api/subjects/:id/assign-teacher
const assignTeacher = async (req, res) => {
  try {
    const { teacher_id, section_id } = req.body;
    const subject_id = req.params.id;

    const [sub] = await pool.query('SELECT class_id FROM subjects WHERE id = ?', [subject_id]);
    if (!sub.length) return sendError(res, 'Subject not found', 404);

    const [t] = await pool.query('SELECT id FROM teachers WHERE id = ?', [teacher_id]);
    if (!t.length) return sendError(res, 'Teacher not found', 404);

    await pool.query(
      `INSERT INTO teacher_subjects (teacher_id, subject_id, class_id, section_id, academic_year)
       VALUES (?, ?, ?, ?, YEAR(CURDATE()))
       ON DUPLICATE KEY UPDATE section_id = VALUES(section_id)`,
      [teacher_id, subject_id, sub[0].class_id, section_id || null]
    );

    return sendSuccess(res, null, 'Teacher assigned to subject');
  } catch (err) {
    return sendError(res, 'Failed to assign teacher', 500);
  }
};

// DELETE /api/subjects/:id/remove-teacher/:teacherId
const removeTeacher = async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM teacher_subjects WHERE subject_id = ? AND teacher_id = ?',
      [req.params.id, req.params.teacherId]
    );
    return sendSuccess(res, null, 'Teacher removed from subject');
  } catch (err) {
    return sendError(res, 'Failed to remove teacher', 500);
  }
};

// GET /api/subjects/by-class/:classId (dropdown)
const byClass = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, name_bn, subject_code, type, full_marks, pass_marks
       FROM subjects WHERE class_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.params.classId]
    );
    return sendSuccess(res, rows);
  } catch (err) {
    return sendError(res, 'Failed to fetch subjects', 500);
  }
};

module.exports = { getAll, getOne, create, update, remove, assignTeacher, removeTeacher, byClass };
