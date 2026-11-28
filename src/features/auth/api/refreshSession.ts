import { API_BASE_URL } from '@/shared/config/env';
import { sessionStore } from '../model/sessionStore';

const REFRESH_URL = `${API_BASE_URL}/api/v1/identity/auth/refresh`;

let refreshPromise: Promise<boolean> | null = null;

const requestRefresh = async () => {
  try {
    const response = await fetch(REFRESH_URL, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return false;
    }

    const payload = (await response.json()) as { access_token?: string };

    if (!payload.access_token) {
      return false;
    }

    sessionStore.setSession(payload.access_token);
    return true;
  } catch {
    return false;
  }
};

export const refreshSession = () => {
  refreshPromise ??= requestRefresh().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};
