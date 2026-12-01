import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { PublicProfilePage } from './PublicProfilePage';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderProfile = (userId: string) =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[`/users/${userId}`]}>
        <Routes>
          <Route path="/users/:userId" element={<PublicProfilePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('PublicProfilePage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows the public profile without an email', async () => {
    renderProfile('22222222-2222-4222-8222-222222222201');

    expect(await screen.findByRole('heading', { name: 'Анна Петрова' })).toBeInTheDocument();
    expect(screen.getByText('Создано целей')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Изменить' })).not.toBeInTheDocument();
  });

  it('shows an empty state without published results', async () => {
    renderProfile('33333333-3333-4333-8333-333333333301');

    expect(await screen.findByText('Пока нет завершённых целей')).toBeInTheDocument();
  });

  it('shows an error for an unknown user', async () => {
    renderProfile('99999999-9999-4999-8999-999999999999');

    expect(await screen.findByText('Профиль не найден')).toBeInTheDocument();
  });
});
