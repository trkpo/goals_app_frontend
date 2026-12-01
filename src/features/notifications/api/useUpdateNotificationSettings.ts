import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { notificationsKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

type NotificationSettingsUpdate = components['schemas']['NotificationSettingsUpdate'];

export const useUpdateNotificationSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NotificationSettingsUpdate) => {
      try {
        return unwrap(
          await api.PATCH('/api/v1/notifications/settings', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(notificationsKeys.settings, settings);
    },
  });
};
