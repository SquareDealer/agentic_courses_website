# Course Product

An online course platform with AI-powered planning, review, and knowledge exploration.

## Features

- **Course catalogue** — browse and access published courses with demo previews
- **Structured learning** — courses broken into modules and tasks (spec-markdown format)
- **Submissions pipeline** — submit work, get an LLM-generated plan and code-review feedback
- **Deep Dive** — interactive LLM-driven knowledge-node explorer
- **Media** — images, videos, and files stored on Supabase Storage with signed URLs
- **Admin panel** — manage courses, modules, tasks, users, and media uploads
- **Auth** — cookie-based JWT (register / login / logout)

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | NestJS 11, TypeScript, Prisma 6, PostgreSQL |
| Frontend | React 19, Vite 6, Tailwind CSS 4, React Router 7, Zustand |
| Auth | HTTP-only cookie JWT (bcrypt passwords) |
| Storage | Supabase Storage (signed URLs) |
| AI / LLM | OpenAI-compatible API (Planner, Reviewer, Deep Dive) |

## Project Structure

```
course-product/
├── backend/          # NestJS API (port 3000)
│   ├── prisma/       # Prisma schema and migrations
│   └── src/
│       ├── auth/
│       ├── courses/
│       ├── modules/
│       ├── tasks/
│       ├── submissions/
│       ├── deep-dive/
│       ├── media/
│       ├── admin/
│       ├── planner/
│       ├── reviewer/
│       ├── access/
│       ├── course-access/
│       ├── demo/
│       └── llm/
└── frontend/         # Vite + React client (port 5173)
    └── src/
        ├── pages/
        ├── components/
        ├── lib/
        └── stores/
```

## Getting Started

### Prerequisites

- Node.js ≥ 20.11
- PostgreSQL (local instance or connection string)
- Supabase project (for media storage)
- OpenAI-compatible API key

### 1. Install dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure environment

Copy the example and fill in real values:

```bash
cp backend/.env.example backend/.env
```

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend listen port | `3000` |
| `FRONTEND_ORIGIN` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `JWT_SECRET` | Secret used to sign JWT tokens | — |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `SUPABASE_URL` | Supabase project URL | — |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key | — |
| `MEDIA_SIGNED_URL_TTL_SEC` | Signed URL expiry in seconds | `600` |
| `LLM_BASE_URL` | OpenAI-compatible base URL | `https://api.openai.com/v1` |
| `LLM_API_KEY` | LLM API key | — |
| `LLM_MODEL_PLANNER` | Model used by Planner | `gpt-4o-mini` |
| `LLM_MODEL_REVIEWER` | Model used by Reviewer | `gpt-4o-mini` |
| `LLM_MODEL_DEEP_DIVE` | Model used by Deep Dive | `gpt-4o-mini` |
| `LLM_TEMPERATURE` | LLM sampling temperature | `0.2` |
| `LLM_TIMEOUT_MS` | LLM request timeout | `60000` |

### 3. Run database migrations

```bash
npm --prefix backend run prisma:migrate:dev
```

Optionally seed the database:

```bash
npm --prefix backend run prisma:seed
```

### 4. Start development servers

```bash
# Backend (watch mode)
npm --prefix backend run start:dev

# Frontend (separate terminal)
npm --prefix frontend run dev
```

The API is available at `http://localhost:3000` and the UI at `http://localhost:5173`.

## Scripts

### Backend

| Command | Description |
|---|---|
| `npm --prefix backend run start:dev` | Start API in watch mode |
| `npm --prefix backend run build` | Compile NestJS app |
| `npm --prefix backend run lint` | Lint backend TypeScript |
| `npm --prefix backend run prisma:generate` | Regenerate Prisma client |
| `npm --prefix backend run prisma:migrate:dev` | Apply pending migrations |
| `npm --prefix backend run prisma:seed` | Seed the database |
| `npm --prefix backend run test` | Run unit tests |
| `npm --prefix backend run test:e2e` | Run end-to-end tests |

### Frontend

| Command | Description |
|---|---|
| `npm --prefix frontend run dev` | Start Vite dev server |
| `npm --prefix frontend run build` | Type-check and build |
| `npm --prefix frontend run lint` | Lint frontend TypeScript/TSX |
| `npm --prefix frontend run preview` | Preview production build |

## Architecture Notes

- Backend modules follow NestJS domain grouping under `backend/src/<feature>/`.
- Global `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true` is applied to all endpoints.
- Auth uses HTTP-only cookies; CORS `credentials: true` is required for frontend requests.
- Supabase Storage delivers media via short-lived signed URLs (default 10 min TTL).
- The LLM pipeline runs asynchronously: a submission triggers Planner → Reviewer in sequence, storing results in `PlannerOutput` and `ReviewerOutput` tables.
