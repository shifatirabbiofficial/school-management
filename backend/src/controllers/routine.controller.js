const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// GET /api/routine?class_id=&section_id=&academic_year=
const getRoutine = async (req, res) => {
  try {
    const { class_id, section_id, teacher_id, academic_year } = req.query;
    const conditions = [`r.academic_year = ?`];
    const params = [academic_year || new Date().getFullYear()];
    if (class_id)   { conditions.push('r.class_id = ?');   params.push(class_id); }
    if (section_id) { conditions.push('r.section_id = ?'); params.push(section_id); }
    if (teacher_id) { conditions.push('r.teacher_id = ?'); params.push(teacher_id); }

    const [rows] = await pool.query(
      `SELECT r.*, s.name AS subject_name, s.name_bn AS subject_name_bn,
              c.name AS class_name, c.name_bn AS class_name_bn,
              sec.name AS section_name,
              u.name AS teacher_name
       FROM routines r
       JOIN subjects s ON s.id = r.subject_id
       JOIN classes c ON c.id = r.class_id
       LEFT JOIN sections sec ON sec.id = r.section_id
       JOIN teachers t ON t.id = r.teacher_id
       JOIN users u ON u.id = t.user_id
       WHERE ${conditions.join(' AND ')} AND r.is_active=1
       ORDER BY r.day_of_week ASC, r.period_number ASC`,
      params
    );
    // Return flat array — frontend handles grid building
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed to fetch routine', 500); }
};

// POST /api/routine
const createSlot = async (req, res) => {
  try {
    const { class_id, section_id, subject_id, teacher_id,
            day_of_week, period_number, start_time, end_time,
            room_number, academic_year } = req.body;
    const [r] = await pool.query(
      `INSERT INTO routines
         (class_id, section_id, subject_id, teacher_id, day_of_week,
          period_number, start_time, end_time, room_number, academic_year)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [class_id, section_id || null, subject_id, teacher_id,
       day_of_week, period_number, start_time, end_time,
       room_number || null, academic_year || new Date().getFullYear()]
    );
    return sendSuccess(res, { id: r.insertId }, 'Routine slot created', 201);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return sendError(res, 'This period slot is already occupied', 409);
    return sendError(res, 'Failed to create slot', 500);
  }
};

// PUT /api/routine/:id
const updateSlot = async (req, res) => {
  try {
    const { subject_id, teacher_id, start_time, end_time, room_number } = req.body;
    const [check] = await pool.query('SELECT id FROM routines WHERE id=?', [req.params.id]);
    if (!check.length) return sendError(res, 'Slot not found', 404);
    await pool.query(
      `UPDATE routines SET subject_id=?, teacher_id=?, start_time=?, end_time=?, room_number=? WHERE id=?`,
      [subject_id, teacher_id, start_time, end_time, room_number || null, req.params.id]
    );
    return sendSuccess(res, null, 'Slot updated');
  } catch (err) { return sendError(res, 'Failed to update slot', 500); }
};

// DELETE /api/routine/:id
const deleteSlot = async (req, res) => {
  try {
    await pool.query('DELETE FROM routines WHERE id=?', [req.params.id]);
    return sendSuccess(res, null, 'Slot deleted');
  } catch (err) { return sendError(res, 'Failed to delete slot', 500); }
};

module.exports = { getRoutine, createSlot, updateSlot, deleteSlot };
