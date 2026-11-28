import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './schema';

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: () => string | null;
  onUnauthorized?: () => Promise<boolean>;
}

interface PendingRequest {
  copy: Request;
  token: string | null;
}

const NO_REFRESH_PREFIXES = [
  '/api/v1/identity/auth/',
  '/api/v1/identity/password/',
  '/api/v1/identity/email/',
];

const shouldRefreshOnUnauthorized = (url: string) => {
  const pathname = new URL(url, 'http://localhost').pathname;
  return !NO_REFRESH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
};

export const createApiClient = (options: ApiClientOptions) => {
  const client = createClient<paths>({
    baseUrl: options.baseUrl,
    credentials: 'include',
    fetch: (request) => fetch(request),
  });

  const pending = new WeakMap<Request, PendingRequest>();
  let refreshing: Promise<boolean> | null = null;

  const refresh = () => {
    if (!options.onUnauthorized) {
      return Promise.resolve(false);
    }

    refreshing ??= options.onUnauthorized().finally(() => {
      refreshing = null;
    });

    return refreshing;
  };

  const auth: Middleware = {
    onRequest({ request }) {
      const token = options.getAccessToken?.() ?? null;

      if (token) {
        request.headers.set('Authorization', `Bearer ${token}`);
      }

      if (options.onUnauthorized && shouldRefreshOnUnauthorized(request.url)) {
        pending.set(request, { copy: request.clone(), token });
      }

      return request;
    },
    async onResponse({ request, response }) {
      const sent = pending.get(request);
      pending.delete(request);

      if (response.status !== 401 || !sent || !options.onUnauthorized) {
        return response;
      }

      const currentToken = options.getAccessToken?.() ?? null;

      if (currentToken === sent.token) {
        const refreshed = await refresh();

        if (!refreshed) {
          return response;
        }
      }

      const token = options.getAccessToken?.() ?? null;

      if (token) {
        sent.copy.headers.set('Authorization', `Bearer ${token}`);
      }

      return fetch(sent.copy);
    },
  };

  client.use(auth);

  return client;
};

export type ApiClient = ReturnType<typeof createApiClient>;
