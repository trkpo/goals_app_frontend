import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { useCreateGoal } from '@/features/goals/api/useCreateGoal';
import { useGoal } from '@/features/goals/api/useGoal';
import { useUpdateGoal } from '@/features/goals/api/useUpdateGoal';
import { useUpdateGoalStatus } from '@/features/goals/api/useUpdateGoalStatus';
import { toApiFailure, getFieldErrors } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';
import {
  Banner,
  Button,
  FormError,
  FormField,
  Input,
  PageLoader,
  Row,
  Textarea,
  Toolbar,
} from '@/shared/components';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import { REQUIRED_MESSAGE } from '@/shared/forms/schemas';
import styles from './GoalEditorPage.module.css';

type Goal = components['schemas']['Goal'];

const TITLE_MESSAGE = 'Название: от 3 до 100 символов';
const TEXT_MESSAGE = 'Не более 5000 символов';
const EXPECTED_RESULT_MESSAGE = 'Не более 500 символов';

const goalFormSchema = z.object({
  title: z.string().trim().min(3, TITLE_MESSAGE).max(100, TITLE_MESSAGE),
  goalText: z.string().trim().min(1, REQUIRED_MESSAGE).max(5000, TEXT_MESSAGE),
  pathText: z.string().trim().min(1, REQUIRED_MESSAGE).max(5000, TEXT_MESSAGE),
  expectedResult: z.string().trim().min(1, REQUIRED_MESSAGE).max(500, EXPECTED_RESULT_MESSAGE),
  plannedEndAt: z
    .string()
    .min(1, 'Укажите дату')
    .refine(
      (value) => new Date(`${value}T23:59:59`).getTime() > Date.now(),
      'Дата должна быть в будущем',
    ),
});

type GoalValues = z.infer<typeof goalFormSchema>;

const SERVER_FIELDS: Record<string, keyof GoalValues> = {
  title: 'title',
  goal_text: 'goalText',
  path_text: 'pathText',
  expected_result: 'expectedResult',
  planned_end_at: 'plannedEndAt',
};

const toFormValues = (goal?: Goal): GoalValues => ({
  title: goal?.title ?? '',
  goalText: goal?.goal_text ?? '',
  pathText: goal?.path_text ?? '',
  expectedResult: goal?.expected_result ?? '',
  plannedEndAt: goal?.planned_end_at.slice(0, 10) ?? '',
});

const toPayload = (values: GoalValues) => ({
  title: values.title,
  goal_text: values.goalText,
  path_text: values.pathText,
  expected_result: values.expectedResult,
  planned_end_at: new Date(`${values.plannedEndAt}T00:00:00.000Z`).toISOString(),
});

const normalizeFieldErrors = (fieldErrors: Record<string, string>) => {
  const normalized: Record<string, string> = {};

  Object.entries(fieldErrors).forEach(([field, message]) => {
    const target = SERVER_FIELDS[field];

    if (target) {
      normalized[target] = message;
    }
  });

  return normalized;
};

