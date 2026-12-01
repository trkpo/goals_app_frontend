import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { server } from '@/shared/mocks/server';
import { expireMockRefreshToken, resetMockDb, startMockSession } from '@/shared/mocks/db';
import { setMockScenario } from '@/shared/mocks/scenarios';
import { sessionStore } from '../model/sessionStore';
import { logoutSession } from './logoutSession';
import { refreshSession } from './refreshSession';

describe('refreshSession', () => {
  beforeEach(() => {
    sessionStore.reset();
    resetMockDb();
    setMockScenario('default');
  });

  it('stores the access token after a successful refresh', async () => {
    const outcome = await refreshSession();

    expect(outcome.status).toBe('refreshed');
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
    expect(sessionStore.getState().status).toBe('authenticated');
  });

  it('returns invalid without clearing the current session', async () => {
    sessionStore.setSession('old-token');
    setMockScenario('expired-session');

    const outcome = await refreshSession();

    expect(outcome.status).toBe('invalid');
    expect(sessionStore.getState().accessToken).toBe('old-token');
    expect(sessionStore.getState().status).toBe('authenticated');
  });

  it('performs a single refresh for concurrent calls', async () => {
    let calls = 0;

    server.use(
      http.post('*/api/v1/identity/auth/refresh', () => {
        calls += 1;
        return HttpResponse.json({
          access_token: 'single-flight-token',
          token_type: 'Bearer',
          expires_in: 3600,
        });
      }),
    );

    const [first, second] = await Promise.all([refreshSession(), refreshSession()]);

    expect(first.status).toBe('refreshed');
    expect(second.status).toBe('refreshed');
    expect(calls).toBe(1);
  });

  it('returns a retryable error for a server failure', async () => {
    sessionStore.setSession('old-token');
    setMockScenario('server-error');

    const outcome = await refreshSession();

    expect(outcome.status).toBe('error');
    expect(outcome.status === 'error' && outcome.failure.status).toBe(500);
    expect(sessionStore.getState().accessToken).toBe('old-token');
  });

  it('returns a retryable error for a network failure', async () => {
    sessionStore.setSession('old-token');
    setMockScenario('network-error');

    const outcome = await refreshSession();

    expect(outcome.status).toBe('error');
    expect(outcome.status === 'error' && outcome.failure.code).toBe('NETWORK_ERROR');
    expect(sessionStore.getState().accessToken).toBe('old-token');
  });

  it('returns a retryable error with Retry-After for rate limiting', async () => {
    server.use(
      http.post('*/api/v1/identity/auth/refresh', () =>
        HttpResponse.json(
          {
            code: 'TOO_MANY_REQUESTS',
            message: 'Слишком много запросов',
            field: null,
            request_id: 'request-id',
          },
          {
            status: 429,
            headers: {
              'Retry-After': '30',
            },
          },
        ),
      ),
    );

    const outcome = await refreshSession();

    expect(outcome.status).toBe('error');
    expect(outcome.status === 'error' && outcome.failure.status).toBe(429);
    expect(outcome.status === 'error' && outcome.failure.retryAfter).toBe(30);
  });

  it('does not treat a forbidden response as an invalid session', async () => {
    server.use(
      http.post('*/api/v1/identity/auth/refresh', () =>
        HttpResponse.json(
          {
            code: 'FORBIDDEN',
            message: 'Доступ запрещён',
            field: null,
            request_id: 'request-id',
          },
          { status: 403 },
        ),
      ),
    );

    const outcome = await refreshSession();

    expect(outcome.status).toBe('error');
  });

  it('allows refresh after a new session replaces an expired one', async () => {
    expireMockRefreshToken();
    startMockSession();

    const outcome = await refreshSession();

    expect(outcome.status).toBe('refreshed');
  });

  it('clears the local session on logout', async () => {
    sessionStore.setSession('token');

    await logoutSession();

    expect(sessionStore.getState().status).toBe('anonymous');
    expect(sessionStore.getState().accessToken).toBeNull();
  });
});
