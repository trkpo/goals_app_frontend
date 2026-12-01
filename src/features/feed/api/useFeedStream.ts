import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { feedKeys } from '@/shared/api/queryKeys';
import { API_BASE_URL } from '@/shared/config/env';

const STREAM_URL = `${API_BASE_URL}/api/v1/feed/stream`;
const FALLBACK_INTERVAL_MS = 30_000;

export const useFeedStream = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
    };
    let fallback: number | undefined;
    const startFallback = () => {
      if (fallback === undefined) {
        fallback = window.setInterval(refresh, FALLBACK_INTERVAL_MS);
      }
    };
    const stopFallback = () => {
      if (fallback !== undefined) {
        window.clearInterval(fallback);
        fallback = undefined;
      }
    };

    if (typeof EventSource === 'undefined') {
      startFallback();
      return stopFallback;
    }

    const source = new EventSource(STREAM_URL);

    source.addEventListener('changed', refresh);
    source.onopen = stopFallback;
    source.onerror = () => {
      source.close();
      startFallback();
    };

    return () => {
      source.close();
      stopFallback();
    };
  }, [queryClient]);
};
