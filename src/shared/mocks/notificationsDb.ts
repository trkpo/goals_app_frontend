import type { components } from '@/shared/api/schema';
import { findMockGoal } from './goalsDb';

export type Notification = components['schemas']['Notification'];
export type NotificationSettings = components['schemas']['NotificationSettings'];

const DEFAULT_SETTINGS: NotificationSettings = {
  email_duplicate_enabled: false,
  default_remind_after_days: 7,
};

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    notification_id: '77777777-7777-4777-8777-777777777701',
    goal_id: '11111111-1111-4111-8111-111111111101',
    scheduled_at: '2026-09-19T09:00:00Z',
    delivered_at: '2026-09-19T09:00:10Z',
    email_status: 'sent',
  },
  {
    notification_id: '77777777-7777-4777-8777-777777777702',
    goal_id: '11111111-1111-4111-8111-111111111104',
    scheduled_at: '2026-01-17T10:00:00Z',
    delivered_at: '2026-01-17T10:00:05Z',
    email_status: 'failed',
  },
  {
    notification_id: '77777777-7777-4777-8777-777777777703',
    goal_id: '11111111-1111-4111-8111-111111111108',
    scheduled_at: '2026-08-12T18:00:00Z',
    delivered_at: null,
    email_status: 'not_requested',
  },
];

let settings: NotificationSettings = { ...DEFAULT_SETTINGS };
let notifications: Notification[] = MOCK_NOTIFICATIONS.map((item) => ({ ...item }));

export const resetMockNotifications = () => {
  settings = { ...DEFAULT_SETTINGS };
  notifications = MOCK_NOTIFICATIONS.map((item) => ({ ...item }));
};

export const getMockNotificationSettings = () => settings;

export const updateMockNotificationSettings = (patch: Partial<NotificationSettings>) => {
  settings = { ...settings, ...patch };
  return settings;
};

export const getMockNotifications = () => notifications;

export const setMockGoalReminder = (goalId: string, enabled: boolean, remindAfterDays: number) => {
  const goal = findMockGoal(goalId);

  if (!goal) {
    return null;
  }

  notifications = notifications.filter((item) => item.goal_id !== goalId);

  if (!enabled) {
    return { goal_id: goalId, enabled: false, remind_after_days: remindAfterDays };
  }

  const scheduledAt = new Date(
    new Date(goal.created_at).getTime() + remindAfterDays * 24 * 60 * 60 * 1000,
  ).toISOString();

  notifications = [
    {
      notification_id: crypto.randomUUID(),
      goal_id: goalId,
      scheduled_at: scheduledAt,
      delivered_at: null,
      email_status: settings.email_duplicate_enabled ? 'sent' : 'not_requested',
    },
    ...notifications,
  ];

  return { goal_id: goalId, enabled: true, remind_after_days: remindAfterDays };
};
