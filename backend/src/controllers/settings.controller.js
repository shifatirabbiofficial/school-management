const { pool } = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');

// GET /api/settings
const getAll = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT setting_key, setting_value, setting_group, label
       FROM school_settings ORDER BY setting_group ASC, setting_key ASC`
    );
    // Convert to key-value map grouped by group
    const grouped = {};
    const flat = {};
    rows.forEach(r => {
      flat[r.setting_key] = r.setting_value;
      if (!grouped[r.setting_group]) grouped[r.setting_group] = [];
      grouped[r.setting_group].push(r);
    });
    return sendSuccess(res, { flat, grouped });
  } catch (err) { return sendError(res, 'Failed to fetch settings', 500); }
};

// GET /api/settings/public  (no auth required - for frontend display)
const getPublic = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT setting_key, setting_value FROM school_settings WHERE setting_group='general'`
    );
    const result = {};
    rows.forEach(r => { result[r.setting_key] = r.setting_value; });
    return sendSuccess(res, result);
  } catch (err) { return sendError(res, 'Failed', 500); }
};

// PUT /api/settings
const updateAll = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const settings = req.body; // { key: value, ... }
    for (const [key, value] of Object.entries(settings)) {
      await conn.query(
        `INSERT INTO school_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, value]
      );
    }
    await conn.commit();
    return sendSuccess(res, null, 'Settings updated successfully');
  } catch (err) {
    await conn.rollback();
    return sendError(res, 'Failed to update settings', 500);
  } finally { conn.release(); }
};

module.exports = { getAll, getPublic, updateAll };
