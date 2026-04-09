const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');

// ── ASSIGNMENTS ──────────────────────────────────────────────
const getAssignments = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { class_id, subject_id, teacher_id } = req.query;
    const conditions = [], params = [];
    if (class_id)   { conditions.push('a.class_id = ?');   params.push(class_id); }
    if (subject_id) { conditions.push('a.subject_id = ?'); params.push(subject_id); }
    if (teacher_id) { conditions.push('a.teacher_id = ?'); params.push(teacher_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')} AND a.is_active=1` : 'WHERE a.is_active=1';
    const [rows] = await pool.query(
      `SELECT a.*, s.name AS subject_name, s.name_bn AS subject_name_bn,
              c.name AS class_name, u.name AS teacher_name,
              COUNT(sub.id) AS submission_count
       FROM assignments a
       JOIN subjects s ON s.id = a.subject_id
       JOIN classes c ON c.id = a.class_id
       JOIN teachers t ON t.id = a.teacher_id
       JOIN users u ON u.id = t.user_id
       LEFT JOIN assignment_submissions sub ON sub.assignment_id = a.id
       ${where}
       GROUP BY a.id ORDER BY a.due_date DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM assignments a ${where}`, params
    );
    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const createAssignment = async (req, res) => {
  try {
    const { title, title_bn, description, class_id, section_id, subject_id, due_date, total_marks } = req.body;
    // Find teacher record for logged-in user
    const [t] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    const teacherId = t[0]?.id;
    if (!teacherId && req.user.role !== 'admin') return sendError(res, 'Teacher record not found', 404);

    // Admin can specify teacher_id
    const finalTeacherId = req.body.teacher_id || teacherId;

    const [r] = await pool.query(
      `INSERT INTO assignments (title, title_bn, description, class_id, section_id, subject_id, teacher_id, due_date, total_marks)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [title, title_bn || null, description || null, class_id, section_id || null,
       subject_id, finalTeacherId, due_date, total_marks || null]
    );
    return sendSuccess(res, { id: r.insertId }, 'Assignment created', 201);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const updateAssignment = async (req, res) => {
  try {
    const { title, title_bn, description, due_date, total_marks, is_active } = req.body;
    await pool.query(
      `UPDATE assignments SET title=?, title_bn=?, description=?, due_date=?, total_marks=?, is_active=? WHERE id=?`,
      [title, title_bn || null, description || null, due_date, total_marks || null,
       is_active !== undefined ? is_active : 1, req.params.id]
    );
    return sendSuccess(res, null, 'Assignment updated');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const deleteAssignment = async (req, res) => {
  try {
    await pool.query('UPDATE assignments SET is_active=0 WHERE id=?', [req.params.id]);
    return sendSuccess(res, null, 'Assignment deleted');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// POST /api/assignments/:id/submit
const submitAssignment = async (req, res) => {
  try {
    const { submission_text, attachment_url } = req.body;
    const [st] = await pool.query('SELECT id FROM students WHERE user_id = ?', [req.user.id]);
    if (!st.length) return sendError(res, 'Student not found', 404);
    await pool.query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, attachment_url)
       VALUES (?,?,?,?)
       ON DUPLICATE KEY UPDATE submission_text=VALUES(submission_text), attachment_url=VALUES(attachment_url), submitted_at=NOW(), status='submitted'`,
      [req.params.id, st[0].id, submission_text || null, attachment_url || null]
    );
    return sendSuccess(res, null, 'Assignment submitted');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// GET /api/assignments/:id/submissions
const getSubmissions = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT asub.*, u.name AS student_name, st.roll_number
       FROM assignment_submissions asub
       JOIN students st ON st.id = asub.student_id
       JOIN users u ON u.id = st.user_id
       WHERE asub.assignment_id = ? ORDER BY asub.submitted_at ASC`,
      [req.params.id]
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// PUT /api/assignments/:id/grade/:submissionId
const gradeSubmission = async (req, res) => {
  try {
    const { marks_obtained, feedback } = req.body;
    await pool.query(
      `UPDATE assignment_submissions SET marks_obtained=?, feedback=?, status='graded' WHERE id=?`,
      [marks_obtained, feedback || null, req.params.submissionId]
    );
    return sendSuccess(res, null, 'Graded successfully');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// ── DIARY ────────────────────────────────────────────────────
const getDiaryEntries = async (req, res) => {
  try {
    const { class_id, date, teacher_id } = req.query;
    const conditions = [], params = [];
    if (class_id)  { conditions.push('d.class_id = ?');  params.push(class_id); }
    if (date)      { conditions.push('d.entry_date = ?'); params.push(date); }
    if (teacher_id){ conditions.push('d.teacher_id = ?');params.push(teacher_id); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')} AND d.is_published=1` : 'WHERE d.is_published=1';
    const [rows] = await pool.query(
      `SELECT d.*, u.name AS teacher_name, c.name AS class_name,
              s.name AS subject_name
       FROM diary_entries d
       JOIN teachers t ON t.id = d.teacher_id
       JOIN users u ON u.id = t.user_id
       JOIN classes c ON c.id = d.class_id
       LEFT JOIN subjects s ON s.id = d.subject_id
       ${where}
       ORDER BY d.entry_date DESC LIMIT 50`,
      params
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const createDiaryEntry = async (req, res) => {
  try {
    const { class_id, section_id, subject_id, entry_date, title, content, homework } = req.body;
    const [t] = await pool.query('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    const teacherId = req.body.teacher_id || t[0]?.id;
    if (!teacherId) return sendError(res, 'Teacher not found', 404);
    const [r] = await pool.query(
      `INSERT INTO diary_entries (class_id, section_id, subject_id, teacher_id, entry_date, title, content, homework)
       VALUES (?,?,?,?,?,?,?,?)`,
      [class_id, section_id || null, subject_id || null, teacherId,
       entry_date || new Date().toISOString().split('T')[0], title, content, homework || null]
    );
    return sendSuccess(res, { id: r.insertId }, 'Diary entry created', 201);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const updateDiaryEntry = async (req, res) => {
  try {
    const { title, content, homework, is_published } = req.body;
    await pool.query(
      `UPDATE diary_entries SET title=?, content=?, homework=?, is_published=? WHERE id=?`,
      [title, content, homework || null, is_published !== undefined ? is_published : 1, req.params.id]
    );
    return sendSuccess(res, null, 'Entry updated');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const deleteDiaryEntry = async (req, res) => {
  try {
    await pool.query('DELETE FROM diary_entries WHERE id=?', [req.params.id]);
    return sendSuccess(res, null, 'Entry deleted');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = {
  getAssignments, createAssignment, updateAssignment, deleteAssignment,
  submitAssignment, getSubmissions, gradeSubmission,
  getDiaryEntries, createDiaryEntry, updateDiaryEntry, deleteDiaryEntry
};
