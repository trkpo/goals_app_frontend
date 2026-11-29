import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { setMockScenario } from '@/shared/mocks/scenarios';
import { AppProviders } from './providers';
import { appRoutes } from './router';

describe('App', () => {
  it('opens the login placeholder for an anonymous user', async () => {
    setMockScenario('expired-session');
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] });

    render(<AppProviders router={router} />);

    expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument();
  });
});
