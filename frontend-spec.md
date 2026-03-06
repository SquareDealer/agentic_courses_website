# Frontend Spec: Module 2 Learning Workspace

## Purpose

This document is the frontend implementation reference for the `/learn/:courseId/:moduleId` flow in module 2. It captures the backend API contract, expected UI behavior, and the minimum state model needed to build or refactor the learning workspace without re-deriving the backend shape from source files.

The primary user outcome is:

1. Open a protected module
2. Read the module content and final task prompt
3. Write a Markdown spec
4. Generate a plan
5. Review the spec
6. Re-open the page later and resume from the latest saved submission

## Route

- Frontend route: `/learn/:courseId/:moduleId`
- Required route params:
  - `courseId`
  - `moduleId`

Note: the backend read flow only needs `moduleId` and `taskId`. `courseId` is currently useful for route shape and display, not for API calls.

## Required Frontend Environment

- `VITE_API_BASE_URL`
  - Default used by the current implementation: `http://localhost:3000`
  - Requests must include `credentials: 'include'` because auth is cookie-based

## Backend Endpoints Used By The Frontend

All endpoints below require an authenticated user cookie.

### 1. Load module

- `GET /modules/:moduleId`
- Purpose: fetch protected module content and task summaries

Response:

```json
{
  "id": "uuid",
  "courseId": "uuid",
  "title": "Module title",
  "order": 1,
  "contentMarkdown": "# Module content",
  "finalTaskId": "uuid-or-null",
  "tasks": [
    {
      "id": "uuid",
      "title": "Task title",
      "taskType": "SPEC_MD"
    }
  ]
}
```

Frontend use:

- Render `title`, `order`, and `contentMarkdown`
- Use `finalTaskId` to decide whether the final task workflow is available
- If `finalTaskId` is `null`, render a “final task unavailable” empty state

### 2. Load final task

- `GET /tasks/:taskId`
- Purpose: fetch final task prompt and rubric

Response:

```json
{
  "id": "uuid",
  "moduleId": "uuid",
  "title": "Final task",
  "taskType": "SPEC_MD",
  "promptMarkdown": "# Task prompt",
  "rubricMarkdown": "# Review rubric"
}
```

Frontend use:

- Render `title`
- Render `promptMarkdown`
- `rubricMarkdown` is not required for direct UI display, but it is part of the backend generation flow

### 3. Load latest saved submission

- `GET /tasks/:taskId/submissions/latest`
- Purpose: restore the latest saved work for this user and task
- Returns `404` if the user has never submitted for this task

Response:

```json
{
  "submission": {
    "id": "uuid",
    "taskId": "uuid",
    "userId": "uuid",
    "specMarkdown": "# Saved spec",
    "createdAt": "2026-03-04T12:00:00.000Z"
  },
  "plan": {
    "planMarkdown": "# Saved plan",
    "model": "gpt-4o-mini",
    "promptVersion": "planner-v1",
    "createdAt": "2026-03-04T12:01:00.000Z"
  },
  "review": {
    "scorePercent": 91,
    "summary": "Strong and actionable.",
    "issues": [],
    "ambiguities": [],
    "missingRequirements": [],
    "strongPoints": ["Clear scope"],
    "suggestions": [],
    "model": "gpt-4o-mini",
    "promptVersion": "reviewer-v1",
    "createdAt": "2026-03-04T12:02:00.000Z"
  }
}
```

Frontend use:

- Initialize textarea with `submission.specMarkdown`
- Save `submission.id` as `currentSubmissionId`
- Restore `plan.planMarkdown` if present
- Restore `review` if present
- Treat `404` as a normal “no saved work yet” state, not an app error

### 4. Submit current spec

- `POST /tasks/:taskId/submit`
- Purpose: create a new submission for the current textarea content

Request:

```json
{
  "specMarkdown": "# User spec"
}
```

Response:

```json
{
  "submissionId": "uuid"
}
```

Rules:

- `specMarkdown` is required
- max length: `12000` characters
- submitting edited text should be treated as a new submission

Frontend use:

- If the current textarea value differs from the last saved spec, submit first before plan/review
- After a successful submit:
  - set `currentSubmissionId`
  - set `savedSpecMarkdown = specMarkdown`
  - clear stale `plan` and `review`

### 5. Generate plan

- `POST /submissions/:submissionId/plan`
- Response status: `200`
- Optional query supported by backend: `?force=true`

Response:

```json
{
  "planMarkdown": "# Overview\n## Assumptions\n..."
}
```

Rules:

- Backend returns cached plan if one already exists and `force` is not set
- If the frontend wants strict regeneration later, it can call `?force=true`

Frontend use:

- Trigger after ensuring a submission exists for the current spec
- Save `planMarkdown` into local UI state
- Show loading state while pending

### 6. Review spec

- `POST /submissions/:submissionId/review`
- Response status: `200`
- Optional query supported by backend: `?force=true`

Response:

