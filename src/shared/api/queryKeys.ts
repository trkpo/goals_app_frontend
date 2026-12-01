export const authKeys = {
  all: ['auth'] as const,
  currentUser: ['auth', 'currentUser'] as const,
};

export const profileKeys = {
  all: ['profile'] as const,
  me: ['profile', 'me'] as const,
  avatars: ['profile', 'avatars'] as const,
};
