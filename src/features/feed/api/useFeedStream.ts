import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { feedKeys } from '@/shared/api/queryKeys';
import { API_BASE_URL } from '@/shared/config/env';

const STREAM_URL = `${API_BASE_URL}/api/v1/feed/stream`;

export const useFeedStream = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof EventSource === 'undefined') {
      return;
    }

    const source = new EventSource(STREAM_URL);

    source.addEventListener('changed', () => {
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
    });

    return () => {
      source.close();
    };
  }, [queryClient]);
};
