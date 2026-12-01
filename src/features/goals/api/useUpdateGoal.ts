import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';

export interface UpdateGoalInput {
  title?: string;
  goal_text?: string;
  path_text?: string;
  expected_result?: string;
  planned_end_at?: string;
}

export const useUpdateGoal = (goalId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateGoalInput) => {
      try {
        return unwrap(
          await api.PATCH('/api/v1/goals/{goal_id}', {
            params: { path: { goal_id: goalId } },
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: (goal) => {
      queryClient.setQueryData(goalsKeys.detail(goalId), goal);
      void queryClient.invalidateQueries({ queryKey: goalsKeys.all });
    },
  });
};
