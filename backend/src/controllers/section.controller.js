const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// GET /api/sections?class_id=x
const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const classId = req.query.class_id;

    let where = '';
    const params = [];
    if (classId) {
      where = 'WHERE s.class_id = ?';
      params.push(classId);
    }

    const [rows] = await pool.query(
      `SELECT s.*, c.name AS class_name, c.name_bn AS class_name_bn,
              COUNT(DISTINCT st.id) AS student_count
       FROM sections s
       JOIN classes c ON c.id = s.class_id
       LEFT JOIN students st ON st.section_id = s.id AND st.is_active = 1
       ${where}
       GROUP BY s.id
       ORDER BY c.numeric_level ASC, s.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM sections s ${where}`,
      params
    );

    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    return sendError(res, 'Failed to fetch sections', 500);
  }
};

// GET /api/sections/:id
const getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT s.*, c.name AS class_name, c.name_bn AS class_name_bn
       FROM sections s
       JOIN classes c ON c.id = s.class_id
       WHERE s.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (!rows.length) return sendError(res, 'Section not found', 404);
    return sendSuccess(res, rows[0]);
  } catch (err) {
    return sendError(res, 'Failed to fetch section', 500);
  }
};

// POST /api/sections
const create = async (req, res) => {
  try {
    const { class_id, name, name_bn, capacity, room_number } = req.body;

    // Verify class exists
    const [cls] = await pool.query('SELECT id FROM classes WHERE id = ?', [class_id]);
    if (!cls.length) return sendError(res, 'Class not found', 404);

    const [result] = await pool.query(
      `INSERT INTO sections (class_id, name, name_bn, capacity, room_number) VALUES (?, ?, ?, ?, ?)`,
      [class_id, name.trim(), name_bn?.trim() || null, capacity || 40, room_number || null]
    );

    const [newSection] = await pool.query(
      `SELECT s.*, c.name AS class_name FROM sections s
       JOIN classes c ON c.id = s.class_id WHERE s.id = ?`,
      [result.insertId]
    );

    return sendSuccess(res, newSection[0], 'Section created successfully', 201);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return sendError(res, 'Section already exists in this class', 409);
    return sendError(res, 'Failed to create section', 500);
  }
};

// PUT /api/sections/:id
const update = async (req, res) => {
  try {
    const { name, name_bn, capacity, room_number, is_active } = req.body;
    const { id } = req.params;

    const [check] = await pool.query('SELECT id FROM sections WHERE id = ?', [id]);
    if (!check.length) return sendError(res, 'Section not found', 404);

    await pool.query(
      `UPDATE sections SET name=?, name_bn=?, capacity=?, room_number=?, is_active=?, updated_at=NOW()
       WHERE id=?`,
      [name.trim(), name_bn?.trim() || null, capacity || 40, room_number || null,
       is_active !== undefined ? is_active : 1, id]
    );

    const [updated] = await pool.query(
      `SELECT s.*, c.name AS class_name FROM sections s
       JOIN classes c ON c.id = s.class_id WHERE s.id = ?`,
      [id]
    );
    return sendSuccess(res, updated[0], 'Section updated successfully');
  } catch (err) {
    return sendError(res, 'Failed to update section', 500);
  }
};

// DELETE /api/sections/:id
const remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [check] = await pool.query('SELECT id FROM sections WHERE id = ?', [id]);
    if (!check.length) return sendError(res, 'Section not found', 404);

    const [[{ count }]] = await pool.query(
      'SELECT COUNT(*) AS count FROM students WHERE section_id = ?', [id]
    );
    if (count > 0) {
      return sendError(res, `Cannot delete: ${count} student(s) in this section`, 400);
    }

    await pool.query('DELETE FROM sections WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Section deleted successfully');
  } catch (err) {
    return sendError(res, 'Failed to delete section', 500);
  }
};

// GET /api/sections/by-class/:classId (for dropdowns)
const byClass = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, name_bn, capacity, room_number FROM sections
       WHERE class_id = ? AND is_active = 1 ORDER BY name ASC`,
      [req.params.classId]
    );
    return sendSuccess(res, rows);
  } catch (err) {
    return sendError(res, 'Failed to fetch sections', 500);
  }
};

module.exports = { getAll, getOne, create, update, remove, byClass };
