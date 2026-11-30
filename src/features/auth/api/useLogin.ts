import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { authKeys } from '@/shared/api/queryKeys';
import { sessionStore } from '../model/sessionStore';

export interface LoginInput {
  email: string;
  password: string;
}

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      try {
        return unwrap(
          await api.POST('/api/v1/identity/auth/login', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: (response) => {
      sessionStore.setSession(response.access_token);
      queryClient.removeQueries({ queryKey: authKeys.currentUser });
    },
  });
};
