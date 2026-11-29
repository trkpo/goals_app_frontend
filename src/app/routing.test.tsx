import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { setMockScenario } from '@/shared/mocks/scenarios';
import { AppProviders } from './providers';
import { appRoutes } from './router';

describe('routing', () => {
  it('redirects an anonymous user from a protected route to login', async () => {
    setMockScenario('expired-session');
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/goals'] });

    render(<AppProviders router={router} />);

    expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument();
  });

  it('opens a protected route for an authenticated user', async () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/goals'] });

    render(<AppProviders router={router} />);

    expect(await screen.findByRole('heading', { name: 'Мои цели' })).toBeInTheDocument();
  });

  it('shows a retry screen when the session cannot be restored', async () => {
    setMockScenario('server-error');
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/goals'] });

    render(<AppProviders router={router} />);

    expect(
      await screen.findByRole('heading', { name: 'Не удалось восстановить сеанс' }),
    ).toBeInTheDocument();
  });

  it('redirects an authenticated user from login to goals', async () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] });

    render(<AppProviders router={router} />);

    expect(await screen.findByRole('heading', { name: 'Мои цели' })).toBeInTheDocument();
  });
});
