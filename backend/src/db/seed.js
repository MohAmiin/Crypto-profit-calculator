const bcrypt = require('bcryptjs');
const { initializeDatabase, getDb } = require('./database');

async function seed() {
  console.log('Initializing database...');
  initializeDatabase();
  const db = getDb();

  // Clear existing data
  db.exec('DELETE FROM checklist_logs');
  db.exec('DELETE FROM maintenance_reports');
  db.exec('DELETE FROM equipment');
  db.exec('DELETE FROM users');
  db.exec('DELETE FROM departments');

  // Seed departments
  const insertDept = db.prepare('INSERT INTO departments (name, code, description) VALUES (?, ?, ?)');
  const departments = [
    ['Air Traffic Control Tower', 'TOWER', 'Manages all air traffic control operations and communications'],
    ['Aviation Security', 'AVSEC', 'Handles airport security screening and surveillance operations'],
    ['Rescue & Fire Fighting', 'RFF', 'Airport fire and rescue emergency response services'],
    ['Airport Operations', 'OPS', 'General airport operations, ground handling, and logistics'],
  ];

  const deptIds = {};
  for (const [name, code, desc] of departments) {
    const result = insertDept.run(name, code, desc);
    deptIds[code] = result.lastInsertRowid;
  }
  console.log('Departments seeded:', Object.keys(deptIds).join(', '));

  // Seed users
  const insertUser = db.prepare('INSERT INTO users (username, password_hash, full_name, role, department_id) VALUES (?, ?, ?, ?, ?)');
  const passwordHash = bcrypt.hashSync('password123', 10);

  const users = [
    ['admin', passwordHash, 'System Administrator', 'admin', null],
    ['tower_staff', passwordHash, 'John Tower', 'staff', deptIds['TOWER']],
    ['avsec_staff', passwordHash, 'Sarah Security', 'staff', deptIds['AVSEC']],
    ['rff_staff', passwordHash, 'Mike Rescue', 'staff', deptIds['RFF']],
    ['ops_staff', passwordHash, 'Lisa Operations', 'staff', deptIds['OPS']],
  ];

  for (const [username, hash, fullName, role, deptId] of users) {
    insertUser.run(username, hash, fullName, role, deptId);
  }
  console.log('Users seeded: admin, tower_staff, avsec_staff, rff_staff, ops_staff (password: password123)');

  // Seed equipment
  const insertEquip = db.prepare('INSERT INTO equipment (name, code, department_id, status) VALUES (?, ?, ?, ?)');
  const equipmentData = {
    TOWER: [
      ['VHF Radio System', 'TWR-VHF-001', 'operational'],
      ['Radar Display Unit', 'TWR-RDR-001', 'operational'],
      ['Flight Data Processing System', 'TWR-FDP-001', 'operational'],
      ['Meteorological Display', 'TWR-MET-001', 'operational'],
      ['Backup Power Generator', 'TWR-GEN-001', 'operational'],
      ['Signal Light Gun', 'TWR-SLG-001', 'operational'],
    ],
    AVSEC: [
      ['X-Ray Baggage Scanner A', 'SEC-XRY-001', 'operational'],
      ['X-Ray Baggage Scanner B', 'SEC-XRY-002', 'operational'],
      ['Walk-Through Metal Detector 1', 'SEC-MTD-001', 'operational'],
      ['Walk-Through Metal Detector 2', 'SEC-MTD-002', 'operational'],
      ['CCTV Surveillance System', 'SEC-CTV-001', 'operational'],
      ['Explosive Trace Detector', 'SEC-ETD-001', 'operational'],
      ['Hand-Held Metal Detector', 'SEC-HMD-001', 'operational'],
    ],
    RFF: [
      ['Fire Truck Unit 1', 'RFF-FTK-001', 'operational'],
      ['Fire Truck Unit 2', 'RFF-FTK-002', 'operational'],
      ['Foam Tender', 'RFF-FTD-001', 'operational'],
      ['Rescue Vehicle', 'RFF-RSV-001', 'operational'],
      ['Breathing Apparatus Set', 'RFF-BAS-001', 'operational'],
      ['Fire Hydrant System', 'RFF-FHS-001', 'operational'],
    ],
    OPS: [
      ['Runway Sweeper', 'OPS-RSW-001', 'operational'],
      ['Bird Scaring Equipment', 'OPS-BSE-001', 'operational'],
      ['Airfield Lighting System', 'OPS-ALS-001', 'operational'],
      ['Ground Power Unit', 'OPS-GPU-001', 'operational'],
      ['Passenger Bus A', 'OPS-BUS-001', 'operational'],
      ['Passenger Bus B', 'OPS-BUS-002', 'operational'],
      ['Baggage Conveyor System', 'OPS-BCS-001', 'operational'],
    ],
  };

  for (const [deptCode, items] of Object.entries(equipmentData)) {
    for (const [name, code, status] of items) {
      insertEquip.run(name, code, deptIds[deptCode], status);
    }
  }
  console.log('Equipment seeded across all departments');

  console.log('\n--- Seed Complete ---');
  console.log('Login credentials:');
  console.log('  Admin:  admin / password123');
  console.log('  Tower:  tower_staff / password123');
  console.log('  AVSEC:  avsec_staff / password123');
  console.log('  RFF:    rff_staff / password123');
  console.log('  OPS:    ops_staff / password123');
}

seed().catch(console.error);
