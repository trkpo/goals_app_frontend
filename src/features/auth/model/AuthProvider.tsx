import { useQueryClient } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { refreshSession } from '../api/refreshSession';
import { sessionStore } from './sessionStore';
import { useSession } from './useSession';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const session = useSession();
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const refreshed = await refreshSession();

      if (!cancelled && !refreshed) {
        sessionStore.setAnonymous();
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (session.sessionExpired) {
      queryClient.clear();
    }
  }, [queryClient, session.sessionExpired]);

  return children;
};
