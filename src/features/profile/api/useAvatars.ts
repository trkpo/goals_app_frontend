import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';

export const useAvatars = () =>
  useQuery({
    queryKey: profileKeys.avatars,
    queryFn: async () => unwrap(await api.GET('/api/v1/profiles/avatars')),
    retry: false,
    staleTime: 10 * 60_000,
  });
