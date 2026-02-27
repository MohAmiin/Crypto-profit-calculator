const express = require('express');
const { getDb } = require('../config/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/stats', (req, res) => {
  try {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    const totalDepartments = db.prepare('SELECT COUNT(*) as count FROM departments').get();
    const totalEquipment = db.prepare('SELECT COUNT(*) as count FROM equipment').get();
    const operationalEquipment = db.prepare("SELECT COUNT(*) as count FROM equipment WHERE status = 'operational'").get();
    const maintenanceEquipment = db.prepare("SELECT COUNT(*) as count FROM equipment WHERE status = 'under_maintenance'").get();

    const completedToday = db.prepare('SELECT COUNT(DISTINCT equipment_id) as count FROM checklist_logs WHERE date = ?').get(today);
    const pendingToday = totalEquipment.count - completedToday.count;

    const departmentStats = db.prepare(`
      SELECT d.id, d.name, d.code,
        (SELECT COUNT(*) FROM equipment WHERE department_id = d.id) as total_equipment,
        (SELECT COUNT(*) FROM equipment WHERE department_id = d.id AND status = 'operational') as operational,
        (SELECT COUNT(*) FROM equipment WHERE department_id = d.id AND status = 'under_maintenance') as under_maintenance,
        (SELECT COUNT(DISTINCT cl.equipment_id) FROM checklist_logs cl
         JOIN equipment e ON cl.equipment_id = e.id
         WHERE e.department_id = d.id AND cl.date = ?) as checked_today
      FROM departments d ORDER BY d.name
    `).all(today);

    const openMaintenanceCount = db.prepare("SELECT COUNT(*) as count FROM maintenance_reports WHERE status != 'resolved'").get();

    res.json({
      total_departments: totalDepartments.count,
      total_equipment: totalEquipment.count,
      operational_equipment: operationalEquipment.count,
      maintenance_equipment: maintenanceEquipment.count,
      completed_today: completedToday.count,
      pending_today: pendingToday,
      open_maintenance: openMaintenanceCount.count,
      department_stats: departmentStats
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/maintenance', (req, res) => {
  try {
    const db = getDb();
    const status = req.query.status;

    let query = `
      SELECT mr.*, e.name as equipment_name, d.name as department_name, d.code as department_code,
             u.full_name as reported_by_name
      FROM maintenance_reports mr
      JOIN equipment e ON mr.equipment_id = e.id
      JOIN departments d ON e.department_id = d.id
      JOIN users u ON mr.reported_by = u.id
    `;

    const params = [];
    if (status) {
      query += ' WHERE mr.status = ?';
      params.push(status);
    }
    query += ' ORDER BY mr.reported_at DESC';

    const reports = db.prepare(query).all(...params);
    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch maintenance reports' });
  }
});

router.put('/maintenance/:id', (req, res) => {
  try {
    const db = getDb();
    const { id } = req.params;
    const { status } = req.body;

    if (!['open', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const report = db.prepare('SELECT * FROM maintenance_reports WHERE id = ?').get(id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const updates = { status };
    if (status === 'resolved') {
      db.prepare('UPDATE maintenance_reports SET status = ?, resolved_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
      // Set equipment back to operational
      db.prepare("UPDATE equipment SET status = 'operational' WHERE id = ?").run(report.equipment_id);
    } else {
      db.prepare('UPDATE maintenance_reports SET status = ? WHERE id = ?').run(status, id);
    }

    res.json({ message: 'Maintenance report updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update maintenance report' });
  }
});

router.post('/reset-shift', (req, res) => {
  try {
    const { department_id, shift, date } = req.body;
    if (!department_id || !shift) {
      return res.status(400).json({ error: 'department_id and shift are required' });
    }

    const targetDate = date || new Date().toISOString().split('T')[0];
    const db = getDb();

    const result = db.prepare(`
      DELETE FROM checklist_logs
      WHERE shift = ? AND date = ? AND equipment_id IN (
        SELECT id FROM equipment WHERE department_id = ?
      )
    `).run(shift, targetDate, department_id);

    res.json({ message: 'Shift checklist reset', deleted: result.changes });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset shift checklist' });
  }
});

module.exports = router;
