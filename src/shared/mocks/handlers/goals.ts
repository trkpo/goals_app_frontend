import { http, HttpResponse } from 'msw';
import {
  activateMockGoal,
  bumpMockGoalVersion,
  completeMockGoal,
  createMockGoal,
  deleteMockGoal,
  findMockGoal,
  getMockGoalEtag,
  getMockGoals,
  setMockGoalPublication,
  toGoalListItem,
  updateMockGoal,
} from '../goalsDb';
import { addMockPublication } from '../feedDb';
import { getMockProfile, hasValidMockAccessToken } from '../db';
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

    return HttpResponse.json(goal, {
      headers: { ETag: getMockGoalEtag(goal.goal_id) },
    });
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

    const ifMatch = request.headers.get('If-Match');

    if (ifMatch && ifMatch !== getMockGoalEtag(goalId)) {
      return errorResponse(409, 'VERSION_CONFLICT', 'Цель изменена в другом месте');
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

    const updated = updateMockGoal(goalId, patch);
    bumpMockGoalVersion(goalId);

    return HttpResponse.json(updated, {
      headers: { ETag: getMockGoalEtag(goalId) },
    });
  }),
  http.patch(`${API}/goals/:goalId/status`, async ({ request, params }) => {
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

    if (!body || (body.status !== 'active' && body.status !== 'completed')) {
      return errorResponse(400, 'INVALID_STATUS', 'Некорректный статус');
    }

    if (goal.status === 'draft' && body.status === 'active') {
      const updated = activateMockGoal(goalId);
      return HttpResponse.json({
        goal_id: goalId,
        status: updated?.status ?? 'active',
        updated_at: new Date().toISOString(),
      });
    }

    if (goal.status !== 'active' || body.status !== 'completed') {
      return errorResponse(409, 'INVALID_STATUS_TRANSITION', 'Недопустимый переход статуса');
    }

    const reflection = body.reflection as Record<string, unknown> | undefined;
    const result = reflection?.result;
    const selfScore = reflection?.self_score;
    const factText = reflection?.fact_text;

    if (
      !reflection ||
      (result !== 'came_true' && result !== 'partially' && result !== 'failed') ||
      typeof selfScore !== 'number' ||
      selfScore < 1 ||
      selfScore > 10
    ) {
      return errorResponse(
        422,
        'INVALID_SCORE',
        'Укажите результат и самооценку от 1 до 10',
        'reflection.self_score',
      );
    }

    if (result !== 'came_true' && (typeof factText !== 'string' || factText.trim().length === 0)) {
      return errorResponse(422, 'FACT_REQUIRED', 'Опишите, что получилось', 'reflection.fact_text');
    }

    const updated = completeMockGoal(goalId, {
      result,
      fact_text: typeof factText === 'string' ? factText.trim() : undefined,
      self_score: selfScore,
      publish_to_feed: reflection.publish_to_feed === true,
    });

    if (reflection.publish_to_feed === true && updated) {
      const profile = getMockProfile();
      const publication = addMockPublication(updated, {
        user_id: profile.user_id,
        nickname: profile.nickname,
        avatar_id: profile.avatar_id,
      });
      setMockGoalPublication(goalId, publication.publication_id);
    }

    return HttpResponse.json({
      goal_id: goalId,
      status: 'completed',
      updated_at: new Date().toISOString(),
      reflection: findMockGoal(goalId)?.reflection,
    });
  }),
  http.delete(`${API}/goals/:goalId`, async ({ request, params }) => {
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
      return errorResponse(400, 'CONFIRM_REQUIRED', 'Подтвердите удаление цели');
    }

    const goalId = String(params.goalId);

    if (!deleteMockGoal(goalId)) {
      return notFound();
    }

    return new HttpResponse(null, { status: 204 });
  }),
];
