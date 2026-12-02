import { http, HttpResponse } from 'msw';
import type { components } from '@/shared/api/schema';
import {
  confirmMockPendingEmail,
  deleteMockAccount,
  getMockProfile,
  getMockProfileEtag,
  getMockUser,
  hasValidMockAccessToken,
  isMockEmailTaken,
  MOCK_EMAIL_CODE,
  setMockPassword,
  setMockPendingEmail,
  updateMockProfile,
  verifyMockPassword,
} from '../db';
import { getMockScenario } from '../scenarios';
import { API, emailPattern, errorResponse, passwordPattern, readJson } from './utils';

type PublicProfile = components['schemas']['PublicProfile'];

const PUBLIC_PROFILES: PublicProfile[] = [
  {
    user_id: '22222222-2222-4222-8222-222222222201',
    nickname: 'Анна Петрова',
    avatar_id: 'avatar_07',
    registered_at: '2026-01-18T12:00:00Z',
    stats: {
      goals_created: 15,
      results_published: 6,
    },
  },
  {
    user_id: '33333333-3333-4333-8333-333333333301',
    nickname: 'Новый Пользователь',
    avatar_id: 'avatar_05',
    registered_at: '2026-10-10T09:30:00Z',
    stats: {
      goals_created: 0,
      results_published: 0,
    },
  },
];

const toPublicProfile = (profile: ReturnType<typeof getMockProfile>): PublicProfile => ({
  user_id: profile.user_id,
  nickname: profile.nickname,
  avatar_id: profile.avatar_id,
  registered_at: profile.registered_at,
  stats: {
    goals_created: profile.stats.goals_created,
    results_published: profile.stats.results_published,
  },
});

const avatars = Array.from({ length: 16 }, (_, index) => {
  const avatarId = `avatar_${String(index + 1).padStart(2, '0')}`;

  return {
    avatar_id: avatarId,
    url: `/api/v1/profiles/avatars/${avatarId}`,
    version: 1,
  };
});

const NICKNAME_MESSAGE = 'Никнейм должен быть от 2 до 30 символов';

const hasAccess = (request: Request) =>
  hasValidMockAccessToken(request.headers.get('Authorization'));

const unauthorized = () => errorResponse(401, 'UNAUTHORIZED', 'Сеанс завершён, войдите снова');

export const profileHandlers = [
  http.get(`${API}/profiles/me`, ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    return HttpResponse.json(getMockProfile(), {
      headers: { ETag: getMockProfileEtag(), 'Cache-Control': 'no-store' },
    });
  }),
  http.patch(`${API}/profiles/me`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    const ifMatch = request.headers.get('If-Match');

    if (!ifMatch) {
      return errorResponse(428, 'PRECONDITION_REQUIRED', 'Передайте If-Match с версией профиля');
    }

    if (ifMatch !== getMockProfileEtag()) {
      return HttpResponse.json(
        {
          code: 'VERSION_CONFLICT',
          message: 'Данные уже изменены, обновите страницу',
          field: null,
          request_id: 'mock-request-id',
        },
        { status: 409, headers: { ETag: getMockProfileEtag() } },
      );
    }

    const body = await readJson(request);

    if (!body) {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    const patch: { nickname?: string; avatar_id?: string } = {};

    if (typeof body.email === 'string') {
      const email = body.email.trim();
      const currentEmail = getMockProfile().email;

      if (!emailPattern.test(email)) {
        return errorResponse(400, 'INVALID_EMAIL', 'Некорректный адрес', 'email');
      }

      if (email.toLowerCase() !== currentEmail.toLowerCase()) {
        if (isMockEmailTaken(email)) {
          return errorResponse(409, 'EMAIL_TAKEN', 'Этот e-mail уже зарегистрирован', 'email');
        }

        setMockPendingEmail(email);
      }

      return HttpResponse.json(getMockProfile(), {
        headers: { ETag: getMockProfileEtag() },
      });
    }

    if (typeof body.nickname === 'string') {
      const nickname = body.nickname.trim();

      if (nickname.length < 2 || nickname.length > 30) {
        return errorResponse(422, 'NICKNAME_INVALID', NICKNAME_MESSAGE, 'nickname');
      }

      patch.nickname = nickname;
    }

    if (typeof body.avatar_id === 'string') {
      if (!avatars.some((avatar) => avatar.avatar_id === body.avatar_id)) {
        return errorResponse(422, 'AVATAR_INVALID', 'Такой аватар недоступен', 'avatar_id');
      }

      patch.avatar_id = body.avatar_id;
    }

    return HttpResponse.json(updateMockProfile(patch), {
      headers: { ETag: getMockProfileEtag() },
    });
  }),
  http.post(`${API}/profiles/me/email/confirm`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    const body = await readJson(request);

    if (!body || typeof body.code !== 'string') {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле', 'code');
    }

    if (body.code !== MOCK_EMAIL_CODE) {
      return errorResponse(422, 'INVALID_CODE', 'Код подтверждения некорректный', 'code');
    }

    const confirmed = confirmMockPendingEmail();

    if (!confirmed) {
      return errorResponse(422, 'INVALID_CODE', 'Код подтверждения некорректный', 'code');
    }

    return HttpResponse.json(confirmed, {
      headers: { ETag: getMockProfileEtag() },
    });
  }),
  http.put(`${API}/profiles/me/password`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    const body = await readJson(request);

    if (
      !body ||
      typeof body.current_password !== 'string' ||
      typeof body.new_password !== 'string'
    ) {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    if (!verifyMockPassword(getMockUser().email, body.current_password)) {
      return errorResponse(401, 'INVALID_PASSWORD', 'Неверный пароль', 'current_password');
    }

    if (!passwordPattern.test(body.new_password)) {
      return errorResponse(
        400,
        'WEAK_PASSWORD',
        'Пароль: 8–32 символа ASCII, минимум одна цифра и одна заглавная буква',
        'new_password',
      );
    }

    setMockPassword(getMockUser().email, body.new_password);
    return new HttpResponse(null, { status: 204 });
  }),
  http.delete(`${API}/profiles/me`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    const body = await readJson(request);

    if (!body || body.confirm !== true) {
      return errorResponse(400, 'CONFIRM_REQUIRED', 'Подтвердите удаление аккаунта');
    }

    deleteMockAccount();
    const deletedAt = new Date();
    const cleanupDeadline = new Date(deletedAt.getTime() + 24 * 60 * 60 * 1000);

    return HttpResponse.json(
      {
        deleted_at: deletedAt.toISOString(),
        feed_cleanup_deadline: cleanupDeadline.toISOString(),
      },
      { status: 202 },
    );
  }),
  http.get(`${API}/profiles/avatars`, ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(503, 'AVATARS_UNAVAILABLE', 'Набор аватаров временно недоступен');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    return HttpResponse.json({ items: avatars });
  }),
  http.get(`${API}/profiles/:userId`, ({ request, params }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return unauthorized();
    }

    const userId = String(params.userId);
    const ownProfile = getMockProfile();

    if (userId === ownProfile.user_id) {
      return HttpResponse.json(toPublicProfile(ownProfile));
    }

    const profile = PUBLIC_PROFILES.find((item) => item.user_id === userId);

    if (!profile) {
      return errorResponse(404, 'PROFILE_NOT_FOUND', 'Профиль не найден');
    }

    return HttpResponse.json(profile);
  }),
];
