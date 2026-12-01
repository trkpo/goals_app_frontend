import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';

export interface CreateGoalInput {
  title: string;
  goal_text: string;
  path_text: string;
  expected_result: string;
  planned_end_at: string;
  publish: boolean;
}

export const useCreateGoal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateGoalInput) => {
      try {
        return unwrap(
          await api.POST('/api/v1/goals', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: goalsKeys.all });
    },
  });
};
