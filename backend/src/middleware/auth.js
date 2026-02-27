const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/jwt');
const { getDb } = require('../config/database');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const db = getDb();
    const user = db.prepare(`
      SELECT u.id, u.username, u.full_name, u.role, u.department_id, d.name as department_name, d.code as department_code
      FROM users u
      LEFT JOIN departments d ON u.department_id = d.id
      WHERE u.id = ?
    `).get(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

function requireDepartmentAccess(req, res, next) {
  const departmentId = parseInt(req.params.departmentId || req.body.department_id);
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.department_id !== departmentId) {
    return res.status(403).json({ error: 'Access denied: You can only access your assigned department' });
  }
  next();
}

module.exports = { authenticate, requireAdmin, requireDepartmentAccess };
