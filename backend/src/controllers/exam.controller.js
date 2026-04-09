const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// Bangladesh SSC/HSC grading system
const calculateGrade = (percentage) => {
  if (percentage >= 80) return { grade: 'A+', point: 5.00 };
  if (percentage >= 70) return { grade: 'A',  point: 4.00 };
  if (percentage >= 60) return { grade: 'A-', point: 3.50 };
  if (percentage >= 50) return { grade: 'B',  point: 3.00 };
  if (percentage >= 40) return { grade: 'C',  point: 2.00 };
  if (percentage >= 33) return { grade: 'D',  point: 1.00 };
  return { grade: 'F', point: 0.00 };
};

// GET /api/exams
const getAll = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { class_id, academic_year } = req.query;
    const conditions = [], params = [];
    if (class_id)     { conditions.push('e.class_id = ?');     params.push(class_id); }
    if (academic_year){ conditions.push('e.academic_year = ?'); params.push(academic_year); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT e.*, c.name AS class_name, c.name_bn AS class_name_bn,
              COUNT(DISTINCT es.subject_id) AS subject_count
       FROM exams e
       JOIN classes c ON c.id = e.class_id
       LEFT JOIN exam_subjects es ON es.exam_id = e.id
       ${where}
       GROUP BY e.id ORDER BY e.start_date DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM exams e ${where}`, params
    );
    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) { return sendError(res, 'Failed to fetch exams', 500); }
};

// GET /api/exams/:id
const getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT e.*, c.name AS class_name FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return sendError(res, 'Exam not found', 404);
    const [subjects] = await pool.query(
      `SELECT es.*, s.name AS subject_name, s.name_bn AS subject_name_bn, s.subject_code
       FROM exam_subjects es JOIN subjects s ON s.id = es.subject_id WHERE es.exam_id = ?`,
      [req.params.id]
    );
    return sendSuccess(res, { ...rows[0], subjects });
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// POST /api/exams
const create = async (req, res) => {
  try {
    const { name, name_bn, class_id, academic_year, exam_type, start_date, end_date, subjects } = req.body;
    const [result] = await pool.query(
      `INSERT INTO exams (name, name_bn, class_id, academic_year, exam_type, start_date, end_date, created_by)
       VALUES (?,?,?,?,?,?,?,?)`,
      [name, name_bn || null, class_id, academic_year || new Date().getFullYear(),
       exam_type || 'other', start_date || null, end_date || null, req.user.id]
    );
    const examId = result.insertId;
    // Add subjects
    if (subjects?.length) {
      for (const sub of subjects) {
        await pool.query(
          `INSERT IGNORE INTO exam_subjects (exam_id, subject_id, exam_date, start_time, end_time, full_marks, pass_marks)
           VALUES (?,?,?,?,?,?,?)`,
          [examId, sub.subject_id, sub.exam_date || null, sub.start_time || null,
           sub.end_time || null, sub.full_marks || 100, sub.pass_marks || 33]
        );
      }
    }
    const [newExam] = await pool.query(`SELECT * FROM exams WHERE id = ?`, [examId]);
    return sendSuccess(res, newExam[0], 'Exam created successfully', 201);
  } catch (err) { return sendError(res, 'Failed to create exam', 500); }
};

// PUT /api/exams/:id
const update = async (req, res) => {
  try {
    const { name, name_bn, exam_type, start_date, end_date, result_published, is_active } = req.body;
    await pool.query(
      `UPDATE exams SET name=?, name_bn=?, exam_type=?, start_date=?, end_date=?, result_published=?, is_active=? WHERE id=?`,
      [name, name_bn || null, exam_type || 'other', start_date || null, end_date || null,
       result_published || 0, is_active !== undefined ? is_active : 1, req.params.id]
    );
    return sendSuccess(res, null, 'Exam updated');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// DELETE /api/exams/:id
const remove = async (req, res) => {
  try {
    await pool.query('DELETE FROM exams WHERE id = ?', [req.params.id]);
    return sendSuccess(res, null, 'Exam deleted');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// POST /api/exams/:id/marks — bulk mark entry
const saveMarks = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const examId = req.params.id;
    const { marks } = req.body; // [{student_id, subject_id, marks_obtained, is_absent}]
    for (const m of marks) {
      const [es] = await conn.query(
        `SELECT full_marks, pass_marks FROM exam_subjects WHERE exam_id = ? AND subject_id = ?`,
        [examId, m.subject_id]
      );
      const fullMarks  = es[0]?.full_marks || 100;
      const passMarks  = es[0]?.pass_marks || 33;
      const obtained   = m.is_absent ? 0 : (parseFloat(m.marks_obtained) || 0);
      const pct        = (obtained / fullMarks) * 100;
      const { grade, point } = calculateGrade(pct);

      await conn.query(
        `INSERT INTO marks (exam_id, student_id, subject_id, marks_obtained, grade, grade_point, is_absent, entered_by)
         VALUES (?,?,?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE marks_obtained=VALUES(marks_obtained), grade=VALUES(grade),
         grade_point=VALUES(grade_point), is_absent=VALUES(is_absent), entered_by=VALUES(entered_by)`,
        [examId, m.student_id, m.subject_id, obtained, grade, point, m.is_absent ? 1 : 0, req.user.id]
      );
    }
    await conn.commit();
    return sendSuccess(res, null, 'Marks saved successfully');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed to save marks', 500); }
  finally { conn.release(); }
};

// GET /api/exams/:id/marks?student_id=
const getMarks = async (req, res) => {
  try {
    const { student_id } = req.query;
    const cond = student_id ? 'AND m.student_id = ?' : '';
    const params = student_id ? [req.params.id, student_id] : [req.params.id];
    const [rows] = await pool.query(
      `SELECT m.*, s.name AS subject_name, s.name_bn AS subject_name_bn,
              u.name AS student_name, st.roll_number
       FROM marks m
       JOIN subjects s ON s.id = m.subject_id
       JOIN students st ON st.id = m.student_id
       JOIN users u ON u.id = st.user_id
       WHERE m.exam_id = ? ${cond}
       ORDER BY st.roll_number ASC, s.name ASC`,
      params
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// POST /api/exams/:id/calculate-results — auto compute results + rank
const calculateResults = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const examId = req.params.id;

    // Get all students who have marks in this exam
    const [studentIds] = await conn.query(
      `SELECT DISTINCT student_id FROM marks WHERE exam_id = ?`, [examId]
    );

    const results = [];
    for (const { student_id } of studentIds) {
      const [mRows] = await conn.query(
        `SELECT m.marks_obtained, m.grade_point, m.is_absent,
                es.full_marks, es.pass_marks
         FROM marks m
         JOIN exam_subjects es ON es.exam_id = m.exam_id AND es.subject_id = m.subject_id
         WHERE m.exam_id = ? AND m.student_id = ?`, [examId, student_id]
      );
      const totalMarks    = mRows.reduce((s, r) => s + (r.full_marks || 100), 0);
      const obtainedMarks = mRows.reduce((s, r) => s + (parseFloat(r.marks_obtained) || 0), 0);
      const percentage    = totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0;
      const isPassed      = mRows.every(r => !r.is_absent && r.marks_obtained >= r.pass_marks);
      const gpa           = mRows.length > 0 ? mRows.reduce((s, r) => s + (r.grade_point || 0), 0) / mRows.length : 0;
      const { grade }     = calculateGrade(percentage);

      results.push({ student_id, totalMarks, obtainedMarks, percentage, gpa, grade, isPassed });
    }

    // Rank by obtained_marks desc
    results.sort((a, b) => b.obtainedMarks - a.obtainedMarks);

    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      await conn.query(
        `INSERT INTO results (exam_id, student_id, total_marks, obtained_marks, percentage, gpa, grade, rank_in_class, is_passed)
         VALUES (?,?,?,?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE total_marks=VALUES(total_marks), obtained_marks=VALUES(obtained_marks),
         percentage=VALUES(percentage), gpa=VALUES(gpa), grade=VALUES(grade),
         rank_in_class=VALUES(rank_in_class), is_passed=VALUES(is_passed)`,
        [examId, r.student_id, r.totalMarks, r.obtainedMarks,
         r.percentage.toFixed(2), r.gpa.toFixed(2), r.grade, i + 1, r.isPassed ? 1 : 0]
      );
    }
    await conn.query(`UPDATE exams SET result_published = 1 WHERE id = ?`, [examId]);
    await conn.commit();
    return sendSuccess(res, { processed: results.length }, 'Results calculated and published!');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed to calculate results', 500); }
  finally { conn.release(); }
};

// GET /api/exams/:id/results
const getResults = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, u.name AS student_name, u.name_bn AS student_name_bn,
              st.roll_number, st.student_id AS sid
       FROM results r
       JOIN students st ON st.id = r.student_id
       JOIN users u ON u.id = st.user_id
       WHERE r.exam_id = ?
       ORDER BY r.rank_in_class ASC`, [req.params.id]
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// GET /api/exams/:id/marksheet/:studentId
const getMarksheet = async (req, res) => {
  try {
    const [exam] = await pool.query(
      `SELECT e.*, c.name AS class_name FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.id = ?`,
      [req.params.id]
    );
    if (!exam.length) return sendError(res, 'Exam not found', 404);
    const [student] = await pool.query(
      `SELECT st.*, u.name, u.name_bn, u.email FROM students st
       JOIN users u ON u.id = st.user_id WHERE st.id = ?`, [req.params.studentId]
    );
    if (!student.length) return sendError(res, 'Student not found', 404);
    const [marks] = await pool.query(
      `SELECT m.*, s.name AS subject_name, s.name_bn AS subject_name_bn,
              s.subject_code, es.full_marks, es.pass_marks
       FROM marks m
       JOIN subjects s ON s.id = m.subject_id
       JOIN exam_subjects es ON es.exam_id = m.exam_id AND es.subject_id = m.subject_id
       WHERE m.exam_id = ? AND m.student_id = ?`, [req.params.id, req.params.studentId]
    );
    const [result] = await pool.query(
      `SELECT * FROM results WHERE exam_id = ? AND student_id = ?`,
      [req.params.id, req.params.studentId]
    );
    return sendSuccess(res, { exam: exam[0], student: student[0], marks, result: result[0] || null });
  } catch (err) { return sendError(res, 'Failed to fetch marksheet', 500); }
};


// POST /api/exams/:id/subjects  — add a subject to an exam with schedule
const addExamSubject = async (req, res) => {
  try {
    const { subject_id, exam_date, start_time, end_time, full_marks, pass_marks } = req.body;
    const [exam] = await pool.query('SELECT id, class_id FROM exams WHERE id=?', [req.params.id]);
    if (!exam.length) return sendError(res, 'Exam not found', 404);
    await pool.query(
      `INSERT INTO exam_subjects (exam_id, subject_id, exam_date, start_time, end_time, full_marks, pass_marks)
       VALUES (?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE exam_date=VALUES(exam_date), start_time=VALUES(start_time),
       end_time=VALUES(end_time), full_marks=VALUES(full_marks), pass_marks=VALUES(pass_marks)`,
      [req.params.id, subject_id, exam_date||null, start_time||null, end_time||null, full_marks||100, pass_marks||33]
    );
    return sendSuccess(res, null, 'Subject added to exam');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// DELETE /api/exams/:id/subjects/:subjectId
const removeExamSubject = async (req, res) => {
  try {
    await pool.query('DELETE FROM exam_subjects WHERE exam_id=? AND subject_id=?', [req.params.id, req.params.subjectId]);
    return sendSuccess(res, null, 'Subject removed from exam');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// GET /api/exams/:id/subjects
const getExamSubjects = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT es.*, s.name AS subject_name, s.name_bn AS subject_name_bn, s.subject_code
       FROM exam_subjects es
       JOIN subjects s ON s.id = es.subject_id
       WHERE es.exam_id = ? ORDER BY es.exam_date ASC, s.name ASC`,
      [req.params.id]
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = {
  getAll, getOne, create, update, remove,
  saveMarks, getMarks, calculateResults, getResults, getMarksheet,
  addExamSubject, removeExamSubject, getExamSubjects
};
