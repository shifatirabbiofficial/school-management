const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

const getAll = async (req, res) => {
  try {
    const { academic_year = new Date().getFullYear(), type } = req.query;
    const conditions = ['academic_year=?'], params = [academic_year];
    if (type) { conditions.push('type=?'); params.push(type); }
    const [rows] = await pool.query(
      `SELECT * FROM holidays WHERE ${conditions.join(' AND ')} ORDER BY start_date ASC`,
      params
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const create = async (req, res) => {
  try {
    const { title, title_bn, start_date, end_date, type, academic_year } = req.body;
    const [r] = await pool.query(
      'INSERT INTO holidays (title, title_bn, start_date, end_date, type, academic_year) VALUES (?,?,?,?,?,?)',
      [title, title_bn||null, start_date, end_date||null, type||'public', academic_year||new Date().getFullYear()]
    );
    return sendSuccess(res, { id: r.insertId }, 'Holiday added', 201);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const remove = async (req, res) => {
  try {
    await pool.query('DELETE FROM holidays WHERE id=?', [req.params.id]);
    return sendSuccess(res, null, 'Holiday deleted');
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = { getAll, create, remove };
