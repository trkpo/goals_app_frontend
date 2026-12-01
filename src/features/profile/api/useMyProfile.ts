import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';

export const useMyProfile = () =>
  useQuery({
    queryKey: profileKeys.me,
    queryFn: async () => unwrap(await api.GET('/api/v1/profiles/me')),
  });
