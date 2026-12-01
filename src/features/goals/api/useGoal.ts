import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';

export const useGoal = (goalId?: string) =>
  useQuery({
    queryKey: goalsKeys.detail(goalId ?? ''),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/goals/{goal_id}', {
          params: { path: { goal_id: goalId ?? '' } },
        }),
      ),
    enabled: Boolean(goalId),
  });
