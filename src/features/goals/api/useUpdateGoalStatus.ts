import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

type ReflectionInput = components['schemas']['ReflectionInput'];

export interface UpdateGoalStatusInput {
  status: 'active' | 'completed';
  reflection?: ReflectionInput;
}

export const useUpdateGoalStatus = (goalId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateGoalStatusInput) => {
      try {
        return unwrap(
          await api.PATCH('/api/v1/goals/{goal_id}/status', {
            params: { path: { goal_id: goalId } },
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: goalsKeys.detail(goalId) });
      void queryClient.invalidateQueries({ queryKey: goalsKeys.all });
    },
  });
};
