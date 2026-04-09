const { pool } = require('../config/database');
const { sendSuccess, sendError, sendPaginated, getPagination } = require('../utils/response');
const { v4: uuidv4 } = require('uuid');

// ── Fee Categories ───────────────────────────────────────────
const getCategories = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM fee_categories WHERE is_active=1 ORDER BY name');
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const createCategory = async (req, res) => {
  try {
    const { name, name_bn, description } = req.body;
    const [r] = await pool.query(
      'INSERT INTO fee_categories (name, name_bn, description) VALUES (?,?,?)',
      [name, name_bn || null, description || null]
    );
    return sendSuccess(res, { id: r.insertId, name }, 'Category created', 201);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// ── Fee Structures ────────────────────────────────────────────
const getStructures = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT fs.*, fc.name AS category_name, c.name AS class_name
       FROM fee_structures fs
       JOIN fee_categories fc ON fc.id = fs.category_id
       LEFT JOIN classes c ON c.id = fs.class_id
       WHERE fs.is_active = 1 ORDER BY fs.academic_year DESC, fc.name ASC`
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const createStructure = async (req, res) => {
  try {
    const { category_id, class_id, amount, due_day, academic_year, frequency } = req.body;
    const [r] = await pool.query(
      `INSERT INTO fee_structures (category_id, class_id, amount, due_day, academic_year, frequency)
       VALUES (?,?,?,?,?,?)`,
      [category_id, class_id || null, amount, due_day || 10,
       academic_year || new Date().getFullYear(), frequency || 'monthly']
    );
    return sendSuccess(res, { id: r.insertId }, 'Fee structure created', 201);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// ── Invoices ──────────────────────────────────────────────────
const getInvoices = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { student_id, status, month_year } = req.query;
    const conditions = [], params = [];
    if (student_id) { conditions.push('fi.student_id = ?'); params.push(student_id); }
    if (status)     { conditions.push('fi.status = ?');     params.push(status); }
    if (month_year) { conditions.push('fi.month_year = ?'); params.push(month_year); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT fi.*, u.name AS student_name, st.roll_number,
              u.name_bn AS student_name_bn, fc.name AS fee_name, fc.name AS fee_category, c.name AS class_name, COALESCE((SELECT SUM(amount_paid) FROM fee_payments WHERE invoice_id=fi.id),0) AS paid_amount
       FROM fee_invoices fi
       JOIN students st ON st.id = fi.student_id
       JOIN users u ON u.id = st.user_id
       JOIN fee_structures fs ON fs.id = fi.fee_structure_id
       JOIN fee_categories fc ON fc.id = fs.category_id
       LEFT JOIN classes c ON c.id = st.class_id
       ${where}
       ORDER BY fi.due_date DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM fee_invoices fi ${where}`, params
    );
    return sendPaginated(res, rows, { page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) { return sendError(res, 'Failed', 500); }
};

const createInvoice = async (req, res) => {
  try {
    const { student_id, fee_structure_id, amount, discount, fine, due_date, month_year } = req.body;
    const net = parseFloat(amount) - parseFloat(discount || 0) + parseFloat(fine || 0);
    const invoiceNo = `INV-${Date.now()}-${Math.random().toString(36).substr(2,5).toUpperCase()}`;
    const [r] = await pool.query(
      `INSERT INTO fee_invoices (invoice_no, student_id, fee_structure_id, amount, discount, fine, net_amount, due_date, month_year)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [invoiceNo, student_id, fee_structure_id, amount, discount || 0, fine || 0, net, due_date, month_year || null]
    );
    return sendSuccess(res, { id: r.insertId, invoice_no: invoiceNo }, 'Invoice created', 201);
  } catch (err) { return sendError(res, 'Failed to create invoice', 500); }
};

// POST /api/fees/invoices/:id/pay
const recordPayment = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { amount_paid, payment_date, payment_method, transaction_id, notes } = req.body;
    const [inv] = await conn.query('SELECT * FROM fee_invoices WHERE id = ?', [req.params.id]);
    if (!inv.length) return sendError(res, 'Invoice not found', 404);

    await conn.query(
      `INSERT INTO fee_payments (invoice_id, amount_paid, payment_date, payment_method, transaction_id, received_by, notes)
       VALUES (?,?,?,?,?,?,?)`,
      [req.params.id, amount_paid, payment_date || new Date().toISOString().split('T')[0],
       payment_method || 'cash', transaction_id || null, req.user.id, notes || null]
    );

    const [[{ total_paid }]] = await conn.query(
      'SELECT SUM(amount_paid) AS total_paid FROM fee_payments WHERE invoice_id = ?', [req.params.id]
    );
    const newStatus = total_paid >= inv[0].net_amount ? 'paid'
                    : total_paid > 0 ? 'partial' : 'pending';
    await conn.query('UPDATE fee_invoices SET status = ? WHERE id = ?', [newStatus, req.params.id]);
    await conn.commit();
    return sendSuccess(res, { status: newStatus, total_paid }, 'Payment recorded');
  } catch (err) { await conn.rollback(); return sendError(res, 'Failed', 500); }
  finally { conn.release(); }
};

// GET /api/fees/summary
const getSummary = async (req, res) => {
  try {
    const [[summary]] = await pool.query(`
      SELECT
        COUNT(*) AS total_invoices,
        SUM(net_amount) AS total_billed,
        SUM(CASE WHEN status='paid' THEN net_amount ELSE 0 END) AS total_collected,
        SUM(CASE WHEN status IN ('pending','overdue') THEN net_amount ELSE 0 END) AS total_due,
        COUNT(CASE WHEN status='paid'    THEN 1 END) AS paid_count,
        COUNT(CASE WHEN status='pending' THEN 1 END) AS pending_count,
        COUNT(CASE WHEN status='overdue' THEN 1 END) AS overdue_count
      FROM fee_invoices
    `);
    return sendSuccess(res, summary);
  } catch (err) { return sendError(res, 'Failed', 500); }
};


// POST /api/fees/invoices/:id/waive
const waiveInvoice = async (req, res) => {
  try {
    const { reason } = req.body;
    const [inv] = await pool.query('SELECT id, status FROM fee_invoices WHERE id=?', [req.params.id]);
    if (!inv.length) return sendError(res, 'Invoice not found', 404);
    if (inv[0].status === 'paid') return sendError(res, 'Cannot waive a paid invoice', 400);
    await pool.query(
      "UPDATE fee_invoices SET status='waived', updated_at=NOW() WHERE id=?",
      [req.params.id]
    );
    return sendSuccess(res, null, 'Invoice waived');
  } catch (err) { return sendError(res, 'Failed to waive invoice', 500); }
};

// DELETE /api/fees/invoices/:id
const deleteInvoice = async (req, res) => {
  try {
    const [payments] = await pool.query('SELECT COUNT(*) AS c FROM fee_payments WHERE invoice_id=?', [req.params.id]);
    if (payments[0].c > 0) return sendError(res, 'Cannot delete invoice with payments. Waive it instead.', 400);
    await pool.query('DELETE FROM fee_invoices WHERE id=?', [req.params.id]);
    return sendSuccess(res, null, 'Invoice deleted');
  } catch (err) { return sendError(res, 'Failed to delete invoice', 500); }
};

// GET /api/fees/invoices/student/:studentId
const getByStudent = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT fi.*, fc.name AS fee_name, fs.frequency,
              COALESCE((SELECT SUM(amount_paid) FROM fee_payments WHERE invoice_id=fi.id),0) AS paid_amount
       FROM fee_invoices fi
       JOIN fee_structures fs ON fs.id = fi.fee_structure_id
       JOIN fee_categories fc ON fc.id = fs.category_id
       WHERE fi.student_id = ?
       ORDER BY fi.due_date DESC`,
      [req.params.studentId]
    );
    return sendSuccess(res, rows);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// GET /api/fees/overdue - mark overdue invoices
const markOverdue = async (req, res) => {
  try {
    const [result] = await pool.query(
      "UPDATE fee_invoices SET status='overdue' WHERE status='pending' AND due_date < CURDATE()"
    );
    return sendSuccess(res, { updated: result.affectedRows }, `${result.affectedRows} invoices marked overdue`);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

module.exports = {
  getCategories, createCategory,
  getStructures, createStructure,
  getInvoices, createInvoice, recordPayment, getSummary,
  waiveInvoice, deleteInvoice, getByStudent, markOverdue
};
