import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/model/useAuth';
import { SessionUnavailablePage } from '@/features/auth/ui/SessionUnavailablePage';
import { PageLoader } from '@/shared/components/PageLoader/PageLoader';
export const RequireAuth = () => {
  const { status, isLoading } = useAuth();
  const location = useLocation();
  if (status === 'loading' || isLoading) {
    return <PageLoader />;
  }
  if (status === 'unavailable') {
    return <SessionUnavailablePage />;
  }
  if (status !== 'authenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
};
