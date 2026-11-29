export type SessionStatus = 'loading' | 'authenticated' | 'anonymous' | 'unavailable';

export interface SessionState {
  accessToken: string | null;
  status: SessionStatus;
  sessionExpired: boolean;
}

const initialState: SessionState = {
  accessToken: null,
  status: 'loading',
  sessionExpired: false,
};

let state = initialState;
const listeners = new Set<() => void>();

const emit = () => {
  listeners.forEach((listener) => listener());
};

const update = (nextState: SessionState) => {
  state = nextState;
  emit();
};

export const sessionStore = {
  getState: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  setLoading: () => {
    update({ ...state, status: 'loading' });
  },
  setSession: (accessToken: string) => {
    update({ accessToken, status: 'authenticated', sessionExpired: false });
  },
  setAnonymous: () => {
    update({ accessToken: null, status: 'anonymous', sessionExpired: false });
  },
  setUnavailable: () => {
    update({ accessToken: null, status: 'unavailable', sessionExpired: false });
  },
  expireSession: () => {
    update({ accessToken: null, status: 'anonymous', sessionExpired: true });
  },
  clearExpired: () => {
    update({ ...state, sessionExpired: false });
  },
  reset: () => {
    update(initialState);
  },
};

export const getAccessToken = () => state.accessToken;
