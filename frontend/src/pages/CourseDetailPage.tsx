import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import Button from '../components/Button';
import ErrorBlock from '../components/ErrorBlock';
import LoadingSpinner from '../components/LoadingSpinner';
import MediaList from '../components/MediaList';
import { ApiError, getCourse, startDemo } from '../lib/api';
import { useAuthStore } from '../stores/auth-store';
import type { CourseDetail } from '../types';

export default function CourseDetailPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const data = await getCourse(courseId!);
        if (!cancelled) setCourse(data);
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setError('Course not found.');
          } else {
            setError(err instanceof Error ? err.message : 'Failed to load course');
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [courseId]);

  async function handleStartDemo() {
    if (!courseId) return;
    setDemoLoading(true);
    setDemoError(null);

    try {
      await startDemo(courseId);
      // Navigate to first module after demo is granted
      if (course?.modules.length) {
        navigate(`/learn/${courseId}/${course.modules[0].id}`);
      } else {
        // Reload to reflect access change
        window.location.reload();
      }
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Failed to start demo');
    } finally {
      setDemoLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <ErrorBlock
        message={error ?? 'Course not found'}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <section className="max-w-2xl">
      {/* Back breadcrumb */}
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-xs text-text-tertiary hover:text-text-secondary transition-colors no-underline mb-6"
      >
        ← All courses
      </Link>

      {/* Course header */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-text-primary mb-3">{course.title}</h2>
        <p className="text-sm text-text-secondary leading-relaxed">
          {course.description}
        </p>
      </div>

      <div className="mb-8">
        <MediaList title="Course media" items={course.media} compact />
      </div>

      {/* Sign-in CTA */}
      {!user && (
        <div className="mb-8 flex items-center justify-between gap-4 rounded-xl border border-border-light bg-surface p-4">
          <p className="text-sm text-text-secondary m-0">
            Sign in to start learning this course.
          </p>
          <Button onClick={() => navigate('/auth')} className="shrink-0">Sign In</Button>
        </div>
      )}

      {/* Demo CTA */}
      {user && course.demoModuleId && (
        <div className="mb-8">
          <Button onClick={() => void handleStartDemo()} loading={demoLoading}>
            Start Demo
          </Button>
          {demoError && (
            <p className="text-xs text-error mt-2">{demoError}</p>
          )}
        </div>
      )}

      {/* Modules list */}
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-primary">
          Modules
        </h3>
        <span className="text-xs text-text-tertiary">{course.modules.length} total</span>
      </div>

      {course.modules.length === 0 ? (
        <p className="text-sm text-text-tertiary">No modules available yet.</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {course.modules.map((mod) => (
            <li key={mod.id}>
              <Link
                to={user ? `/learn/${courseId}/${mod.id}` : '/auth'}
                className="flex items-center gap-3 rounded-xl border border-border-light bg-surface p-4 hover:border-border-medium hover:bg-surface-alt transition-all no-underline group"
              >
                <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-surface-alt border border-border-light text-xs font-semibold text-text-secondary group-hover:border-primary group-hover:text-primary transition-colors shrink-0">
                  {mod.order}
                </span>
                <span className="text-sm font-medium text-text-primary flex-1">{mod.title}</span>
                <span className="text-text-tertiary group-hover:text-primary transition-colors text-xs">→</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
