import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '@/shared/api';
import { expireMockAccessToken, expireMockRefreshToken, resetMockDb } from '@/shared/mocks/db';
import { server } from '@/shared/mocks/server';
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

  it('marks the session as expired when the retried request is unauthorized', async () => {
    await refreshSession();
    server.use(
      http.get('*/api/v1/identity/users/me', () =>
        HttpResponse.json(
          {
            code: 'UNAUTHORIZED',
            message: 'Сеанс завершён, войдите снова',
            field: null,
            request_id: 'request-id',
          },
          { status: 401 },
        ),
      ),
    );

    const result = await api.GET('/api/v1/identity/users/me');

    expect(result.response.status).toBe(401);
    expect(sessionStore.getState().sessionExpired).toBe(true);
  });

  it('keeps the session when refresh fails temporarily', async () => {
    await refreshSession();
    expireMockAccessToken();
    server.use(
      http.post('*/api/v1/identity/auth/refresh', () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Что-то пошло не так, попробуйте позже',
            field: null,
            request_id: 'request-id',
          },
          { status: 500 },
        ),
      ),
    );

    const result = await api.GET('/api/v1/identity/users/me');

    expect(result.response.status).toBe(500);
    expect(sessionStore.getState().sessionExpired).toBe(false);
    expect(sessionStore.getState().status).toBe('authenticated');
  });
});
