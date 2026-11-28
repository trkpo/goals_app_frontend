import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppProviders } from './providers';
import { appRoutes } from './router';

describe('App', () => {
  it('opens the login placeholder for an anonymous user', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] });

    render(<AppProviders router={router} />);

    expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument();
  });
});
