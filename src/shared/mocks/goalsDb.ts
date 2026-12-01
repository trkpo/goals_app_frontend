import type { components } from '@/shared/api/schema';

export type Goal = components['schemas']['Goal'];
export type GoalCreateRequest = components['schemas']['GoalCreateRequest'];
export type GoalUpdateRequest = components['schemas']['GoalUpdateRequest'];
export type GoalListItem = components['schemas']['GoalListItem'];
export type ReflectionInput = components['schemas']['ReflectionInput'];
export type MockGoal = Goal & { average_self_score: number | null };

const MOCK_GOALS: MockGoal[] = [
  {
    goal_id: '11111111-1111-4111-8111-111111111101',
    title: 'Выучить испанский до уровня B1',
    goal_text: 'Хочу свободно говорить на бытовые темы и понимать собеседника.',
    path_text: '## План\n1. Заниматься 3 раза в неделю.\n2. Смотреть сериалы без перевода.',
    expected_result: 'Свободный разговор на бытовые темы.',
    status: 'active',
    created_at: '2026-09-12T09:00:00Z',
    planned_end_at: '2026-12-01T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111102',
    title: 'Собрать домашний сервер',
    goal_text: 'Нужен сервер для хранения файлов и домашних сервисов.',
    path_text: '## Шаги\n1. Выбрать железо.\n2. Настроить резервные копии.',
    expected_result: 'Работающий сервер с доступом из домашней сети.',
    status: 'draft',
    created_at: '2026-10-08T12:30:00Z',
    planned_end_at: '2026-12-31T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111103',
    title: 'Пробежать 10 км без остановки',
    goal_text: 'Подготовиться к осеннему забегу и пробежать дистанцию целиком.',
    path_text: '## План\n1. Три тренировки в неделю.\n2. Постепенно увеличивать дистанцию.',
    expected_result: 'Финишировать на дистанции 10 км.',
    status: 'completed',
    created_at: '2026-07-01T08:15:00Z',
    planned_end_at: '2026-10-02T00:00:00Z',
    reflection: {
      result: 'came_true',
      fact_text: 'Пробежал 10 км за 58 минут.',
      self_score: 8,
      reflected_at: '2026-10-02T10:00:00Z',
    },
    average_self_score: 8,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111104',
    title: 'Прочитать 12 книг за год',
    goal_text: 'Читать регулярно и обсудить прочитанное с друзьями.',
    path_text: '## План\n1. Читать 30 минут в день.\n2. Вести список книг.',
    expected_result: '12 прочитанных книг и заметки по каждой.',
    status: 'active',
    created_at: '2026-01-10T10:00:00Z',
    planned_end_at: '2026-12-31T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111105',
    title: 'Съездить в горы',
    goal_text: 'Сходить в поход с палаткой и подняться на вершину.',
    path_text: '## План\n1. Выбрать маршрут.\n2. Собрать снаряжение.',
    expected_result: 'Поход на 3 дня с восхождением.',
    status: 'completed',
    created_at: '2026-03-15T11:20:00Z',
    planned_end_at: '2026-08-20T00:00:00Z',
    reflection: {
      result: 'came_true',
      fact_text: null,
      self_score: 9,
      reflected_at: '2026-08-21T18:00:00Z',
    },
    average_self_score: 9,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111106',
    title: 'Сделать ремонт в кабинете',
    goal_text: 'Обновить покрытие, свет и рабочее место.',
    path_text: '## План\n1. Заказать материалы.\n2. Сделать освещение.',
    expected_result: 'Комфортный кабинет для работы.',
    status: 'draft',
    created_at: '2026-10-15T14:45:00Z',
    planned_end_at: '2027-03-01T00:00:00Z',
    average_self_score: null,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111107',
    title: 'Выучить 100 английских слов',
    goal_text: 'Расширить словарный запас для поездок.',
    path_text: '## План\n1. Учить по 10 слов в день.\n2. Повторять в приложении.',
    expected_result: 'Уверенно использовать 100 новых слов.',
    status: 'completed',
    created_at: '2026-02-01T07:00:00Z',
    planned_end_at: '2026-04-01T00:00:00Z',
    reflection: {
      result: 'partially',
      fact_text: 'Выучил около 70 слов, часть забылась.',
      self_score: 7,
      reflected_at: '2026-04-02T09:00:00Z',
    },
    average_self_score: 7,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111108',
    title: 'Научиться готовить пасту',
    goal_text: 'Освоить несколько рецептов пасты и соусов.',
    path_text: '## План\n1. Готовить раз в неделю.\n2. Пробовать новые соусы.',
    expected_result: 'Уверенно готовить 5 видов пасты.',
    status: 'active',
    created_at: '2026-08-05T18:10:00Z',
    planned_end_at: '2026-11-15T00:00:00Z',
    average_self_score: null,
  },
];

