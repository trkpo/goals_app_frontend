import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';

export const useGoal = (goalId?: string) =>
  useQuery({
    queryKey: goalsKeys.detail(goalId ?? ''),
    queryFn: async () => {
      const result = await api.GET('/api/v1/goals/{goal_id}', {
        params: { path: { goal_id: goalId ?? '' } },
        // The goal ETag does not change after publishing its reflection, so a
        // conditional browser request would keep the pre-publication body.
        cache: 'no-store',
      });

      return {
        goal: unwrap(result),
        etag: result.response.headers.get('ETag'),
      };
    },
    enabled: Boolean(goalId),
  });
