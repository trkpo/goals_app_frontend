import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrapVoid } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';

export const useDeleteGoal = (goalId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        unwrapVoid(
          await api.DELETE('/api/v1/goals/{goal_id}', {
            params: { path: { goal_id: goalId } },
            body: { confirm: true },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: goalsKeys.detail(goalId) });
      void queryClient.invalidateQueries({ queryKey: goalsKeys.all });
    },
  });
};
