import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrapVoid } from '@/shared/api/errors';

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export const useChangePassword = () =>
  useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      try {
        unwrapVoid(
          await api.PUT('/api/v1/profiles/me/password', {
            body: {
              current_password: input.currentPassword,
              new_password: input.newPassword,
            },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
