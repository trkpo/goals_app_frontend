import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { feedKeys, goalsKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

type Goal = components['schemas']['Goal'];

interface GoalDetailCache {
  goal: Goal;
  etag?: string | null;
}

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
    onSuccess: (publication) => {
      // Publishing does not change the goal version, so a refetch keeps the
      // old cached body. Apply the new publication to the cached goal instead.
      queryClient.setQueryData<GoalDetailCache>(goalsKeys.detail(goalId), (current) => {
        if (!current?.goal.reflection) {
          return current;
        }

        return {
          ...current,
          goal: {
            ...current.goal,
            reflection: {
              ...current.goal.reflection,
              publication_id: publication.publication_id,
            },
          },
        };
      });
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
    },
  });
};
