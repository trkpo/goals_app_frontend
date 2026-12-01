import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api';
import { toApiFailure, unwrap } from '@/shared/api/errors';
import { feedKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';

type ReactionType = components['schemas']['ReactionType'];

export const useSetReaction = (publicationId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reaction: ReactionType) => {
      try {
        return unwrap(
          await api.PUT('/api/v1/feed/publications/{publication_id}/reactions', {
            params: { path: { publication_id: publicationId } },
            body: { reaction },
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
