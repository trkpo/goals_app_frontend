import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { useDeleteGoal } from '@/features/goals/api/useDeleteGoal';
import { useGoal } from '@/features/goals/api/useGoal';
import { usePublishGoal } from '@/features/goals/api/usePublishGoal';
import { useUpdateGoalStatus } from '@/features/goals/api/useUpdateGoalStatus';
import { getFieldErrors, toApiFailure } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';
import {
  Badge,
  Banner,
  Button,
  Card,
  Checkbox,
  Dialog,
  FormError,
  FormField,
  Input,
  PageLoader,
  Select,
  Textarea,
  Toolbar,
  type BadgeVariant,
} from '@/shared/components';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import styles from './GoalDetailPage.module.css';

type Goal = components['schemas']['Goal'];
type ReflectionResult = components['schemas']['ReflectionResult'];

const STATUS_LABELS: Record<Goal['status'], string> = {
  draft: 'Черновик',
  active: 'Активен',
  completed: 'Завершён',
};

const STATUS_BADGES: Record<Goal['status'], BadgeVariant> = {
  draft: 'draft',
  active: 'active',
  completed: 'done',
};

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

const reflectionSchema = z
  .object({
    result: z.enum(['came_true', 'partially', 'failed']),
    factText: z.string().max(3000, 'Не более 3000 символов'),
    selfScore: z
      .number({ message: 'Укажите оценку' })
      .int('Оценка должна быть целым числом')
      .min(1, 'Оценка от 1 до 10')
      .max(10, 'Оценка от 1 до 10'),
    publishToFeed: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.result !== 'came_true' && values.factText.trim().length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['factText'],
        message: 'Опишите, что получилось',
      });
    }
  });

type ReflectionValues = z.infer<typeof reflectionSchema>;

const REFLECTION_FIELDS: Record<string, keyof ReflectionValues> = {
  'reflection.result': 'result',
  'reflection.fact_text': 'factText',
  'reflection.self_score': 'selfScore',
  result: 'result',
  fact_text: 'factText',
  self_score: 'selfScore',
};

const normalizeReflectionErrors = (fieldErrors: Record<string, string>) => {
  const normalized: Record<string, string> = {};

  Object.entries(fieldErrors).forEach(([field, message]) => {
    const target = REFLECTION_FIELDS[field];

    if (target) {
      normalized[target] = message;
    }
  });

  return normalized;
};

const MARKDOWN_COMPONENTS = {
  h1: 'h3',
  h2: 'h4',
} as const;

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

const ReflectionBlock = ({ goal }: { goal: Goal }) => {
  if (!goal.reflection) {
    return null;
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Итог</h2>
      <div className={styles.reflectionHead}>
        <Badge variant={RESULT_BADGES[goal.reflection.result]}>
          {RESULT_LABELS[goal.reflection.result]}
        </Badge>
        <span className={styles.score}>Самооценка: {goal.reflection.self_score} / 10</span>
      </div>
      {goal.reflection.fact_text ? (
        <p className={styles.text}>{goal.reflection.fact_text}</p>
      ) : null}
      <p className={styles.meta}>Итог подведён {formatDate(goal.reflection.reflected_at)}</p>
      {goal.reflection.publication_id ? (
        <p className={styles.meta}>Итог опубликован в ленте.</p>
      ) : null}
    </section>
  );
};

const ReflectionDialog = ({
  goal,
  open,
  onClose,
}: {
  goal: Goal;
  open: boolean;
  onClose: () => void;
}) => {
  const status = useUpdateGoalStatus(goal.goal_id);
  const [formError, setFormError] = useState<string>();
  const form = useForm<ReflectionValues>({
    resolver: zodResolver(reflectionSchema),
    defaultValues: {
      result: 'came_true',
      factText: '',
      selfScore: 7,
      publishToFeed: false,
    },
    mode: 'onBlur',
  });
  const result = useWatch({ control: form.control, name: 'result' });

  const submit = form.handleSubmit(async (values) => {
    setFormError(undefined);

    try {
      await status.mutateAsync({
        status: 'completed',
        reflection: {
          result: values.result,
          fact_text: values.result === 'came_true' ? undefined : values.factText,
          self_score: values.selfScore,
          publish_to_feed: values.publishToFeed,
        },
      });
      form.reset();
      onClose();
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = normalizeReflectionErrors(getFieldErrors(failure));

      if (Object.keys(fieldErrors).length > 0) {
        applyServerErrors(form.setError, form.setFocus, fieldErrors);
        return;
      }

      setFormError(failure.message);
    }
  });

  return (
    <Dialog
      open={open}
      title="Завершить цель"
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button
            isLoading={status.isPending}
            onClick={() => {
              void submit();
            }}
          >
            Завершить
          </Button>
        </>
      }
    >
      <FormError message={formError} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        noValidate
      >
        <FormField
          label="Результат"
          htmlFor="reflection-result"
          error={form.formState.errors.result?.message}
        >
          <Select id="reflection-result" {...form.register('result')}>
            <option value="came_true">Сбылось</option>
            <option value="partially">Частично</option>
            <option value="failed">Не сбылось</option>
          </Select>
        </FormField>

        {result !== 'came_true' ? (
          <FormField
            label="Что получилось"
            htmlFor="reflection-fact"
            error={form.formState.errors.factText?.message}
          >
            <Textarea id="reflection-fact" rows={3} {...form.register('factText')} />
          </FormField>
        ) : null}

        <FormField
          label="Самооценка"
          htmlFor="reflection-score"
          error={form.formState.errors.selfScore?.message}
          hint="От 1 до 10."
        >
          <Input
            id="reflection-score"
            type="number"
            min={1}
            max={10}
            {...form.register('selfScore', { valueAsNumber: true })}
          />
        </FormField>

        <Checkbox label="Опубликовать итог в ленте" {...form.register('publishToFeed')} />
      </form>
    </Dialog>
  );
};

