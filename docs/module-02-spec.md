# Module 2 - Interactive Check System (MVP)

## Goal
Implement the learning interaction loop for one module:
- User submits a Markdown spec as the final task answer
- LLM-1 (Planner) generates an implementation plan from the spec
- LLM-2 (Reviewer) evaluates the spec quality and task clarity, returns structured JSON
- UI shows: user spec, generated plan, review (score + issues + suggestions)
- Everything is saved and can be re-opened later

Non-goals (MVP):
- Running code, sandbox execution
- Payments
- Auto-term detection in user answers (only module content terms are clickable)

## Core flow
1) User opens demo module page
2) Scrolls to final task block
3) Writes `specMarkdown`
4) Clicks **Generate plan**
5) Sees `planMarkdown`
6) Clicks **Review spec**
7) Sees structured review with scorePercent + issues + suggestions + ambiguities

Optional UX (still MVP):
- One button **Check** that does plan+review sequentially on the server
- "Regenerate" buttons for plan and review

## UX (React)

### Page: `/learn/:courseId/:moduleId`
Final task block:
- Textarea: `Spec (.md)` (required)
- Button: `Generate plan`
- Plan panel: render markdown
- Button: `Review spec`
- Review panel:
  - scorePercent (big)
  - summary
  - issues list (severity badges)
  - ambiguities list (questions to ask)
  - suggestions list
- Loading states for each action
- Error UI for LLM failures + retry CTA

### State behavior
- If plan exists for latest submission, show it on page load
- If review exists for latest submission, show it on page load
- When user edits spec after having plan/review:
  - UI should warn: "Spec changed, regenerate plan/review"
  - Server should treat it as a new submission

## Data model (Postgres)

### TaskSubmission
- `id` uuid
- `taskId` fk -> Task
- `userId` fk -> User
- `specMarkdown` text
- `createdAt`

### PlannerOutput
- `id` uuid
- `submissionId` fk -> TaskSubmission (unique)
- `planMarkdown` text
- `model` text
- `promptVersion` text
- `createdAt`

### ReviewerOutput
- `id` uuid
- `submissionId` fk -> TaskSubmission (unique)
- `scorePercent` int (0..100)
- `summary` text
- `issuesJson` jsonb
- `suggestionsJson` jsonb
- `ambiguitiesJson` jsonb
- `missingRequirementsJson` jsonb
- `strongPointsJson` jsonb
- `rawJson` jsonb
- `model` text
- `promptVersion` text
- `createdAt`

Indexes:
- `TaskSubmission(userId, taskId, createdAt desc)` for latest fetch

## API (NestJS)

### Submit spec
#### POST `/tasks/:id/submit`
Auth required, access check for the task/module/course.
- Body: `{ specMarkdown: string }`
- 201 -> `{ submissionId: string }`
Validation:
- `specMarkdown` required
- max length (MVP): 12000 chars

### Get latest submission (optional but useful)
#### GET `/tasks/:id/submissions/latest`
- 200 -> `{ submission, plan?, review? }`
- 404 if no submission

### Generate plan (LLM-1)
#### POST `/submissions/:id/plan`
- 200 -> `{ planMarkdown: string }`
Rules:
- If PlannerOutput exists, return cached unless `force=true`

### Review spec (LLM-2)
#### POST `/submissions/:id/review`
- 200 -> `{ review: ReviewDTO }`
Rules:
- If ReviewerOutput exists, return cached unless `force=true`
- If plan exists, include it in reviewer prompt as additional context

### Combined (optional)
#### POST `/submissions/:id/check`
- server runs plan (if missing) then review
- 200 -> `{ planMarkdown, review }`

## Services (NestJS)

### LlmClient
Config (env):
- `LLM_BASE_URL`
- `LLM_API_KEY`
- `LLM_MODEL_PLANNER`
- `LLM_MODEL_REVIEWER`
- `LLM_TEMPERATURE` (default low, e.g. 0.2)
- `LLM_TIMEOUT_MS` (default 60000)

Responsibilities:
- OpenAI-compatible chat/completions call
- Timeouts + 1 retry on parse errors
- Redact secrets in logs

### PlannerService
Input:
- task.promptMarkdown
- specMarkdown
Output:
- planMarkdown (markdown)

Caching:
- store PlannerOutput per submission
- regenerate only on `force=true`

### ReviewerService
Input:
- task.rubricMarkdown
- specMarkdown
- planMarkdown (optional)
Output:
- ReviewDTO (structured JSON)

Parsing + validation:
- Validate JSON against DTO schema
- Retry once with strict "return only JSON" if invalid
- If still invalid -> error `LLM_PARSE_ERROR`

## LLM contracts

### Planner output (markdown)
Must include sections:
- Overview
- Assumptions
- Steps
- Data model
- API
- Edge cases
- Open questions

### Reviewer structured output
`ReviewDTO`:
- `scorePercent`: number 0..100
- `summary`: string
- `issues`: Array<{
  - `title`: string
  - `detail`: string
  - `severity`: "low" | "medium" | "high"
  - `howToFix`: string
}>
- `ambiguities`: Array<{
  - `unclearPart`: string
  - `whyUnclear`: string
  - `questionsToAsk`: string[]
}>
- `missingRequirements`: string[]
- `strongPoints`: string[]
- `suggestions`: Array<{
  - `suggestion`: string
  - `rationale`: string
}>

Rules:
- No markdown in JSON fields except where explicitly allowed (better: none)
- Must be actionable and specific
- Must not invent user actions or external facts
- Must not rewrite the whole spec, only critique

## Validation and limits
- Max specMarkdown: 12k chars
- Rate limits per user (MVP suggestion):
  - plan: 5/min
  - review: 5/min
- Submission dedup is not required (user may submit multiple times)

## Error handling
- `401` unauthenticated
- `403` no access to task/module/course
- `404` submission not found
- `422` validation errors (empty spec, too long)
- `502` LLM provider error/timeout
- `500` parse error after retry (`LLM_PARSE_ERROR`)

## Acceptance criteria
1) User can submit specMarkdown for the final task.
2) User can generate plan and see it rendered as markdown.
3) User can request review and see:
   - scorePercent
   - issues with severity
   - ambiguities with questions
   - suggestions
4) Plan and review are saved and returned on page reload (latest submission).
5) If LLM returns invalid JSON, server retries once; if still invalid, UI shows a clear error and allows retry.
6) Rate limits prevent spamming LLM endpoints.

## Implementation notes (keep it simple)
- Use single table per output (PlannerOutput, ReviewerOutput)
- Use Postgres jsonb for structured fields
- No queues in MVP, synchronous requests with loading UI
- Store promptVersion strings to allow future prompt updates