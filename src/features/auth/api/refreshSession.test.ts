import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetMockDb } from '@/shared/mocks/db';
import { server } from '@/shared/mocks/server';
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
    const refreshed = await refreshSession();

    expect(refreshed).toBe(true);
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
    expect(sessionStore.getState().status).toBe('authenticated');
  });

  it('returns false when the refresh token is rejected', async () => {
    setMockScenario('expired-session');

    const refreshed = await refreshSession();

    expect(refreshed).toBe(false);
    expect(sessionStore.getState().accessToken).toBeNull();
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

    expect(first).toBe(true);
    expect(second).toBe(true);
    expect(calls).toBe(1);
  });

  it('clears the local session on logout', async () => {
    sessionStore.setSession('token');

    await logoutSession();

    expect(sessionStore.getState().status).toBe('anonymous');
    expect(sessionStore.getState().accessToken).toBeNull();
  });
});
