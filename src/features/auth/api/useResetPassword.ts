import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrapVoid } from '@/shared/api/errors';

export interface ResetPasswordInput {
  resetToken: string;
  newPassword: string;
}

export const useResetPassword = () =>
  useMutation({
    mutationFn: async (input: ResetPasswordInput) => {
      try {
        unwrapVoid(
          await api.POST('/api/v1/identity/password/reset', {
            body: {
              reset_token: input.resetToken,
              new_password: input.newPassword,
            },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
