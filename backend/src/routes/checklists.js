const express = require('express');
const { getDb } = require('../config/database');
const { authenticate, requireDepartmentAccess } = require('../middleware/auth');

const router = express.Router();

router.post('/submit', authenticate, (req, res) => {
  try {
    const { items, shift, department_id } = req.body;
    if (!items || !shift || !department_id) {
      return res.status(400).json({ error: 'Items, shift, and department_id are required' });
    }

    if (req.user.role !== 'admin' && req.user.department_id !== department_id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    const insertChecklist = db.prepare(`
      INSERT INTO checklist_logs (equipment_id, completed_by, shift, status, remarks, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const updateEquipmentStatus = db.prepare(`
      UPDATE equipment SET status = ? WHERE id = ?
    `);

    const insertMaintenance = db.prepare(`
      INSERT INTO maintenance_reports (equipment_id, reported_by, issue, status)
      VALUES (?, ?, ?, 'open')
    `);

    const transaction = db.transaction((checklistItems) => {
      for (const item of checklistItems) {
        // Delete existing log for same equipment/shift/date
        db.prepare(`
          DELETE FROM checklist_logs
          WHERE equipment_id = ? AND shift = ? AND date = ?
        `).run(item.equipment_id, shift, today);

        insertChecklist.run(
          item.equipment_id,
          req.user.id,
          shift,
          item.status,
          item.remarks || null,
          today
        );

        if (item.status === 'faulty') {
          updateEquipmentStatus.run('under_maintenance', item.equipment_id);
          insertMaintenance.run(
            item.equipment_id,
            req.user.id,
            item.remarks || 'Equipment marked as faulty during shift checklist'
          );
        } else {
          // Only set to operational if no open maintenance reports
          const openReports = db.prepare(`
            SELECT COUNT(*) as count FROM maintenance_reports
            WHERE equipment_id = ? AND status != 'resolved'
          `).get(item.equipment_id);

          if (openReports.count === 0) {
            updateEquipmentStatus.run('operational', item.equipment_id);
          }
        }
      }
    });

    transaction(items);

    res.json({ message: 'Checklist submitted successfully', count: items.length });
  } catch (err) {
    console.error('Checklist submit error:', err);
    res.status(500).json({ error: 'Failed to submit checklist' });
  }
});

router.get('/:departmentId/:shift', authenticate, (req, res) => {
  try {
    const { departmentId, shift } = req.params;
    const date = req.query.date || new Date().toISOString().split('T')[0];

    if (req.user.role !== 'admin' && req.user.department_id !== parseInt(departmentId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const db = getDb();

    const logs = db.prepare(`
      SELECT cl.*, e.name as equipment_name, u.full_name as completed_by_name
      FROM checklist_logs cl
      JOIN equipment e ON cl.equipment_id = e.id
      JOIN users u ON cl.completed_by = u.id
      WHERE e.department_id = ? AND cl.shift = ? AND cl.date = ?
      ORDER BY cl.completed_at DESC
    `).all(departmentId, shift, date);

    const totalEquipment = db.prepare(`
      SELECT COUNT(*) as count FROM equipment WHERE department_id = ?
    `).get(departmentId);

    res.json({
      logs,
      total_equipment: totalEquipment.count,
      completed: logs.length,
      completion_percentage: totalEquipment.count > 0
        ? Math.round((logs.length / totalEquipment.count) * 100)
        : 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch checklist logs' });
  }
});

module.exports = router;
