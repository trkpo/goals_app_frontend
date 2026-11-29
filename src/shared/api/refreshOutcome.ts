import type { ApiFailure } from './errors';

export type RefreshOutcome =
  { status: 'refreshed' } | { status: 'invalid' } | { status: 'error'; failure: ApiFailure };
