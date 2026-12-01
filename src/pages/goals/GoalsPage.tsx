import { Target } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  useGoals,
  type GoalStatus,
  type GoalStatusFilter,
  type GoalsSort,
} from '@/features/goals/api/useGoals';
import { toApiFailure } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  FormError,
  PageLoader,
  Select,
  Toolbar,
  type BadgeVariant,
} from '@/shared/components';
import styles from './GoalsPage.module.css';

type GoalListItem = components['schemas']['GoalListItem'];

const STATUS_LABELS: Record<GoalStatus, string> = {
  draft: 'Черновик',
  active: 'Активен',
  completed: 'Завершён',
};

const STATUS_BADGES: Record<GoalStatus, BadgeVariant> = {
  draft: 'draft',
  active: 'active',
  completed: 'done',
};

const FILTERS: { id: GoalStatusFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'draft', label: 'Черновик' },
  { id: 'active', label: 'Активен' },
  { id: 'completed', label: 'Завершён' },
];

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

const formatScore = (value: number) => value.toString().replace('.', ',');

const GoalCard = ({ goal }: { goal: GoalListItem }) => (
  <Link className={styles.goalLink} to={`/goals/${goal.goal_id}`}>
    <Card className={styles.goalCard}>
      <div className={styles.goalHead}>
        <Badge variant={STATUS_BADGES[goal.status]}>{STATUS_LABELS[goal.status]}</Badge>
        <span className={styles.goalDate}>Создана {formatDate(goal.created_at)}</span>
      </div>
      <h2 className={styles.goalTitle}>{goal.title}</h2>
      <p className={styles.goalMeta}>Дата завершения: {formatDate(goal.planned_end_at)}</p>
      {goal.average_self_score !== null ? (
        <p className={styles.goalMeta}>
          Средняя самооценка: {formatScore(goal.average_self_score)} / 10
        </p>
      ) : null}
    </Card>
  </Link>
);

export const GoalsPage = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<GoalStatusFilter>('all');
  const [sort, setSort] = useState<GoalsSort>('created_desc');
  const goals = useGoals({ status, sort });

  const items = goals.data?.pages.flatMap((page) => page.items) ?? [];

  const createGoal = () => {
    void navigate('/goals/new');
  };

  return (
    <div className={styles.page}>
      <Toolbar>
        <h1 className={styles.title}>Мои цели</h1>
        <Button onClick={createGoal}>Создать цель</Button>
      </Toolbar>

      <div className={styles.filters}>
        <div className={styles.chips} role="group" aria-label="Фильтр по статусу">
          {FILTERS.map((filter) => (
            <Chip
              key={filter.id}
              active={status === filter.id}
              onClick={() => setStatus(filter.id)}
            >
              {filter.label}
            </Chip>
          ))}
        </div>
        <Select
          aria-label="Сортировка"
          className={styles.sort}
          value={sort}
          onChange={(event) => setSort(event.target.value as GoalsSort)}
        >
          <option value="created_desc">По дате создания (новые)</option>
          <option value="created_asc">По дате создания (старые)</option>
        </Select>
      </div>

      {goals.isLoading ? <PageLoader /> : null}

      {goals.isError ? (
        <div className={styles.error}>
          <FormError message={toApiFailure(goals.error).message} />
          <Button
            variant="secondary"
            onClick={() => {
              void goals.refetch();
            }}
          >
            Повторить
          </Button>
        </div>
      ) : null}

      {!goals.isLoading && !goals.isError ? (
        items.length > 0 ? (
          <div className={styles.list}>
            {items.map((goal) => (
              <GoalCard key={goal.goal_id} goal={goal} />
            ))}
            {goals.hasNextPage ? (
              <Button
                className={styles.more}
                variant="secondary"
                isLoading={goals.isFetchingNextPage}
                onClick={() => {
                  void goals.fetchNextPage();
                }}
              >
                Показать ещё
              </Button>
            ) : null}
          </div>
        ) : (
          <EmptyState
            icon={<Target size={40} />}
            title={status === 'all' ? 'Нет целей' : 'Нет целей с таким статусом'}
            description={
              status === 'all'
                ? 'Создайте первую цель, чтобы начать отслеживать прогресс.'
                : 'Попробуйте выбрать другой статус.'
            }
            action={
              status === 'all' ? (
                <Button onClick={createGoal}>Создать цель</Button>
              ) : (
                <Button variant="ghost" onClick={() => setStatus('all')}>
                  Показать все
                </Button>
              )
            }
          />
        )
      ) : null}
    </div>
  );
};
