import { ThumbsUp, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDeletePublication } from '@/features/feed/api/useDeletePublication';
import { useFeed, type FeedResult, type FeedSort } from '@/features/feed/api/useFeed';
import { useFeedStream } from '@/features/feed/api/useFeedStream';
import { useSetReaction } from '@/features/feed/api/useSetReaction';
import { useUpdatePublicationVisibility } from '@/features/feed/api/useUpdatePublicationVisibility';
import { useAuth } from '@/features/auth/model/useAuth';
import { toApiFailure } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Dialog,
  EmptyState,
  FormError,
  PageLoader,
  Select,
  Toolbar,
  type BadgeVariant,
} from '@/shared/components';
import { avatarUrl } from '@/shared/lib/avatarUrl';
import styles from './FeedPage.module.css';

type FeedItem = components['schemas']['FeedItem'];
type ReflectionResult = components['schemas']['ReflectionResult'];

const RESULT_LABELS: Record<ReflectionResult, string> = {
  came_true: 'Сбылось',
  partially: 'Частично',
  failed: 'Не сбылось',
};

const RESULT_BADGES: Record<ReflectionResult, BadgeVariant> = {
  came_true: 'success',
  partially: 'partial',
  failed: 'fail',
};

const RESULTS: { id: FeedResult; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'came_true', label: 'Сбылось' },
  { id: 'partially', label: 'Частично' },
  { id: 'failed', label: 'Не сбылось' },
];

const SORTS: { id: FeedSort; label: string }[] = [
  { id: 'popular', label: 'По популярности' },
  { id: 'newest', label: 'Новые' },
  { id: 'oldest', label: 'Старые' },
];

const avatarNumber = (avatarId?: string | null) => {
  const match = avatarId ? /(\d+)$/.exec(avatarId) : null;
  const value = match ? Number(match[1]) : 1;
  return Math.min(16, Math.max(1, value));
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

const FeedCard = ({ item, own }: { item: FeedItem; own: boolean }) => {
  const reactions = useSetReaction(item.publication_id);
  const visibility = useUpdatePublicationVisibility(item.publication_id);
  const removePublication = useDeletePublication(item.publication_id);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string>();

  const react = async (reaction: 'support' | 'energy') => {
    setError(undefined);

    try {
      await reactions.mutateAsync(reaction);
    } catch (mutationError) {
      setError(toApiFailure(mutationError).message);
    }
  };

  const hide = async () => {
    setError(undefined);

    try {
      await visibility.mutateAsync('hidden');
    } catch (mutationError) {
      setError(toApiFailure(mutationError).message);
    }
  };

  const remove = async () => {
    setError(undefined);

    try {
      await removePublication.mutateAsync();
      setDeleteOpen(false);
    } catch (mutationError) {
      setDeleteOpen(false);
      setError(toApiFailure(mutationError).message);
    }
  };

  return (
    <Card className={styles.card}>
      <div className={styles.cardHead}>
        <Link className={styles.author} to={`/users/${item.author.user_id}`}>
          <Avatar
            avatarId={avatarNumber(item.author.avatar_id)}
            src={avatarUrl(item.author.avatar_id)}
            size="sm"
            label={item.author.nickname}
          />
          <span>{item.author.nickname}</span>
        </Link>
        <Badge variant={RESULT_BADGES[item.result]}>{RESULT_LABELS[item.result]}</Badge>
        <span className={styles.date}>{formatDate(item.published_at)}</span>
      </div>

      <h2 className={styles.title}>{item.title}</h2>
      {item.text ? <p className={styles.text}>{item.text}</p> : null}
      <p className={styles.meta}>Ожидаемый результат: {item.expected_result}</p>
      <p className={styles.meta}>Самооценка: {item.self_score} / 10</p>

      <FormError message={error} />

      <div className={styles.actions}>
        <Chip
          active={item.my_reaction === 'support'}
          disabled={own || reactions.isPending}
          onClick={() => {
            void react('support');
          }}
        >
          <ThumbsUp size={14} /> Поддержка {item.reactions.support}
        </Chip>
        <Chip
          active={item.my_reaction === 'energy'}
          disabled={own || reactions.isPending}
          onClick={() => {
            void react('energy');
          }}
        >
          <Zap size={14} /> Энергия {item.reactions.energy}
        </Chip>
        {own ? (
          <>
            <Button
              variant="link"
              isLoading={visibility.isPending}
              onClick={() => {
                void hide();
              }}
            >
              Скрыть
            </Button>
            <Button variant="link" onClick={() => setDeleteOpen(true)}>
              Удалить
            </Button>
          </>
        ) : null}
      </div>

      <Dialog
        open={deleteOpen}
        title="Удалить публикацию?"
        onClose={() => setDeleteOpen(false)}
        actions={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              isLoading={removePublication.isPending}
              onClick={() => {
                void remove();
              }}
            >
              Удалить
            </Button>
          </>
        }
      >
        <p>Публикация и реакции исчезнут из ленты. Отменить действие нельзя.</p>
      </Dialog>
    </Card>
  );
};

export const FeedPage = () => {
  const { user } = useAuth();
  const [sort, setSort] = useState<FeedSort>('popular');
  const [result, setResult] = useState<FeedResult>('all');
  const feed = useFeed({ sort, result });
  useFeedStream();

  const items = feed.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className={styles.page}>
      <Toolbar>
        <h1 className={styles.heading}>Лента</h1>
      </Toolbar>

      <div className={styles.filters}>
        <div className={styles.chips} role="group" aria-label="Фильтр по результату">
          {RESULTS.map((filter) => (
            <Chip
              key={filter.id}
              active={result === filter.id}
              onClick={() => setResult(filter.id)}
            >
              {filter.label}
            </Chip>
          ))}
        </div>
        <Select
          aria-label="Сортировка"
          className={styles.sort}
          value={sort}
          onChange={(event) => setSort(event.target.value as FeedSort)}
        >
          {SORTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      {feed.isLoading ? <PageLoader /> : null}

      {feed.isError ? (
        <div className={styles.error}>
          <FormError message={toApiFailure(feed.error).message} />
          <Button
            variant="secondary"
            onClick={() => {
              void feed.refetch();
            }}
          >
            Повторить
          </Button>
        </div>
      ) : null}

      {!feed.isLoading && !feed.isError ? (
        items.length > 0 ? (
          <div className={styles.list}>
            {items.map((item) => (
              <FeedCard
                key={item.publication_id}
                item={item}
                own={Boolean(user && user.user_id === item.author.user_id)}
              />
            ))}
            {feed.hasNextPage ? (
              <Button
                className={styles.more}
                variant="secondary"
                isLoading={feed.isFetchingNextPage}
                onClick={() => {
                  void feed.fetchNextPage();
                }}
              >
                Показать ещё
              </Button>
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="Пока нет публикаций"
            description="Как только появятся опубликованные итоги, они появятся здесь."
          />
        )
      ) : null}
    </div>
  );
};
