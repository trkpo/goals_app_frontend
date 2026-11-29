import { http, HttpResponse } from 'msw';
import {
  clearMockSession,
  getMockUser,
  hasValidMockAccessToken,
  rotateMockSession,
  type MockUser,
} from '../db';
import { getMockScenario } from '../scenarios';

const API = '*/api/v1';

const errorResponse = (
  status: number,
  code: string,
  message: string,
  field: string | null = null,
) =>
  HttpResponse.json(
    {
      code,
      message,
      field,
      request_id: 'mock-request-id',
    },
    { status },
  );

const currentUserResponse = (user: MockUser) => ({
  user_id: user.user_id,
  email: user.email,
  email_confirmed: user.email_confirmed,
  created_at: user.created_at,
});

export const authHandlers = [
  http.post(`${API}/identity/auth/refresh`, () => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (scenario === 'expired-session') {
      clearMockSession();
      return errorResponse(401, 'REFRESH_INVALID', 'Сеанс завершён, войдите снова');
    }

    const token = rotateMockSession();

    if (!token) {
      return errorResponse(401, 'REFRESH_INVALID', 'Сеанс завершён, войдите снова');
    }

    return HttpResponse.json({
      access_token: token,
      token_type: 'Bearer',
      expires_in: 3600,
    });
  }),
  http.post(`${API}/identity/auth/logout`, () => {
    clearMockSession();
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${API}/identity/users/me`, ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasValidMockAccessToken(request.headers.get('Authorization'))) {
      return errorResponse(401, 'UNAUTHORIZED', 'Сеанс завершён, войдите снова');
    }

    return HttpResponse.json(currentUserResponse(getMockUser()));
  }),
];
