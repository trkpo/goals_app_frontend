import { http, HttpResponse } from 'msw';
import {
  getMockActivities,
  getMockNotificationSettings,
  getMockNotifications,
  setMockGoalReminder,
  updateMockNotificationSettings,
} from '../notificationsDb';
import { findMockGoal } from '../goalsDb';
import { hasValidMockAccessToken } from '../db';
import { getMockScenario } from '../scenarios';
import { API, errorResponse, readJson } from './utils';

const hasAccess = (request: Request) =>
  hasValidMockAccessToken(request.headers.get('Authorization'));

const unauthorized = () => errorResponse(401, 'UNAUTHORIZED', 'Сеанс завершён, войдите снова');

export const notificationHandlers = [
  http.get(`${API}/notifications/settings`, ({ request }) => {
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

    return HttpResponse.json(getMockNotificationSettings());
  }),
  http.patch(`${API}/notifications/settings`, async ({ request }) => {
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

    if (!body) {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    const patch: {
      email_duplicate_enabled?: boolean;
      default_remind_after_days?: number;
    } = {};

    if (typeof body.email_duplicate_enabled === 'boolean') {
      patch.email_duplicate_enabled = body.email_duplicate_enabled;
    }

    if (body.default_remind_after_days !== undefined) {
      const days = body.default_remind_after_days;

      if (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 365) {
        return errorResponse(
          422,
          'INVALID_REMIND_AFTER_DAYS',
          'Интервал должен быть от 1 до 365 дней',
          'default_remind_after_days',
        );
      }

      patch.default_remind_after_days = days;
    }

    return HttpResponse.json(updateMockNotificationSettings(patch));
  }),
  http.get(`${API}/notifications/activity`, ({ request }) => {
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

    return HttpResponse.json({ items: getMockActivities() });
  }),
  http.put(`${API}/notifications/activity`, async ({ request }) => {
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

    if (!body || typeof body.goal_id !== 'string' || typeof body.enabled !== 'boolean') {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    const goal = findMockGoal(body.goal_id);

    if (!goal) {
      return errorResponse(404, 'NOT_FOUND', 'Цель не найдена');
    }

    if (goal.status !== 'active') {
      return errorResponse(
        422,
        'INVALID_REMIND_AFTER_DAYS',
        'Напоминания доступны только для активных целей',
        'goal_id',
      );
    }

    const days = body.remind_after_days;

    if (
      body.enabled &&
      (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 365)
    ) {
      return errorResponse(
        422,
        'INVALID_REMIND_AFTER_DAYS',
        'Интервал должен быть от 1 до 365 дней',
        'remind_after_days',
      );
    }

    const reminder = setMockGoalReminder(
      body.goal_id,
      body.enabled,
      typeof days === 'number' ? days : getMockNotificationSettings().default_remind_after_days,
    );

    return HttpResponse.json(reminder);
  }),
  http.get(`${API}/notifications`, ({ request }) => {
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

    const url = new URL(request.url);
    const rawLimit = Number.parseInt(url.searchParams.get('limit') ?? '', 10);
    const limit = Number.isNaN(rawLimit) ? 20 : Math.min(50, Math.max(1, rawLimit));
    const rawCursor = Number.parseInt(url.searchParams.get('cursor') ?? '', 10);
    const offset = Number.isNaN(rawCursor) ? 0 : Math.max(0, rawCursor);
    const notifications = getMockNotifications();
    const items = notifications.slice(offset, offset + limit);
    const nextOffset = offset + limit;

    return HttpResponse.json({
      items,
      next_cursor: nextOffset < notifications.length ? String(nextOffset) : null,
    });
  }),
];
