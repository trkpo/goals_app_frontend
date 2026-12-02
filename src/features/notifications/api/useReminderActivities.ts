import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { unwrap } from '@/shared/api/errors';
import { notificationsKeys } from '@/shared/api/queryKeys';

export const useReminderActivities = () =>
  useQuery({
    queryKey: notificationsKeys.activity,
    queryFn: async () => unwrap(await api.GET('/api/v1/notifications/activity')),
  });
