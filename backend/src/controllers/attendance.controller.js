const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

// GET /api/attendance?class_id=&section_id=&date=
const getByDate = async (req, res) => {
  try {
    const { class_id, date } = req.query;
    const { section_id } = req.query;
    if (!class_id || !date) return sendError(res, 'class_id and date required', 400);

    const [students] = await pool.query(
      `SELECT st.id AS student_id, u.name, u.name_bn, st.roll_number, st.student_id AS sid,
              a.status, a.remark, a.id AS attendance_id
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN attendance a ON a.student_id = st.id AND a.date = ?
       WHERE st.class_id = ? ${section_id ? 'AND st.section_id = ?' : ''} AND st.is_active = 1
       ORDER BY st.roll_number ASC, u.name ASC`,
      section_id ? [date, class_id, section_id] : [date, class_id]
    );

    // Return flat array of student+attendance records
    return sendSuccess(res, students);
  } catch (err) { return sendError(res, 'Failed to fetch attendance', 500); }
};

// POST /api/attendance/bulk
const saveBulk = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { class_id, section_id, date, records } = req.body;
    if (!records?.length) return sendError(res, 'No records provided', 400);

    for (const rec of records) {
      await conn.query(
        `INSERT INTO attendance (student_id, class_id, section_id, date, status, remark, taken_by)
         VALUES (?,?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE
           status=VALUES(status), remark=VALUES(remark), taken_by=VALUES(taken_by)`,
        [rec.student_id, class_id, section_id || null, date,
         rec.status || 'present', rec.remark || null, req.user.id]
      );
    }
    await conn.commit();
    return sendSuccess(res, null, 'Attendance saved successfully');
  } catch (err) {
    await conn.rollback();
    return sendError(res, 'Failed to save attendance', 500);
  } finally { conn.release(); }
};

// GET /api/attendance/monthly?student_id=&month=YYYY-MM&class_id=&section_id=
const getMonthly = async (req, res) => {
  try {
    const { student_id, month, class_id, section_id } = req.query;
    if (!month) return sendError(res, 'month required (YYYY-MM)', 400);

    if (student_id) {
      const [rows] = await pool.query(
        `SELECT date, status, remark FROM attendance
         WHERE student_id = ? AND DATE_FORMAT(date,'%Y-%m') = ?
         ORDER BY date ASC`, [student_id, month]
      );
      const summary = { present: 0, absent: 0, late: 0, excused: 0 };
      rows.forEach(r => { if (summary[r.status] !== undefined) summary[r.status]++; });
      return sendSuccess(res, { records: rows, summary });
    }

    if (!class_id) return sendError(res, 'student_id or class_id required', 400);
    const [rows] = await pool.query(
      `SELECT st.id AS student_id, u.name, st.roll_number,
              COUNT(CASE WHEN a.status='present' THEN 1 END) AS present,
              COUNT(CASE WHEN a.status='absent'  THEN 1 END) AS absent,
              COUNT(CASE WHEN a.status='late'    THEN 1 END) AS late,
              COUNT(CASE WHEN a.status='excused' THEN 1 END) AS excused,
              COUNT(a.id) AS total_days,
              ROUND(COUNT(CASE WHEN a.status='present' THEN 1 END) * 100.0 / NULLIF(COUNT(a.id),0), 1) AS pct
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN attendance a ON a.student_id = st.id AND DATE_FORMAT(a.date,'%Y-%m') = ?
       WHERE st.class_id = ? ${section_id ? 'AND st.section_id = ?' : ''} AND st.is_active = 1
       GROUP BY st.id
       ORDER BY st.roll_number ASC, u.name ASC`,
      section_id ? [month, class_id, section_id] : [month, class_id]
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed to fetch monthly report', 500); }
};

// GET /api/attendance/stats?class_id=&date=
const getStats = async (req, res) => {
  try {
    const { class_id, date = new Date().toISOString().split('T')[0] } = req.query;
    const where = class_id ? 'AND a.class_id = ?' : '';
    const params = class_id ? [date, class_id] : [date];
    const [rows] = await pool.query(
      `SELECT status, COUNT(*) AS count FROM attendance a WHERE a.date = ? ${where} GROUP BY status`,
      params
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};


// GET /api/attendance/student/:id/summary?year=2025
const getStudentSummary = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const studentId = req.params.id;
    const [rows] = await pool.query(
      `SELECT
         COUNT(*) AS total_days,
         SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
         SUM(CASE WHEN status='absent'  THEN 1 ELSE 0 END) AS absent,
         SUM(CASE WHEN status='late'    THEN 1 ELSE 0 END) AS late,
         SUM(CASE WHEN status='excused' THEN 1 ELSE 0 END) AS excused,
         ROUND(SUM(CASE WHEN status='present' THEN 1 ELSE 0 END)*100.0/NULLIF(COUNT(*),0),1) AS attendance_pct
       FROM attendance
       WHERE student_id=? AND YEAR(date)=?`,
      [studentId, year]
    );
    const [monthly] = await pool.query(
      `SELECT DATE_FORMAT(date,'%Y-%m') AS month,
              COUNT(*) AS total,
              SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
              ROUND(SUM(CASE WHEN status='present' THEN 1 ELSE 0 END)*100.0/NULLIF(COUNT(*),0),1) AS pct
       FROM attendance WHERE student_id=? AND YEAR(date)=?
       GROUP BY DATE_FORMAT(date,'%Y-%m') ORDER BY month ASC`,
      [studentId, year]
    );
    return sendSuccess(res, { summary: rows[0], monthly });
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = { getByDate, saveBulk, getMonthly, getStats, getStudentSummary };
