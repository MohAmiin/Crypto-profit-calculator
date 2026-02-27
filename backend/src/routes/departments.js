const express = require('express');
const { getDb } = require('../config/database');
const { authenticate, requireDepartmentAccess } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  try {
    const db = getDb();
    let departments;

    if (req.user.role === 'admin') {
      departments = db.prepare(`
        SELECT d.*,
          (SELECT COUNT(*) FROM equipment WHERE department_id = d.id) as equipment_count,
          (SELECT COUNT(*) FROM equipment WHERE department_id = d.id AND status = 'operational') as operational_count,
          (SELECT COUNT(*) FROM equipment WHERE department_id = d.id AND status = 'under_maintenance') as maintenance_count
        FROM departments d ORDER BY d.name
      `).all();
    } else {
      departments = db.prepare(`
        SELECT d.*,
          (SELECT COUNT(*) FROM equipment WHERE department_id = d.id) as equipment_count,
          (SELECT COUNT(*) FROM equipment WHERE department_id = d.id AND status = 'operational') as operational_count,
          (SELECT COUNT(*) FROM equipment WHERE department_id = d.id AND status = 'under_maintenance') as maintenance_count
        FROM departments d WHERE d.id = ? ORDER BY d.name
      `).all(req.user.department_id);
    }

    res.json({ departments });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch departments' });
  }
});

router.get('/:departmentId', authenticate, requireDepartmentAccess, (req, res) => {
  try {
    const db = getDb();
    const { departmentId } = req.params;

    const department = db.prepare('SELECT * FROM departments WHERE id = ?').get(departmentId);
    if (!department) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const equipment = db.prepare(`
      SELECT e.*,
        (SELECT COUNT(*) FROM checklist_logs cl WHERE cl.equipment_id = e.id AND cl.date = date('now')) as checks_today
      FROM equipment e
      WHERE e.department_id = ?
      ORDER BY e.name
    `).all(departmentId);

    res.json({ department, equipment });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch department details' });
  }
});

router.get('/:departmentId/equipment', authenticate, requireDepartmentAccess, (req, res) => {
  try {
    const db = getDb();
    const { departmentId } = req.params;

    const equipment = db.prepare(`
      SELECT e.* FROM equipment e WHERE e.department_id = ? ORDER BY e.name
    `).all(departmentId);

    res.json({ equipment });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch equipment' });
  }
});

module.exports = router;
