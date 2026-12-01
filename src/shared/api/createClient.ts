import createClient, { type Middleware } from 'openapi-fetch';
import { ApiFailure } from './errors';
import type { RefreshOutcome } from './refreshOutcome';
import type { paths } from './schema';

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: () => string | null;
  onUnauthorized?: () => Promise<RefreshOutcome>;
  onSessionExpired?: () => void;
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

const PASSWORD_CHANGE_PATH = '/api/v1/profiles/me/password';

const shouldRefreshOnUnauthorized = (url: string) => {
  const pathname = new URL(url, 'http://localhost').pathname;
  return !NO_REFRESH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
};

const isPasswordChangeRequest = (url: string) =>
  new URL(url, 'http://localhost').pathname === PASSWORD_CHANGE_PATH;

const isInvalidPasswordResponse = async (response: Response) => {
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    return false;
  }

  try {
    const payload = (await response.clone().json()) as { code?: string };
    return payload.code === 'INVALID_PASSWORD';
  } catch {
    return false;
  }
};

const createRefreshErrorResponse = (failure: ApiFailure) => {
  const status = failure.status >= 400 ? failure.status : 503;
  const code =
    failure.code === 'NETWORK_ERROR' || failure.code === 'UNEXPECTED_ERROR'
      ? 'INTERNAL_ERROR'
      : failure.code;

  return new Response(
    JSON.stringify({
      code,
      message: failure.message,
      field: failure.field ?? null,
      request_id: failure.requestId ?? 'refresh-error',
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
      },
    },
  );
};

export const createApiClient = (options: ApiClientOptions) => {
  const client = createClient<paths>({
    baseUrl: options.baseUrl,
    credentials: 'include',
    fetch: (request) => fetch(request),
  });

  const pending = new WeakMap<Request, PendingRequest>();
  let refreshing: Promise<RefreshOutcome> | null = null;

  const refresh = () => {
    if (!options.onUnauthorized) {
      return Promise.resolve<RefreshOutcome>({
        status: 'error',
        failure: ApiFailure.unexpected(),
      });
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

      if (isPasswordChangeRequest(request.url) && (await isInvalidPasswordResponse(response))) {
        return response;
      }

      const currentToken = options.getAccessToken?.() ?? null;
      const outcome: RefreshOutcome =
        currentToken === sent.token ? await refresh() : { status: 'refreshed' };

      if (outcome.status === 'invalid') {
        options.onSessionExpired?.();
        return response;
      }

      if (outcome.status === 'error') {
        return createRefreshErrorResponse(outcome.failure);
      }

      const token = options.getAccessToken?.() ?? null;

      if (token) {
        sent.copy.headers.set('Authorization', `Bearer ${token}`);
      }

      const retried = await fetch(sent.copy);

      if (
        retried.status === 401 &&
        !(isPasswordChangeRequest(request.url) && (await isInvalidPasswordResponse(retried)))
      ) {
        options.onSessionExpired?.();
      }

      return retried;
    },
  };

  client.use(auth);

  return client;
};

export type ApiClient = ReturnType<typeof createApiClient>;
