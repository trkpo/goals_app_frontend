import { API_BASE_URL } from '@/shared/config/env';

export const avatarUrl = (avatarId?: string | null) =>
  avatarId ? `${API_BASE_URL}/api/v1/profiles/avatars/${encodeURIComponent(avatarId)}` : undefined;
