const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { search, class_id, section_id } = req.query;
    const conditions = [], params = [];
    if (search) {
      conditions.push('(u.name LIKE ? OR st.student_id LIKE ? OR st.roll_number LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (class_id)   { conditions.push('st.class_id = ?');   params.push(class_id); }
    if (section_id) { conditions.push('st.section_id = ?'); params.push(section_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT st.id, st.student_id, st.roll_number, st.gender, st.blood_group, st.is_active,
              st.date_of_birth, st.admission_date, st.father_name, st.father_phone,
              st.mother_name, st.mother_phone, st.class_id, st.section_id,
              u.name, u.name_bn, u.email, u.phone, u.avatar,
              c.name AS class_name, c.name_bn AS class_name_bn,
              sec.name AS section_name
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       ${where}
       ORDER BY c.numeric_level ASC, sec.name ASC, st.roll_number ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM students st JOIN users u ON u.id = st.user_id ${where}`, params
    );
    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) { return sendError(res, 'Failed to fetch students', 500); }
};

const getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT st.*, u.name, u.name_bn, u.email, u.phone, u.address, u.avatar, u.is_active,
              c.name AS class_name, c.name_bn AS class_name_bn,
              sec.name AS section_name, sec.name_bn AS section_name_bn
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       WHERE st.id = ?`, [req.params.id]
    );
    if (!rows.length) return sendError(res, 'Student not found', 404);
    return sendSuccess(res, rows[0]);
  } catch (err) { return sendError(res, 'Failed to fetch student', 500); }
};

const create = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { name, name_bn, email, password, phone,
            student_id, roll_number, class_id, section_id,
            date_of_birth, gender, blood_group, religion,
            admission_date, academic_year,
            father_name, father_name_bn, father_phone, father_occupation,
            mother_name, mother_name_bn, mother_phone, mother_occupation,
            guardian_name, guardian_phone, guardian_relation,
            local_address, permanent_address } = req.body;

    const [exists] = await conn.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (exists.length) return sendError(res, 'Email already registered', 409);

    const hashed = await bcrypt.hash(password || 'student123', 10);
    const [userRes] = await conn.query(
      `INSERT INTO users (name, name_bn, email, password, role, phone) VALUES (?,?,?,?,'student',?)`,
      [name, name_bn || null, email.toLowerCase(), hashed, phone || null]
    );
    const [stRes] = await conn.query(
      `INSERT INTO students (user_id, student_id, roll_number, class_id, section_id,
        date_of_birth, gender, blood_group, religion, admission_date, academic_year,
        father_name, father_name_bn, father_phone, father_occupation,
        mother_name, mother_name_bn, mother_phone, mother_occupation,
        guardian_name, guardian_phone, guardian_relation,
        local_address, permanent_address)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [userRes.insertId, student_id || null, roll_number || null, class_id || null, section_id || null,
       date_of_birth || null, gender || null, blood_group || null, religion || null,
       admission_date || null, academic_year || new Date().getFullYear(),
       father_name || null, father_name_bn || null, father_phone || null, father_occupation || null,
       mother_name || null, mother_name_bn || null, mother_phone || null, mother_occupation || null,
       guardian_name || null, guardian_phone || null, guardian_relation || null,
       local_address || null, permanent_address || null]
    );
    await conn.commit();
    const [newSt] = await pool.query(
      `SELECT st.*, u.name, u.email FROM students st JOIN users u ON u.id = st.user_id WHERE st.id = ?`,
      [stRes.insertId]
    );
    return sendSuccess(res, newSt[0], 'Student created successfully', 201);
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return sendError(res, 'Student ID or email already exists', 409);
    return sendError(res, 'Failed to create student', 500);
  } finally { conn.release(); }
};

const update = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { name, name_bn, phone, is_active,
            roll_number, class_id, section_id, date_of_birth, gender, blood_group,
            father_name, father_phone, mother_name, mother_phone,
            local_address, permanent_address } = req.body;
    const [st] = await conn.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (!st.length) return sendError(res, 'Student not found', 404);
    await conn.query(
      `UPDATE users SET name=?, name_bn=?, phone=?, is_active=? WHERE id=?`,
      [name, name_bn || null, phone || null, is_active !== undefined ? is_active : 1, st[0].user_id]
    );
    await conn.query(
      `UPDATE students SET roll_number=?, class_id=?, section_id=?, date_of_birth=?,
       gender=?, blood_group=?, father_name=?, father_phone=?, mother_name=?, mother_phone=?,
       local_address=?, permanent_address=? WHERE id=?`,
      [roll_number || null, class_id || null, section_id || null, date_of_birth || null,
       gender || null, blood_group || null, father_name || null, father_phone || null,
       mother_name || null, mother_phone || null, local_address || null, permanent_address || null,
       req.params.id]
    );
    await conn.commit();
    const [updated] = await pool.query(
      `SELECT st.*, u.name, u.name_bn, u.email, u.phone, u.is_active,
              c.name AS class_name, sec.name AS section_name
       FROM students st JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       WHERE st.id = ?`, [req.params.id]
    );
    return sendSuccess(res, updated[0], 'Student updated successfully');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed to update student', 500); }
  finally { conn.release(); }
};

const remove = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [st] = await conn.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (!st.length) return sendError(res, 'Student not found', 404);
    await conn.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    await conn.query('DELETE FROM users WHERE id = ?', [st[0].user_id]);
    await conn.commit();
    return sendSuccess(res, null, 'Student deleted successfully');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed to delete student', 500); }
  finally { conn.release(); }
};


// POST /api/students/:id/promote
const promote = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { to_class_id, to_section_id, remarks } = req.body;
    const [st] = await conn.query(
      'SELECT id, class_id, section_id, academic_year FROM students WHERE id=?',
      [req.params.id]
    );
    if (!st.length) return sendError(res, 'Student not found', 404);

    const fromYear = st[0].academic_year || new Date().getFullYear();
    const toYear   = fromYear + 1;

    // Log promotion
    await conn.query(
      `INSERT INTO student_promotions (student_id, from_class_id, to_class_id, from_section_id, to_section_id, from_year, to_year, promoted_by, remarks)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [req.params.id, st[0].class_id, to_class_id, st[0].section_id, to_section_id||null, fromYear, toYear, req.user.id, remarks||null]
    );

    // Update student
    await conn.query(
      'UPDATE students SET class_id=?, section_id=?, academic_year=? WHERE id=?',
      [to_class_id, to_section_id||null, toYear, req.params.id]
    );

    await conn.commit();
    return sendSuccess(res, null, 'Student promoted successfully');
  } catch (err) {
    await conn.rollback();
    return sendError(res, 'Failed to promote student', 500);
  } finally { conn.release(); }
};

// GET /api/students/export?class_id=&section_id=  (CSV data)
const exportCSV = async (req, res) => {
  try {
    const { class_id, section_id } = req.query;
    const conditions = [], params = [];
    if (class_id)   { conditions.push('st.class_id=?');   params.push(class_id); }
    if (section_id) { conditions.push('st.section_id=?'); params.push(section_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT st.student_id, st.roll_number, u.name, u.name_bn, u.email, u.phone,
              st.gender, st.blood_group, st.date_of_birth, st.religion,
              c.name AS class_name, sec.name AS section_name,
              st.father_name, st.father_phone, st.mother_name, st.mother_phone,
              st.local_address, st.admission_date, st.academic_year
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       ${where}
       ORDER BY c.numeric_level ASC, sec.name ASC, st.roll_number ASC`,
      params
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed to export', 500); }
};

module.exports = { getAll, getOne, create, update, remove, promote, exportCSV };
