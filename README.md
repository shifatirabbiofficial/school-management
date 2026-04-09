# 🏫 School Management System — Bangladesh
### Full-Stack | All Phases Complete | Phases 1–10

A production-ready school management system built for the Bangladesh education system.
Supports **Bangla (বাংলা) / English bilingual UI**, role-based access, BD grading (A+/A/A-/B/C/D/F + GPA), and all 10 feature phases.

---

## 🚀 Quick Start (3 steps)

### Prerequisites
- **Node.js** v18+  
- **MySQL** 8.0+  

### 1. Database Setup
```bash
# Create database and run schema
mysql -u root -p < backend/src/config/schema.sql
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env       # Edit DB credentials & JWT secrets
npm run seed               # Seeds classes, sections, subjects, users
npm run dev                # Starts on http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev                # Starts on http://localhost:3000
```

---

## 🔐 Demo Login Credentials

| Role    | Email                  | Password  |
|---------|------------------------|-----------|
| Admin   | admin@gmail.com        | admin     |
| Teacher | teacher1@gmail.com     | teacher1  |
| Student | student1@gmail.com     | student1  |

---

## 📁 Project Structure

```
school-management/
├── backend/
│   └── src/
│       ├── config/
│       │   ├── database.js          # MySQL pool (utf8mb4)
│       │   └── schema.sql           # Full DB schema
│       ├── controllers/
│       │   ├── auth.controller.js   # Login, refresh, password
│       │   ├── class.controller.js
│       │   ├── section.controller.js
│       │   ├── subject.controller.js
│       │   ├── teacher.controller.js
│       │   ├── student.controller.js
│       │   ├── attendance.controller.js
│       │   ├── exam.controller.js   # BD GPA grading built-in
│       │   ├── fee.controller.js    # bKash/Nagad/Cash payments
│       │   ├── assignment.controller.js  # + Diary entries
│       │   ├── routine.controller.js
│       │   ├── notification.controller.js
│       │   ├── report.controller.js  # Admit card, ID card, marksheet
│       │   ├── settings.controller.js  # School info management
│       │   └── dashboard.controller.js
│       ├── middleware/
│       │   ├── auth.js              # JWT verify + role guard
│       │   ├── error.js             # Global error handler
│       │   └── validate.js          # express-validator
│       ├── routes/index.js          # All API routes
│       ├── server.js
│       └── utils/
│           ├── jwt.js               # Token pair generation
│           ├── response.js          # Standardized responses
│           └── seed.js              # Demo data
│
└── frontend/
    └── src/
        ├── app/
        │   ├── login/               # Split-panel login + demo buttons
        │   └── dashboard/
        │       ├── layout.tsx       # Sidebar + notification badge
        │       ├── admin/
        │       │   ├── page.tsx     # Stats + charts + quick actions
        │       │   ├── classes/
        │       │   ├── sections/
        │       │   ├── subjects/
        │       │   ├── teachers/    # + [id] profile page
        │       │   ├── students/    # + [id] profile page
        │       │   ├── attendance/  # Daily + monthly report
        │       │   ├── exams/       # Mark entry + BD GPA results
        │       │   ├── fees/        # Invoice + payment tracking
        │       │   ├── assignments/ # + Diary tab
        │       │   ├── routine/     # Visual timetable grid
        │       │   ├── marksheet/   # + [examId]/[studentId] print
        │       │   ├── admit-card/  # Exam admit card generator
        │       │   ├── id-card/     # Student + teacher ID card
        │       │   ├── notifications/
        │       │   └── settings/    # School info + password
        │       ├── teacher/         # Live attendance panel
        │       └── student/         # Marksheet + assignments + fees
        ├── components/ui/
        │   ├── Modal.tsx
        │   ├── ConfirmDialog.tsx
        │   └── Pagination.tsx
        ├── lib/
        │   ├── api.ts               # Axios + auto token refresh
        │   └── lang.tsx             # EN/BN context
        └── store/
            └── auth.store.ts        # Zustand auth
```

---

## 🌐 Complete API Reference

### Auth
| Method | Endpoint                    | Auth      | Description              |
|--------|-----------------------------|-----------|--------------------------|
| POST   | /api/auth/login             | Public    | Login, returns tokens    |
| POST   | /api/auth/refresh           | Public    | Refresh access token     |
| POST   | /api/auth/logout            | Public    | Invalidate refresh token |
| GET    | /api/auth/me                | Any       | Get current user         |
| PUT    | /api/auth/change-password   | Any       | Change password          |

