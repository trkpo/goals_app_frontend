import { API_BASE_URL } from '@/shared/config/env';
import { ApiFailure, toApiFailure, type ApiErrorPayload } from '@/shared/api/errors';
import type { RefreshOutcome } from '@/shared/api/refreshOutcome';
import { sessionStore } from '../model/sessionStore';

const REFRESH_URL = `${API_BASE_URL}/api/v1/identity/auth/refresh`;

let refreshPromise: Promise<RefreshOutcome> | null = null;

const readErrorPayload = async (response: Response) => {
  try {
    return (await response.json()) as ApiErrorPayload;
  } catch {
    return undefined;
  }
};

const requestRefresh = async (): Promise<RefreshOutcome> => {
  try {
    const response = await fetch(REFRESH_URL, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    });

    if (response.status === 401) {
      return { status: 'invalid' };
    }

    if (!response.ok) {
      const payload = await readErrorPayload(response);
      const failure = payload
        ? ApiFailure.fromPayload(payload, response)
        : ApiFailure.fromResponse(response);

      return { status: 'error', failure };
    }

    const payload = (await response.json()) as { access_token?: string };

    if (!payload.access_token) {
      return { status: 'error', failure: ApiFailure.unexpected() };
    }

    sessionStore.setSession(payload.access_token);
    return { status: 'refreshed' };
  } catch (error) {
    return { status: 'error', failure: toApiFailure(error) };
  }
};

export const refreshSession = () => {
  refreshPromise ??= requestRefresh().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};
