import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

import LoadingSpinner from './LoadingSpinner';
import { useAuthStore } from '../stores/auth-store';

export default function ProtectedRoute() {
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

  return <Outlet />;
}
