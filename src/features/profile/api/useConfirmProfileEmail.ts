import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';
import type { MyProfileResult } from './useMyProfile';

export const useConfirmProfileEmail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (code: string): Promise<MyProfileResult> => {
      try {
        const result = await api.POST('/api/v1/profiles/me/email/confirm', {
          body: { code },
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
