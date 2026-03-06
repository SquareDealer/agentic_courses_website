# Repository Guidelines

## Project Structure & Module Organization

This repository is split into two apps:

- `backend/`: NestJS API. Main code lives in `backend/src/`, Prisma schema in `backend/prisma/schema.prisma`, and backend tests in `backend/test/`.
- `frontend/`: Vite + React client. App entrypoints are in `frontend/src/`.
- Planning artifacts at the repo root: `spec.md`, `plan.md`, and `checks.md`.

Keep new backend features grouped by domain under `backend/src/<feature>/`. Current backend domains include `auth/`, `courses/`, `demo/`, `modules/`, `tasks/`, `course-access/`, `access/`, `admin/`, `llm/`, `planner/`, `reviewer/`, and `submissions/`. Shared guards and decorators live under `backend/src/common/`.

Frontend currently uses a light structure: route definitions in `frontend/src/router.tsx`, API helpers in `frontend/src/lib/`, page-level screens in `frontend/src/pages/`, and shared response types in `frontend/src/types.ts`. Keep following that layout unless the UI grows enough to justify a broader component tree.

## Design guidlines & frontend spec

Design guidlines located at 'design-guidelines.md', frontend spec at 'frontend-spec.md' use theese

## Build, Test, and Development Commands

Run commands from the repo root using `--prefix`:

- `npm --prefix backend install`: install backend dependencies.
- `npm --prefix backend run build`: build the NestJS API.
- `npm --prefix backend run start:dev`: start the NestJS API in watch mode.
- `npm --prefix backend run lint`: lint backend TypeScript files.
- `npm --prefix backend run prisma:generate`: generate the Prisma client.
- `npm --prefix backend run prisma:migrate:dev`: apply local database migrations.
- `npm --prefix backend run test`: run backend unit tests.
- `npm --prefix backend run test:e2e`: run backend e2e tests.
- `npm --prefix frontend install`: install frontend dependencies.
- `npm --prefix frontend run dev`: start the Vite dev server.
- `npm --prefix frontend run build`: type-check and build the frontend.
- `npm --prefix frontend run lint`: lint frontend TypeScript and TSX files.

Backend currently targets Node.js `>=20.11`.

When Prisma schema changes are committed, include the generated SQL under `backend/prisma/migrations/` and remember that `prisma:migrate:dev` still needs a reachable local Postgres instance before the database is actually updated.

## Coding Style & Naming Conventions

Use TypeScript across both apps. Prefer 2-space indentation, trailing commas where valid, and single-responsibility modules. Follow NestJS naming on the backend (`*.module.ts`, `*.controller.ts`, `*.service.ts`) and PascalCase for React components.

Use `camelCase` for variables and functions, `PascalCase` for classes and components, and lowercase dashed branch names like `feat/first-module`. Lint with:

- `npm --prefix backend run lint`
- `npm --prefix frontend run lint`

## Testing Guidelines

Backend testing uses Jest. Place unit tests next to the backend test setup or feature modules, and keep end-to-end coverage in `backend/test/`. Name test files `*.spec.ts` or `*.e2e-spec.ts` to match the existing Jest scripts. Unit tests run through `backend/jest.config.cjs`, while e2e tests use `backend/test/jest-e2e.json`.

Shared backend e2e helpers live in `backend/test/helpers/`, and local test-only type shims live in `backend/test/types/`. Prefer extending those helpers instead of duplicating Nest app bootstrap or auth cookie setup in each e2e file.

There is no frontend test setup yet. If you add one, keep it lightweight and align it with the current Vite + React structure. Frontend verification currently relies on `npm --prefix frontend run lint` and `npm --prefix frontend run build`.

## Commit & Pull Request Guidelines

This branch has no commits yet, so there is no established history to copy. Use short, imperative commit subjects such as `Add demo access guard` or `Scaffold admin course endpoints`.

For pull requests, include:

- a clear summary of behavior changes
- linked issue or task reference when available
- notes on schema changes, new env vars, or migration steps
- screenshots only for meaningful UI changes

## Security & Configuration Tips

Do not commit secrets. Use `backend/.env.example` as the template for required backend environment variables. Auth is cookie-based JWT, so keep cookie settings and CORS changes deliberate and review them carefully.
