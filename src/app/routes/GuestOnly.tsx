import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/model/useAuth';
import { SessionUnavailablePage } from '@/features/auth/ui/SessionUnavailablePage';
import { PageLoader } from '@/shared/components/PageLoader/PageLoader';
export const GuestOnly = () => {
  const { status, isLoading } = useAuth();
  if (status === 'loading' || isLoading) {
    return <PageLoader />;
  }
  if (status === 'unavailable') {
    return <SessionUnavailablePage />;
  }
  if (status === 'authenticated') {
    return <Navigate to="/goals" replace />;
  }
  return <Outlet />;
};
