import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { feedKeys } from '@/shared/api/queryKeys';

export const useUpdatePublicationVisibility = (publicationId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (visibility: 'visible' | 'hidden') => {
      try {
        return unwrap(
          await api.PATCH('/api/v1/feed/publications/{publication_id}', {
            params: { path: { publication_id: publicationId } },
            body: { visibility },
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
