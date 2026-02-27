const bcrypt = require('bcryptjs');
const { getDb } = require('./src/config/database');

function seed() {
  const db = getDb();

  console.log('Seeding database...');

  // Clear existing data
  db.exec(`
    DELETE FROM checklist_logs;
    DELETE FROM maintenance_reports;
    DELETE FROM equipment;
    DELETE FROM users;
    DELETE FROM departments;
  `);

  // Insert departments
  const insertDept = db.prepare('INSERT INTO departments (name, code, description) VALUES (?, ?, ?)');
  const departments = [
    ['Air Traffic Control Tower', 'TOWER', 'Air traffic control and communication systems'],
    ['Aviation Security', 'AVSEC', 'Airport security screening and surveillance equipment'],
    ['Rescue & Fire Fighting', 'RFF', 'Fire trucks, rescue equipment, and emergency systems'],
    ['Airport Operations', 'OPS', 'Runway, taxiway, and general airport operations equipment']
  ];

  const deptIds = {};
  for (const [name, code, desc] of departments) {
    const result = insertDept.run(name, code, desc);
    deptIds[code] = result.lastInsertRowid;
  }

  // Insert users
  const hashedPassword = bcrypt.hashSync('password123', 10);
  const insertUser = db.prepare('INSERT INTO users (username, password, full_name, role, department_id) VALUES (?, ?, ?, ?, ?)');

  insertUser.run('admin', hashedPassword, 'System Administrator', 'admin', null);
  insertUser.run('tower_staff', hashedPassword, 'John Tower', 'staff', deptIds['TOWER']);
  insertUser.run('avsec_staff', hashedPassword, 'Sarah Security', 'staff', deptIds['AVSEC']);
  insertUser.run('rff_staff', hashedPassword, 'Mike Rescue', 'staff', deptIds['RFF']);
  insertUser.run('ops_staff', hashedPassword, 'Lisa Operations', 'staff', deptIds['OPS']);

  // Insert equipment
  const insertEquip = db.prepare('INSERT INTO equipment (name, description, department_id, status) VALUES (?, ?, ?, ?)');

  // TOWER equipment
  const towerEquipment = [
    ['VHF Radio System', 'Primary air-ground communication radio'],
    ['Radar Display Unit', 'Primary surveillance radar display'],
    ['ATIS System', 'Automatic Terminal Information Service'],
    ['Wind Direction Indicator', 'Runway wind sock and digital display'],
    ['Runway Lighting Control', 'Approach and runway lighting panel'],
    ['Backup Power Generator', 'Emergency power supply for tower'],
    ['Flight Strip Printer', 'Electronic flight strip system'],
    ['Meteorological Display', 'Weather monitoring and display system']
  ];

  // AVSEC equipment
  const avsecEquipment = [
    ['X-Ray Baggage Scanner #1', 'Terminal 1 baggage screening'],
    ['X-Ray Baggage Scanner #2', 'Terminal 2 baggage screening'],
    ['Walk-Through Metal Detector #1', 'Passenger screening gate 1'],
    ['Walk-Through Metal Detector #2', 'Passenger screening gate 2'],
    ['Hand-Held Metal Detector', 'Secondary screening device'],
    ['CCTV Surveillance System', 'Airport-wide camera monitoring'],
    ['Access Control System', 'Restricted area access management'],
    ['Explosive Trace Detector', 'ETD screening equipment']
  ];

  // RFF equipment
  const rffEquipment = [
    ['Fire Tender #1', 'Primary airport fire truck'],
    ['Fire Tender #2', 'Secondary airport fire truck'],
    ['Rapid Intervention Vehicle', 'Fast response fire vehicle'],
    ['Foam Concentrate Tank', 'AFFF foam storage system'],
    ['Breathing Apparatus Set', 'Self-contained breathing equipment'],
    ['Fire Hydrant System', 'Airport fire hydrant network'],
    ['Emergency Alarm System', 'Crash alarm and notification'],
    ['Rescue Tools Kit', 'Hydraulic rescue and cutting tools']
  ];

  // OPS equipment
  const opsEquipment = [
    ['Runway Sweeper', 'FOD removal and runway cleaning'],
    ['Bird Scaring Equipment', 'Wildlife hazard management'],
    ['Runway Friction Tester', 'Surface friction measurement'],
    ['Airfield Lighting System', 'Taxiway and apron lighting'],
    ['PAPI System', 'Precision Approach Path Indicator'],
    ['Windsock', 'Wind direction and speed indicator'],
    ['Ground Power Unit', 'Aircraft ground power supply'],
    ['Passenger Boarding Bridge #1', 'Jet bridge for aircraft boarding']
  ];

  for (const [name, desc] of towerEquipment) {
    insertEquip.run(name, desc, deptIds['TOWER'], 'operational');
  }
  for (const [name, desc] of avsecEquipment) {
    insertEquip.run(name, desc, deptIds['AVSEC'], 'operational');
  }
  for (const [name, desc] of rffEquipment) {
    insertEquip.run(name, desc, deptIds['RFF'], 'operational');
  }
  for (const [name, desc] of opsEquipment) {
    insertEquip.run(name, desc, deptIds['OPS'], 'operational');
  }

  // Mark a couple items as under maintenance for demo
  db.prepare("UPDATE equipment SET status = 'under_maintenance' WHERE name = 'Fire Tender #2'").run();
  db.prepare("UPDATE equipment SET status = 'under_maintenance' WHERE name = 'X-Ray Baggage Scanner #2'").run();

  // Add sample maintenance reports
  const rffStaff = db.prepare("SELECT id FROM users WHERE username = 'rff_staff'").get();
  const avsecStaff = db.prepare("SELECT id FROM users WHERE username = 'avsec_staff'").get();
  const fireTender2 = db.prepare("SELECT id FROM equipment WHERE name = 'Fire Tender #2'").get();
  const xray2 = db.prepare("SELECT id FROM equipment WHERE name = 'X-Ray Baggage Scanner #2'").get();

  const insertMaint = db.prepare("INSERT INTO maintenance_reports (equipment_id, reported_by, issue, status) VALUES (?, ?, ?, ?)");
  insertMaint.run(fireTender2.id, rffStaff.id, 'Engine overheating during routine test. Requires coolant system inspection.', 'open');
  insertMaint.run(xray2.id, avsecStaff.id, 'Image quality degraded. Calibration needed.', 'in_progress');

  console.log('Database seeded successfully!');
  console.log('');
  console.log('Test Accounts:');
  console.log('  Admin:       admin / password123');
  console.log('  Tower Staff: tower_staff / password123');
  console.log('  AVSEC Staff: avsec_staff / password123');
  console.log('  RFF Staff:   rff_staff / password123');
  console.log('  OPS Staff:   ops_staff / password123');
}

seed();
