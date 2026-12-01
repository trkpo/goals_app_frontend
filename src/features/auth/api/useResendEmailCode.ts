import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';

export const useResendEmailCode = () =>
  useMutation({
    mutationFn: async (email: string) => {
      try {
        return unwrap(
          await api.POST('/api/v1/identity/email/confirm/resend', {
            body: { email },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
