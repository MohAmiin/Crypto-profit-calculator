const express = require('express');
const { getDb } = require('../db/database');
const { authenticateToken, requireDepartmentAccess } = require('../middleware/auth');

const router = express.Router();

// GET /api/departments - List all departments (admin) or user's department
router.get('/', authenticateToken, (req, res) => {
  try {
    const db = getDb();

    let departments;
    if (req.user.role === 'admin') {
      departments = db.prepare(`
        SELECT d.*,
          (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id) as equipment_count,
          (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id AND e.status = 'operational') as operational_count,
          (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id AND e.status = 'under_maintenance') as maintenance_count
        FROM departments d ORDER BY d.name
      `).all();
    } else {
      departments = db.prepare(`
        SELECT d.*,
          (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id) as equipment_count,
          (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id AND e.status = 'operational') as operational_count,
          (SELECT COUNT(*) FROM equipment e WHERE e.department_id = d.id AND e.status = 'under_maintenance') as maintenance_count
        FROM departments d WHERE d.id = ? ORDER BY d.name
      `).all(req.user.department_id);
    }

    res.json({ departments });
  } catch (err) {
    console.error('Get departments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/departments/:departmentId - Get department details
router.get('/:departmentId', authenticateToken, requireDepartmentAccess, (req, res) => {
  try {
    const db = getDb();
    const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.departmentId);

    if (!dept) {
      return res.status(404).json({ error: 'Department not found' });
    }

    res.json({ department: dept });
  } catch (err) {
    console.error('Get department error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/departments/:departmentId/equipment - Get equipment for department
router.get('/:departmentId/equipment', authenticateToken, requireDepartmentAccess, (req, res) => {
  try {
    const db = getDb();
    const equipment = db.prepare(`
      SELECT e.*,
        (SELECT cl.status FROM checklist_logs cl
         WHERE cl.equipment_id = e.id AND cl.shift = ?
         AND date(cl.completed_at) = date('now')
         ORDER BY cl.completed_at DESC LIMIT 1) as last_check_status,
        (SELECT cl.remarks FROM checklist_logs cl
         WHERE cl.equipment_id = e.id AND cl.shift = ?
         AND date(cl.completed_at) = date('now')
         ORDER BY cl.completed_at DESC LIMIT 1) as last_check_remarks,
        (SELECT u.full_name FROM checklist_logs cl
         JOIN users u ON cl.completed_by = u.id
         WHERE cl.equipment_id = e.id AND cl.shift = ?
         AND date(cl.completed_at) = date('now')
         ORDER BY cl.completed_at DESC LIMIT 1) as last_checked_by,
        (SELECT cl.completed_at FROM checklist_logs cl
         WHERE cl.equipment_id = e.id AND cl.shift = ?
         AND date(cl.completed_at) = date('now')
         ORDER BY cl.completed_at DESC LIMIT 1) as last_checked_at
      FROM equipment e
      WHERE e.department_id = ?
      ORDER BY e.name
    `).all(
      req.query.shift || 'morning',
      req.query.shift || 'morning',
      req.query.shift || 'morning',
      req.query.shift || 'morning',
      req.params.departmentId
    );

    res.json({ equipment });
  } catch (err) {
    console.error('Get equipment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
