/* eslint-disable react-refresh/only-export-components */
import { useEffect } from 'react';
import { createBrowserRouter, Link, Outlet, useNavigate } from 'react-router-dom';

import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import CourseDetailPage from './pages/CourseDetailPage';
import CoursesPage from './pages/CoursesPage';
import LearnPage from './pages/LearnPage';
import AdminCourseFormPage from './pages/admin/AdminCourseFormPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminModulePage from './pages/admin/AdminModulePage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import { useAuthStore } from './stores/auth-store';

function Layout() {
  const { user, isLoading, fetchMe, logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    void fetchMe();
  }, [fetchMe]);

  return (
    <div className="min-h-screen" style={{ background: '#1a1a1a' }}>
      <header className="border-b border-border-light" style={{ background: '#1f1f1f' }}>
        <div className="max-w-[960px] mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <h1 className="text-base font-semibold m-0">
              <Link to="/" className="flex items-center gap-2 text-text-primary no-underline">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-primary" style={{ color: '#cc241d' }}>
                  <path d="M12 2L14.09 8.26L20.9 8.27L15.64 12.14L17.73 18.4L12 14.53L6.27 18.4L8.36 12.14L3.1 8.27L9.91 8.26L12 2Z" fill="currentColor"/>
                </svg>
                <span>Course Product</span>
              </Link>
            </h1>
            <nav className="flex items-center gap-1">
              <Link
                to="/courses"
                className="px-3 py-1.5 rounded-md text-sm text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors no-underline"
              >
                Courses
              </Link>
              {!user && !isLoading && (
                <Link
                  to="/auth"
                  className="px-3 py-1.5 rounded-md text-sm text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors no-underline"
                >
                  Sign In
                </Link>
              )}
              {user?.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="px-3 py-1.5 rounded-md text-sm text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors no-underline"
                >
                  Admin
                </Link>
              )}
            </nav>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-tertiary hidden sm:block">{user.email}</span>
              <button
                type="button"
                onClick={() => { void logout(); navigate('/auth'); }}
                className="px-3 py-1.5 rounded-md text-sm text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors bg-transparent border-none cursor-pointer"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-[960px] mx-auto px-5 py-8 pb-16">
        <Outlet />
      </main>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <CoursesPage />,
      },
      {
        path: 'courses',
        element: <CoursesPage />,
      },
      {
        path: 'courses/:courseId',
        element: <CourseDetailPage />,
      },
      {
        path: 'auth',
        element: <AuthPage />,
      },
      // Protected routes (require auth)
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: 'learn/:courseId/:moduleId',
            element: <LearnPage />,
          },
        ],
      },
      // Admin routes (require ADMIN role)
      {
        element: <AdminRoute />,
        children: [
          {
            path: 'admin',
            element: <AdminDashboard />,
          },
          {
            path: 'admin/users',
            element: <AdminUsersPage />,
          },
          {
            path: 'admin/courses/new',
            element: <AdminCourseFormPage />,
          },
          {
            path: 'admin/courses/:courseId',
            element: <AdminCourseFormPage />,
          },
          {
            path: 'admin/courses/:courseId/modules/:moduleId',
            element: <AdminModulePage />,
          },
        ],
      },
    ],
  },
]);
