# Thetis

**Tagline:** *Your career journey, under control.*  
**Alternative tagline:** *Every opportunity. One organized workspace.*

Thetis is a full-stack Career & Job Application Management SaaS platform that helps students, fresh graduates, and professionals organize their entire job search in one private workspace — without losing original job URLs, resume versions, interview rounds, or follow-up deadlines.

> **Important:** Thetis is a personal career-management workspace, **not** an employment marketplace. Users capture and organize opportunities they discover on platforms such as LinkedIn, Wellfound, YC Work at a Startup, Internshala, Indeed, Naukri, or company career websites.

---

## Architecture & Tech Stack

- **Frontend (`client/`):** React, Vite, TypeScript, Tailwind CSS, Lucide React, React Router, TanStack Query, React Hook Form, Zod, Recharts, `@dnd-kit/core`
- **Backend (`server/`):** Node.js, Express.js, TypeScript, REST API, JWT access & refresh tokens (HttpOnly cookies + Bearer fallback), bcrypt, Helmet, express-rate-limit, node-cron, Multer
- **Database:** MongoDB Atlas / local MongoDB with Mongoose ODM
- **Optional Integrations:** Cloudinary (authenticated private document storage), SMTP email via Nodemailer, configurable AI Job Match service, Google OAuth (Calendar & Gmail planned modules)

```text
thetis/
├── client/          # React + Vite + TypeScript frontend
│   └── src/
│       ├── components/{ui,layout,auth,applications}
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── tests/
│       ├── types/
│       ├── utils/
│       └── validations/
├── server/          # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   └── tests/
├── .gitignore
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- Node.js 20+ and npm 10+
- MongoDB (local `mongod` or a MongoDB Atlas connection string)

### 1. Configure Backend Environment
```bash
cd server
cp .env.example .env
```
Update `server/.env` with your MongoDB URI and strong random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values.

### 2. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Optional: Seed Development Demo Data
```bash
cd server
npm run seed
```
This creates a demo user (`alex.rivera@example.com` / `ThetisDemo123!`) with sample companies, applications, an interview, and follow-up reminders.

### 4. Run Development Servers
In two terminals:
```bash
# Terminal 1: Backend API (http://localhost:5001)
cd server && npm run dev

# Terminal 2: Frontend App (http://localhost:5173)
cd client && npm run dev
```

---

## Build & Testing Commands

### Backend
```bash
cd server
npm run build   # Compile TypeScript to dist/
npm test        # Run Vitest + Supertest API integration tests
npm start       # Run compiled production server
```

### Frontend
```bash
cd client
npm run build   # Typecheck and build Vite production bundle to dist/
npm test        # Run Vitest + Testing Library frontend tests
```

---

## API Documentation

All protected endpoints require an authenticated session cookie or `Authorization: Bearer <accessToken>` header and enforce strict per-user ownership isolation.

### Authentication
- `POST /api/auth/register` — Create user account
- `POST /api/auth/login` — Authenticate and issue access/refresh tokens
- `POST /api/auth/logout` — Revoke refresh token and clear cookies
- `POST /api/auth/refresh` — Rotate access and refresh tokens
- `POST /api/auth/forgot-password` — Generate password reset token (sends email if SMTP configured)
- `POST /api/auth/reset-password` — Reset password with valid token
- `GET /api/auth/me` — Fetch authenticated user profile

### Users & Preferences
- `PATCH /api/users/profile` — Update name, email, timezone, preferences, notification settings
- `POST /api/users/change-password` — Change password
- `GET /api/users/export` — Download full account JSON export
- `DELETE /api/users/account` — Permanently delete account and all owned data

### Applications
- `GET /api/applications` — List with search, status/source/jobType/priority/date filters, sorting, pagination
- `POST /api/applications` — Create application (with duplicate guard unless `allowDuplicate: true`)
- `POST /api/applications/check-duplicate` — Check for matching company/role/listing URL
- `GET /api/applications/:id` — Get full application details with linked interviews & reminders
- `PATCH /api/applications/:id` — Update fields or Kanban status
- `POST /api/applications/:id/duplicate` — Duplicate application to Wishlist
- `DELETE /api/applications/:id` — Delete application
- `GET /api/applications/export/csv` — Export applications as CSV

### Companies, Reminders, Interviews, Documents, Dashboard & Analytics
- `GET / POST /api/companies`, `GET / PATCH / DELETE /api/companies/:id`
- `GET / POST /api/reminders`, `PATCH / DELETE /api/reminders/:id`
- `GET / POST /api/interviews`, `PATCH / DELETE /api/interviews/:id`
- `GET / POST /api/documents`, `GET /api/documents/:id/download`, `PATCH / DELETE /api/documents/:id`
- `GET /api/dashboard/stats`, `GET /api/dashboard/activity`, `GET /api/dashboard/upcoming`
- `GET /api/analytics/overview`, `GET /api/analytics/trends`, `GET /api/analytics/sources`
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`
- `GET /api/search?q=...`
- `GET /api/integrations/status`, `POST /api/integrations/ai-match`

---

## Deployment Guide

### Database (MongoDB Atlas)
1. Create a free or dedicated cluster on MongoDB Atlas.
2. Create a database user and configure network access.
3. Copy the SRV connection string into `MONGODB_URI`.

### File Storage (Cloudinary)
1. Create a Cloudinary account.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the backend environment. Documents are uploaded with `type: 'authenticated'` and downloaded via short-lived signed URLs after ownership verification.

### Backend (Render / Node Host)
1. Set Root Directory to `server`.
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Set all environment variables from `server/.env.example` (`NODE_ENV=production`, `CLIENT_URL=https://your-vercel-domain.vercel.app`).

### Frontend (Vercel)
1. Set Root Directory to `client`.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Set `VITE_API_URL=https://your-backend-host.onrender.com/api`.
5. `client/vercel.json` is preconfigured for client-side React Router SPA rewrites.
