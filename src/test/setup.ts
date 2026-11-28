import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockDb } from '@/shared/mocks/db';
import { setMockScenario } from '@/shared/mocks/scenarios';
import { server } from '@/shared/mocks/server';

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockDb();
  setMockScenario('default');
});

afterAll(() => {
  server.close();
});
