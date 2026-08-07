# Smart Asset Reliability & Maintenance Suite

AI-powered platform for an EdTech provider — predictive maintenance, asset lifecycle management, and a full LMS. Built with **MERN stack** (MongoDB · Express · React · Node.js) + Google Gemini API.

---

## Features

- **Asset Registry & Health Dashboard** — all digital platform assets (web, mobile, content, video infra, assessment engine, support tools) with health scores, risk levels, sensor trends
- **AI Decision-Support** — rule-based health/risk scoring + Gemini-powered repair-note summarisation; every output shows confidence, explanation, model version, and source snapshot; authorised users approve/reject/override
- **Work Order Lifecycle** — open → assigned → acknowledged → diagnosed → repaired → closed, with idempotent writes and closure verification
- **Preventive Maintenance Calendar & Technician Queue**
- **LMS** — course discovery, enrolment, progress tracking, assessments, certification, mentoring, support tickets
- **Role-Based Access** — 10 roles: Learner, Instructor, Content Team, Mentor, Enterprise Client, Platform Manager, Maintenance Admin, Technician, Operations Manager, Vendor
- **Append-Only Audit Logs** — every login, data access, CRUD, export, and AI event
- **Notifications** with in-app panel

---

## Quick Start (Local)

### 1. Clone & install

```bash
git clone <your-github-repo-url>
cd asset-suite
npm run install:all
```

### 2. Configure backend environment

```bash
cd backend
cp .env.example .env
# Edit .env and fill in:
#   MONGO_URI  — your MongoDB Atlas connection string
#   JWT_SECRET — any long random string
#   GEMINI_API_KEY — from https://aistudio.google.com/
```

### 3. Configure frontend environment

```bash
cd ../frontend
cp .env.example .env
# VITE_API_BASE_URL=http://localhost:5000/api  (default, no change needed for local dev)
```

### 4. Seed demo data

```bash
cd ../backend
npm run seed
```

This creates demo users for all 10 roles. All use password: `Password123!`

| Role | Email |
|---|---|
| platform_manager | platformmanager@demo.novalearn.com |
| maintenance_admin | maintenanceadmin@demo.novalearn.com |
| operations_manager | opsmanager@demo.novalearn.com |
| technician | technician1@demo.novalearn.com |
| vendor | vendor@demo.novalearn.com |
| instructor | instructor@demo.novalearn.com |
| content_team | contentteam@demo.novalearn.com |
| mentor | mentor@demo.novalearn.com |
| enterprise_client | enterpriseclient@demo.novalearn.com |
| learner | learner1@demo.novalearn.com |

### 5. Run

Open two terminals:

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

Visit: http://localhost:5173

---

## Deployment (Free tier — Render + Vercel + MongoDB Atlas)

### MongoDB Atlas (free)
1. Create account at https://cloud.mongodb.com
2. Create a free M0 cluster
3. Get the connection string — replace `<user>`, `<password>`, `<cluster>` in your `.env`

### Backend → Render
1. Push repo to GitHub
2. New → Web Service on https://render.com
3. Root directory: `backend`
4. Build command: `npm install`
5. Start command: `npm start`
6. Add env vars: `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_ORIGIN` (set to your Vercel frontend URL)
7. Deploy → copy the service URL (e.g. `https://asset-suite-backend.onrender.com`)

### Frontend → Vercel
1. New project on https://vercel.com — import your GitHub repo
2. Root directory: `frontend`
3. Framework: Vite
4. Add env var: `VITE_API_BASE_URL=https://asset-suite-backend.onrender.com/api`
5. Deploy → copy the URL for submission

---

## API Overview (versioned under `/api`)

| Endpoint | Description |
|---|---|
| `POST /api/auth/register` | Register (validated by Zod) |
| `POST /api/auth/login` | Login — returns JWT |
| `GET /api/assets` | List assets (filter, search, paginate) |
| `POST /api/ai-runs/assets/:id/run` | Run AI health assessment |
| `POST /api/ai-runs/assets/:id/summarize` | Gemini repair-note summary |
| `POST /api/ai-runs/:id/review` | Approve/reject/override AI recommendation |
| `GET /api/work-orders` | List work orders |
| `POST /api/work-orders/:id/close` | Idempotent closure with verification |
| `GET /api/dashboard` | Role-aware aggregated view |
| `GET /api/audit-logs` | Append-only audit events (admin only) |

Full route list in `backend/routes/`.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router 6, Tailwind CSS, Recharts, Axios |
| Backend | Node.js, Express 4, JWT (jsonwebtoken), bcryptjs, Zod |
| Database | MongoDB (Mongoose 8) |
| AI | Google Gemini 1.5 Flash (backend only — API key never sent to client) |
| Dev Tools | VS Code (required), Codex, Antigravity |

---

## Security Notes

- Gemini API key stored in backend `.env` only — never in frontend code or committed to git
- JWT short-lived sessions (8h), rate-limited auth endpoints
- Server-side role enforcement on every protected route
- Zod validation on all write endpoints
- Append-only audit log — no update/delete routes exist for audit records
- Soft deletes for assets (retention compliance)
- Optimistic concurrency for parts inventory
