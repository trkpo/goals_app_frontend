import { bootstrapSession } from '../api/bootstrapSession';
import { useCurrentUser } from '../api/useCurrentUser';
import { useSession } from './useSession';

export const useAuth = () => {
  const session = useSession();
  const currentUser = useCurrentUser();

  return {
    status: session.status,
    user: currentUser.data,
    sessionExpired: session.sessionExpired,
    isAuthenticated: session.status === 'authenticated',
    isLoading: session.status === 'loading' || currentUser.isLoading,
    retry: bootstrapSession,
    currentUser,
  };
};
