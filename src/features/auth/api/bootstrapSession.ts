import { refreshSession } from './refreshSession';
import { sessionStore } from '../model/sessionStore';

export const bootstrapSession = async () => {
  sessionStore.setLoading();
  const outcome = await refreshSession();

  if (outcome.status === 'invalid') {
    sessionStore.setAnonymous();
  }

  if (outcome.status === 'error') {
    sessionStore.setUnavailable();
  }

  return outcome;
};
