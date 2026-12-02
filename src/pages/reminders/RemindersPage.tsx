import { useMemo, useState } from 'react';
import { useGoals, type GoalStatusFilter, type GoalsSort } from '@/features/goals/api/useGoals';
import { useNotificationSettings } from '@/features/notifications/api/useNotificationSettings';
import { useNotifications } from '@/features/notifications/api/useNotifications';
import { useReminderActivities } from '@/features/notifications/api/useReminderActivities';
import { useSetNotificationActivity } from '@/features/notifications/api/useSetNotificationActivity';
import { useUpdateNotificationSettings } from '@/features/notifications/api/useUpdateNotificationSettings';
import { toApiFailure } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';
import {
  Badge,
  Banner,
  Card,
  EmptyState,
  FormError,
  Input,
  PageLoader,
  SettingsRow,
  Switch,
  Toolbar,
} from '@/shared/components';
import styles from './RemindersPage.module.css';

type GoalListItem = components['schemas']['GoalListItem'];
type Notification = components['schemas']['Notification'];

const ACTIVE_FILTER: GoalStatusFilter = 'active';
const DEFAULT_SORT: GoalsSort = 'created_desc';
const DAY_MS = 24 * 60 * 60 * 1000;

interface ReminderState {
  enabled: boolean;
  days: number;
}

const isValidDays = (days: number) => Number.isInteger(days) && days >= 1 && days <= 365;

const deriveReminder = (
  goal: GoalListItem,
  notifications: Notification[],
  defaultDays: number,
): ReminderState => {
  const notification = notifications.find((item) => item.goal_id === goal.goal_id);

  if (!notification) {
    return { enabled: true, days: defaultDays };
  }

  if (notification.delivered_at !== null) {
    // Backend disables the reminder after delivery and does not expose its
    // per-goal interval, so only the default interval is known here.
    return { enabled: false, days: defaultDays };
  }

  const days = Math.round(
    (new Date(notification.scheduled_at).getTime() - new Date(goal.created_at).getTime()) / DAY_MS,
  );

  return {
    enabled: true,
    days: isValidDays(days) ? days : defaultDays,
  };
};

const formatDate = (value: string | Date) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));

const reminderDate = (createdAt: string, days: number) =>
  new Date(new Date(createdAt).getTime() + days * 24 * 60 * 60 * 1000);

const EMAIL_STATUS_LABELS: Record<string, string> = {
  sent: 'Письмо отправлено',
  failed: 'Письмо не отправлено',
  not_requested: 'Без e-mail',
};

