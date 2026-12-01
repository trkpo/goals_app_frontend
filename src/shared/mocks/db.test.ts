import { beforeEach, describe, expect, it } from 'vitest';
import { authenticateMockUser, isMockEmailTaken, registerMockUser, resetMockDb } from './db';

describe('mock accounts', () => {
  beforeEach(() => {
    resetMockDb();
  });

  it('keeps a registered user available for the next login', () => {
    const user = registerMockUser('new@example.com', 'Secret123');

    expect(user).not.toBeNull();
    expect(isMockEmailTaken('new@example.com')).toBe(true);
    expect(authenticateMockUser('new@example.com', 'Secret123')).toEqual({
      status: 'ok',
      user,
    });
  });

  it('clears registered users on reset', () => {
    registerMockUser('new@example.com', 'Secret123');
    resetMockDb();

    expect(isMockEmailTaken('new@example.com')).toBe(false);
    expect(authenticateMockUser('new@example.com', 'Secret123')).toEqual({ status: 'unknown' });
  });
});
