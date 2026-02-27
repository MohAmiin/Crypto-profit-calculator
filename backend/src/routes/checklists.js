const express = require('express');
const { getDb } = require('../db/database');
const { authenticateToken, requireDepartmentAccess } = require('../middleware/auth');

const router = express.Router();

// POST /api/checklists/submit - Submit checklist for equipment
router.post('/submit', authenticateToken, (req, res) => {
  try {
    const { items, shift, department_id } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Checklist items are required' });
    }
    if (!shift || !['morning', 'afternoon', 'night'].includes(shift)) {
      return res.status(400).json({ error: 'Valid shift is required (morning, afternoon, night)' });
    }

    // Verify department access for staff
    if (req.user.role === 'staff' && req.user.department_id !== department_id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const db = getDb();
    const insertLog = db.prepare(`
      INSERT INTO checklist_logs (equipment_id, completed_by, shift, status, remarks)
      VALUES (?, ?, ?, ?, ?)
    `);
    const updateEquipment = db.prepare(`
      UPDATE equipment SET status = ? WHERE id = ?
    `);
    const insertMaintenance = db.prepare(`
      INSERT INTO maintenance_reports (equipment_id, reported_by, issue, status)
      VALUES (?, ?, ?, 'open')
    `);

    const submitTransaction = db.transaction((items) => {
      const results = [];
      for (const item of items) {
        const { equipment_id, status, remarks } = item;

        // Insert checklist log
        insertLog.run(equipment_id, req.user.id, shift, status, remarks || null);

        // If faulty, update equipment status and create maintenance report
        if (status === 'faulty') {
          updateEquipment.run('under_maintenance', equipment_id);
          insertMaintenance.run(
            equipment_id,
            req.user.id,
            remarks || 'Equipment marked as faulty during shift checklist'
          );
        } else {
          // If operational and was under maintenance, keep it under maintenance
          // Only admin can resolve maintenance
          const equip = db.prepare('SELECT status FROM equipment WHERE id = ?').get(equipment_id);
          if (equip && equip.status !== 'under_maintenance') {
            updateEquipment.run('operational', equipment_id);
          }
        }

        results.push({ equipment_id, status, logged: true });
      }
      return results;
    });

    const results = submitTransaction(items);

    res.json({
      message: 'Checklist submitted successfully',
      shift,
      items_processed: results.length,
      results,
    });
  } catch (err) {
    console.error('Submit checklist error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/checklists/:departmentId - Get checklist logs for department
router.get('/:departmentId', authenticateToken, requireDepartmentAccess, (req, res) => {
  try {
    const db = getDb();
    const { shift, date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    let query = `
      SELECT cl.*, e.name as equipment_name, e.code as equipment_code,
             u.full_name as completed_by_name
      FROM checklist_logs cl
      JOIN equipment e ON cl.equipment_id = e.id
      JOIN users u ON cl.completed_by = u.id
      WHERE e.department_id = ?
      AND date(cl.completed_at) = date(?)
    `;
    const params = [req.params.departmentId, targetDate];

    if (shift) {
      query += ' AND cl.shift = ?';
      params.push(shift);
    }

    query += ' ORDER BY cl.completed_at DESC';

    const logs = db.prepare(query).all(...params);

    res.json({ logs, date: targetDate, shift: shift || 'all' });
  } catch (err) {
    console.error('Get checklists error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
