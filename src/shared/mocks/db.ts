import type { components } from '@/shared/api/schema';

export type MockUser = components['schemas']['CurrentUser'];

const MOCK_USER: MockUser = {
  user_id: '550e8400-e29b-41d4-a716-446655440000',
  email: 'user@example.com',
  email_confirmed: true,
  created_at: '2026-10-19T18:00:00Z',
};

export const MOCK_USER_PASSWORD = 'Secret123';

const MOCK_REFRESH_TOKEN = 'mock-refresh-token';
const MOCK_ACCESS_TOKEN = 'mock-access-token';

let refreshToken: string | null = MOCK_REFRESH_TOKEN;
let accessToken: string | null = MOCK_ACCESS_TOKEN;
let accessExpired = false;
let refreshExpired = false;

export const getMockUser = () => MOCK_USER;

export const getMockAccessToken = () => accessToken;

export const isMockEmailTaken = (email: string) => {
  const normalized = email.trim().toLowerCase();
  return normalized === MOCK_USER.email || normalized === 'taken@example.com';
};

export type MockLoginResult = 'ok' | 'unknown' | 'invalid-password';

export const authenticateMockUser = (email: string, password: string): MockLoginResult => {
  if (email.trim().toLowerCase() !== MOCK_USER.email) {
    return 'unknown';
  }

  if (password !== MOCK_USER_PASSWORD) {
    return 'invalid-password';
  }

  return 'ok';
};

export const isMockSessionActive = () => Boolean(refreshToken) && !refreshExpired;

export const hasValidMockAccessToken = (authorization: string | null) =>
  Boolean(accessToken) && !accessExpired && authorization === `Bearer ${accessToken}`;

export const issueMockAccessToken = () => {
  accessExpired = false;
  accessToken = MOCK_ACCESS_TOKEN;
  return accessToken;
};

export const startMockSession = () => {
  refreshToken = `${MOCK_REFRESH_TOKEN}-${Date.now()}`;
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
  refreshToken = MOCK_REFRESH_TOKEN;
  accessToken = MOCK_ACCESS_TOKEN;
  accessExpired = false;
  refreshExpired = false;
};
