import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrapVoid } from '@/shared/api/errors';
import { feedKeys } from '@/shared/api/queryKeys';

export const useDeletePublication = (publicationId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        unwrapVoid(
          await api.DELETE('/api/v1/feed/publications/{publication_id}', {
            params: { path: { publication_id: publicationId } },
          }),
        );
      } catch (error) {
        throw toApiFailure(error);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
    },
  });
};
