import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logoutSession } from './logoutSession';

export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutSession,
    onSettled: () => {
      queryClient.clear();
    },
  });
};
