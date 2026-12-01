import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { notificationsKeys } from '@/shared/api/queryKeys';

export const useNotificationSettings = () =>
  useQuery({
    queryKey: notificationsKeys.settings,
    queryFn: async () => unwrap(await api.GET('/api/v1/notifications/settings')),
  });
