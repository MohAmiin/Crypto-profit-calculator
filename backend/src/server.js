const express = require('express');
const cors = require('cors');
const { initializeDatabase } = require('./db/database');

const authRoutes = require('./routes/auth');
const departmentRoutes = require('./routes/departments');
const checklistRoutes = require('./routes/checklists');
const maintenanceRoutes = require('./routes/maintenance');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// Initialize database
initializeDatabase();
console.log('Database initialized');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/checklists', checklistRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Airport Operations API running on port ${PORT}`);
});

module.exports = app;
