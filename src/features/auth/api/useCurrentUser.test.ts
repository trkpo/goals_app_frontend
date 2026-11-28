import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '@/shared/api';
import { expireMockAccessToken, expireMockRefreshToken, resetMockDb } from '@/shared/mocks/db';
import { sessionStore } from '../model/sessionStore';
import { refreshSession } from './refreshSession';

describe('current user request', () => {
  beforeEach(() => {
    sessionStore.reset();
    resetMockDb();
  });

  it('refreshes an expired access token and retries the request', async () => {
    await refreshSession();
    expireMockAccessToken();

    const result = await api.GET('/api/v1/identity/users/me');

    expect(result.response.status).toBe(200);
    expect(result.data?.email).toBe('user@example.com');
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
  });

  it('marks the session as expired when refresh fails', async () => {
    await refreshSession();
    expireMockAccessToken();
    expireMockRefreshToken();

    const result = await api.GET('/api/v1/identity/users/me');

    expect(result.response.status).toBe(401);
    expect(sessionStore.getState().sessionExpired).toBe(true);
  });
});
