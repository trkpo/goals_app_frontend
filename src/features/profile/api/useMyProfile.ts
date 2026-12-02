import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

type MyProfile = components['schemas']['MyProfile'];

export interface MyProfileResult {
  profile: MyProfile;
  etag?: string | null;
}

export const useMyProfile = () =>
  useQuery({
    queryKey: profileKeys.me,
    queryFn: async (): Promise<MyProfileResult> => {
      const result = await api.GET('/api/v1/profiles/me', {
        cache: 'no-store',
      });

      return {
        profile: unwrap(result),
        etag: result.response.headers.get('ETag'),
      };
    },
  });
