import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, sessionStore } from './sessionStore';

describe('sessionStore', () => {
  beforeEach(() => {
    sessionStore.reset();
  });

  it('stores an access token and marks the session as authenticated', () => {
    sessionStore.setSession('token');

    expect(getAccessToken()).toBe('token');
    expect(sessionStore.getState().status).toBe('authenticated');
    expect(sessionStore.getState().sessionExpired).toBe(false);
  });

  it('clears the session and marks it as anonymous', () => {
    sessionStore.setSession('token');
    sessionStore.setAnonymous();

    expect(getAccessToken()).toBeNull();
    expect(sessionStore.getState().status).toBe('anonymous');
  });

  it('marks the session as expired', () => {
    sessionStore.expireSession();

    expect(sessionStore.getState().sessionExpired).toBe(true);
    expect(sessionStore.getState().status).toBe('anonymous');
  });

  it('marks the session as unavailable without expiring it', () => {
    sessionStore.setUnavailable();

    expect(sessionStore.getState().status).toBe('unavailable');
    expect(sessionStore.getState().sessionExpired).toBe(false);
  });

  it('notifies subscribers about state changes', () => {
    const listener = vi.fn();
    const unsubscribe = sessionStore.subscribe(listener);

    sessionStore.setSession('token');
    unsubscribe();
    sessionStore.setAnonymous();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