export const RemindersPage = () => {
  const settingsQuery = useNotificationSettings();
  const notificationsQuery = useNotifications();
  const activitiesQuery = useReminderActivities();
  const updateSettings = useUpdateNotificationSettings();
  const setActivity = useSetNotificationActivity();
  const goals = useGoals({ status: ACTIVE_FILTER, sort: DEFAULT_SORT });
  const [overrides, setOverrides] = useState<Record<string, ReminderState>>({});
  const [error, setError] = useState<string>();
  const [intervalError, setIntervalError] = useState<string>();

  const activeGoals = useMemo(
    () => goals.data?.pages.flatMap((page) => page.items) ?? [],
    [goals.data?.pages],
  );

  const notifications = notificationsQuery.data?.items ?? [];
  const activities = activitiesQuery.data?.items ?? [];
  const hasEmailError = notifications.some((item) => item.email_status === 'failed');
  const goalTitles = new Map(activeGoals.map((goal) => [goal.goal_id, goal.title]));
  const defaultDays = settingsQuery.data?.default_remind_after_days ?? 7;
  const activityByGoal = new Map(activities.map((item) => [item.goal_id, item]));

  const reminderFor = (goal: GoalListItem) => {
    const override = overrides[goal.goal_id];

    if (override) {
      return override;
    }

    const activity = activityByGoal.get(goal.goal_id);

    if (activity) {
      return {
        enabled: activity.enabled,
        days: activity.remind_after_days ?? defaultDays,
      };
    }

    return deriveReminder(goal, notifications, defaultDays);
  };

  const saveReminder = async (goalId: string, next: ReminderState) => {
    setError(undefined);

    try {
      const saved = await setActivity.mutateAsync({
        goal_id: goalId,
        enabled: next.enabled,
        remind_after_days: next.days,
      });

      setOverrides((state) => ({
        ...state,
        [goalId]: {
          enabled: saved.enabled,
          days: saved.remind_after_days ?? next.days,
        },
      }));
    } catch (mutationError) {
      setError(toApiFailure(mutationError).message);
    }
  };

  const toggleReminder = (goal: GoalListItem, enabled: boolean) => {
    const current = reminderFor(goal);
    const next = { ...current, enabled };
    setOverrides((state) => ({ ...state, [goal.goal_id]: next }));

    if (enabled && !isValidDays(next.days)) {
      setIntervalError('Интервал должен быть от 1 до 365 дней');
      return;
    }

    setIntervalError(undefined);
    void saveReminder(goal.goal_id, next);
  };

  const changeDays = (goal: GoalListItem, days: number) => {
    const current = reminderFor(goal);
    setOverrides((state) => ({ ...state, [goal.goal_id]: { ...current, days } }));
  };

  const updateEmailDuplicate = async (enabled: boolean) => {
    setError(undefined);

    try {
      await updateSettings.mutateAsync({ email_duplicate_enabled: enabled });
    } catch (mutationError) {
      setError(toApiFailure(mutationError).message);
    }
  };

  if (settingsQuery.isLoading || goals.isLoading || activitiesQuery.isLoading) {
    return <PageLoader />;
  }

  if (settingsQuery.isError || goals.isError) {
    return <FormError message={toApiFailure(settingsQuery.error ?? goals.error).message} />;
  }

  return (
    <div className={styles.page}>
      <Toolbar>
        <div>
          <h1 className={styles.title}>Напоминания</h1>
          <p className={styles.subtitle}>Срабатывают однократно и только для активных целей.</p>
        </div>
      </Toolbar>

      <FormError message={error} />
      <FormError message={intervalError} />
      {activitiesQuery.isError ? (
        <Banner className={styles.banner} variant="warning">
          Не удалось загрузить сохранённое состояние напоминаний. Показаны значения по умолчанию.
        </Banner>
      ) : null}

      <Card>
        <SettingsRow
          title="Дублировать напоминания на e-mail"
          description="По умолчанию выключено. Письмо содержит заголовок цели и ссылку."
          action={
            <Switch
              label="Дублировать напоминания на e-mail"
              checked={settingsQuery.data?.email_duplicate_enabled ?? false}
              disabled={updateSettings.isPending}
              onChange={(event) => {
                void updateEmailDuplicate(event.target.checked);
              }}
            />
          }
        />
        {hasEmailError ? (
          <Banner className={styles.banner} variant="warning">
            Не удалось отправить письмо. Уведомление в веб-приложении сохранено, повторная отправка
            e-mail не выполняется.
          </Banner>
        ) : null}
      </Card>

      {activeGoals.length === 0 ? (
        <EmptyState
          title="Нет активных целей"
          description="Напоминания появятся, когда у вас будут активные цели."
        />
      ) : (
        <Card className={styles.list}>
          {activeGoals.map((goal) => {
            const reminder = reminderFor(goal);
            const nextDate = reminderDate(goal.created_at, reminder.days);

            return (
              <div className={styles.row} key={goal.goal_id}>
                <div className={styles.main}>
                  <div className={styles.rowTitle}>
                    {goal.title} <Badge variant="active">Активен</Badge>
                  </div>
                  <div className={styles.meta}>
                    {reminder.enabled
                      ? `Создана ${formatDate(goal.created_at)} · напомнить ${formatDate(nextDate)}`
                      : 'Напоминание отключено'}
                  </div>
                </div>
                <div className={styles.controls}>
                  <div className={styles.days}>
                    Через
                    <Input
                      className={styles.daysInput}
                      type="number"
                      min={1}
                      max={365}
                      aria-label={`Напомнить через дней для ${goal.title}`}
                      value={reminder.days}
                      disabled={!reminder.enabled || setActivity.isPending}
                      onChange={(event) => {
                        changeDays(goal, Number(event.target.value));
                      }}
                      onBlur={() => {
                        if (!reminder.enabled) {
                          return;
                        }

                        if (!isValidDays(reminder.days)) {
                          setIntervalError('Интервал должен быть от 1 до 365 дней');
                          return;
                        }

                        setIntervalError(undefined);
                        void saveReminder(goal.goal_id, reminder);
                      }}
                    />
                    дн.
                  </div>
                  <Switch
                    label={`Напоминание для ${goal.title}`}
                    checked={reminder.enabled}
                    disabled={setActivity.isPending}
                    onChange={(event) => {
                      toggleReminder(goal, event.target.checked);
                    }}
                  />
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <Card>
        <h2 className={styles.sectionTitle}>История уведомлений</h2>
        {notifications.length === 0 ? (
          <p className={styles.meta}>Уведомлений пока нет.</p>
        ) : (
          <div className={styles.history}>
            {notifications.map((item) => (
              <div className={styles.historyRow} key={item.notification_id}>
                <div>
                  <div className={styles.historyTitle}>
                    {goalTitles.get(item.goal_id) ?? 'Цель'}
                  </div>
                  <div className={styles.meta}>
                    Запланировано: {formatDateTime(item.scheduled_at)}
                    {item.delivered_at
                      ? ` · доставлено: ${formatDateTime(item.delivered_at)}`
                      : ' · ожидает отправки'}
                  </div>
                </div>
                <span
                  className={
                    item.email_status === 'failed' ? styles.emailFailed : styles.emailStatus
                  }
                >
                  {EMAIL_STATUS_LABELS[item.email_status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
