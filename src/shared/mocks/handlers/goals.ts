import { http, HttpResponse } from 'msw';
import type { components } from '@/shared/api/schema';
import { hasValidMockAccessToken } from '../db';
import { getMockScenario } from '../scenarios';
import { API, errorResponse } from './utils';

type GoalListItem = components['schemas']['GoalListItem'];
type GoalStatus = components['schemas']['GoalStatus'];

const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 20;

const MOCK_GOALS: GoalListItem[] = [
  {
    goal_id: '11111111-1111-4111-8111-111111111101',
    title: 'Выучить испанский до уровня B1',
    status: 'active',
    created_at: '2026-09-12T09:00:00Z',
    planned_end_at: '2026-12-01T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111102',
    title: 'Собрать домашний сервер',
    status: 'draft',
    created_at: '2026-10-08T12:30:00Z',
    planned_end_at: '2026-12-31T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111103',
    title: 'Пробежать 10 км без остановки',
    status: 'completed',
    created_at: '2026-07-01T08:15:00Z',
    planned_end_at: '2026-10-02T00:00:00Z',
    average_self_score: 8,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111104',
    title: 'Прочитать 12 книг за год',
    status: 'active',
    created_at: '2026-01-10T10:00:00Z',
    planned_end_at: '2026-12-31T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111105',
    title: 'Съездить в горы',
    status: 'completed',
    created_at: '2026-03-15T11:20:00Z',
    planned_end_at: '2026-08-20T00:00:00Z',
    average_self_score: 9,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111106',
    title: 'Сделать ремонт в кабинете',
    status: 'draft',
    created_at: '2026-10-15T14:45:00Z',
    planned_end_at: '2027-03-01T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111107',
    title: 'Выучить 100 английских слов',
    status: 'completed',
    created_at: '2026-02-01T07:00:00Z',
    planned_end_at: '2026-04-01T00:00:00Z',
    average_self_score: 7,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111108',
    title: 'Научиться готовить пасту',
    status: 'active',
    created_at: '2026-08-05T18:10:00Z',
    planned_end_at: '2026-11-15T00:00:00Z',
    average_self_score: null,
  },
];

const isGoalStatus = (value: string): value is GoalStatus =>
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

export const goalHandlers = [
  http.get(`${API}/goals`, ({ request }) => {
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

    const url = new URL(request.url);
    const statuses = url.searchParams.getAll('status').filter(isGoalStatus);
    const sort = url.searchParams.get('sort') === 'created_asc' ? 'created_asc' : 'created_desc';
    const limit = readLimit(url);
    const offset = readOffset(url);
    const filtered = MOCK_GOALS.filter(
      (goal) => statuses.length === 0 || statuses.includes(goal.status),
    );
    const sorted = [...filtered].sort((first, second) => {
      const firstTime = new Date(first.created_at).getTime();
      const secondTime = new Date(second.created_at).getTime();
      return sort === 'created_asc' ? firstTime - secondTime : secondTime - firstTime;
    });
    const items = sorted.slice(offset, offset + limit);
    const nextOffset = offset + limit;
    const nextCursor = nextOffset < sorted.length ? String(nextOffset) : null;

    return HttpResponse.json({
      items,
      next_cursor: nextCursor,
      empty: MOCK_GOALS.length === 0,
    });
  }),
];
