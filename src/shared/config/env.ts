const normalizeBaseUrl = (value: string | undefined) => value?.replace(/\/$/, '') ?? '';

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);
export const IS_MOCK_ENABLED = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === 'true';
export const MOCK_SCENARIO = import.meta.env.VITE_MOCK_SCENARIO ?? 'default';
