# Deep Dive MVP - Implementation Tickets

**Status:** Ready for implementation  
**Source contract:** `docs/deep-dive-contracts.md`  
**Date:** 2026-03-06

## Execution order
1. DD-01 -> DD-02 -> DD-03 (data + backend skeleton)
2. DD-04 -> DD-05 (LLM generation + open-root/open-child behavior)
3. DD-06 -> DD-07 (read APIs + tree hydration)
4. DD-08 -> DD-09 -> DD-10 (frontend integration)
5. DD-11 -> DD-12 (hardening + final verification)

## Ticket backlog

### DD-01 - Prisma schema for personal knowledge tree
**Goal**
Add persistence for user-owned knowledge nodes with strict tree semantics.

**Scope**
- Add `KnowledgeNode` model and required indexes/relations.
- Include fields from contract: ownership, normalized label, parent/root refs, depth, explanation payload, timestamps.
- Add migration SQL under `backend/prisma/migrations/...`.

**Files**
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/<timestamp>_deep_dive_knowledge_tree/migration.sql`

**Acceptance criteria**
- Model supports root (`parentNodeId = null`) and child nodes.
- Parent and root self-relations are valid.
- Indexes exist for at least `(userId, normalizedLabel)` and `(rootNodeId)`.
- `npm --prefix backend run prisma:generate` succeeds.

**Dependencies**
- none

---

### DD-02 - Backend module scaffolding (deep-dive domain)
**Goal**
Create domain module aligned with existing NestJS architecture.

**Scope**
- Add `deep-dive` module directory.
- Create controller, service, DTO files, and response mappers.
- Register module in `AppModule`.

**Files**
- `backend/src/deep-dive/deep-dive.module.ts`
- `backend/src/deep-dive/deep-dive.controller.ts`
- `backend/src/deep-dive/deep-dive.service.ts`
- `backend/src/deep-dive/dto/*`
- `backend/src/app.module.ts`

**Acceptance criteria**
- Module compiles and is discoverable by NestJS.
- DTOs match contracts in `deep-dive-contracts.md`.

**Dependencies**
- DD-01

---

### DD-03 - Domain normalization + validation helpers
**Goal**
Implement backend-owned normalization and invariant checks.

**Scope**
- Add deterministic term normalization helper.
- Add validation helpers for empty/invalid terms and cycle prevention.
- Add unit tests for normalization and cycle guards.

**Files**
- `backend/src/deep-dive/deep-dive.normalization.ts`
- `backend/src/deep-dive/deep-dive.validation.ts`
- `backend/test/deep-dive.normalization.spec.ts`

**Acceptance criteria**
- Normalization: trim + lowercase + collapse spaces (+ optional edge punctuation trim).
- Invalid input returns 422 path via DTO/service checks.
- Cycle-creating relation attempts are rejected (409 behavior path).

**Dependencies**
- DD-02

---

### DD-04 - LLM output contract + parser/retry flow
**Goal**
Reuse Module 2 LLM discipline for Deep Dive explanations.

**Scope**
- Add Deep Dive LLM output schema validation (`DeepDiveLlmOutput`).
- Implement retry-once behavior for invalid JSON.
- Map parse failure to `LLM_PARSE_ERROR` handling path (500).

**Files**
- `backend/src/deep-dive/deep-dive-llm.service.ts` (or integrated in service)
- `backend/src/deep-dive/deep-dive-llm.schema.ts`
- `backend/test/deep-dive-llm.spec.ts`

**Acceptance criteria**
- First invalid JSON triggers exactly one retry.
- Second invalid JSON returns parse error path.
- `explorableTerms` bounded to MVP cap (3-7 preferred, server-enforced max).

**Dependencies**
- DD-02, DD-03

---

### DD-05 - `POST /deep-dive/open-root` and `POST /deep-dive/open-child`
**Goal**
Implement core write flows for create/reuse root and child nodes.

**Scope**
- Add authenticated endpoints.
- Enforce access checks (course/module context for root; ownership for parent node).
- Reuse existing node by `(userId, normalizedLabel)`.
- Create node only on explicit action.

**Files**
- `backend/src/deep-dive/deep-dive.controller.ts`
- `backend/src/deep-dive/deep-dive.service.ts`
- `backend/test/deep-dive.e2e-spec.ts`

**Acceptance criteria**
- `open-root` returns `CREATED_ROOT` or `REUSED_EXISTING_NODE`.
- `open-child` returns `CREATED_CHILD` or `REUSED_EXISTING_NODE`.
- Parent validation + no-cycle rules enforced.
- 401/403/404/409/422/502/500 paths covered.

**Dependencies**
- DD-04

---

### DD-06 - Read APIs for sidebar hydration
**Goal**
Implement read endpoints required by the right-sidebar UI.

**Scope**
- Add `GET /knowledge-tree/:rootNodeId`.
- Add `GET /knowledge-node/:nodeId`.
- Return stable DTOs: `rootTree[]` + `node`.

**Files**
- `backend/src/deep-dive/deep-dive.controller.ts`
- `backend/src/deep-dive/deep-dive.service.ts`
- `backend/test/deep-dive.e2e-spec.ts`

**Acceptance criteria**
- Tree response is deterministic and scoped to requesting user.
- Node detail includes explanation and explorable terms.
- Forbidden/not-found cases return correct status codes.

**Dependencies**
- DD-05

---

### DD-07 - Backend mapping, ordering, and consistency polish
**Goal**
Guarantee UI-safe payload consistency.

**Scope**
- Ensure root tree items include `hasChildren`, `depth`, `isActive` (when needed).
- Add stable ordering strategy for tree payload.
- Ensure `rootNodeId` and `parentNodeId` are always coherent.

**Files**
- `backend/src/deep-dive/deep-dive.mapper.ts` (or equivalent)
- `backend/src/deep-dive/deep-dive.service.ts`
- `backend/test/deep-dive.service.spec.ts`

**Acceptance criteria**
- No response shape drift across endpoints.
- Payloads renderable without frontend heuristics.

**Dependencies**
- DD-06

---

### DD-08 - Frontend API client + types for Deep Dive
**Goal**
Expose Deep Dive contracts to frontend.

**Scope**
- Add request/response types for all Deep Dive endpoints.
- Add API helpers in `frontend/src/lib/api.ts`.

**Files**
- `frontend/src/types.ts`
- `frontend/src/lib/api.ts`

**Acceptance criteria**
- Strict TS typing for `OpenRoot`, `OpenChild`, `GetNode`, `GetTree`.
- API layer propagates server errors for UI retry states.

**Dependencies**
- DD-06

---

### DD-09 - Learn page term interaction entrypoints
**Goal**
Allow users to trigger Deep Dive from module content (MVP required).

**Scope**
- Add highlighted/clickable term affordance in module content.
- Wire click/tap action to `open-root`.
- Keep interaction compatible with desktop and mobile.

**Files**
- `frontend/src/pages/LearnPage.tsx`
- (optional) `frontend/src/components/Markdown.tsx` if term rendering is centralized

**Acceptance criteria**
- User can open sidebar from module content term.
- No arbitrary clickability on all words.
- Existing Learn page flow (spec/plan/review) remains intact.

**Dependencies**
- DD-08

---

### DD-10 - Deep Dive sidebar UI (tree + detail panel)
**Goal**
Implement the core Deep Dive experience in the right sidebar.

**Scope**
- Add sidebar container with top tree + bottom details.
- Render node details (`title`, `shortDefinition`, `explanation`, `whyItMatters`, explorable terms).
- Clicking explorable terms calls `open-child`.
- Clicking tree nodes loads active node details.

**Files**
- `frontend/src/components/DeepDiveSidebar.tsx`
- `frontend/src/components/DeepDiveTree.tsx`
- `frontend/src/components/DeepDiveNodePanel.tsx`
- `frontend/src/pages/LearnPage.tsx`

**Acceptance criteria**
- Sidebar state updates correctly for root open, child open, and tree navigation.
- Only structured explorable terms are interactive in detail panel.
- Loading/error/retry states shown for Deep Dive actions.

**Dependencies**
- DD-09

---

### DD-11 - End-to-end behavior tests (backend + frontend smoke)
**Goal**
Lock down MVP behavior and prevent regressions.

**Scope**
- Backend e2e tests for all routes and error cases.
- Unit tests for normalization and LLM retry paths.
- Frontend build/lint verification and manual smoke path doc.

**Files**
- `backend/test/deep-dive.e2e-spec.ts`
- `backend/test/deep-dive-*.spec.ts`
- `docs/deep-dive-smoke-checklist.md`

**Acceptance criteria**
- Happy paths: create root, create child, reuse existing, navigate tree.
- Failure paths: 401/403/404/409/422/502/500.
- Documented smoke steps executable by QA/dev.

**Dependencies**
- DD-10

---

### DD-12 - Final integration pass + docs update
**Goal**
Finalize MVP delivery artifacts.

**Scope**
- Update changelog/session doc.
- Add env vars (if needed) to `backend/.env.example`.
- Confirm no contract drift vs `deep-dive-contracts.md`.

**Files**
- `docs/CHANGES_deep-dive.md` (or append to existing changes doc)
- `backend/.env.example` (if changed)
- `docs/deep-dive-contracts.md` (only if clarifications required)

**Acceptance criteria**
- Delivery notes capture decisions, constraints, and known issues.
- Contract checklist (10/10 from source file) is satisfied.

**Dependencies**
- DD-11

## Cross-ticket engineering notes
- Keep Deep Dive as **tree-only**: no arbitrary edges, no graph DB.
- Reuse Module 2 LLM style: server-side calls, strict JSON validation, one retry.
- Do not auto-create nodes from suggested terms; creation only on user action.
- Keep node identity MVP-simple: normalized label equality per user.

## Verification command pack (after each merged slice)
- `npm --prefix backend run lint`
- `npm --prefix backend run test`
- `npm --prefix backend run test:e2e`
- `npm --prefix frontend run lint`
- `npm --prefix frontend run build`
