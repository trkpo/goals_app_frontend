import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { feedKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

export type FeedSort = 'popular' | 'newest' | 'oldest';
export type FeedResult = components['schemas']['ReflectionResult'] | 'all';

const PAGE_SIZE = 4;

export interface FeedFilter {
  sort: FeedSort;
  result: FeedResult;
}

export const useFeed = ({ sort, result }: FeedFilter) =>
  useInfiniteQuery({
    queryKey: feedKeys.list(sort, result),
    queryFn: async ({ pageParam }) =>
      unwrap(
        await api.GET('/api/v1/feed', {
          params: {
            query: {
              sort,
              result: result === 'all' ? undefined : result,
              limit: PAGE_SIZE,
              cursor: pageParam ?? undefined,
            },
          },
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
  });
