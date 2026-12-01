import { http, HttpResponse } from 'msw';
import {
  addMockPublication,
  deleteMockPublication,
  findMockPublication,
  getMockPublications,
  hideMockPublication,
  setMockReaction,
  toFeedItem,
  toPublication,
} from '../feedDb';
import { getMockProfile, getMockUser, hasValidMockAccessToken } from '../db';
import { findMockGoal, setMockGoalPublication } from '../goalsDb';
import { getMockScenario } from '../scenarios';
import { API, errorResponse, readJson } from './utils';

const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 20;

const hasAccess = (request: Request) =>
  hasValidMockAccessToken(request.headers.get('Authorization'));

const currentAuthor = () => {
  const profile = getMockProfile();

  return {
    user_id: profile.user_id,
    nickname: profile.nickname,
    avatar_id: profile.avatar_id,
  };
};

const isOwnPublication = (authorId: string) => authorId === getMockUser().user_id;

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

export const feedHandlers = [
  http.get(`${API}/feed`, ({ request }) => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(503, 'STREAM_UNAVAILABLE', 'Лента временно недоступна');
    }

    const url = new URL(request.url);
    const sort = url.searchParams.get('sort') ?? 'popular';
    const result = url.searchParams.get('result');
    const limit = readLimit(url);
    const offset = readOffset(url);
    const visible = getMockPublications().filter((publication) => publication.status === 'visible');
    const filtered = result
      ? visible.filter((publication) => publication.result === result)
      : visible;
    const sorted = [...filtered].sort((first, second) => {
      if (sort === 'newest') {
        return new Date(second.published_at).getTime() - new Date(first.published_at).getTime();
      }

      if (sort === 'oldest') {
        return new Date(first.published_at).getTime() - new Date(second.published_at).getTime();
      }

      return second.support + second.energy - (first.support + first.energy);
    });
    const items = sorted.slice(offset, offset + limit).map(toFeedItem);
    const nextOffset = offset + limit;

    return HttpResponse.json({
      items,
      next_cursor: nextOffset < sorted.length ? String(nextOffset) : null,
    });
  }),
  http.put(`${API}/feed/publications/:publicationId/reactions`, async ({ request, params }) => {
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
    const publication = findMockPublication(String(params.publicationId));

    if (!publication) {
      return errorResponse(404, 'NOT_FOUND', 'Публикация не найдена');
    }

    if (isOwnPublication(publication.author.user_id)) {
      return errorResponse(403, 'CANNOT_REACT_TO_OWN', 'Нельзя реагировать на свою публикацию');
    }

    if (body?.reaction !== 'support' && body?.reaction !== 'energy') {
      return errorResponse(400, 'INVALID_REACTION', 'Некорректная реакция');
    }

    const reaction = publication.my_reaction === body.reaction ? null : body.reaction;
    const updated = setMockReaction(publication.publication_id, reaction);

    if (!updated) {
      return errorResponse(404, 'NOT_FOUND', 'Публикация не найдена');
    }

    return HttpResponse.json({
      publication_id: updated.publication_id,
      my_reaction: updated.my_reaction,
      reactions: {
        support: updated.support,
        energy: updated.energy,
      },
      reactions_total: updated.support + updated.energy,
    });
  }),
  http.patch(`${API}/feed/publications/:publicationId`, async ({ request, params }) => {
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
    const publication = findMockPublication(String(params.publicationId));

    if (!publication) {
      return errorResponse(404, 'NOT_FOUND', 'Публикация не найдена');
    }

    if (!isOwnPublication(publication.author.user_id)) {
      return errorResponse(403, 'FORBIDDEN', 'Можно менять только свою публикацию');
    }

    if (body?.visibility !== 'visible' && body?.visibility !== 'hidden') {
      return errorResponse(400, 'INVALID_VISIBILITY', 'Некорректная видимость');
    }

    const updated = hideMockPublication(publication.publication_id, body.visibility === 'hidden');

    if (!updated) {
      return errorResponse(404, 'NOT_FOUND', 'Публикация не найдена');
    }

    return HttpResponse.json(toPublication(updated));
  }),
  http.delete(`${API}/feed/publications/:publicationId`, ({ request, params }) => {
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

    const publication = findMockPublication(String(params.publicationId));

    if (!publication) {
      return errorResponse(404, 'NOT_FOUND', 'Публикация не найдена');
    }

    if (!isOwnPublication(publication.author.user_id)) {
      return errorResponse(403, 'FORBIDDEN', 'Можно удалить только свою публикацию');
    }

    deleteMockPublication(publication.publication_id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${API}/feed/stream`, () => {
    const scenario = getMockScenario();

    if (scenario === 'network-error') {
      return HttpResponse.error();
    }

    if (scenario === 'server-error') {
      return errorResponse(503, 'STREAM_UNAVAILABLE', 'Лента временно недоступна');
    }

    return new HttpResponse('event: changed\ndata: {"event":"changed","scope":"feed"}\n\n', {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });
  }),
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

    const publication = addMockPublication(goal, currentAuthor());
    setMockGoalPublication(goal.goal_id, publication.publication_id);

    return HttpResponse.json(toPublication(publication), { status: 201 });
  }),
];
