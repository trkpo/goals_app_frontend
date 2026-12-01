import { http, HttpResponse } from 'msw';
import {
  authenticateMockUser,
  clearMockRecoveryEmail,
  clearMockSession,
  confirmMockEmail,
  getMockRecoveryEmail,
  getMockUser,
  hasMockAccount,
  hasValidMockAccessToken,
  MOCK_EMAIL_CODE,
  MOCK_RESET_TOKEN,
  registerMockUser,
  rotateMockSession,
  setMockPassword,
  setMockRecoveryEmail,
  startMockSession,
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

const readJson = async (request: Request) => {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*\d)(?=.*[A-Z])[\x21-\x7e]{8,32}$/;

export const authHandlers = [
  http.post(`${API}/identity/auth/login`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    const result = authenticateMockUser(body.email, body.password);

    if (result.status === 'unknown') {
      return errorResponse(401, 'USER_NOT_FOUND', 'Пользователь с таким e-mail не найден', 'email');
    }

    if (result.status === 'invalid-password') {
      return errorResponse(401, 'INVALID_PASSWORD', 'Неверный пароль', 'password');
    }

    startMockSession(result.user);
    const user = getMockUser();

    return HttpResponse.json({
      ...currentUserResponse(user),
      access_token: 'mock-access-token',
      token_type: 'Bearer',
      expires_in: 3600,
    });
  }),
  http.post(`${API}/identity/auth/register`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    if (!emailPattern.test(body.email)) {
      return errorResponse(400, 'INVALID_EMAIL', 'Некорректный адрес', 'email');
    }

    if (!passwordPattern.test(body.password)) {
      return errorResponse(
        400,
        'WEAK_PASSWORD',
        'Пароль: 8–32 символа ASCII, минимум одна цифра и одна заглавная буква',
        'password',
      );
    }

    const user = registerMockUser(body.email, body.password);

    if (!user) {
      return errorResponse(409, 'EMAIL_TAKEN', 'Этот e-mail уже зарегистрирован', 'email');
    }

    return HttpResponse.json(
      {
        user_id: user.user_id,
        email: user.email,
        created_at: user.created_at,
        email_confirmation_sent: true,
        email_confirmation_expires_in: 600,
      },
      { status: 201 },
    );
  }),
  http.post(`${API}/identity/email/confirm`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.email !== 'string' || typeof body.code !== 'string') {
      return errorResponse(400, 'INVALID_EMAIL', 'Некорректный адрес', 'email');
    }

    if (!hasMockAccount(body.email)) {
      return errorResponse(404, 'USER_NOT_FOUND', 'Пользователь с таким e-mail не найден', 'email');
    }

    if (body.code !== MOCK_EMAIL_CODE) {
      return errorResponse(422, 'INVALID_CODE', 'Код подтверждения некорректный', 'code');
    }

    confirmMockEmail(body.email);
    return HttpResponse.json({ email_confirmed: true });
  }),
  http.post(`${API}/identity/email/confirm/resend`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.email !== 'string') {
      return errorResponse(400, 'INVALID_EMAIL', 'Некорректный адрес', 'email');
    }

    return HttpResponse.json(
      { email_confirmation_sent: true, email_confirmation_expires_in: 600 },
      { status: 202 },
    );
  }),
  http.post(`${API}/identity/password/request`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.email !== 'string' || !emailPattern.test(body.email)) {
      return errorResponse(400, 'INVALID_EMAIL', 'Некорректный адрес', 'email');
    }

    setMockRecoveryEmail(body.email);
    return HttpResponse.json({ code_sent: true, expires_in: 600 }, { status: 202 });
  }),
  http.post(`${API}/identity/password/verify`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.email !== 'string' || typeof body.code !== 'string') {
      return errorResponse(400, 'INVALID_EMAIL', 'Некорректный адрес', 'email');
    }

    if (body.code !== MOCK_EMAIL_CODE) {
      return errorResponse(422, 'INVALID_CODE', 'Код подтверждения некорректный', 'code');
    }

    setMockRecoveryEmail(body.email);
    return HttpResponse.json({ reset_token: MOCK_RESET_TOKEN, expires_in: 600 });
  }),
  http.post(`${API}/identity/password/reset`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    const body = await readJson(request);

    if (!body || typeof body.reset_token !== 'string' || typeof body.new_password !== 'string') {
      return errorResponse(400, 'WEAK_PASSWORD', 'Некорректный пароль', 'new_password');
    }

    if (body.reset_token !== MOCK_RESET_TOKEN) {
      return errorResponse(
        401,
        'RESET_TOKEN_INVALID',
        'Токен восстановления пароля недействителен',
        'reset_token',
      );
    }

    if (!passwordPattern.test(body.new_password)) {
      return errorResponse(
        400,
        'WEAK_PASSWORD',
        'Пароль: 8–32 символа ASCII, минимум одна цифра и одна заглавная буква',
        'new_password',
      );
    }

    const email = getMockRecoveryEmail();
    if (email) {
      setMockPassword(email, body.new_password);
    }
    clearMockRecoveryEmail();
    return new HttpResponse(null, { status: 204 });
  }),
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