const DetailContent = ({ goal }: { goal: Goal }) => {
  const navigate = useNavigate();
  const status = useUpdateGoalStatus(goal.goal_id);
  const deleteGoal = useDeleteGoal(goal.goal_id);
  const publishGoal = usePublishGoal(goal.goal_id);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [message, setMessage] = useState<string>();

  const activate = async () => {
    setActionError(undefined);
    setMessage(undefined);

    try {
      await status.mutateAsync({ status: 'active' });
      setMessage('Цель активирована');
    } catch (error) {
      setActionError(toApiFailure(error).message);
    }
  };

  const remove = async () => {
    setActionError(undefined);

    try {
      await deleteGoal.mutateAsync();
      void navigate('/goals');
    } catch (error) {
      setDeleteOpen(false);
      setActionError(toApiFailure(error).message);
    }
  };

  const publish = async () => {
    setActionError(undefined);
    setMessage(undefined);

    try {
      await publishGoal.mutateAsync();
      setMessage('Итог опубликован в ленте');
    } catch (error) {
      setActionError(toApiFailure(error).message);
    }
  };

  return (
    <div className={styles.page}>
      <Toolbar>
        <div className={styles.heading}>
          <h1 className={styles.title}>{goal.title}</h1>
          <Badge variant={STATUS_BADGES[goal.status]}>{STATUS_LABELS[goal.status]}</Badge>
        </div>
        <div className={styles.actions}>
          {goal.status === 'draft' ? (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  void navigate(`/goals/${goal.goal_id}/edit`);
                }}
              >
                Редактировать
              </Button>
              <Button
                isLoading={status.isPending}
                onClick={() => {
                  void activate();
                }}
              >
                Активировать
              </Button>
            </>
          ) : null}
          {goal.status === 'active' ? (
            <Button onClick={() => setReflectionOpen(true)}>Завершить цель</Button>
          ) : null}
          {goal.status === 'completed' && !goal.reflection?.publication_id ? (
            <Button
              isLoading={publishGoal.isPending}
              onClick={() => {
                void publish();
              }}
            >
              Опубликовать в ленту
            </Button>
          ) : null}
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            Удалить
          </Button>
        </div>
      </Toolbar>

      <FormError message={actionError} />
      {message ? <Banner variant="info">{message}</Banner> : null}

      <Card className={styles.card}>
        <p className={styles.meta}>Создана {formatDate(goal.created_at)}</p>
        <p className={styles.meta}>Планируемое завершение: {formatDate(goal.planned_end_at)}</p>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Цель</h2>
          <p className={styles.text}>{goal.goal_text}</p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Путь к цели</h2>
          <div className={styles.markdown}>
            <ReactMarkdown skipHtml remarkPlugins={[remarkBreaks]} components={MARKDOWN_COMPONENTS}>
              {goal.path_text}
            </ReactMarkdown>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Ожидаемый результат</h2>
          <p className={styles.text}>{goal.expected_result}</p>
        </section>

        <ReflectionBlock goal={goal} />
      </Card>

      <ReflectionDialog
        goal={goal}
        open={reflectionOpen}
        onClose={() => setReflectionOpen(false)}
      />

      <Dialog
        open={deleteOpen}
        title="Удалить цель?"
        onClose={() => setDeleteOpen(false)}
        actions={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              isLoading={deleteGoal.isPending}
              onClick={() => {
                void remove();
              }}
            >
              Удалить
            </Button>
          </>
        }
      >
        <p>Цель и связанные с ней публикации будут удалены. Отменить действие нельзя.</p>
      </Dialog>
    </div>
  );
};

export const GoalDetailPage = () => {
  const { goalId } = useParams();
  const goalQuery = useGoal(goalId);

  if (goalQuery.isLoading) {
    return <PageLoader />;
  }

  if (goalQuery.isError) {
    return <FormError message={toApiFailure(goalQuery.error).message} />;
  }

  if (!goalQuery.data) {
    return <FormError message="Цель не найдена" />;
  }

  return <DetailContent key={goalQuery.data.goal.goal_id} goal={goalQuery.data.goal} />;
};
