import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';

export interface VerifyResetCodeInput {
  email: string;
  code: string;
}

export const useVerifyResetCode = () =>
  useMutation({
    mutationFn: async (input: VerifyResetCodeInput) => {
      try {
        return unwrap(
          await api.POST('/api/v1/identity/password/verify', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
