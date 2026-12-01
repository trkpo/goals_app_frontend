import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';

export const useRequestPasswordReset = () =>
  useMutation({
    mutationFn: async (email: string) => {
      try {
        return unwrap(
          await api.POST('/api/v1/identity/password/request', {
            body: { email },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
