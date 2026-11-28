import { refreshSession } from '@/features/auth/api/refreshSession';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { API_BASE_URL } from '@/shared/config/env';
import { createApiClient } from './createClient';

export const api = createApiClient({
  baseUrl: API_BASE_URL,
  getAccessToken: () => sessionStore.getState().accessToken,
  onUnauthorized: async () => {
    const refreshed = await refreshSession();

    if (!refreshed) {
      sessionStore.expireSession();
    }

    return refreshed;
  },
});
