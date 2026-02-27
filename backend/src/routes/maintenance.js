const express = require('express');
const { getDb } = require('../db/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/maintenance - Get all maintenance reports
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = getDb();
    let query = `
      SELECT mr.*, e.name as equipment_name, e.code as equipment_code,
             d.name as department_name, d.code as department_code,
             u.full_name as reported_by_name
      FROM maintenance_reports mr
      JOIN equipment e ON mr.equipment_id = e.id
      JOIN departments d ON e.department_id = d.id
      JOIN users u ON mr.reported_by = u.id
    `;
    const params = [];

    if (req.user.role === 'staff') {
      query += ' WHERE e.department_id = ?';
      params.push(req.user.department_id);
    }

    if (req.query.status) {
      query += params.length ? ' AND' : ' WHERE';
      query += ' mr.status = ?';
      params.push(req.query.status);
    }

    query += ' ORDER BY mr.reported_at DESC';

    if (req.query.limit) {
      query += ' LIMIT ?';
      params.push(parseInt(req.query.limit));
    }

    const reports = db.prepare(query).all(...params);
    res.json({ reports });
  } catch (err) {
    console.error('Get maintenance reports error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/maintenance/:id - Update maintenance report status (admin only)
router.patch('/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['open', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Valid status required (open, in_progress, resolved)' });
    }

    const db = getDb();
    const report = db.prepare('SELECT * FROM maintenance_reports WHERE id = ?').get(req.params.id);

    if (!report) {
      return res.status(404).json({ error: 'Maintenance report not found' });
    }

    const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;

    db.prepare('UPDATE maintenance_reports SET status = ?, resolved_at = ? WHERE id = ?')
      .run(status, resolvedAt, req.params.id);

    // If resolved, set equipment back to operational
    if (status === 'resolved') {
      db.prepare('UPDATE equipment SET status = ? WHERE id = ?')
        .run('operational', report.equipment_id);
    }

    res.json({ message: 'Maintenance report updated', status });
  } catch (err) {
    console.error('Update maintenance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