### Academic (Classes / Sections / Subjects)
| Method | Endpoint                              | Auth  |
|--------|---------------------------------------|-------|
| GET    | /api/classes                          | Any   |
| GET    | /api/classes/list                     | Any   |
| POST   | /api/classes                          | Admin |
| PUT    | /api/classes/:id                      | Admin |
| DELETE | /api/classes/:id                      | Admin |
| GET    | /api/sections?class_id=               | Any   |
| GET    | /api/sections/by-class/:classId       | Any   |
| POST   | /api/sections                         | Admin |
| GET    | /api/subjects?class_id=               | Any   |
| GET    | /api/subjects/by-class/:classId       | Any   |
| POST   | /api/subjects                         | Admin |
| POST   | /api/subjects/:id/assign-teacher      | Admin |
| DELETE | /api/subjects/:id/remove-teacher/:tid | Admin |

### People (Teachers / Students)
| Method | Endpoint              | Auth         |
|--------|-----------------------|--------------|
| GET    | /api/teachers         | Any          |
| GET    | /api/teachers/list    | Any          |
| GET    | /api/teachers/:id     | Any          |
| POST   | /api/teachers         | Admin        |
| PUT    | /api/teachers/:id     | Admin        |
| DELETE | /api/teachers/:id     | Admin        |
| GET    | /api/students         | Any          |
| GET    | /api/students/:id     | Any          |
| POST   | /api/students         | Admin        |
| PUT    | /api/students/:id     | Staff        |
| DELETE | /api/students/:id     | Admin        |

### Attendance
| Method | Endpoint                    | Auth  | Description            |
|--------|-----------------------------|-------|------------------------|
| GET    | /api/attendance             | Any   | Flat array by date     |
| POST   | /api/attendance/bulk        | Staff | Bulk save attendance   |
| GET    | /api/attendance/monthly     | Any   | Monthly report         |
| GET    | /api/attendance/stats       | Any   | Stats by date          |

### Exams & Results
| Method | Endpoint                            | Auth  |
|--------|-------------------------------------|-------|
| GET    | /api/exams                          | Any   |
| POST   | /api/exams                          | Admin |
| POST   | /api/exams/:id/marks                | Staff |
| GET    | /api/exams/:id/marks                | Any   |
| POST   | /api/exams/:id/calculate-results    | Admin |
| GET    | /api/exams/:id/results              | Any   |
| GET    | /api/exams/:id/marksheet/:studentId | Any   |

### Fees
| Method | Endpoint                       | Auth  |
|--------|--------------------------------|-------|
| GET    | /api/fees/summary              | Any   |
| GET    | /api/fees/categories           | Any   |
| POST   | /api/fees/categories           | Admin |
| GET    | /api/fees/structures           | Any   |
| POST   | /api/fees/structures           | Admin |
| GET    | /api/fees/invoices             | Any   |
| POST   | /api/fees/invoices             | Staff |
| POST   | /api/fees/invoices/:id/pay     | Staff |

### Assignments & Diary
| Method | Endpoint                         | Auth    |
|--------|----------------------------------|---------|
| GET    | /api/assignments                 | Any     |
| POST   | /api/assignments                 | Staff   |
| POST   | /api/assignments/:id/submit      | Student |
| GET    | /api/assignments/:id/submissions | Staff   |
| PUT    | /api/assignments/:id/grade/:sid  | Staff   |
| GET    | /api/diary                       | Any     |
| POST   | /api/diary                       | Staff   |
| PUT    | /api/diary/:id                   | Staff   |
| DELETE | /api/diary/:id                   | Staff   |

### Routine
| Method | Endpoint          | Auth  |
|--------|-------------------|-------|
| GET    | /api/routine      | Any   |
| POST   | /api/routine      | Admin |
| PUT    | /api/routine/:id  | Admin |
| DELETE | /api/routine/:id  | Admin |

### Reports (Printable Documents)
| Method | Endpoint                                  | Auth  |
|--------|-------------------------------------------|-------|
| GET    | /api/reports/marksheet/:examId/:studentId | Any   |
| GET    | /api/reports/admit-card/:studentId/:examId| Any   |
| GET    | /api/reports/id-card/:studentId           | Any   |
| GET    | /api/reports/id-card/teacher/:teacherId   | Any   |
| GET    | /api/reports/class-result/:examId         | Any   |

