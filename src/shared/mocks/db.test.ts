import { beforeEach, describe, expect, it } from 'vitest';
import {
  authenticateMockUser,
  confirmMockEmail,
  isMockEmailTaken,
  registerMockUser,
  resetMockDb,
} from './db';

describe('mock accounts', () => {
  beforeEach(() => {
    resetMockDb();
  });

  it('allows login only after the email is confirmed', () => {
    const user = registerMockUser('new@example.com', 'Secret123');

    expect(user).not.toBeNull();
    expect(isMockEmailTaken('new@example.com')).toBe(true);
    expect(authenticateMockUser('new@example.com', 'Secret123')).toEqual({ status: 'unknown' });

    const confirmedUser = confirmMockEmail('new@example.com');

    expect(confirmedUser?.email_confirmed).toBe(true);
    expect(authenticateMockUser('new@example.com', 'Secret123')).toEqual({
      status: 'ok',
      user: confirmedUser,
    });
  });

  it('clears registered users on reset', () => {
    registerMockUser('new@example.com', 'Secret123');
    confirmMockEmail('new@example.com');
    resetMockDb();

    expect(isMockEmailTaken('new@example.com')).toBe(false);
    expect(authenticateMockUser('new@example.com', 'Secret123')).toEqual({ status: 'unknown' });
  });
});
