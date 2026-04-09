const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

const getStats = async (req, res) => {
  try {
    const [[counts]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM students WHERE is_active=1)           AS total_students,
        (SELECT COUNT(*) FROM teachers)                              AS total_teachers,
        (SELECT COUNT(*) FROM classes WHERE is_active=1)            AS total_classes,
        (SELECT COUNT(*) FROM sections WHERE is_active=1)           AS total_sections,
        (SELECT COUNT(*) FROM subjects WHERE is_active=1)           AS total_subjects,
        (SELECT COUNT(*) FROM users WHERE role='staff' AND is_active=1) AS total_staff,
        (SELECT COUNT(*) FROM exams WHERE result_published=1)        AS published_exams,
        (SELECT COALESCE(SUM(net_amount),0) FROM fee_invoices WHERE status='pending') AS pending_fees,
        (SELECT COALESCE(SUM(amount_paid),0) FROM fee_payments WHERE payment_date >= DATE_SUB(NOW(),INTERVAL 30 DAY)) AS monthly_collection
    `);

    const [studentsPerClass] = await pool.query(`
      SELECT c.name, c.name_bn, COUNT(s.id) AS count
      FROM classes c
      LEFT JOIN students s ON s.class_id=c.id AND s.is_active=1
      WHERE c.is_active=1
      GROUP BY c.id ORDER BY c.numeric_level ASC
    `);

    const [genderDist] = await pool.query(`
      SELECT gender, COUNT(*) AS count FROM students
      WHERE is_active=1 AND gender IS NOT NULL GROUP BY gender
    `);

    const [recentUsers] = await pool.query(`
      SELECT name, role, created_at FROM users
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      ORDER BY created_at DESC LIMIT 10
    `);

    const [todayAttendance] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status='absent'  THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status='late'    THEN 1 ELSE 0 END) AS late
      FROM attendance WHERE date=CURDATE()
    `);

    const [feeStats] = await pool.query(`
      SELECT
        COALESCE(SUM(net_amount),0) AS total_invoiced,
        COALESCE(SUM(CASE WHEN status='paid' THEN net_amount ELSE 0 END),0) AS total_collected,
        COALESCE(SUM(CASE WHEN status IN('pending','overdue') THEN net_amount ELSE 0 END),0) AS total_pending
      FROM fee_invoices
    `);

    return sendSuccess(res, {
      counts, studentsPerClass, genderDist, recentUsers,
      todayAttendance: todayAttendance[0],
      feeStats: feeStats[0],
    });
  } catch (err) {
    console.error('[Dashboard]', err);
    return sendError(res, 'Failed to fetch dashboard stats', 500);
  }
};

module.exports = { getStats };
