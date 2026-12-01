import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';

export const useDeleteAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        return unwrap(
          await api.DELETE('/api/v1/profiles/me', {
            body: { confirm: true },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: () => {
      sessionStore.setAnonymous();
      queryClient.clear();
    },
  });
};
