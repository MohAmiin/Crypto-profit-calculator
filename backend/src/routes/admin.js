const express = require('express');
const { getDb } = require('../db/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/stats - Get overview statistics
router.get('/stats', authenticateToken, requireAdmin, (req, res) => {
  try {
    const db = getDb();

    const totalDepartments = db.prepare('SELECT COUNT(*) as count FROM departments').get().count;
    const totalEquipment = db.prepare('SELECT COUNT(*) as count FROM equipment').get().count;
    const operationalEquipment = db.prepare("SELECT COUNT(*) as count FROM equipment WHERE status = 'operational'").get().count;
    const maintenanceEquipment = db.prepare("SELECT COUNT(*) as count FROM equipment WHERE status = 'under_maintenance'").get().count;

    const today = new Date().toISOString().split('T')[0];
    const completedToday = db.prepare("SELECT COUNT(DISTINCT equipment_id) as count FROM checklist_logs WHERE date(completed_at) = date(?)").get(today).count;
    const pendingToday = totalEquipment - completedToday;

    const openMaintenance = db.prepare("SELECT COUNT(*) as count FROM maintenance_reports WHERE status = 'open'").get().count;
    const inProgressMaintenance = db.prepare("SELECT COUNT(*) as count FROM maintenance_reports WHERE status = 'in_progress'").get().count;

    // Per-department stats
    const departmentStats = db.prepare(`
      SELECT d.id, d.name, d.code,
        (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id) as total_equipment,
        (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id AND e.status = 'operational') as operational,
        (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id AND e.status = 'under_maintenance') as under_maintenance,
        (SELECT COUNT(DISTINCT cl.equipment_id) FROM checklist_logs cl
         JOIN equipment e ON cl.equipment_id = e.id
         WHERE e.department_id = d.id AND date(cl.completed_at) = date(?)) as checked_today
      FROM departments d ORDER BY d.name
    `).all(today);

    const statsWithPercentage = departmentStats.map(d => ({
      ...d,
      completion_percentage: d.total_equipment > 0
        ? Math.round((d.checked_today / d.total_equipment) * 100)
        : 0,
    }));

    res.json({
      overview: {
        total_departments: totalDepartments,
        total_equipment: totalEquipment,
        operational_equipment: operationalEquipment,
        maintenance_equipment: maintenanceEquipment,
        completed_today: completedToday,
        pending_today: pendingToday,
        open_maintenance: openMaintenance,
        in_progress_maintenance: inProgressMaintenance,
      },
      departments: statsWithPercentage,
    });
  } catch (err) {
    console.error('Get admin stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/admin/reset-shift - Reset shift checklist for a department
router.post('/reset-shift', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { department_id, shift } = req.body;

    if (!department_id || !shift) {
      return res.status(400).json({ error: 'Department ID and shift are required' });
    }

    if (!['morning', 'afternoon', 'night'].includes(shift)) {
      return res.status(400).json({ error: 'Invalid shift' });
    }

    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    const result = db.prepare(`
      DELETE FROM checklist_logs
      WHERE shift = ?
      AND date(completed_at) = date(?)
      AND equipment_id IN (SELECT id FROM equipment WHERE department_id = ?)
    `).run(shift, today, department_id);

    res.json({
      message: 'Shift checklist reset successfully',
      department_id,
      shift,
      records_deleted: result.changes,
    });
  } catch (err) {
    console.error('Reset shift error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/admin/users - Get all users
router.get('/users', authenticateToken, requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const users = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.role, u.department_id, u.created_at,
             d.name as department_name, d.code as department_code
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      ORDER BY u.role, u.full_name
    `).all();

    res.json({ users });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
