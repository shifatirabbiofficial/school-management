const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// GET /api/classes
const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const search = req.query.search ? `%${req.query.search}%` : null;

    let whereClause = '';
    const params = [];
    if (search) {
      whereClause = 'WHERE c.name LIKE ? OR c.name_bn LIKE ?';
      params.push(search, search);
    }

    const [rows] = await pool.query(
      `SELECT c.*,
              COUNT(DISTINCT s.id) AS section_count,
              COUNT(DISTINCT sub.id) AS subject_count,
              COUNT(DISTINCT st.id) AS student_count
       FROM classes c
       LEFT JOIN sections s ON s.class_id = c.id AND s.is_active = 1
       LEFT JOIN subjects sub ON sub.class_id = c.id AND sub.is_active = 1
       LEFT JOIN students st ON st.class_id = c.id AND st.is_active = 1
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.numeric_level ASC, c.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM classes c ${whereClause}`,
      params
    );

    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    return sendError(res, 'Failed to fetch classes', 500);
  }
};

// GET /api/classes/:id
const getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*,
              JSON_ARRAYAGG(
                JSON_OBJECT('id', s.id, 'name', s.name, 'name_bn', s.name_bn, 'capacity', s.capacity)
              ) AS sections
       FROM classes c
       LEFT JOIN sections s ON s.class_id = c.id AND s.is_active = 1
       WHERE c.id = ?
       GROUP BY c.id`,
      [req.params.id]
    );

    if (!rows.length) return sendError(res, 'Class not found', 404);

    const cls = rows[0];
    // Fix null sections array from MySQL
    if (cls.sections && cls.sections[0] === null) cls.sections = [];

    return sendSuccess(res, cls);
  } catch (err) {
    return sendError(res, 'Failed to fetch class', 500);
  }
};

// POST /api/classes
const create = async (req, res) => {
  try {
    const { name, name_bn, numeric_level, description } = req.body;

    const [result] = await pool.query(
      `INSERT INTO classes (name, name_bn, numeric_level, description) VALUES (?, ?, ?, ?)`,
      [name.trim(), name_bn?.trim() || null, numeric_level || null, description || null]
    );

    const [newClass] = await pool.query('SELECT * FROM classes WHERE id = ?', [result.insertId]);
    return sendSuccess(res, newClass[0], 'Class created successfully', 201);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return sendError(res, 'Class already exists', 409);
    return sendError(res, 'Failed to create class', 500);
  }
};

// PUT /api/classes/:id
const update = async (req, res) => {
  try {
    const { name, name_bn, numeric_level, description, is_active } = req.body;
    const { id } = req.params;

    const [check] = await pool.query('SELECT id FROM classes WHERE id = ?', [id]);
    if (!check.length) return sendError(res, 'Class not found', 404);

    await pool.query(
      `UPDATE classes SET name=?, name_bn=?, numeric_level=?, description=?, is_active=?,
       updated_at=NOW() WHERE id=?`,
      [name.trim(), name_bn?.trim() || null, numeric_level || null,
       description || null, is_active !== undefined ? is_active : 1, id]
    );

    const [updated] = await pool.query('SELECT * FROM classes WHERE id = ?', [id]);
    return sendSuccess(res, updated[0], 'Class updated successfully');
  } catch (err) {
    return sendError(res, 'Failed to update class', 500);
  }
};

// DELETE /api/classes/:id
const remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [check] = await pool.query('SELECT id FROM classes WHERE id = ?', [id]);
    if (!check.length) return sendError(res, 'Class not found', 404);

    // Check dependencies
    const [[{ studentCount }]] = await pool.query(
      'SELECT COUNT(*) AS studentCount FROM students WHERE class_id = ?', [id]
    );
    if (studentCount > 0) {
      return sendError(res, `Cannot delete: ${studentCount} student(s) assigned to this class`, 400);
    }

    await pool.query('DELETE FROM classes WHERE id = ?', [id]);
    return sendSuccess(res, null, 'Class deleted successfully');
  } catch (err) {
    return sendError(res, 'Failed to delete class', 500);
  }
};

// GET /api/classes/list (lightweight list for dropdowns)
const list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, name_bn, numeric_level FROM classes WHERE is_active=1 ORDER BY numeric_level ASC'
    );
    return sendSuccess(res, rows);
  } catch (err) {
    return sendError(res, 'Failed to fetch class list', 500);
  }
};

module.exports = { getAll, getOne, create, update, remove, list };
