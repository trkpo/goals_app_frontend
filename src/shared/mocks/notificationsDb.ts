import type { components } from '@/shared/api/schema';
import { findMockGoal } from './goalsDb';

export type Notification = components['schemas']['Notification'];
export type NotificationSettings = components['schemas']['NotificationSettings'];
export type GoalReminder = components['schemas']['GoalReminder'];

const DEFAULT_SETTINGS: NotificationSettings = {
  email_duplicate_enabled: false,
  default_remind_after_days: 7,
};

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    notification_id: '77777777-7777-4777-8777-777777777702',
    goal_id: '11111111-1111-4111-8111-111111111104',
    scheduled_at: '2026-01-24T10:00:00Z',
    delivered_at: '2026-01-24T10:00:05Z',
    email_status: 'failed',
  },
];

const MOCK_ACTIVITIES: GoalReminder[] = [
  {
    goal_id: '11111111-1111-4111-8111-111111111101',
    enabled: true,
    remind_after_days: 7,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111104',
    enabled: false,
    remind_after_days: 7,
  },
  {
    goal_id: '11111111-1111-4111-8111-111111111108',
    enabled: true,
    remind_after_days: 7,
  },
];

let settings: NotificationSettings = { ...DEFAULT_SETTINGS };
let notifications: Notification[] = MOCK_NOTIFICATIONS.map((item) => ({ ...item }));
let activities: GoalReminder[] = MOCK_ACTIVITIES.map((item) => ({ ...item }));

export const resetMockNotifications = () => {
  settings = { ...DEFAULT_SETTINGS };
  notifications = MOCK_NOTIFICATIONS.map((item) => ({ ...item }));
  activities = MOCK_ACTIVITIES.map((item) => ({ ...item }));
};

export const getMockNotificationSettings = () => settings;

export const updateMockNotificationSettings = (patch: Partial<NotificationSettings>) => {
  settings = { ...settings, ...patch };
  return settings;
};

export const getMockNotifications = () => notifications;

export const getMockActivities = () => activities;

export const setMockGoalReminder = (goalId: string, enabled: boolean, remindAfterDays: number) => {
  if (!findMockGoal(goalId)) {
    return null;
  }

  // Backend stores reminder activity separately from the notification history:
  // enabling or disabling a reminder must not remove delivered notifications.
  const reminder: GoalReminder = {
    goal_id: goalId,
    enabled,
    remind_after_days: remindAfterDays,
  };
  const exists = activities.some((item) => item.goal_id === goalId);
  activities = exists
    ? activities.map((item) => (item.goal_id === goalId ? reminder : item))
    : [...activities, reminder];

  return reminder;
};
