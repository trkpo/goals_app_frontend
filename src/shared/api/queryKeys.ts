export const authKeys = {
  all: ['auth'] as const,
  currentUser: ['auth', 'currentUser'] as const,
};

export const profileKeys = {
  all: ['profile'] as const,
  me: ['profile', 'me'] as const,
  avatars: ['profile', 'avatars'] as const,
  public: (userId: string) => ['profile', 'public', userId] as const,
};

export const goalsKeys = {
  all: ['goals'] as const,
  list: (status: string, sort: string) => [...goalsKeys.all, 'list', status, sort] as const,
  detail: (goalId: string) => [...goalsKeys.all, 'detail', goalId] as const,
};

export const feedKeys = {
  all: ['feed'] as const,
  list: (sort: string, result: string) => [...feedKeys.all, 'list', sort, result] as const,
};

export const notificationsKeys = {
  all: ['notifications'] as const,
  settings: ['notifications', 'settings'] as const,
  list: ['notifications', 'list'] as const,
  activity: ['notifications', 'activity'] as const,
};
