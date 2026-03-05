import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import ErrorBlock from '../components/ErrorBlock';
import LoadingSpinner from '../components/LoadingSpinner';
import { getCourses } from '../lib/api';
import type { CourseSummary } from '../types';

export default function CoursesPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const data = await getCourses();
        if (!cancelled) setCourses(data);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : 'Failed to load courses');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return <ErrorBlock message={error} onRetry={() => window.location.reload()} />;
  }

  if (courses.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="text-4xl mb-4 opacity-20">✦</div>
        <h2 className="text-lg font-semibold mb-2 text-text-primary">No courses yet</h2>
        <p className="text-sm text-text-tertiary">Check back soon for new courses.</p>
      </div>
    );
  }

  return (
    <section>
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-text-primary mb-1">Courses</h2>
        <p className="text-sm text-text-tertiary">{courses.length} course{courses.length !== 1 ? 's' : ''} available</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <button
            key={course.id}
            type="button"
            onClick={() => navigate(`/courses/${course.id}`)}
            className="text-left flex flex-col gap-3 rounded-xl border border-border-light bg-surface p-5 hover:border-border-medium hover:bg-surface-alt transition-all cursor-pointer shadow-subtle group"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-text-primary leading-snug">{course.title}</h3>
              <span className="text-text-tertiary group-hover:text-primary transition-colors text-xs mt-0.5 shrink-0">→</span>
            </div>
            <p className="text-xs text-text-tertiary line-clamp-3 flex-1 leading-relaxed">
              {course.description}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
