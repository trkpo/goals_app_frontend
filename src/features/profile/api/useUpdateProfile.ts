import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { profileKeys } from '@/shared/api/queryKeys';

export interface UpdateProfileInput {
  nickname?: string;
  avatar_id?: string;
  email?: string;
}

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => {
      try {
        return unwrap(
          await api.PATCH('/api/v1/profiles/me', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me, profile);
    },
  });
};
