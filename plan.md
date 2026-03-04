---
# Plan: Module 1 MVP Foundation

**Spec:** [spec.md](./spec.md)
**Total estimate:** XL (~6-8 days)
**Start date:** 2026-03-04

---

## Phase 0 — Setup

| # | Task | Files | Est | Notes |
|---|---|---|---|---|
| 0.1 | Scaffold backend NestJS workspace and baseline config | `backend/package.json`, `backend/tsconfig.json`, `backend/src/main.ts`, `backend/src/app.module.ts`, `backend/.env.example` | S | Include global validation, cookie parsing, and base env wiring. |
| 0.2 | Scaffold frontend React workspace and route shell | `frontend/package.json`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/router.tsx` | S | Create route placeholders for `/courses`, `/courses/:courseId`, `/auth`, `/learn/:courseId/:moduleId`, `/admin`. |

---

## Phase 1 — Core

| # | Task | Files | Est | Notes |
|---|---|---|---|---|
| 1.1 | Define persistence schema for users, courses, modules, tasks, and course access | `backend/prisma/schema.prisma`, `backend/prisma/migrations/*` | M | Model enums, unique constraints, relations, and timestamps from the spec. |
| 1.2 | Implement auth domain: register, login, logout, `/me`, password hashing, JWT cookie, auth guard | `backend/src/auth/auth.module.ts`, `backend/src/auth/auth.controller.ts`, `backend/src/auth/auth.service.ts`, `backend/src/auth/dto/*`, `backend/src/auth/jwt.strategy.ts`, `backend/src/common/guards/auth.guard.ts` | M | Depends on user model from 1.1. |
| 1.3 | Implement roles metadata and admin guard | `backend/src/common/decorators/roles.decorator.ts`, `backend/src/common/guards/roles.guard.ts` | S | ⚠️ BLOCKED BY: 1.2 |
| 1.4 | Implement public course endpoints for published catalog and detail | `backend/src/courses/courses.module.ts`, `backend/src/courses/courses.controller.ts`, `backend/src/courses/courses.service.ts` | M | ⚠️ BLOCKED BY: 1.1 |
| 1.5 | Implement demo start endpoint with `DEMO` access upsert and published-course validation | `backend/src/demo/demo.controller.ts`, `backend/src/demo/demo.service.ts`, `backend/src/course-access/course-access.service.ts` | M | ⚠️ BLOCKED BY: 1.1, 1.2, 1.4 |
| 1.6 | Implement module read endpoint and reusable access-check service | `backend/src/modules/modules.controller.ts`, `backend/src/modules/modules.service.ts`, `backend/src/access/access.service.ts` | M | ⚠️ BLOCKED BY: 1.1, 1.2 |
| 1.7 | Implement task read endpoint using the same module access rules | `backend/src/tasks/tasks.controller.ts`, `backend/src/tasks/tasks.service.ts`, `backend/src/access/access.service.ts` | M | ⚠️ BLOCKED BY: 1.6 |
| 1.8 | Implement admin users list, courses/modules/tasks CRUD, and access grant/revoke endpoints | `backend/src/admin/admin.controller.ts`, `backend/src/admin/admin.service.ts`, `backend/src/admin/dto/*` | L | ⚠️ BLOCKED BY: 1.1, 1.2, 1.3 |

---

## Phase 2 — Integration

| # | Task | Files | Est | Notes |
|---|---|---|---|---|
| 2.1 | Wire backend module registration, CORS, cookie support, and shared error handling | `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/src/common/filters/*` | S | Ensure protected routes and status codes match the spec. |
| 2.2 | Build public catalog, auth page, and learn page API integration | `frontend/src/api/client.ts`, `frontend/src/pages/CoursesPage.tsx`, `frontend/src/pages/CourseDetailPage.tsx`, `frontend/src/pages/AuthPage.tsx`, `frontend/src/pages/LearnPage.tsx` | L | ⚠️ BLOCKED BY: 1.2, 1.4, 1.5, 1.6, 1.7 |
| 2.3 | Build admin page for CRUD and access management workflows | `frontend/src/pages/AdminPage.tsx`, `frontend/src/components/admin/*`, `frontend/src/api/admin.ts` | L | ⚠️ BLOCKED BY: 1.8 |

---

## Phase 3 — Polish

| # | Task | Files | Est | Notes |
|---|---|---|---|---|
| 3.1 | Add seed data and bootstrap path for an initial admin account | `backend/prisma/seed.ts`, `backend/package.json`, `backend/.env.example` | S | Resolve the first-admin operational gap. |
| 3.2 | Add focused automated tests for auth, access rules, demo flow, and admin endpoints | `backend/test/auth.e2e-spec.ts`, `backend/test/courses.e2e-spec.ts`, `backend/test/learning.e2e-spec.ts`, `backend/test/admin.e2e-spec.ts` | M | Cover all acceptance criteria. |
| 3.3 | Improve user-facing error states and document local run steps | `frontend/src/pages/LearnPage.tsx`, `frontend/src/pages/AuthPage.tsx`, `README.md` | S | Include "No access" CTA behavior from the brief. |

---

## Phase 4 — Verify

| # | Task | Files | Est | Notes |
|---|---|---|---|---|
| 4.1 | Run all checks | `checks.md` | XS | All must exit 0 |
| 4.2 | Code review | — | S | Confirm acceptance criteria, unresolved questions, and migration safety. |

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Auth cookie configuration differs between local frontend and backend origins | Med | High | Define CORS/cookie settings early in 2.1 and validate in integration tests. |
| Access logic is duplicated across module and task routes | Med | High | Centralize authorization in `backend/src/access/access.service.ts`. |
| `demoModuleId` can drift from actual module records | Med | Med | Add validation in admin update flows and publish checks. |
| Empty greenfield repo increases setup ambiguity | High | Med | Lock directory structure in Phase 0 before feature code. |

---

## Estimate legend

| Label | Time |
|---|---|
| XS | < 30 min |
| S | ~1 hour |
| M | 2–4 hours |
| L | ~1 day |
| XL | 2+ days |
