import { useMutation } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';

export interface RegisterInput {
  email: string;
  password: string;
}

export const useRegister = () =>
  useMutation({
    mutationFn: async (input: RegisterInput) => {
      try {
        return unwrap(
          await api.POST('/api/v1/identity/auth/register', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
  });
