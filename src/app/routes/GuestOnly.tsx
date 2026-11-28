import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/model/useAuth';
import { PageLoader } from '@/shared/ui/PageLoader/PageLoader';

export const GuestOnly = () => {
  const { status, isLoading } = useAuth();

  if (status === 'loading' || isLoading) {
    return <PageLoader />;
  }

  if (status === 'authenticated') {
    return <Navigate to="/goals" replace />;
  }

  return <Outlet />;
};
