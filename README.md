# Airport Operations Automation System

A full-stack web application that replaces manual airport paper checklists and operational control logs with a secure, role-based digital platform.

## Architecture

```
├── backend/          # Express.js API (port 3001)
│   ├── src/
│   │   ├── config/   # Database & JWT configuration
│   │   ├── middleware/# Authentication & RBAC middleware
│   │   ├── routes/   # API routes (auth, departments, checklists, admin)
│   │   └── index.js  # Server entry point
│   ├── seed.js       # Database seeding script
│   └── package.json
├── frontend/         # Next.js App Router (port 3000)
│   ├── src/
│   │   ├── app/      # Pages (login, admin, department dashboards)
│   │   ├── components/# Reusable UI components
│   │   └── lib/      # API client & auth utilities
│   └── package.json
├── start.sh          # One-command startup script
└── README.md
```

## Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | Next.js 15 (App Router), Tailwind CSS v4, TypeScript |
| Backend    | Node.js, Express.js                 |
| Database   | SQLite (via better-sqlite3)         |
| Auth       | JWT + bcrypt password hashing       |

## Quick Start

```bash
# 1. Install dependencies
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# 2. Seed the database
cd backend && node seed.js && cd ..

# 3. Start both servers
./start.sh
```

Then open **http://localhost:3000** in your browser.

## Demo Accounts

| Role  | Username     | Password    | Access                    |
|-------|-------------|-------------|---------------------------|
| Admin | admin       | password123 | All departments + admin   |
| Staff | tower_staff | password123 | TOWER department only     |
| Staff | avsec_staff | password123 | AVSEC department only     |
| Staff | rff_staff   | password123 | RFF department only       |
| Staff | ops_staff   | password123 | OPS department only       |

## Features

### Authentication & Authorization
- JWT-based secure login
- Role-based access control (Admin / Department Staff)
- Staff restricted to their assigned department only
- Admin has full access to all departments

### Department Dashboard (Staff)
- View department-specific equipment checklist
- Select shift (Morning / Afternoon / Night)
- Mark equipment as Operational or Faulty
- Add remarks per equipment
- Submit shift checklist
- Auto-logging of operator name, timestamp, and shift
- Faulty equipment auto-creates maintenance reports

### Admin Dashboard
- Overview cards: departments, equipment, tasks, maintenance
- Department drill-down with equipment status
- Completion percentage per department
- Shift checklist logs viewer
- Reset shift checklist per department
- Maintenance report management (Open → In Progress → Resolved)

### Departments
- **TOWER** — Air Traffic Control Tower
- **AVSEC** — Aviation Security
- **RFF** — Rescue & Fire Fighting
- **OPS** — Airport Operations

### Status Indicators
- 🟢 Green = Operational
- 🔴 Red = Under Maintenance / Faulty
- 🟡 Yellow = Pending / In Progress

## API Endpoints

| Method | Endpoint                          | Auth     | Description                    |
|--------|-----------------------------------|----------|--------------------------------|
| POST   | /api/auth/login                   | Public   | User login                     |
| GET    | /api/auth/me                      | Token    | Current user info              |
| GET    | /api/departments                  | Token    | List departments               |
| GET    | /api/departments/:id              | Token+Dept| Department detail + equipment |
| POST   | /api/checklists/submit            | Token+Dept| Submit shift checklist        |
| GET    | /api/checklists/:deptId/:shift    | Token+Dept| Get checklist logs            |
| GET    | /api/admin/stats                  | Admin    | Dashboard statistics           |
| GET    | /api/admin/maintenance            | Admin    | All maintenance reports        |
| PUT    | /api/admin/maintenance/:id        | Admin    | Update report status           |
| POST   | /api/admin/reset-shift            | Admin    | Reset shift checklist          |

## Database Schema

- **departments** — id, name, code, description
- **users** — id, username, password (hashed), full_name, role, department_id
- **equipment** — id, name, description, department_id, status
- **checklist_logs** — id, equipment_id, completed_by, shift, status, remarks, date
- **maintenance_reports** — id, equipment_id, reported_by, issue, status, reported_at, resolved_at

## Future-Ready Design

- Modular architecture for easy extension
- Scalable for multi-airport support
- Ready for AI predictive maintenance integration
- Easy to add new departments
