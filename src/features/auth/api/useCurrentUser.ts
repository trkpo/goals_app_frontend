import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { authKeys } from '@/shared/api/queryKeys';
import { useSession } from '../model/useSession';

const CURRENT_USER_STALE_TIME = 5 * 60_000;

export const useCurrentUser = () => {
  const session = useSession();

  return useQuery({
    queryKey: authKeys.currentUser,
    queryFn: async () => unwrap(await api.GET('/api/v1/identity/users/me')),
    enabled: session.status === 'authenticated',
    staleTime: CURRENT_USER_STALE_TIME,
  });
};
