# Object Storage Media — 2026-03-06

## Summary
This session implemented an end-to-end media subsystem backed by Supabase Storage for course, module, and task content, including Prisma data modeling, backend upload/management/read APIs with signed URLs and access enforcement, and frontend admin/learner integration. The session also added inline module markdown image placeholders (`[[image title]]`) resolved from module media and removed duplicate module-media rendering below module content.

## Changes

### Added
- `backend/prisma/migrations/20260306193000_media_storage/migration.sql` — added SQL migration creating `MediaKind` enum and `course_media`, `module_media`, `task_media` tables with indexes and FK cascade behavior.
- `backend/src/media/media.module.ts` — added dedicated NestJS `MediaModule` and exported `MediaService`.
- `backend/src/media/admin-media.controller.ts` — added admin media endpoints for upload preparation and CRUD (`/admin/media/upload-url`, `/admin/{courses|modules|tasks}/:id/media...`).
- `backend/src/media/media.service.ts` — added core media orchestration (`prepareUpload`, `createCourseMedia`, `createModuleMedia`, `createTaskMedia`, `getResolvedCourseMedia`, `getResolvedModuleMedia`, `getResolvedTaskMedia`, update/delete flows).
- `backend/src/media/media-storage.service.ts` — added Supabase Storage adapter for signed upload/read URLs, object existence checks, and delete operations.
- `backend/src/media/media.constants.ts` — added MIME/size constraints, bucket mapping, folder mapping, and signed URL TTL defaults.
- `backend/src/media/dto/prepare-upload.dto.ts` — added `PrepareUploadDto` and `MediaTargetType` for direct upload contracts.
- `backend/src/media/dto/confirm-media.dto.ts` — added metadata confirmation DTO used after client uploads.
- `backend/src/media/dto/update-media.dto.ts` — added metadata patch DTO for title/description/order updates.
- `backend/src/media/types/media.dto.type.ts` — added shared `MediaDto` response type with signed `url`.
- `frontend/src/components/AdminMediaManager.tsx` — added admin UI component for upload/list/update/delete across course/module/task targets.
- `frontend/src/components/MediaList.tsx` — added learner-facing renderer for image/video/file media items.
- `object-storage-spec.md` — added implementation spec artifact used to drive this feature.

### Modified
- `backend/prisma/schema.prisma` — added `MediaKind` enum and new Prisma models `CourseMedia`, `ModuleMedia`, `TaskMedia`; added media relations on `Course`, `Module`, and `Task`.
- `backend/src/app.module.ts` — registered `MediaModule` in app imports.
- `backend/src/courses/courses.module.ts` — imported `MediaModule`.
- `backend/src/modules/modules.module.ts` — imported `MediaModule`.
- `backend/src/tasks/tasks.module.ts` — imported `MediaModule`.
- `backend/src/courses/courses.service.ts` — attached course media arrays via `mediaService.getResolvedCourseMedia(...)` to public catalog/detail responses.
- `backend/src/modules/modules.service.ts` — attached module media arrays via `mediaService.getResolvedModuleMedia(...)` to module detail responses.
- `backend/src/tasks/tasks.service.ts` — attached task media arrays via `mediaService.getResolvedTaskMedia(...)` to task detail responses.
- `backend/.env.example` — added `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `MEDIA_SIGNED_URL_TTL_SEC` config entries.
- `backend/package.json` — added `@supabase/supabase-js` dependency for storage integration.
- `backend/test/courses.e2e-spec.ts` — updated expected course detail payload to include `media: []`.
- `backend/test/learning.e2e-spec.ts` — updated expected task payload to include `media: []`.
- `frontend/src/types.ts` — added `MediaKind`, `MediaItem`, upload/confirm/update media DTOs; extended `CourseSummary`, `CourseDetail`, `ModuleRecord`, and `TaskRecord` with `media`.
- `frontend/src/lib/api.ts` — added admin media API helpers and `uploadFileToSignedUrl(...)` for direct signed uploads.
- `frontend/src/pages/admin/AdminCourseFormPage.tsx` — embedded `AdminMediaManager` for course-level media management.
- `frontend/src/pages/admin/AdminModulePage.tsx` — embedded `AdminMediaManager` for module and task media management; added inline syntax hint for `[[image title]]`.
- `frontend/src/pages/CourseDetailPage.tsx` — rendered course media with `MediaList`.
- `frontend/src/pages/LearnPage.tsx` — rendered task media with `MediaList`; added `moduleContentWithInlineImages` placeholder resolution (`[[image title]]` -> markdown image); removed separate module media block below module content.

### Deleted
- None.

## Key decisions
- Chose separate metadata tables (`CourseMedia`, `ModuleMedia`, `TaskMedia`) instead of a polymorphic table to match explicit scope and simplify parent-based access inheritance.
- Used direct-to-storage upload flow: backend issues authoritative bucket/key signed upload contracts, frontend uploads binary directly, backend persists metadata on confirmation.
- Kept all buckets private and generated short-lived signed read URLs server-side, preserving backend as source of truth for access checks.
- Reused existing course/module/task access enforcement by resolving media only inside existing protected read services rather than introducing media-specific ACL.
- Implemented inline module image embedding by `title` token replacement (`[[image title]]`) as a lightweight MVP syntax.

## Known issues / TODO
- Backend lint still has a pre-existing unrelated issue: `backend/src/llm/llm.service.ts` uses `any` (`@typescript-eslint/no-explicit-any`).
- E2E tests were blocked in this environment by a native `bcrypt` binary mismatch (`invalid ELF header`), not by media logic.
- Supabase buckets must be created manually as private: `course-images`, `course-videos`, `course-files`.
- Optional enhancement: add clearer UI feedback when a `[[image title]]` token has no matching module image.

## How to test
1. Configure backend env in `backend/.env` with valid `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
2. Ensure private Supabase buckets exist: `course-images`, `course-videos`, `course-files`.
3. Apply database migration: `npm --prefix backend run prisma:migrate:dev`.
4. Start backend and frontend (`npm --prefix backend run start:dev`, `npm --prefix frontend run dev`).
5. In admin UI, open a course/module, upload module media via `AdminMediaManager`, and set an image `title` (e.g. `Architecture Diagram`).
6. In module markdown content, add token `[[Architecture Diagram]]` and save module.
7. Open learner module page and verify the image renders inline at token position.
8. Verify there is no separate `Module media` block below module content.
9. Verify task media still renders in task section and protected routes still enforce access.
