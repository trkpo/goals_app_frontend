const MOCK_SCENARIOS = [
  'default',
  'expired-access',
  'expired-session',
  'network-error',
  'server-error',
] as const;

export type MockScenario = (typeof MOCK_SCENARIOS)[number];

const isMockScenario = (value: string): value is MockScenario =>
  MOCK_SCENARIOS.includes(value as MockScenario);

const normalizeScenario = (value?: string): MockScenario =>
  value && isMockScenario(value) ? value : 'default';

const readScenarioFromUrl = () => {
  if (typeof window === 'undefined') {
    return undefined;
  }

  return new URLSearchParams(window.location.search).get('mockScenario') ?? undefined;
};

let currentScenario = normalizeScenario(
  readScenarioFromUrl() ?? import.meta.env.VITE_MOCK_SCENARIO,
);

export const getMockScenario = () => currentScenario;

export const setMockScenario = (value?: string) => {
  currentScenario = normalizeScenario(value);
};