const GoalEditorForm = ({
  goal,
  etag,
  onConflict,
}: {
  goal?: Goal;
  etag?: string;
  onConflict: () => Promise<Goal | undefined>;
}) => {
  const navigate = useNavigate();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal(goal?.goal_id ?? '', etag);
  const updateStatus = useUpdateGoalStatus(goal?.goal_id ?? '');
  const updateGoalRef = useRef(updateGoal.mutateAsync);
  useEffect(() => {
    updateGoalRef.current = updateGoal.mutateAsync;
  }, [updateGoal.mutateAsync]);
  const [formError, setFormError] = useState<string>();
  const [autosaveState, setAutosaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const readonly = goal?.status === 'active' || goal?.status === 'completed';
  const form = useForm<GoalValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: toFormValues(goal),
    mode: 'onBlur',
  });
  const { setError, setFocus } = form;
  const resetRef = useRef(form.reset);
  useEffect(() => {
    resetRef.current = form.reset;
  }, [form.reset]);
  const onConflictRef = useRef(onConflict);
  useEffect(() => {
    onConflictRef.current = onConflict;
  }, [onConflict]);

  const watchedValues = useWatch({ control: form.control });
  const isDirty = form.formState.isDirty;

  useEffect(() => {
    if (!goal || goal.status !== 'draft' || !isDirty) {
      return;
    }

    const parsed = goalFormSchema.safeParse(watchedValues);

    if (!parsed.success) {
      return;
    }

    const timer = window.setTimeout(() => {
      setAutosaveState('saving');

      void (async () => {
        try {
          await updateGoalRef.current(toPayload(parsed.data));
          resetRef.current(parsed.data);
          setAutosaveState('saved');
        } catch (error) {
          const failure = toApiFailure(error);

          if (failure.code === 'VERSION_CONFLICT') {
            setFormError('Цель изменена в другом месте. Загружена актуальная версия.');
            const latest = await onConflictRef.current();
            if (latest) {
              resetRef.current(toFormValues(latest));
            }
            setAutosaveState('idle');
            return;
          }

          setAutosaveState('error');
        }
      })();
    }, 800);

    return () => {
      window.clearTimeout(timer);
    };
  }, [goal, isDirty, watchedValues]);

  const handleFailure = async (error: unknown) => {
    const failure = toApiFailure(error);

    if (failure.code === 'VERSION_CONFLICT') {
      setFormError('Цель изменена в другом месте. Загружена актуальная версия.');
      const latest = await onConflictRef.current();
      if (latest) {
        resetRef.current(toFormValues(latest));
      }
      return;
    }

    const fieldErrors = normalizeFieldErrors(getFieldErrors(failure));

    if (Object.keys(fieldErrors).length > 0) {
      applyServerErrors(setError, setFocus, fieldErrors);
      return;
    }

    setFormError(failure.message);
  };

  const save = (publish: boolean) =>
    form.handleSubmit(async (values) => {
      setFormError(undefined);

      try {
        if (goal) {
          await updateGoal.mutateAsync(toPayload(values));

          if (publish) {
            await updateStatus.mutateAsync({ status: 'active' });
          }

          void navigate(`/goals/${goal.goal_id}`);
          return;
        }

        const created = await createGoal.mutateAsync({
          ...toPayload(values),
          publish,
        });
        void navigate(`/goals/${created.goal_id}`);
      } catch (error) {
        await handleFailure(error);
      }
    });

  const title = goal ? 'Редактирование цели' : 'Новая цель';

  return (
    <div className={styles.page}>
      <Toolbar>
        <h1 className={styles.title}>{title}</h1>
        <Button
          variant="ghost"
          onClick={() => {
            void navigate(goal ? `/goals/${goal.goal_id}` : '/goals');
          }}
        >
          Назад
        </Button>
      </Toolbar>

      {readonly ? (
        <Banner variant="info">
          {goal?.status === 'active'
            ? 'Активная цель: текст цели заблокирован, изменить можно только через карточку цели.'
            : 'Завершённая цель доступна только для просмотра.'}
        </Banner>
      ) : null}

      {autosaveState !== 'idle' ? (
        <p className={styles.autosave}>
          {autosaveState === 'saving'
            ? 'Сохранение…'
            : autosaveState === 'saved'
              ? 'Черновик сохранён'
              : 'Не удалось сохранить черновик'}
        </p>
      ) : null}

      <FormError message={formError} />

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void save(false)(event);
        }}
        noValidate
      >
        <FormField
          label="Название"
          htmlFor="goal-title"
          error={form.formState.errors.title?.message}
          hint="От 3 до 100 символов."
        >
          <Input id="goal-title" disabled={readonly} {...form.register('title')} />
        </FormField>

        <FormField
          label="Цель"
          htmlFor="goal-text"
          error={form.formState.errors.goalText?.message}
          hint="Что вы хотите изменить или получить."
        >
          <Textarea id="goal-text" rows={5} disabled={readonly} {...form.register('goalText')} />
        </FormField>

        <FormField
          label="Путь к цели"
          htmlFor="goal-path"
          error={form.formState.errors.pathText?.message}
          hint="План действий, поддерживается Markdown."
        >
          <Textarea id="goal-path" rows={6} disabled={readonly} {...form.register('pathText')} />
        </FormField>

        <FormField
          label="Ожидаемый результат"
          htmlFor="goal-expected-result"
          error={form.formState.errors.expectedResult?.message}
          hint="Как поймёте, что цель достигнута."
        >
          <Textarea
            id="goal-expected-result"
            rows={3}
            disabled={readonly}
            {...form.register('expectedResult')}
          />
        </FormField>

        <FormField
          label="Планируемая дата завершения"
          htmlFor="goal-planned-end"
          error={form.formState.errors.plannedEndAt?.message}
        >
          <Input
            id="goal-planned-end"
            type="date"
            disabled={readonly}
            {...form.register('plannedEndAt')}
          />
        </FormField>

        {readonly ? (
          <Row between>
            <Button
              variant="ghost"
              onClick={() => {
                void navigate(goal ? `/goals/${goal.goal_id}` : '/goals');
              }}
            >
              К карточке цели
            </Button>
          </Row>
        ) : (
          <Row between>
            <Button
              variant="ghost"
              onClick={() => {
                void navigate('/goals');
              }}
            >
              Отмена
            </Button>
            <div className={styles.actions}>
              <Button
                type="submit"
                variant="secondary"
                isLoading={createGoal.isPending || updateGoal.isPending}
              >
                {goal ? 'Сохранить' : 'Сохранить черновик'}
              </Button>
              {goal ? (
                goal.status === 'draft' ? (
                  <Button
                    isLoading={updateStatus.isPending || updateGoal.isPending}
                    onClick={() => {
                      void save(true)();
                    }}
                  >
                    Опубликовать
                  </Button>
                ) : null
              ) : (
                <Button
                  onClick={() => {
                    void save(true)();
                  }}
                  isLoading={createGoal.isPending}
                >
                  Опубликовать
                </Button>
              )}
            </div>
          </Row>
        )}
      </form>
    </div>
  );
};

export const GoalEditorPage = () => {
  const { goalId } = useParams();
  const goalQuery = useGoal(goalId);
  const data = goalQuery.data;

  if (goalId && goalQuery.isLoading) {
    return <PageLoader />;
  }

  if (goalId && goalQuery.isError) {
    return <FormError message={toApiFailure(goalQuery.error).message} />;
  }

  if (goalId && !data) {
    return <FormError message="Цель не найдена" />;
  }

  return (
    <GoalEditorForm
      key={data?.goal.goal_id ?? 'new'}
      goal={data?.goal}
      etag={data?.etag ?? undefined}
      onConflict={async () => (await goalQuery.refetch()).data?.goal}
    />
  );
};
