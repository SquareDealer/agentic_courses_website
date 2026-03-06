import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import AdminMediaManager from '../../components/AdminMediaManager';
import Button from '../../components/Button';
import Input from '../../components/Input';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import {
  ApiError,
  createCourse,
  createModule,
  deleteCourse,
  deleteModule,
  getAdminCourse,
  updateCourse,
} from '../../lib/api';
import type {
  AdminCourseDetail,
  CreateCourseDto,
  CreateModuleDto,
  UpdateCourseDto,
} from '../../types';

export default function AdminCourseFormPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const isNew = !courseId || courseId === 'new';

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [demoModuleId, setDemoModuleId] = useState('');

  // Course detail (for editing — contains modules)
  const [course, setCourse] = useState<AdminCourseDetail | null>(null);

  // Module creation
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleOrder, setModuleOrder] = useState(1);
  const [moduleContent, setModuleContent] = useState('');
  const [moduleCreating, setModuleCreating] = useState(false);

  // Delete module
  const [deleteModuleId, setDeleteModuleId] = useState<string | null>(null);
  const [deletingModule, setDeletingModule] = useState(false);

  useEffect(() => {
    if (isNew) return;

    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const detail = await getAdminCourse(courseId!);

        if (!cancelled) {
          setCourse(detail);
          setTitle(detail.title);
          setDescription(detail.description);
          setIsPublished(detail.isPublished);
          setDemoModuleId(detail.demoModuleId ?? '');
        }
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load course');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [courseId, isNew]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setTitleError(null);
    setSuccess(null);

    try {
      if (isNew) {
        const dto: CreateCourseDto = {
          title,
          description,
          isPublished,
          demoModuleId: demoModuleId || null,
        };
        const created = await createCourse(dto);
        navigate(`/admin/courses/${created.id}`, { replace: true });
      } else {
        const dto: UpdateCourseDto = {
          title,
          description,
          isPublished,
          demoModuleId: demoModuleId || null,
        };
        await updateCourse(courseId!, dto);
        setSuccess('Course updated successfully.');
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.message.toLowerCase().includes('title')) {
        setTitleError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Save failed');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId) return;
    setModuleCreating(true);
    setError(null);

    try {
      const dto: CreateModuleDto = {
        title: moduleTitle,
        order: moduleOrder,
        contentMarkdown: moduleContent,
      };
      await createModule(courseId, dto);

      // Refresh course detail
      const detail = await getAdminCourse(courseId);
      setCourse(detail);

      setShowModuleForm(false);
      setModuleTitle('');
      setModuleOrder((detail.modules.length ?? 0) + 1);
      setModuleContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create module');
    } finally {
      setModuleCreating(false);
    }
  }

  async function handleDeleteModule() {
    if (!deleteModuleId || !courseId) return;
    setDeletingModule(true);
    try {
      await deleteModule(deleteModuleId);
      const detail = await getAdminCourse(courseId);
      setCourse(detail);
      setDeleteModuleId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete module');
    } finally {
      setDeletingModule(false);
    }
  }

  async function handleDeleteCourse() {
    if (isNew || !courseId) return;
    try {
      await deleteCourse(courseId);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <section className="max-w-3xl">
      <h2 className="text-2xl font-semibold mb-6">
        {isNew ? 'New Course' : `Edit: ${course?.title ?? ''}`}
      </h2>

      <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4 mb-8">
        <Input
          label="Title"
          value={title}
          onChange={(e) => { setTitle(e.target.value); setTitleError(null); }}
          placeholder="Course title"
          required
          error={titleError ?? undefined}
        />

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor="desc">
            Description
          </label>
          <textarea
            id="desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Course description"
            rows={4}
            required
            className="rounded-md border border-border-medium px-3 py-2.5 text-sm bg-surface placeholder:text-text-tertiary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-vertical"
          />
        </div>

        <Input
          label="Demo Module ID (optional)"
          value={demoModuleId}
          onChange={(e) => setDemoModuleId(e.target.value)}
          placeholder="UUID of the demo module"
        />

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="rounded border-border-medium text-primary focus:ring-primary"
          />
          Published
        </label>

        {error && (
          <p className="text-sm text-error bg-red-50 rounded-md p-3 border border-red-200">
            {error}
          </p>
        )}

        {success && (
          <p className="text-sm text-success bg-emerald-50 rounded-md p-3 border border-emerald-200">
            {success}
          </p>
        )}

        <div className="flex gap-3">
          <Button type="submit" loading={saving}>
            {isNew ? 'Create Course' : 'Save Changes'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin')}
          >
            Back
          </Button>
          {!isNew && (
            <Button
              type="button"
              variant="danger"
              onClick={() => void handleDeleteCourse()}
            >
              Delete Course
            </Button>
          )}
        </div>
      </form>

      {/* Modules list — only for existing courses */}
      {!isNew && course && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold">
              Modules ({course.modules.length})
            </h3>
            <Button
              variant="secondary"
              onClick={() => {
                setShowModuleForm(true);
                setModuleOrder(course.modules.length + 1);
              }}
            >
              + Add Module
            </Button>
          </div>

          {course.modules.length === 0 && (
            <p className="text-text-secondary">No modules yet.</p>
          )}

          <div className="flex flex-col gap-2">
            {course.modules.map((mod) => (
              <div
                key={mod.id}
                className="flex items-center justify-between rounded-lg border border-border-light p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-neutral text-xs font-semibold text-text-secondary">
                    {mod.order}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <Link
                      to={`/admin/courses/${courseId}/modules/${mod.id}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {mod.title}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-text-tertiary font-mono select-all">
                        {mod.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => void navigator.clipboard.writeText(mod.id)}
                        className="text-xs text-text-tertiary hover:text-primary bg-transparent border-none cursor-pointer p-0"
                        title="Copy UUID"
                      >
                        copy
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    onClick={() =>
                      navigate(`/admin/courses/${courseId}/modules/${mod.id}`)
                    }
                    className="text-xs"
                  >
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => setDeleteModuleId(mod.id)}
                    className="text-xs"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Inline module creation form */}
          {showModuleForm && (
            <form
              onSubmit={(e) => void handleCreateModule(e)}
              className="mt-4 p-4 border border-border-light rounded-lg flex flex-col gap-3"
            >
              <h4 className="font-semibold">New Module</h4>
              <Input
                label="Title"
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                required
              />
              <Input
                label="Order"
                type="number"
                value={String(moduleOrder)}
                onChange={(e) => setModuleOrder(Number(e.target.value))}
                min={1}
                required
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium" htmlFor="mcontent">
                  Content (Markdown)
                </label>
                <textarea
                  id="mcontent"
                  value={moduleContent}
                  onChange={(e) => setModuleContent(e.target.value)}
                  rows={6}
                  required
                  className="rounded-md border border-border-medium px-3 py-2.5 text-sm bg-surface font-mono placeholder:text-text-tertiary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-vertical"
                />
              </div>
              <div className="flex gap-3">
                <Button type="submit" loading={moduleCreating}>
                  Create Module
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowModuleForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}

          <Modal
            open={!!deleteModuleId}
            onClose={() => setDeleteModuleId(null)}
            title="Delete Module"
            confirmLabel="Delete"
            confirmVariant="danger"
            onConfirm={() => void handleDeleteModule()}
            loading={deletingModule}
          >
            <p>Are you sure you want to delete this module?</p>
          </Modal>
        </section>
      )}

      {!isNew && courseId ? (
        <div className="mt-8">
          <AdminMediaManager
            targetType="COURSE"
            targetId={courseId}
            title="Course Media"
          />
        </div>
      ) : null}
    </section>
  );
}
