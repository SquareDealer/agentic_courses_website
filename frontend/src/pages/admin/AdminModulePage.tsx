import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import AdminMediaManager from '../../components/AdminMediaManager';
import Button from '../../components/Button';
import ErrorBlock from '../../components/ErrorBlock';
import Input from '../../components/Input';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import {
  createTask,
  deleteModule,
  deleteTask,
  getAdminModule,
  updateModule,
  updateTask,
} from '../../lib/api';
import type {
  CreateTaskDto,
  ModuleRecord,
  UpdateModuleDto,
  UpdateTaskDto,
} from '../../types';

export default function AdminModulePage() {
  const { courseId, moduleId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [mod, setMod] = useState<ModuleRecord | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [order, setOrder] = useState(1);
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [finalTaskId, setFinalTaskId] = useState('');

  // Task creation
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPrompt, setTaskPrompt] = useState('');
  const [taskRubric, setTaskRubric] = useState('');
  const [taskCreating, setTaskCreating] = useState(false);

  // Task editing
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskPrompt, setEditTaskPrompt] = useState('');
  const [editTaskRubric, setEditTaskRubric] = useState('');
  const [taskSaving, setTaskSaving] = useState(false);

  // Delete task
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);

  async function loadModule() {
    if (!moduleId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminModule(moduleId);
      setMod(data);
      setTitle(data.title);
      setOrder(data.order);
      setContentMarkdown(data.contentMarkdown);
      setFinalTaskId(data.finalTaskId ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load module');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadModule(); }, [moduleId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!moduleId) return;
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const dto: UpdateModuleDto = {
        title,
        order,
        contentMarkdown,
        finalTaskId: finalTaskId || null,
      };
      await updateModule(moduleId, dto);
      setSuccess('Module updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteModule() {
    if (!moduleId) return;
    try {
      await deleteModule(moduleId);
      navigate(`/admin/courses/${courseId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!moduleId) return;
    setTaskCreating(true);
    setError(null);
    try {
      const dto: CreateTaskDto = {
        title: taskTitle,
        taskType: 'SPEC_MD',
        promptMarkdown: taskPrompt,
        rubricMarkdown: taskRubric,
      };
      await createTask(moduleId, dto);
      await loadModule();
      setShowTaskForm(false);
      setTaskTitle('');
      setTaskPrompt('');
      setTaskRubric('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setTaskCreating(false);
    }
  }

  function startEditTask(task: ModuleRecord['tasks'][number]) {
    setEditingTaskId(task.id);
    setEditTaskTitle(task.title);
    setEditTaskPrompt('');
    setEditTaskRubric('');
  }

  async function handleSaveTask(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTaskId) return;
    setTaskSaving(true);
    setError(null);
    try {
      const dto: UpdateTaskDto = { title: editTaskTitle };
      if (editTaskPrompt) dto.promptMarkdown = editTaskPrompt;
      if (editTaskRubric) dto.rubricMarkdown = editTaskRubric;
      await updateTask(editingTaskId, dto);
      await loadModule();
      setEditingTaskId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setTaskSaving(false);
    }
  }

  async function handleDeleteTask() {
    if (!deleteTaskId) return;
    setDeletingTask(true);
    try {
      await deleteTask(deleteTaskId);
      await loadModule();
      setDeleteTaskId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    } finally {
      setDeletingTask(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error && !mod) {
    return <ErrorBlock message={error} onRetry={() => void loadModule()} />;
  }

  return (
    <section className="max-w-3xl">
      <h2 className="text-2xl font-semibold mb-6">
        Edit Module: {mod?.title}
      </h2>

      <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4 mb-8">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <Input
          label="Order"
          type="number"
          value={String(order)}
          onChange={(e) => setOrder(Number(e.target.value))}
          min={1}
          required
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="content-md">
            Content (Markdown)
          </label>
          <p className="text-xs text-text-tertiary m-0">
            Для вставки картинки из module media используйте формат: [[image title]]
          </p>
          <textarea
            id="content-md"
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
            rows={10}
            required
            className="rounded-md border border-border-medium px-3 py-2.5 text-sm bg-surface font-mono placeholder:text-text-tertiary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-vertical"
          />
        </div>
        <Input
          label="Final Task ID (optional)"
          value={finalTaskId}
          onChange={(e) => setFinalTaskId(e.target.value)}
          placeholder="UUID of the final task"
        />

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
            Save Changes
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/admin/courses/${courseId}`)}
          >
            Back
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => void handleDeleteModule()}
          >
            Delete Module
          </Button>
        </div>
      </form>

      {/* Tasks */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold">
            Tasks ({mod?.tasks.length ?? 0})
          </h3>
          <Button variant="secondary" onClick={() => setShowTaskForm(true)}>
            + Add Task
          </Button>
        </div>

        {mod?.tasks.length === 0 && (
          <p className="text-text-secondary">No tasks yet.</p>
        )}

        <div className="flex flex-col gap-2">
          {mod?.tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between rounded-lg border border-border-light p-3"
            >
              {editingTaskId === task.id ? (
                <form
                  onSubmit={(e) => void handleSaveTask(e)}
                  className="flex-1 flex flex-col gap-2"
                >
                  <Input
                    value={editTaskTitle}
                    onChange={(e) => setEditTaskTitle(e.target.value)}
                    placeholder="Task title"
                    required
                  />
                  <div className="flex gap-2">
                    <Button type="submit" loading={taskSaving} className="text-xs">
                      Save
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setEditingTaskId(null)}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <span className="text-sm font-medium">{task.title}</span>
                    <span className="ml-2 text-xs text-text-tertiary font-mono">
                      {task.taskType}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => startEditTask(task)}
                      className="text-xs"
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => setDeleteTaskId(task.id)}
                      className="text-xs"
                    >
                      Delete
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Task creation form */}
        {showTaskForm && (
          <form
            onSubmit={(e) => void handleCreateTask(e)}
            className="mt-4 p-4 border border-border-light rounded-lg flex flex-col gap-3"
          >
            <h4 className="font-semibold">New Task</h4>
            <Input
              label="Title"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium" htmlFor="task-prompt">
                Prompt (Markdown)
              </label>
              <textarea
                id="task-prompt"
                value={taskPrompt}
                onChange={(e) => setTaskPrompt(e.target.value)}
                rows={6}
                required
                className="rounded-md border border-border-medium px-3 py-2.5 text-sm bg-surface font-mono placeholder:text-text-tertiary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-vertical"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium" htmlFor="task-rubric">
                Rubric (Markdown)
              </label>
              <textarea
                id="task-rubric"
                value={taskRubric}
                onChange={(e) => setTaskRubric(e.target.value)}
                rows={6}
                required
                className="rounded-md border border-border-medium px-3 py-2.5 text-sm bg-surface font-mono placeholder:text-text-tertiary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none resize-vertical"
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" loading={taskCreating}>
                Create Task
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowTaskForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        <Modal
          open={!!deleteTaskId}
          onClose={() => setDeleteTaskId(null)}
          title="Delete Task"
          confirmLabel="Delete"
          confirmVariant="danger"
          onConfirm={() => void handleDeleteTask()}
          loading={deletingTask}
        >
          <p>Are you sure you want to delete this task?</p>
        </Modal>
      </section>

      {moduleId ? (
        <div className="mt-8">
          <AdminMediaManager
            targetType="MODULE"
            targetId={moduleId}
            title="Module Media"
          />
        </div>
      ) : null}

      {mod?.tasks.map((task) => (
        <div key={`task-media-${task.id}`} className="mt-6">
          <AdminMediaManager
            targetType="TASK"
            targetId={task.id}
            title={`Task Media: ${task.title}`}
          />
        </div>
      ))}
    </section>
  );
}
