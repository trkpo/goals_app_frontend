import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { goalsKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

export type GoalStatus = components['schemas']['GoalStatus'];
export type GoalStatusFilter = GoalStatus | 'all';
export type GoalsSort = 'created_desc' | 'created_asc';

const PAGE_SIZE = 6;

export interface GoalsFilter {
  status: GoalStatusFilter;
  sort: GoalsSort;
}

export const useGoals = ({ status, sort }: GoalsFilter) =>
  useInfiniteQuery({
    queryKey: goalsKeys.list(status, sort),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await api.GET('/api/v1/goals', {
          params: {
            query: {
              status: status === 'all' ? undefined : [status],
              sort,
              limit: PAGE_SIZE,
              cursor: pageParam ?? undefined,
            },
          },
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
  });
