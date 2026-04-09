const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

// GET /api/reports/admit-card/:studentId/:examId
const getAdmitCard = async (req, res) => {
  try {
    const { studentId, examId } = req.params;

    const [student] = await pool.query(
      `SELECT st.*, u.name, u.name_bn, u.email, u.phone, u.avatar,
              c.name AS class_name, c.name_bn AS class_name_bn,
              sec.name AS section_name
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       WHERE st.id = ?`,
      [studentId]
    );
    if (!student.length) return sendError(res, 'Student not found', 404);

    const [exam] = await pool.query(
      `SELECT e.*, c.name AS class_name FROM exams e
       JOIN classes c ON c.id = e.class_id WHERE e.id = ?`,
      [examId]
    );
    if (!exam.length) return sendError(res, 'Exam not found', 404);

    const [subjects] = await pool.query(
      `SELECT es.*, s.name AS subject_name, s.name_bn AS subject_name_bn, s.subject_code
       FROM exam_subjects es
       JOIN subjects s ON s.id = es.subject_id
       WHERE es.exam_id = ?
       ORDER BY s.name ASC`,
      [examId]
    );

    return sendSuccess(res, { student: student[0], exam: exam[0], subjects });
  } catch (err) { return sendError(res, 'Failed to generate admit card', 500); }
};

// GET /api/reports/id-card/:studentId
const getIdCard = async (req, res) => {
  try {
    const [student] = await pool.query(
      `SELECT st.*, u.name, u.name_bn, u.phone, u.avatar,
              c.name AS class_name, c.name_bn AS class_name_bn,
              sec.name AS section_name
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       WHERE st.id = ?`,
      [req.params.studentId]
    );
    if (!student.length) return sendError(res, 'Student not found', 404);
    return sendSuccess(res, student[0]);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// GET /api/reports/id-card/teacher/:teacherId
const getTeacherIdCard = async (req, res) => {
  try {
    const [teacher] = await pool.query(
      `SELECT t.*, u.name, u.name_bn, u.email, u.phone, u.avatar
       FROM teachers t
       JOIN users u ON u.id = t.user_id
       WHERE t.id = ?`,
      [req.params.teacherId]
    );
    if (!teacher.length) return sendError(res, 'Teacher not found', 404);
    return sendSuccess(res, teacher[0]);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// GET /api/reports/marksheet/:examId/:studentId  (full printable)
const getMarksheetPrint = async (req, res) => {
  try {
    const [exam] = await pool.query(
      `SELECT e.*, c.name AS class_name, c.name_bn AS class_name_bn
       FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.id = ?`,
      [req.params.examId]
    );
    if (!exam.length) return sendError(res, 'Exam not found', 404);

    const [student] = await pool.query(
      `SELECT st.*, u.name, u.name_bn, u.email, u.phone,
              c.name AS class_name, sec.name AS section_name
       FROM students st
       JOIN users u ON u.id = st.user_id
       LEFT JOIN classes c ON c.id = st.class_id
       LEFT JOIN sections sec ON sec.id = st.section_id
       WHERE st.id = ?`,
      [req.params.studentId]
    );
    if (!student.length) return sendError(res, 'Student not found', 404);

    const [marks] = await pool.query(
      `SELECT m.*, s.name AS subject_name, s.name_bn AS subject_name_bn,
              s.subject_code, es.full_marks, es.pass_marks
       FROM marks m
       JOIN subjects s ON s.id = m.subject_id
       JOIN exam_subjects es ON es.exam_id = m.exam_id AND es.subject_id = m.subject_id
       WHERE m.exam_id = ? AND m.student_id = ?
       ORDER BY s.name ASC`,
      [req.params.examId, req.params.studentId]
    );

    const [result] = await pool.query(
      `SELECT r.* FROM results r
       WHERE r.exam_id = ? AND r.student_id = ?`,
      [req.params.examId, req.params.studentId]
    );

    // School info (hardcoded defaults, can be made configurable)
    const schoolInfo = {
      name: process.env.SCHOOL_NAME || 'Dhaka Model High School',
      name_bn: process.env.SCHOOL_NAME_BN || 'ঢাকা মডেল উচ্চ বিদ্যালয়',
      address: process.env.SCHOOL_ADDRESS || 'Dhaka, Bangladesh',
      phone: process.env.SCHOOL_PHONE || '',
      eiin: process.env.SCHOOL_EIIN || '',
    };

    return sendSuccess(res, {
      school: schoolInfo,
      exam: exam[0],
      student: student[0],
      marks,
      result: result[0] || null,
    });
  } catch (err) { return sendError(res, 'Failed to get marksheet', 500); }
};

// GET /api/reports/class-result/:examId  - full class result sheet
const getClassResult = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, u.name AS student_name, u.name_bn AS student_name_bn,
              st.roll_number, st.student_id AS sid
       FROM results r
       JOIN students st ON st.id = r.student_id
       JOIN users u ON u.id = st.user_id
       WHERE r.exam_id = ?
       ORDER BY r.rank_in_class ASC`,
      [req.params.examId]
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = { getAdmitCard, getIdCard, getTeacherIdCard, getMarksheetPrint, getClassResult };
