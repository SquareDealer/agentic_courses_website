---
# Checks: Module 1 MVP Foundation

Run from the **project root** unless otherwise noted.

---

## Phase 0 — Environment

```bash
test -f backend/package.json
test -f frontend/package.json
test -f backend/src/main.ts
test -f frontend/src/main.tsx
```

---

## Phase 1 — Unit / Static

```bash
npm --prefix backend run test -- --runInBand
npm --prefix backend run lint
npm --prefix frontend run test -- --runInBand
npm --prefix frontend run lint
npm --prefix backend exec tsc --noEmit
npm --prefix frontend exec tsc --noEmit
```

---

## Phase 2 — Integration

```bash
test -f backend/prisma/schema.prisma
test -f backend/test/auth.e2e-spec.ts
test -f backend/test/courses.e2e-spec.ts
test -f backend/test/learning.e2e-spec.ts
test -f backend/test/admin.e2e-spec.ts
npm --prefix backend run test:e2e -- --runInBand
```

---

## Phase 3 — Acceptance Criteria

```bash
# AC-1: Guest can view published courses and cannot access protected learning content
npm --prefix backend run test:e2e -- --runInBand --testPathPattern='courses.e2e-spec.ts'

# AC-2: User can register, log in, and get /me
npm --prefix backend run test:e2e -- --runInBand --testPathPattern='auth.e2e-spec.ts'

# AC-3: Authenticated user can start a demo and receives demoModuleId
npm --prefix backend run test:e2e -- --runInBand --testNamePattern='start demo'

# AC-4: DEMO user can open only the demo module and gets 403 on another module
npm --prefix backend run test:e2e -- --runInBand --testNamePattern='demo access'

# AC-5: Admin can create course/module/task, set demoModuleId, and publish the course
npm --prefix backend run test:e2e -- --runInBand --testNamePattern='admin content management'

# AC-6: FULL access allows a user to open any module in the course
npm --prefix backend run test:e2e -- --runInBand --testNamePattern='full access'
```

---

## Phase 4 — Lint / Format / Security

```bash
npm --prefix backend run lint -- --max-warnings=0
npm --prefix frontend run lint -- --max-warnings=0
npm --prefix backend exec prettier --check "src/**/*.ts" "test/**/*.ts"
npm --prefix frontend exec prettier --check "src/**/*.{ts,tsx}"
npm --prefix backend audit --audit-level=high
npm --prefix frontend audit --audit-level=high
```

---

## Phase 5 — Build / Deploy smoke

```bash
npm --prefix backend run build
npm --prefix frontend run build
```

---

## Full suite (run all at once)

```bash
set -euo pipefail
test -f backend/package.json
test -f frontend/package.json
npm --prefix backend run lint -- --max-warnings=0
npm --prefix frontend run lint -- --max-warnings=0
npm --prefix backend exec tsc --noEmit
npm --prefix frontend exec tsc --noEmit
npm --prefix backend run test:e2e -- --runInBand
npm --prefix backend run build
npm --prefix frontend run build
echo "All checks passed"
```
