import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';

export interface ConfirmEmailInput {
  email: string;
  code: string;
}

export const useConfirmEmail = () =>
  useMutation({
    mutationFn: async (input: ConfirmEmailInput) => {
      try {
        return unwrap(
          await api.POST('/api/v1/identity/email/confirm', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
