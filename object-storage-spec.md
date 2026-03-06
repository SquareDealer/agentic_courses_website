Ниже готовый **spec/promt для Codex**. Он ставит задачу узко и однозначно, без лишнего.

````md
# Task: implement media storage for courses/modules/tasks using Supabase Storage

## Context

Project structure and current architecture are already defined:

- monorepo with:
  - `backend/` - NestJS API + Prisma + Postgres
  - `frontend/` - Vite + React
- backend is a modular monolith with domains such as:
  - `auth`
  - `courses`
  - `modules`
  - `tasks`
  - `course-access`
  - `admin`
  - `submissions`
  - `llm`
  - `planner`
  - `reviewer`

Current product logic already exists in specs:

### Module 1
Foundation platform flow:
- public published course catalog
- auth with `USER` and `ADMIN`
- per-course access model with `DEMO` and `FULL`
- admin CRUD for courses, modules, tasks
- protected access to modules/tasks based on course access

Core content hierarchy:
- `Course -> Module -> Task`

Core access hierarchy:
- `User -> CourseAccess -> access to Course`

### Module 2
Interactive learning flow:
- user submits `specMarkdown`
- planner generates `planMarkdown`
- reviewer returns structured review JSON
- result is saved and can be reopened later

This means the platform already has:
- protected educational content
- admin-managed course structure
- pages for course/module/task consumption
- backend access checks that must remain the source of truth

## Main task

Implement storage and delivery of course media materials:
- images
- videos
- optional files

Media must be attachable to:
- course
- module
- task

Files must be stored in **Supabase Storage**.
Database must store **only metadata**, not binary file contents.

## Important architectural constraints

1. Do not store files in Postgres.
2. Do not store uploaded files inside backend container filesystem.
3. Do not proxy large file uploads through NestJS as the main upload path.
4. Use Supabase Storage as object storage.
5. Backend remains the source of truth for:
   - metadata
   - access control
   - signed file delivery
6. Access to media must respect the existing course access model:
   - public content
   - demo content
   - full content
7. Keep implementation MVP-simple and consistent with current architecture.
8. Do not introduce queues, transcoding pipelines, or advanced video infrastructure in this task.

---

# Functional goal

Add a media subsystem so admins can upload and manage media assets for courses/modules/tasks, and users can retrieve and view only the assets allowed by their current access level.

---

# Scope in

Implement:

- Prisma models for media metadata
- NestJS backend module for media management
- integration with Supabase Storage
- admin upload flow
- signed URL generation for protected media
- media retrieval as part of course/module/task responses or via dedicated endpoints
- enforcement of existing access rules for media delivery

---

# Scope out

Do not implement in this task:

- video transcoding
- HLS/DASH streaming
- DRM
- CDN tuning
- background processing
- image moderation
- rich content block editor
- in-markdown embedded upload parser
- analytics for media просмотры

---

# Storage design

Use Supabase Storage.

Create private buckets:

- `course-images`
- `course-videos`
- `course-files`

All buckets should be private.

Files are accessed through backend-issued signed URLs.

---

# Data model requirements

Use separate tables, not one universal polymorphic table.

Implement:

- `CourseMedia`
- `ModuleMedia`
- `TaskMedia`

Also implement enum:

- `MediaKind = IMAGE | VIDEO | FILE`

Each media record must store at least:

- `id`
- parent entity id (`courseId` / `moduleId` / `taskId`)
- `kind`
- `title`
- `description`
- `storageKey`
- `mimeType`
- `fileSize`
- `width` nullable
- `height` nullable
- `durationSec` nullable
- `order`
- `createdAt`
- `updatedAt`

Relations:
- `CourseMedia -> Course`
- `ModuleMedia -> Module`
- `TaskMedia -> Task`

Deletion behavior:
- DB row should be removed when parent is removed
- physical file deletion should be handled explicitly in service logic when media is deleted manually

Add indexes:
- `(courseId, order)`
- `(moduleId, order)`
- `(taskId, order)`

---

# Access model

Media access must follow parent content access rules.

Expected behavior:

- public course promo images may be accessible without auth
- demo module media may be accessible to users with `DEMO` or `FULL`
- full module/task media may be accessible only to users with `FULL`
- backend must check access before returning signed URLs

Do not trust frontend for access decisions.

Prefer inheriting access from parent entity instead of introducing independent ACL per media object in MVP.

---

# Upload flow

Implement direct-to-storage upload flow.

## Required flow

1. admin starts upload from frontend
2. frontend requests upload preparation from backend
3. backend validates admin rights
4. backend generates storage path and upload contract
5. frontend uploads file to Supabase Storage
6. frontend confirms upload to backend
7. backend creates media metadata row in Postgres

Do not make backend stream the file itself in the normal case.

---

# Backend API requirements

Implement admin endpoints for upload and management.

## Upload preparation
`POST /admin/media/upload-url`

