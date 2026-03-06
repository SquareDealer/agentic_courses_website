---
# Spec: Module 1 MVP Foundation

**Status:** Draft
**Author:** AI-generated
**Date:** 2026-03-04
**Version:** 1.0

---

## Problem

The repository currently has no implementation for the platform's core learning and administration flows. The product needs a minimal but complete foundation that lets guests browse published courses, lets authenticated users register and start a restricted demo, and lets admins manage catalog content and course access. Without this slice, there is no secure way to validate the course model, enforce access rules, or operate the platform manually during early testing.

## Goal

Deliver an MVP foundation where users can authenticate, browse published courses, access demo or full course content according to role-based rules, and admins can manage course data and access assignments.

## Scope — In

- Public published course catalog and course detail views.
- Email and password registration, login, logout, and current-user lookup.
- Role model with `USER` and `ADMIN`.
- Demo enrollment that grants or preserves per-course demo access and returns the demo module.
- Authenticated reads for modules and tasks with course access enforcement.
- Admin CRUD for courses, modules, and tasks.
- Admin grant and revoke actions for course access.
- Admin user list for operational management.
- Defined HTTP status handling for unauthenticated, forbidden, missing, and conflict cases.

## Scope — Out (Non-Goals)

- Payments, checkout, subscriptions, or billing logic.
- Progress tracking, completion history, certificates, or analytics.
- Rich text or WYSIWYG editing beyond plain markdown fields.
- Email verification, password reset, social login, or MFA.
- Advanced RBAC beyond `USER` and `ADMIN`.
- Search, filtering, recommendations, or personalization.

## Users & Stakeholders

| Role | Need |
|---|---|
| Guest | Browse published courses and understand available demos before signing in. |
| User | Register, sign in, start a demo, and access only the modules/tasks allowed to them. |
| Admin | Create and maintain course content, publish courses, and manage user access. |
| Product owner | Validate the MVP learning flow without adding payments yet. |

## Functional Requirements

1. The system shall expose public endpoints and pages that list only published courses and show a course detail page.
2. The system shall allow users to register, log in, log out, and retrieve their authenticated identity.
3. The system shall let an authenticated user start a demo for a published course, creating or reusing course access with type `DEMO`, and return that course's demo module identifier.
4. The system shall allow authenticated users to read modules and tasks only when they have course access and the requested content satisfies the `DEMO` or `FULL` access rules.
5. The system shall allow admins to create, edit, and list courses, modules, and tasks, and to grant or revoke per-user course access.
6. The system shall return `401`, `403`, `404`, and `409` responses consistently for the defined failure cases.

## Non-Functional Requirements

- **Performance:** Catalog and detail reads should remain simple request/response operations suitable for MVP usage without background jobs.
- **Security:** Passwords must be stored only as secure hashes; authenticated state must be enforced on protected routes; admin-only routes must reject non-admin users.
- **Reliability:** Access checks must always derive from the persisted course, module, task, and course-access relationships.
- **Maintainability:** API behavior and UI flows should be organized so later modules (payments, progress) can extend the same role and access model.

## Acceptance Criteria

| # | Criterion | Linked Req |
|---|---|---|
| AC-1 | A guest can load the published courses list and a published course detail page, but cannot open protected module or task content. | FR-1, FR-6 |
| AC-2 | A new user can register, log in, and receive their identity from the current-user endpoint. | FR-2 |
| AC-3 | An authenticated user can start a demo for a published course and receives that course's `demoModuleId`. | FR-3 |
| AC-4 | A user with `DEMO` access can open only the configured demo module and its allowed task content; another module in the same course returns `403`. | FR-4, FR-6 |
| AC-5 | An admin can create course, module, and task records, set `demoModuleId`, and publish the course. | FR-5 |
| AC-6 | After an admin grants `FULL` access for a course, that user can open any module in that course. | FR-4, FR-5 |

## Open Questions

- [ ] How will the first `ADMIN` user be bootstrapped in a fresh environment?
- [ ] Should starting a demo on a course with existing `FULL` access leave the existing `FULL` access unchanged?
- [ ] Is `demoModuleId` validation required immediately when publishing, or only when starting demo access?

## References

- Product brief: `AGENTS.md`
- Working branch: `feat/first-module`