### Notifications
| Method | Endpoint                      | Auth  |
|--------|-------------------------------|-------|
| GET    | /api/notifications            | Any   |
| POST   | /api/notifications            | Admin |
| PUT    | /api/notifications/read-all   | Any   |
| PUT    | /api/notifications/:id/read   | Any   |
| DELETE | /api/notifications/:id        | Admin |

### Settings
| Method | Endpoint             | Auth  |
|--------|----------------------|-------|
| GET    | /api/settings/public | Public|
| GET    | /api/settings        | Any   |
| PUT    | /api/settings        | Admin |

### Dashboard
| Method | Endpoint               | Auth  |
|--------|------------------------|-------|
| GET    | /api/dashboard/stats   | Staff |

---

## 🎓 Bangladesh Grading System

| Marks (%)  | Grade | GPA  |
|------------|-------|------|
| 80–100     | A+    | 5.00 |
| 70–79      | A     | 4.00 |
| 60–69      | A-    | 3.50 |
| 50–59      | B     | 3.00 |
| 40–49      | C     | 2.00 |
| 33–39      | D     | 1.00 |
| Below 33   | F     | 0.00 |

Auto-calculated when running **Calculate Results** on any exam.

---

## 🔒 Security
- bcrypt password hashing (rounds: 10)
- JWT access tokens (15min) + refresh tokens (7d) with rotation
- Stored refresh token validation (prevents replay)
- Helmet security headers
- CORS whitelist
- Login rate limiter (10 req / 15 min)
- express-validator on all mutations
- Role-based API protection (admin / staff / student)

---

## 🛠️ Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | Next.js 14 (App Router), TypeScript |
| Styling   | Tailwind CSS v3                   |
| State     | Zustand                           |
| Forms     | React Hook Form                   |
| Charts    | Recharts                          |
| Backend   | Node.js + Express                 |
| Database  | MySQL 8 (utf8mb4 — Bangla Unicode)|
| Auth      | JWT + Refresh Token rotation      |
| HTTP      | Axios (auto-refresh interceptor)  |
| Toasts    | react-hot-toast                   |

---

## ✅ Feature Checklist

### Phase 1 — Foundation
- [x] Express + MySQL + JWT auth
- [x] Role-based middleware (admin/teacher/student/parent/staff)
- [x] Refresh token rotation
- [x] Sidebar dashboard layout
- [x] Bangla/English toggle (persisted)

### Phase 2 — Academic Core
- [x] Class CRUD with section/subject/student counts
- [x] Section CRUD with occupancy bars
- [x] Subject CRUD with teacher assignment (many-to-many)

### Phase 3 — User Management
- [x] Student CRUD with guardian info + profile page
- [x] Teacher CRUD with subject assignments + profile page

### Phase 4 — Attendance
- [x] Daily click-to-toggle P/A/L/E grid
- [x] Bulk save attendance
- [x] Monthly percentage report

### Phase 5 — Exam & Results
- [x] Exam creation with subject schedule
- [x] Mark entry per subject
- [x] Bangladesh GPA auto-calculation
- [x] Class ranking
- [x] Printable marksheet

### Phase 6 — Fees
- [x] Fee categories + structures
- [x] Invoice generation
- [x] Payment recording (cash/bKash/Nagad/bank/etc.)
- [x] Fee summary dashboard

### Phase 7 — Assignments & Diary
- [x] Assignment creation with due dates
- [x] Student submission system
- [x] Grading submissions
- [x] Class diary entries with homework

### Phase 8 — Routine
- [x] Visual weekly timetable grid
- [x] Color-coded subjects
- [x] Add/delete slots

### Phase 9 — Reports & Polish
- [x] Printable marksheet (browser print / PDF)
- [x] Exam admit card generator
- [x] Student + Teacher ID card generator
- [x] Notification system with broadcast
- [x] School settings management
- [x] Dashboard analytics with charts
- [x] Mobile-responsive sidebar

### Phase 10 — Security & Settings
- [x] Rate limiting, CORS, Helmet
- [x] Input validation on all routes
- [x] School info configurable from UI

---

*Built for Bangladesh 🇧🇩 — Supports Bangla Unicode (utf8mb4)*
