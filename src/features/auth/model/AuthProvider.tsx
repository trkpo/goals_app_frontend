import { useQueryClient } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { bootstrapSession } from '../api/bootstrapSession';
import { useSession } from './useSession';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const session = useSession();
  const queryClient = useQueryClient();

  useEffect(() => {
    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (session.sessionExpired) {
      queryClient.clear();
    }
  }, [queryClient, session.sessionExpired]);

  return children;
};
