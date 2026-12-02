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
    onSuccess: (saved) => {
      queryClient.setQueryData<{ items: GoalReminder[] }>(notificationsKeys.activity, (current) => {
        if (!current) {
          return { items: [saved] };
        }

        const exists = current.items.some((item) => item.goal_id === saved.goal_id);

        return {
          items: exists
            ? current.items.map((item) => (item.goal_id === saved.goal_id ? saved : item))
            : [...current.items, saved],
        };
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationsKeys.list });
    },
  });
};
