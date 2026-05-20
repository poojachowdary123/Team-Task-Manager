# Team Task Manager

Full-stack web app for creating projects, assigning tasks, and tracking progress with **Admin** / **Member** role-based access.

## Features

- **Authentication** — Sign up, log in, JWT sessions
- **Projects** — Create projects, invite members by email, assign roles
- **Tasks** — Create, assign, update status (`TODO` → `IN_PROGRESS` → `DONE`), due dates
- **Dashboard** — Task counts by status, overdue list, recent activity
- **RBAC** — Admins manage members and delete tasks; members create/edit their tasks

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19, Vite, React Router        |
| Backend  | Node.js, Express 5, Prisma          |
| Database | PostgreSQL                          |
| Auth     | JWT + bcrypt                        |
| Deploy   | [Railway](https://railway.app)      |

## Local Development

### Prerequisites

- Node.js 20+
- PostgreSQL (local or Docker)

### Setup

1. **Clone and install**

   ```bash
   npm run install:all
   ```

2. **Configure backend**

   ```bash
   cp backend/.env.example backend/.env
   ```

   Edit `backend/.env`:

   ```
   DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/taskmanager"
   JWT_SECRET="your-long-random-secret"
   PORT=3001
   ```

3. **Run migrations**

   ```bash
   cd backend
   npx prisma migrate deploy
   ```

4. **Start dev servers** (API + Vite with proxy)

   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:5173  
   - API: http://localhost:3001/api  

### Demo flow

1. Sign up two users (e.g. `admin@test.com`, `member@test.com`).
2. Log in as admin → **Projects** → **New project**.
3. Open project → **Team** → **Add member** with the second user’s email.
4. **Tasks** tab → create tasks, assign, change status.
5. **Dashboard** shows stats and overdue tasks.

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/dashboard` | Stats & overdue |
| GET/POST | `/api/projects` | List / create projects |
| GET/PATCH/DELETE | `/api/projects/:id` | Project CRUD |
| POST | `/api/projects/:id/members` | Add member (Admin) |
| GET/POST | `/api/projects/:id/tasks` | List / create tasks |
| PATCH/DELETE | `/api/projects/:id/tasks/:taskId` | Update / delete task |

All routes except auth require `Authorization: Bearer <token>`.

## Deploy to Railway (Required)

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Team Task Manager full-stack app"
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. Create Railway project

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Select this repository.

### 3. Add PostgreSQL

1. In the project → **+ New** → **Database** → **PostgreSQL**.
2. Open the Postgres service → **Variables** → copy `DATABASE_URL` (or use **Connect** → reference in web service).

### 4. Configure web service variables

On your **web service** (the app), set:

| Variable | Value |
|----------|--------|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference from Postgres plugin) |
| `JWT_SECRET` | Long random string (e.g. `openssl rand -hex 32`) |
| `NODE_ENV` | `production` |

### 5. Build & deploy settings

Railway uses `railway.toml` in the repo root:

- **Build**: installs deps, generates Prisma client, builds React frontend into `frontend/dist`
- **Start**: runs migrations, serves API + static UI on `PORT`

After deploy, open the generated **Public URL** (e.g. `https://your-app.up.railway.app`).

### 6. Verify

- `GET https://<your-app>/api/health` → `{ "status": "ok" }`
- Open app URL → sign up → create project → add tasks

## Project Structure

```
task-manager/
├── backend/
│   ├── prisma/          # Schema & migrations
│   └── src/
│       ├── routes/      # REST API
│       └── middleware/  # Auth & RBAC
├── frontend/            # React SPA
├── railway.toml         # Railway build/deploy
└── package.json         # Root scripts
```

## License

MIT
