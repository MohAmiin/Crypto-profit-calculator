const express = require('express');
const cors = require('cors');
const { getDb } = require('./config/database');

const authRoutes = require('./routes/auth');
const departmentRoutes = require('./routes/departments');
const checklistRoutes = require('./routes/checklists');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

// Initialize database
getDb();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/checklists', checklistRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Airport Ops API running on port ${PORT}`);
});

module.exports = app;
