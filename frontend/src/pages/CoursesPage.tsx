import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Card from '../components/Card';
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
      <div className="text-center py-20">
        <h2 className="text-xl font-semibold mb-2">No courses yet</h2>
        <p className="text-text-secondary">Check back soon for new courses.</p>
      </div>
    );
  }

  return (
    <section>
      <h2 className="text-2xl font-semibold mb-6">Courses</h2>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <Card
            key={course.id}
            interactive
            onClick={() => navigate(`/courses/${course.id}`)}
            className="flex flex-col gap-3"
          >
            <h3 className="text-lg font-semibold">{course.title}</h3>
            <p className="text-sm text-text-secondary line-clamp-3 flex-1">
              {course.description}
            </p>
            <span className="text-sm text-primary font-medium">
              View details →
            </span>
          </Card>
        ))}
      </div>
    </section>
  );
}
