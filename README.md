# Airport Operations Automation System

A full-stack web application that replaces manual airport paper checklists and operational control logs with a secure, role-based digital platform.

## Architecture

```
├── backend/              # Express.js API Server
│   ├── src/
│   │   ├── db/           # SQLite database, schema, seed
│   │   ├── middleware/   # JWT auth & RBAC middleware
│   │   ├── routes/       # API routes (auth, departments, checklists, admin)
│   │   └── server.js     # Entry point (port 5000)
│   └── package.json
├── frontend/             # Next.js 16 (App Router)
│   ├── src/
│   │   ├── app/          # Pages (login, admin, department)
│   │   ├── components/   # Shared UI components
│   │   └── lib/          # API client, auth helpers
│   └── package.json
```

## Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | Next.js 16, React 19, Tailwind CSS 4 |
| Backend    | Node.js, Express.js                 |
| Database   | SQLite (better-sqlite3)             |
| Auth       | JWT (jsonwebtoken), bcrypt          |

## Quick Start

```bash
# 1. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 2. Seed the database
cd ../backend && npm run seed

# 3. Start backend (port 5000)
npm start

# 4. Start frontend (port 3000) - in another terminal
cd ../frontend && npm run dev
```

## Demo Credentials

| Role   | Username     | Password    | Department |
|--------|-------------|-------------|------------|
| Admin  | admin       | password123 | All        |
| Staff  | tower_staff | password123 | TOWER      |
| Staff  | avsec_staff | password123 | AVSEC      |
| Staff  | rff_staff   | password123 | RFF        |
| Staff  | ops_staff   | password123 | OPS        |

## Features

### Authentication & Authorization
- JWT-based login with bcrypt password hashing
- Role-based access control (Admin / Department Staff)
- Staff restricted to their assigned department only

### Department Dashboard (Staff)
- Equipment checklist with shift selection (Morning / Afternoon / Night)
- Mark equipment as Operational or Faulty with remarks
- Automatic maintenance report creation for faulty equipment
- Shift completion progress tracking
- Shift log history

### Admin Dashboard
- Overview cards: departments, equipment, tasks, maintenance
- Equipment status bar with operational percentage
- Per-department completion tracking
- Drill-down into any department's checklist
- Maintenance report management (Open → In Progress → Resolved)
- Shift checklist reset per department

### Departments
- **TOWER** - Air Traffic Control Tower
- **AVSEC** - Aviation Security
- **RFF** - Rescue & Fire Fighting
- **OPS** - Airport Operations

## API Endpoints

| Method | Endpoint                              | Auth     | Description                    |
|--------|---------------------------------------|----------|--------------------------------|
| POST   | /api/auth/login                       | Public   | User login                     |
| GET    | /api/auth/me                          | Token    | Get current user               |
| GET    | /api/departments                      | Token    | List departments               |
| GET    | /api/departments/:id                  | Token+Dept | Get department details       |
| GET    | /api/departments/:id/equipment        | Token+Dept | Get equipment with shift     |
| POST   | /api/checklists/submit                | Token    | Submit shift checklist         |
| GET    | /api/checklists/:deptId               | Token+Dept | Get checklist logs           |
| GET    | /api/maintenance                      | Token    | Get maintenance reports        |
| PATCH  | /api/maintenance/:id                  | Admin    | Update maintenance status      |
| GET    | /api/admin/stats                      | Admin    | Get overview statistics        |
| POST   | /api/admin/reset-shift                | Admin    | Reset shift checklist          |
| GET    | /api/admin/users                      | Admin    | List all users                 |

## Database Schema

- **departments** - Airport departments (TOWER, AVSEC, RFF, OPS)
- **users** - User accounts with role and department assignment
- **equipment** - Equipment items per department with status tracking
- **checklist_logs** - Shift-based equipment check records
- **maintenance_reports** - Auto-generated fault reports with resolution tracking
