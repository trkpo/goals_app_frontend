import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';

export const usePublishGoal = (goalId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        return unwrap(
          await api.POST('/api/v1/feed/publications', {
            body: { goal_id: goalId },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: goalsKeys.detail(goalId) });
    },
  });
};
