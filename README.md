# Hostel Attendance System

A full-stack hostel attendance system with QR-code + GPS-based check-in, student and warden portals, leave management, and notifications.

## Tech Stack
- **Backend**: Node.js, Express, MySQL (mysql2), JWT auth, bcrypt
- **Frontend**: React 18, React Router v6, Axios, html5-qrcode (camera scanning)

## Features
- **Student portal**: QR/GPS attendance marking, attendance history, statistics, leave requests
- **Warden portal**: dashboard stats, student management, attendance reports + CSV export, QR generation, leave approval, notifications
- **Role-based access**: students and wardens get only their allowed routes/APIs
- **Location verification**: attendance is marked Present/Absent based on distance to the hostel

---

## Prerequisites
- **Node.js** (v16+)
- **MySQL** (running locally or remotely)

## 1. Setup the Database

Create the database and tables automatically (the backend does this on startup), or use the included SQL:

```bash
mysql -u root -p < database.sql
```

The backend also auto-creates/updates all tables (users, attendance, qr_codes, leave_requests, notifications) when it starts.

## 2. Configure Backend

```bash
cd backend
copy .env.example .env   # Windows
# then edit .env with your MySQL credentials, JWT secret, and hostel coordinates
npm install
```

### Default login (auto-created on first start)
| Role | Email | Password |
|------|-------|----------|
| Warden | `warden@hostel.com` | `warden12345` |
| Student | (register one via the student login page) | — |

## 3. Run in Development

Terminal 1 (backend):
```bash
cd backend
npm install
npm run dev        # or npm start
```

Terminal 2 (frontend):
```bash
cd frontend
npm install
npm start          # opens http://localhost:3000
```

## 4. Production Deployment (single server)

The backend can serve BOTH the API and the built frontend on one port, so you deploy a single process:

```bash
cd backend
npm run deploy
```

This builds the frontend, sets `NODE_ENV=production`, and starts the backend which serves:
- API at `http://<host>:5000/api`
- Frontend app at `http://<host>:5000`

> For production, ensure `.env` has a strong `JWT_SECRET` and uses HTTPS (e.g. behind Nginx).

## How it works

### Marking Attendance
1. A **warden** opens the Warden Portal → **QR Code** and generates a QR (valid ~60 seconds).
2. A **student** opens the Student Dashboard → **Mark Attendance** → scans the warden's QR with their camera (or enters the code manually).
3. The app captures their GPS location and the backend verifies it is within the hostel radius → marks **Present** or **Absent**.

### Roles
| Role | Login | Dashboard |
|------|-------|-----------|
| Student | `/student-login` | `/dashboard` |
| Warden | `/warden-login` | `/warden-dashboard` |