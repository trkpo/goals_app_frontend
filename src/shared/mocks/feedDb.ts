import type { components } from '@/shared/api/schema';

export type FeedItem = components['schemas']['FeedItem'];
export type Author = components['schemas']['Author'];
export type Goal = components['schemas']['Goal'];
export type Publication = components['schemas']['Publication'];
export type ReactionType = components['schemas']['ReactionType'];
export type ReflectionResult = components['schemas']['ReflectionResult'];

export interface MockPublication {
  publication_id: string;
  goal_id: string;
  author: Author;
  title: string;
  text: string | null;
  expected_result: string;
  result: ReflectionResult;
  self_score: number;
  published_at: string;
  status: 'visible' | 'hidden';
  support: number;
  energy: number;
  my_reaction: ReactionType | null;
}

const ANNA: Author = {
  user_id: '22222222-2222-4222-8222-222222222201',
  nickname: 'Анна Петрова',
  avatar_id: 'avatar_07',
};

const IVAN: Author = {
  user_id: '44444444-4444-4444-8444-444444444401',
  nickname: 'Иван Смирнов',
  avatar_id: 'avatar_11',
};

const NEW_USER: Author = {
  user_id: '33333333-3333-4333-8333-333333333301',
  nickname: 'Новый Пользователь',
  avatar_id: 'avatar_05',
};

const MOCK_PUBLICATIONS: MockPublication[] = [
  {
    publication_id: '55555555-5555-4555-8555-555555555501',
    goal_id: '66666666-6666-4666-8666-666666666601',
    author: ANNA,
    title: 'Выучить испанский до уровня B1',
    text: 'Сдала экзамен и теперь свободно говорю на бытовые темы.',
    expected_result: 'Свободный разговор на бытовые темы.',
    result: 'came_true',
    self_score: 10,
    published_at: '2026-11-25T10:00:00Z',
    status: 'visible',
    support: 20,
    energy: 7,
    my_reaction: null,
  },
  {
    publication_id: '55555555-5555-4555-8555-555555555502',
    goal_id: '66666666-6666-4666-8666-666666666602',
    author: ANNA,
    title: 'Пробежать полумарафон за 3 месяца',
    text: 'Финишировала за 2 часа 5 минут.',
    expected_result: 'Финишировать на полумарафоне.',
    result: 'came_true',
    self_score: 9,
    published_at: '2026-11-20T08:30:00Z',
    status: 'visible',
    support: 12,
    energy: 4,
    my_reaction: null,
  },
  {
    publication_id: '55555555-5555-4555-8555-555555555503',
    goal_id: '66666666-6666-4666-8666-666666666603',
    author: IVAN,
    title: 'Прочитать 12 книг за год',
    text: 'Прочитал 9 книг, две бросил на середине.',
    expected_result: '12 прочитанных книг и заметки по каждой.',
    result: 'partially',
    self_score: 7,
    published_at: '2026-11-18T19:15:00Z',
    status: 'visible',
    support: 5,
    energy: 2,
    my_reaction: null,
  },
  {
    publication_id: '55555555-5555-4555-8555-555555555504',
    goal_id: '66666666-6666-4666-8666-666666666604',
    author: NEW_USER,
    title: 'Собрать домашний сервер',
    text: null,
    expected_result: 'Работающий сервер с доступом из домашней сети.',
    result: 'came_true',
    self_score: 8,
    published_at: '2026-11-10T12:00:00Z',
    status: 'visible',
    support: 2,
    energy: 0,
    my_reaction: null,
  },
  {
    publication_id: '55555555-5555-4555-8555-555555555505',
    goal_id: '66666666-6666-4666-8666-666666666605',
    author: IVAN,
    title: 'Научиться готовить пасту',
    text: 'Освоил четыре рецепта, соусы пока получаются не всегда.',
    expected_result: 'Уверенно готовить 5 видов пасты.',
    result: 'partially',
    self_score: 6,
    published_at: '2026-11-05T18:00:00Z',
    status: 'visible',
    support: 1,
    energy: 1,
    my_reaction: null,
  },
  {
    publication_id: '55555555-5555-4555-8555-555555555506',
    goal_id: '66666666-6666-4666-8666-666666666606',
    author: {
      user_id: '550e8400-e29b-41d4-a716-446655440000',
      nickname: 'Марина К.',
      avatar_id: 'avatar_03',
    },
    title: 'Съездить в горы',
    text: 'Поход получился отличным, вершина покорена.',
    expected_result: 'Поход на 3 дня с восхождением.',
    result: 'came_true',
    self_score: 9,
    published_at: '2026-11-15T16:40:00Z',
    status: 'visible',
    support: 7,
    energy: 3,
    my_reaction: null,
  },
];

const clonePublication = (publication: MockPublication): MockPublication => ({
  ...publication,
  author: { ...publication.author },
});

let publications: MockPublication[] = MOCK_PUBLICATIONS.map(clonePublication);

export const resetMockPublications = () => {
  publications = MOCK_PUBLICATIONS.map(clonePublication);
};

export const getMockPublications = () => publications;

export const findMockPublication = (publicationId: string) =>
  publications.find((publication) => publication.publication_id === publicationId);

export const addMockPublication = (goal: Goal, author: Author) => {
  const publication: MockPublication = {
    publication_id: crypto.randomUUID(),
    goal_id: goal.goal_id,
    author: { ...author },
    title: goal.title,
    text: goal.reflection?.fact_text ?? null,
    expected_result: goal.expected_result,
    result: goal.reflection?.result ?? 'came_true',
    self_score: goal.reflection?.self_score ?? 0,
    published_at: new Date().toISOString(),
    status: 'visible',
    support: 0,
    energy: 0,
    my_reaction: null,
  };

  publications = [publication, ...publications];
  return publication;
};

export const hideMockPublication = (publicationId: string, hidden: boolean) => {
  const publication = findMockPublication(publicationId);

  if (!publication) {
    return null;
  }

  publication.status = hidden ? 'hidden' : 'visible';
  return publication;
};

export const deleteMockPublication = (publicationId: string) => {
  const exists = Boolean(findMockPublication(publicationId));
  publications = publications.filter((publication) => publication.publication_id !== publicationId);
  return exists;
};

export const setMockReaction = (publicationId: string, reaction: ReactionType | null) => {
  const publication = findMockPublication(publicationId);

  if (!publication) {
    return null;
  }

  if (publication.my_reaction) {
    publication[publication.my_reaction] = Math.max(0, publication[publication.my_reaction] - 1);
  }

  publication.my_reaction = reaction;

  if (reaction) {
    publication[reaction] += 1;
  }

  return publication;
};

export const toFeedItem = (publication: MockPublication): FeedItem => ({
  publication_id: publication.publication_id,
  author: publication.author,
  published_at: publication.published_at,
  title: publication.title,
  text: publication.text,
  expected_result: publication.expected_result,
  result: publication.result,
  self_score: publication.self_score,
  reactions: {
    support: publication.support,
    energy: publication.energy,
  },
  reactions_total: publication.support + publication.energy,
  my_reaction: publication.my_reaction,
});

export const toPublication = (publication: MockPublication): Publication => ({
  publication_id: publication.publication_id,
  goal_id: publication.goal_id,
  status: publication.status,
  expected_result: publication.expected_result,
});