const cloneGoal = (goal: MockGoal): MockGoal => ({
  ...goal,
  reflection: goal.reflection ? { ...goal.reflection } : undefined,
});

let goals: MockGoal[] = MOCK_GOALS.map(cloneGoal);
let versions = new Map<string, number>();

export const resetMockGoals = () => {
  goals = MOCK_GOALS.map(cloneGoal);
  versions = new Map();
};

export const getMockGoalEtag = (goalId: string) => `"goal-${goalId}-${versions.get(goalId) ?? 1}"`;

export const bumpMockGoalVersion = (goalId: string) => {
  const version = (versions.get(goalId) ?? 1) + 1;
  versions.set(goalId, version);
  return version;
};

export const getMockGoals = () => goals;

export const findMockGoal = (goalId: string) => goals.find((goal) => goal.goal_id === goalId);

export const createMockGoal = (input: Omit<GoalCreateRequest, 'publish'>, publish: boolean) => {
  const now = new Date().toISOString();
  const goal: MockGoal = {
    goal_id: crypto.randomUUID(),
    title: input.title,
    goal_text: input.goal_text,
    path_text: input.path_text,
    expected_result: input.expected_result,
    status: publish ? 'active' : 'draft',
    created_at: now,
    planned_end_at: input.planned_end_at,
    average_self_score: null,
  };

  goals = [goal, ...goals];
  return goal;
};

export const updateMockGoal = (goalId: string, patch: GoalUpdateRequest) => {
  const goal = findMockGoal(goalId);

  if (!goal) {
    return null;
  }

  const updated: MockGoal = { ...goal, ...patch };
  goals = goals.map((item) => (item.goal_id === goalId ? updated : item));
  return updated;
};

export const activateMockGoal = (goalId: string) => {
  const goal = findMockGoal(goalId);

  if (!goal) {
    return null;
  }

  const updated: MockGoal = { ...goal, status: 'active' };
  goals = goals.map((item) => (item.goal_id === goalId ? updated : item));
  return updated;
};

export const completeMockGoal = (goalId: string, reflection: ReflectionInput) => {
  const goal = findMockGoal(goalId);

  if (!goal) {
    return null;
  }

  const updated: MockGoal = {
    ...goal,
    status: 'completed',
    reflection: {
      result: reflection.result,
      fact_text: reflection.fact_text ?? null,
      self_score: reflection.self_score,
      reflected_at: new Date().toISOString(),
      publication_id: null,
    },
    average_self_score: reflection.self_score,
  };
  goals = goals.map((item) => (item.goal_id === goalId ? updated : item));
  return updated;
};

export const setMockGoalPublication = (goalId: string, publicationId: string) => {
  const goal = findMockGoal(goalId);

  if (!goal || !goal.reflection) {
    return null;
  }

  const updated: MockGoal = {
    ...goal,
    reflection: { ...goal.reflection, publication_id: publicationId },
  };
  goals = goals.map((item) => (item.goal_id === goalId ? updated : item));
  return updated;
};

export const deleteMockGoal = (goalId: string) => {
  const exists = Boolean(findMockGoal(goalId));
  goals = goals.filter((goal) => goal.goal_id !== goalId);
  return exists;
};

export const toGoalListItem = (goal: MockGoal): GoalListItem => ({
  goal_id: goal.goal_id,
  title: goal.title,
  status: goal.status,
  created_at: goal.created_at,
  planned_end_at: goal.planned_end_at,
  average_self_score: goal.average_self_score,
});
