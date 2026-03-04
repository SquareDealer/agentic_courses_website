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
    <div className="max-w-[960px] mx-auto px-5 py-8 pb-12 font-sans leading-normal">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold mb-2">
            <Link to="/" className="text-text-primary no-underline hover:text-primary">
              Course Product
            </Link>
          </h1>
          <nav className="flex gap-3 flex-wrap text-sm">
            <Link to="/courses" className="text-primary hover:underline">
              Courses
            </Link>
            {!user && !isLoading && (
              <Link to="/auth" className="text-primary hover:underline">
                Sign In
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link to="/admin" className="text-primary hover:underline">
                Admin
              </Link>
            )}
          </nav>
        </div>

        {user && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-text-secondary">{user.email}</span>
            <button
              type="button"
              onClick={() => { void logout(); navigate('/auth'); }}
              className="text-primary hover:underline bg-transparent border-none cursor-pointer text-sm"
            >
              Logout
            </button>
          </div>
        )}
      </header>

      <Outlet />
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
