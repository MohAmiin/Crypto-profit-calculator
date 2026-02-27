const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', '..', 'airport_ops.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initializeDatabase() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'staff')),
      department_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      department_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'operational' CHECK(status IN ('operational', 'under_maintenance', 'decommissioned')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS checklist_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id INTEGER NOT NULL,
      completed_by INTEGER NOT NULL,
      shift TEXT NOT NULL CHECK(shift IN ('morning', 'afternoon', 'night')),
      status TEXT NOT NULL CHECK(status IN ('operational', 'faulty')),
      remarks TEXT,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id),
      FOREIGN KEY (completed_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS maintenance_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id INTEGER NOT NULL,
      reported_by INTEGER NOT NULL,
      issue TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'resolved')),
      resolved_at DATETIME,
      reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id),
      FOREIGN KEY (reported_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_checklist_equipment ON checklist_logs(equipment_id);
    CREATE INDEX IF NOT EXISTS idx_checklist_shift ON checklist_logs(shift);
    CREATE INDEX IF NOT EXISTS idx_checklist_completed_at ON checklist_logs(completed_at);
    CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_reports(status);
    CREATE INDEX IF NOT EXISTS idx_equipment_department ON equipment(department_id);
    CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);
  `);

  return db;
}

module.exports = { getDb, initializeDatabase };
