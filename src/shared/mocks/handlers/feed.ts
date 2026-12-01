import { http, HttpResponse } from 'msw';
import { addMockPublication, toPublication } from '../feedDb';
import { getMockUser, hasValidMockAccessToken } from '../db';
import { findMockGoal, setMockGoalPublication } from '../goalsDb';
import { getMockScenario } from '../scenarios';
import { API, errorResponse, readJson } from './utils';

const hasAccess = (request: Request) =>
  hasValidMockAccessToken(request.headers.get('Authorization'));

export const feedHandlers = [
  http.post(`${API}/feed/publications`, async ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(500, 'INTERNAL_ERROR', 'Что-то пошло не так, попробуйте позже');
    }

    if (!hasAccess(request)) {
      return errorResponse(401, 'UNAUTHORIZED', 'Сеанс завершён, войдите снова');
    }

    const body = await readJson(request);

    if (!body || typeof body.goal_id !== 'string') {
      return errorResponse(400, 'GOAL_ID_REQUIRED', 'Укажите цель', 'goal_id');
    }

    const goal = findMockGoal(body.goal_id);

    if (!goal) {
      return errorResponse(404, 'NOT_FOUND', 'Цель не найдена');
    }

    if (goal.status !== 'completed' || !goal.reflection) {
      return errorResponse(
        409,
        'DRAFT_NOT_PUBLISHABLE',
        'Публикация доступна только для завершённой цели',
      );
    }

    if (goal.reflection.publication_id) {
      return errorResponse(409, 'ALREADY_PUBLISHED', 'Итог уже опубликован');
    }

    const publication = addMockPublication(
      goal.goal_id,
      getMockUser().user_id,
      goal.expected_result,
    );
    setMockGoalPublication(goal.goal_id, publication.publication_id);

    return HttpResponse.json(toPublication(publication), { status: 201 });
  }),
];