```json
{
  "review": {
    "scorePercent": 88,
    "summary": "Good structure with minor gaps.",
    "issues": [
      {
        "title": "Missing error policy",
        "detail": "The spec does not define API failure handling.",
        "severity": "medium",
        "howToFix": "Add response expectations for upstream failures."
      }
    ],
    "ambiguities": [
      {
        "unclearPart": "Rate limit window",
        "whyUnclear": "The spec says per minute but not exact reset behavior.",
        "questionsToAsk": ["Should the window be rolling or fixed?"]
      }
    ],
    "missingRequirements": ["Explicit retry backoff rules"],
    "strongPoints": ["Clear endpoint list"],
    "suggestions": [
      {
        "suggestion": "Define force regeneration semantics",
        "rationale": "It removes ambiguity for repeated checks."
      }
    ]
  }
}
```

Rules:

- Backend returns cached review if one already exists and `force` is not set
- Backend may return:
  - `429` for rate limiting
  - `500` with message `LLM_PARSE_ERROR`
  - `502` for upstream LLM timeout/provider failures

Frontend use:

- Trigger after ensuring a submission exists for the current spec
- Save `review` into local UI state
- Render score, summary, issues, ambiguities, and suggestions

## Expected Frontend State Model

Minimum state for the page:

- `moduleRecord: ModuleRecord | null`
- `taskRecord: TaskRecord | null`
- `loadState: 'loading' | 'ready' | 'error'`
- `loadError: string | null`
- `specMarkdown: string`
- `savedSpecMarkdown: string`
- `currentSubmissionId: string | null`
- `planMarkdown: string | null`
- `review: ReviewRecord | null`
- `planLoading: boolean`
- `reviewLoading: boolean`
- `planError: string | null`
- `reviewError: string | null`

Derived state:

- `needsRegeneration = specMarkdown !== savedSpecMarkdown && (planMarkdown !== null || review !== null)`

Meaning:

- If `needsRegeneration` is `true`, the UI should warn that the current plan/review is stale relative to the edited spec

## Recommended Load Sequence

On first render:

1. Validate `courseId` and `moduleId` exist in the route
2. Call `GET /modules/:moduleId`
3. If `finalTaskId` is `null`, stop and render the no-task state
4. Call `GET /tasks/:finalTaskId`
5. Call `GET /tasks/:finalTaskId/submissions/latest`
6. If that call returns:
   - `200`: hydrate spec/plan/review from response
   - `404`: treat as empty saved state
   - any other error: render page-level error state

## Recommended Submit / Plan / Review Flow

### Generate plan button

1. Validate `specMarkdown.trim()` is non-empty
2. If the spec differs from `savedSpecMarkdown`, call `POST /tasks/:taskId/submit`
3. Store the new `submissionId`
4. Clear old `plan` and `review`
5. Call `POST /submissions/:submissionId/plan`
6. Render returned `planMarkdown`

### Review spec button

1. Validate `specMarkdown.trim()` is non-empty
2. If the spec differs from `savedSpecMarkdown`, call `POST /tasks/:taskId/submit`
3. Store the new `submissionId`
4. Clear old `plan` and `review`
5. Call `POST /submissions/:submissionId/review`
6. Render returned review payload

Note:

- It is acceptable to review without generating a plan first
- If a plan already exists for the saved submission, the backend may include that plan in the reviewer prompt automatically

## Error Handling Rules

### Page-level load errors

Show a blocking error state when:

- route params are missing
- module fetch fails
- task fetch fails
- latest submission fails with anything other than `404`

### Action-level errors

Show local, retryable errors for plan/review actions:

- `401`: user is not authenticated
- `403`: user does not have task access
- `404`: submission no longer exists
- `422` or validation error shape: invalid/empty spec
- `429`: rate limited, ask the user to wait and retry
- `500` with `LLM_PARSE_ERROR`: reviewer failed to return valid JSON after retry
- `502`: LLM provider timeout or upstream failure

The frontend should preserve the textarea content on action errors.

## UI Requirements

Minimum UI sections:

- Hero/header area with module title and context
- Module content panel
- Final task panel
- Task prompt panel
- Spec textarea
- `Generate plan` button
- `Review spec` button
- Inline stale-spec warning
- Inline action error boxes
- Generated plan panel
- Structured review panel

Structured review should visibly surface:

- `scorePercent`
- `summary`
- `issues` with severity badges
- `ambiguities` with follow-up questions
- `suggestions`

Optional but useful:

- show “no issues”, “no ambiguities”, or “no suggestions” empty states instead of blank sections

## Current File Mapping

Current implementation files:

- API layer: `frontend/src/lib/api.ts`
- Route: `frontend/src/router.tsx`
- Learn screen: `frontend/src/pages/LearnPage.tsx`
- Shared types: `frontend/src/types.ts`

If refactoring, preserve these responsibilities:

- `api.ts` owns fetch calls and HTTP error translation
- `types.ts` owns frontend response shapes
- `LearnPage.tsx` owns orchestration and page-level state

## Known Backend Constraints

- All relevant endpoints are auth-protected
- Auth is cookie-based; frontend must send credentials
- Backend rate limiting is currently in-memory per app instance
- Backend migration files exist, but the actual database schema still requires a successful `prisma migrate dev` against a running Postgres instance

## Acceptance Checklist For Frontend Work

- User can load a protected module and see module content
- User can see the final task prompt when `finalTaskId` exists
- User can submit spec markdown
- User can generate a plan and see it rendered
- User can request a review and see structured review content
- User can refresh and get the latest saved submission back
- Editing the spec after saved work shows a stale-state warning
- Plan/review errors are shown without losing textarea content
