import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';

export const usePublicProfile = (userId: string) =>
  useQuery({
    queryKey: profileKeys.public(userId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/profiles/{user_id}', {
          params: { path: { user_id: userId } },
        }),
      ),
    enabled: Boolean(userId),
  });
