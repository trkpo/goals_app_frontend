import { http, HttpResponse } from 'msw';
import {
  createMockGoal,
  findMockGoal,
  getMockGoals,
  toGoalListItem,
  updateMockGoal,
} from '../goalsDb';
import { hasValidMockAccessToken } from '../db';
import { getMockScenario } from '../scenarios';
import { API, errorResponse, readJson } from './utils';

const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 20;

const isGoalStatus = (value: string) =>
  value === 'draft' || value === 'active' || value === 'completed';

const readLimit = (url: URL) => {
  const value = Number.parseInt(url.searchParams.get('limit') ?? '', 10);

  if (Number.isNaN(value)) {
    return DEFAULT_LIMIT;
  }

  return Math.min(MAX_LIMIT, Math.max(1, value));
};

const readOffset = (url: URL) => {
  const value = Number.parseInt(url.searchParams.get('cursor') ?? '', 10);
  return Number.isNaN(value) ? 0 : Math.max(0, value);
};

const hasAccess = (request: Request) =>
  hasValidMockAccessToken(request.headers.get('Authorization'));

const unauthorized = () => errorResponse(401, 'UNAUTHORIZED', 'Сеанс завершён, войдите снова');

const notFound = () => errorResponse(404, 'NOT_FOUND', 'Цель не найдена');

export const goalHandlers = [
  http.get(`${API}/goals`, ({ request }) => {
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

    const goals = getMockGoals();
    const url = new URL(request.url);
    const statuses = url.searchParams.getAll('status').filter(isGoalStatus);
    const sort = url.searchParams.get('sort') === 'created_asc' ? 'created_asc' : 'created_desc';
    const limit = readLimit(url);
    const offset = readOffset(url);
    const filtered = goals.filter(
      (goal) => statuses.length === 0 || statuses.includes(goal.status),
    );
    const sorted = [...filtered].sort((first, second) => {
      const firstTime = new Date(first.created_at).getTime();
      const secondTime = new Date(second.created_at).getTime();
      return sort === 'created_asc' ? firstTime - secondTime : secondTime - firstTime;
    });
    const items = sorted.slice(offset, offset + limit).map(toGoalListItem);
    const nextOffset = offset + limit;
    const nextCursor = nextOffset < sorted.length ? String(nextOffset) : null;

    return HttpResponse.json({
      items,
      next_cursor: nextCursor,
      empty: goals.length === 0,
    });
  }),
  http.post(`${API}/goals`, async ({ request }) => {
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
      typeof body.title !== 'string' ||
      typeof body.goal_text !== 'string' ||
      typeof body.path_text !== 'string' ||
      typeof body.expected_result !== 'string' ||
      typeof body.planned_end_at !== 'string'
    ) {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    if (body.title.trim().length < 3 || body.title.trim().length > 100) {
      return errorResponse(422, 'TITLE_LENGTH', 'Название: от 3 до 100 символов', 'title');
    }

    const goal = createMockGoal(
      {
        title: body.title.trim(),
        goal_text: body.goal_text.trim(),
        path_text: body.path_text.trim(),
        expected_result: body.expected_result.trim(),
        planned_end_at: body.planned_end_at,
      },
      body.publish === true,
    );

    return HttpResponse.json(goal, { status: 201 });
  }),
  http.get(`${API}/goals/:goalId`, ({ request, params }) => {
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

    const goal = findMockGoal(String(params.goalId));

    if (!goal) {
      return notFound();
    }

    return HttpResponse.json(goal);
  }),
  http.patch(`${API}/goals/:goalId`, async ({ request, params }) => {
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
    const goalId = String(params.goalId);
    const goal = findMockGoal(goalId);

    if (!goal) {
      return notFound();
    }

    if (!body) {
      return errorResponse(400, 'REQUIRED_FIELD', 'Заполните поле');
    }

    const patch: Record<string, string> = {};

    if (typeof body.title === 'string') {
      const title = body.title.trim();

      if (title.length < 3 || title.length > 100) {
        return errorResponse(422, 'TITLE_LENGTH', 'Название: от 3 до 100 символов', 'title');
      }

      patch.title = title;
    }

    if (typeof body.goal_text === 'string') {
      if (goal.status === 'active' && body.goal_text !== goal.goal_text) {
        return errorResponse(
          409,
          'GOAL_LOCKED',
          'Текст активной цели нельзя изменить',
          'goal_text',
        );
      }

      patch.goal_text = body.goal_text.trim();
    }

    if (typeof body.path_text === 'string') {
      patch.path_text = body.path_text.trim();
    }

    if (typeof body.expected_result === 'string') {
      patch.expected_result = body.expected_result.trim();
    }

    if (typeof body.planned_end_at === 'string') {
      patch.planned_end_at = body.planned_end_at;
    }

    return HttpResponse.json(updateMockGoal(goalId, patch));
  }),
];
