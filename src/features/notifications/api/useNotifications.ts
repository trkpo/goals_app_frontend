import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { notificationsKeys } from '@/shared/api/queryKeys';

export const useNotifications = () =>
  useQuery({
    queryKey: notificationsKeys.list,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/notifications', {
          params: { query: { limit: 20 } },
        }),
      ),
  });
