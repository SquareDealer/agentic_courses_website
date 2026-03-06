import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

import LoadingSpinner from './LoadingSpinner';
import { useAuthStore } from '../stores/auth-store';

export default function AdminRoute() {
  const { user, isLoading, fetchMe } = useAuthStore();

  useEffect(() => {
    if (!user && isLoading) {
      void fetchMe();
    }
  }, [user, isLoading, fetchMe]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.role !== 'ADMIN') {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
        <p className="text-text-secondary">
          You need administrator privileges to access this page.
        </p>
      </div>
    );
  }

  return <Outlet />;
}