Request example:
```json
{
  "kind": "VIDEO",
  "filename": "lesson-1.mp4",
  "mimeType": "video/mp4",
  "fileSize": 12345678,
  "targetType": "MODULE",
  "targetId": "..."
}
````

Response example:

```json
{
  "bucket": "course-videos",
  "storageKey": "modules/{moduleId}/lesson-1-<unique>.mp4",
  "uploadUrl": "..."
}
```

If Supabase client-side upload approach is chosen instead of raw presigned URL mechanics, backend must still generate authoritative bucket/key info and validate target ownership.

## Confirm upload

Implement:

* `POST /admin/courses/:courseId/media`
* `POST /admin/modules/:moduleId/media`
* `POST /admin/tasks/:taskId/media`

Body example:

```json
{
  "kind": "VIDEO",
  "storageKey": "modules/abc/lesson-1-123.mp4",
  "title": "Lesson 1",
  "description": "Intro video",
  "mimeType": "video/mp4",
  "fileSize": 12345678,
  "durationSec": 320
}
```

Behavior:

* validate parent entity exists
* validate file exists in Supabase Storage
* create metadata row
* return created media DTO

## Update media metadata

Implement PATCH endpoints for title, description, and order.

## Delete media

Implement DELETE endpoints for course/module/task media.

Behavior:

* delete DB row
* delete physical object from Supabase Storage
* if storage deletion fails, return controlled error and do not silently ignore it

---

# Read API requirements

Users must be able to get media attached to course/module/task only if allowed by access rules.

Implementation choice:

* either embed media arrays into existing DTOs
* or expose dedicated read endpoints

Preferred MVP behavior:

* include media arrays in module/task detail responses
* each returned media item includes resolved signed URL or a backend URL that returns signed URL on demand

Each media DTO should include at least:

* `id`
* `kind`
* `title`
* `description`
* `mimeType`
* `fileSize`
* `width`
* `height`
* `durationSec`
* `order`
* `url`

For private delivery, `url` may be short-lived signed URL.

---

# Validation rules

Implement validation:

## Allowed file types

Images:

* `image/jpeg`
* `image/png`
* `image/webp`

Videos:

* `video/mp4`

Files:

* `application/pdf`
* optionally other safe document types if already agreed in codebase

## Max sizes

MVP defaults:

* image: 10 MB
* video: 500 MB
* file: 100 MB

Reject unsupported mime types and oversize uploads with clear validation errors.

---

# Frontend requirements

Implement minimal admin and consumer-side support.

## Admin UI

Need ability to:

* upload media to course/module/task
* list uploaded media
* remove media
* reorder media
* edit title/description

Do not build a complex media library UI. Keep it simple.

## User UI

Module page should support:

* video player for mp4
* image rendering
* file links if files are enabled

Task page should support:

* images
* reference files
* optional task-attached video if present

If media is unavailable due to access restriction, frontend must show normal protected-content behavior, not attempt to bypass.

---

# Implementation notes

## Backend

Create a dedicated media domain, for example:

* `backend/src/media/`

Possible internal structure:

* `media.module.ts`
* `media.service.ts`
* `media.controller.ts`
* `admin-media.controller.ts`
* DTOs
* Supabase storage adapter/service

Keep service responsibilities clean:

* metadata persistence
* storage key generation
* access-aware signed URL generation
* delete orchestration

## Storage key strategy

Use stable hierarchical keys.

Examples:

* `courses/{courseId}/images/{uuid}-{safeFilename}`
* `modules/{moduleId}/videos/{uuid}-{safeFilename}`
* `tasks/{taskId}/files/{uuid}-{safeFilename}`

Do not use original filename alone as storage key.

## Security

* storage buckets are private
* signed URLs are short-lived
* backend checks access before issuing URLs
* admin-only operations require admin auth
* do not expose Supabase service-role key to frontend

---

# Expected deliverables

Codex should implement:

1. Prisma schema changes
2. migration files
3. NestJS media module
4. Supabase Storage integration
5. DTOs and validation
6. admin endpoints for upload/confirm/update/delete
7. read-side media delivery with access checks
8. frontend changes for basic upload and rendering
9. minimal documentation in code or markdown if needed

---

# Acceptance criteria

1. Admin can upload image/video/file metadata for a course, module, or task.
2. Uploaded files are stored in Supabase Storage, not in Postgres and not in local filesystem.
3. Metadata is stored in Postgres through Prisma.
4. Media attached to protected content is accessible only when user has required course access.
5. Demo users can access demo media only where parent content rules allow it.
6. Full-access users can access all allowed course/module/task media.
7. Private media delivery uses signed URLs.
8. Admin can delete media and both DB record and storage object are removed.
9. Module/task pages can render attached media in a minimal usable way.
10. Implementation remains compatible with the current Module 1 and Module 2 architecture and does not break existing course/task/submission flows.

---

# Guidance for decisions

Prefer:

* simple MVP architecture
* clear backend ownership of access control
* separate media tables per parent entity
* direct upload to storage
* private buckets + signed URLs

Avoid:

* universal polymorphic media table
* storing binary blobs in DB
* local uploads inside backend container
* advanced video platform features
* overengineering beyond current MVP needs