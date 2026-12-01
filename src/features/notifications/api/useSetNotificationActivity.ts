import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { notificationsKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

type GoalReminder = components['schemas']['GoalReminder'];

export const useSetNotificationActivity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: GoalReminder) => {
      try {
        return unwrap(
          await api.PUT('/api/v1/notifications/activity', {
            body: input,
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.list });
    },
  });
};
