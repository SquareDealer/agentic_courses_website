import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import Badge from '../../components/Badge';
import Button from '../../components/Button';
import ErrorBlock from '../../components/ErrorBlock';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { deleteCourse, getAdminCourses } from '../../lib/api';
import type { AdminCourse } from '../../types';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminCourse | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setCourses(await getAdminCourses());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCourse(deleteTarget.id);
      setCourses((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Admin — Courses</h2>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => navigate('/admin/users')}>
            Users
          </Button>
          <Button onClick={() => navigate('/admin/courses/new')}>
            + New Course
          </Button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {error && <ErrorBlock message={error} onRetry={() => void load()} />}

      {!loading && !error && courses.length === 0 && (
        <p className="text-text-secondary py-12 text-center">
          No courses created yet.
        </p>
      )}

      {!loading && courses.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border-light text-left">
                <th className="py-3 pr-4 font-medium text-text-secondary">Title</th>
                <th className="py-3 pr-4 font-medium text-text-secondary">Status</th>
                <th className="py-3 pr-4 font-medium text-text-secondary">Created</th>
                <th className="py-3 font-medium text-text-secondary text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.id} className="border-b border-border-light">
                  <td className="py-3 pr-4">
                    <Link
                      to={`/admin/courses/${course.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {course.title}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={course.isPublished ? 'success' : 'neutral'}>
                      {course.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-text-secondary">
                    {new Date(course.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        onClick={() => navigate(`/admin/courses/${course.id}`)}
                        className="text-xs"
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => setDeleteTarget(course)}
                        className="text-xs"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Course"
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={() => void handleDelete()}
        loading={deleting}
      >
        <p>
          Are you sure you want to delete{' '}
          <strong>{deleteTarget?.title}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </section>
  );
}
