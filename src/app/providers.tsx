import { QueryClientProvider } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/model/AuthProvider';
import { queryClient } from '@/shared/api/queryClient';
import { appRouter } from './router';

type AppRouter = ComponentProps<typeof RouterProvider>['router'];

export const AppProviders = ({ router = appRouter }: { router?: AppRouter }) => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </QueryClientProvider>
);
