import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import Button from '../components/Button';
import ErrorBlock from '../components/ErrorBlock';
import LoadingSpinner from '../components/LoadingSpinner';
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
    <section className="max-w-3xl">
      <h2 className="text-3xl font-semibold mb-3">{course.title}</h2>
      <p className="text-text-secondary mb-8 leading-relaxed">
        {course.description}
      </p>

      {/* Demo CTA */}
      {!user && (
        <div className="mb-8 p-4 bg-neutral rounded-lg border border-border-light">
          <p className="text-sm text-text-secondary mb-3">
            Sign in to start learning this course.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </div>
      )}

      {user && course.demoModuleId && (
        <div className="mb-8">
          <Button onClick={() => void handleStartDemo()} loading={demoLoading}>
            Start Demo
          </Button>
          {demoError && (
            <p className="text-sm text-error mt-2">{demoError}</p>
          )}
        </div>
      )}

      {/* Modules list */}
      <h3 className="text-xl font-semibold mb-4">
        Modules ({course.modules.length})
      </h3>

      {course.modules.length === 0 ? (
        <p className="text-text-secondary">No modules available yet.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {course.modules.map((mod) => (
            <li key={mod.id}>
              <Link
                to={user ? `/learn/${courseId}/${mod.id}` : '/auth'}
                className="flex items-center gap-3 rounded-lg border border-border-light p-4 hover:border-border-medium hover:bg-neutral/50 transition-colors"
              >
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-white text-sm font-semibold">
                  {mod.order}
                </span>
                <span className="text-sm font-medium">{mod.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
