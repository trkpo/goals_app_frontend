import type { components } from '@/shared/api/schema';

export type MockUser = components['schemas']['CurrentUser'];

const MOCK_USER: MockUser = {
  user_id: '550e8400-e29b-41d4-a716-446655440000',
  email: 'user@example.com',
  email_confirmed: true,
  created_at: '2026-10-19T18:00:00Z',
};

export const MOCK_USER_PASSWORD = 'Secret123';
export const MOCK_EMAIL_CODE = '123456';
export const MOCK_RESET_TOKEN = 'mock-reset-token';

const MOCK_REFRESH_TOKEN = 'mock-refresh-token';
const MOCK_ACCESS_TOKEN = 'mock-access-token';

interface MockAccount {
  user: MockUser;
  password: string;
}

const accounts = new Map<string, MockAccount>();
let currentUser = MOCK_USER;
let recoveryEmail: string | null = null;
let refreshToken: string | null = MOCK_REFRESH_TOKEN;
let accessToken: string | null = MOCK_ACCESS_TOKEN;
let accessExpired = false;
let refreshExpired = false;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const resetAccounts = () => {
  accounts.clear();
  accounts.set(normalizeEmail(MOCK_USER.email), {
    user: MOCK_USER,
    password: MOCK_USER_PASSWORD,
  });
};

resetAccounts();

export const getMockUser = () => currentUser;

export const getMockAccessToken = () => accessToken;

export const isMockEmailTaken = (email: string) => {
  const normalized = normalizeEmail(email);
  return normalized === 'taken@example.com' || accounts.has(normalized);
};

export const hasMockAccount = (email: string) => accounts.has(normalizeEmail(email));

export type MockLoginResult =
  { status: 'ok'; user: MockUser } | { status: 'unknown' } | { status: 'invalid-password' };

export const authenticateMockUser = (email: string, password: string): MockLoginResult => {
  const account = accounts.get(normalizeEmail(email));

  if (!account) {
    return { status: 'unknown' };
  }

  if (account.password !== password) {
    return { status: 'invalid-password' };
  }

  if (!account.user.email_confirmed) {
    return { status: 'unknown' };
  }

  return { status: 'ok', user: account.user };
};

export const setMockRecoveryEmail = (email: string) => {
  recoveryEmail = normalizeEmail(email);
};

export const getMockRecoveryEmail = () => recoveryEmail;

export const clearMockRecoveryEmail = () => {
  recoveryEmail = null;
};

export const setMockPassword = (email: string, password: string) => {
  const account = accounts.get(normalizeEmail(email));

  if (account) {
    account.password = password;
  }
};

export const registerMockUser = (email: string, password: string) => {
  if (isMockEmailTaken(email)) {
    return null;
  }

  const user: MockUser = {
    user_id: crypto.randomUUID(),
    email: email.trim(),
    email_confirmed: false,
    created_at: new Date().toISOString(),
  };

  accounts.set(normalizeEmail(email), { user, password });
  return user;
};

export const confirmMockEmail = (email: string) => {
  const account = accounts.get(normalizeEmail(email));

  if (!account) {
    return null;
  }

  account.user = { ...account.user, email_confirmed: true };
  return account.user;
};

export const isMockSessionActive = () => Boolean(refreshToken) && !refreshExpired;

export const hasValidMockAccessToken = (authorization: string | null) =>
  Boolean(accessToken) && !accessExpired && authorization === `Bearer ${accessToken}`;

export const issueMockAccessToken = () => {
  accessExpired = false;
  accessToken = MOCK_ACCESS_TOKEN;
  return accessToken;
};

export const startMockSession = (user: MockUser = currentUser) => {
  currentUser = user;
  refreshToken = `${MOCK_REFRESH_TOKEN}-${Date.now()}`;
  refreshExpired = false;
  return issueMockAccessToken();
};

export const rotateMockSession = () => {
  if (!isMockSessionActive()) {
    return null;
  }

  return startMockSession();
};

export const expireMockAccessToken = () => {
  accessExpired = true;
};

export const expireMockRefreshToken = () => {
  refreshExpired = true;
};

export const clearMockSession = () => {
  refreshToken = null;
  accessToken = null;
  accessExpired = false;
  refreshExpired = false;
};

export const resetMockDb = () => {
  resetAccounts();
  currentUser = MOCK_USER;
  recoveryEmail = null;
  refreshToken = MOCK_REFRESH_TOKEN;
  accessToken = MOCK_ACCESS_TOKEN;
  accessExpired = false;
  refreshExpired = false;
};
