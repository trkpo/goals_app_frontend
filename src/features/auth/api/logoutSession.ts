import { API_BASE_URL } from '@/shared/config/env';
import { sessionStore } from '../model/sessionStore';

const LOGOUT_URL = `${API_BASE_URL}/api/v1/identity/auth/logout`;

export const logoutSession = async () => {
  try {
    await fetch(LOGOUT_URL, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    });
  } finally {
    sessionStore.setAnonymous();
  }
};
