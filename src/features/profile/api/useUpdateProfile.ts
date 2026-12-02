import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';
import type { MyProfileResult } from './useMyProfile';

export interface UpdateProfileInput {
  nickname?: string;
  avatar_id?: string | null;
  email?: string;
}

export const useUpdateProfile = (etag: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProfileInput): Promise<MyProfileResult> => {
      try {
        const result = await api.PATCH('/api/v1/profiles/me', {
          params: { header: { 'If-Match': etag } },
          body: input,
        });

        return {
          profile: unwrap(result),
          etag: result.response.headers.get('ETag'),
        };
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData<MyProfileResult>(profileKeys.me, data);
    },
  });
};
