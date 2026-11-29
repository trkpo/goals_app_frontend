import { QueryClient } from '@tanstack/react-query';
import { shouldRetry } from './errors';

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        refetchOnWindowFocus: false,
        staleTime: 30_000,
      },
      mutations: {
        retry: false,
      },
    },
  });

export const queryClient = createQueryClient();
