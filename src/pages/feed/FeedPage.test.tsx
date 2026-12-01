import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { server } from '@/shared/mocks/server';
import { FeedPage } from './FeedPage';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderFeed = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={['/feed']}>
        <Routes>
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/users/:userId" element={<div>Public profile page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('FeedPage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows publications with authors and results', async () => {
    renderFeed();

    expect(await screen.findByText('Выучить испанский до уровня B1')).toBeInTheDocument();
    expect(screen.getAllByText('Анна Петрова').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Сбылось').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Частично').length).toBeGreaterThan(0);
  });

  it('sorts publications by date', async () => {
    const user = userEvent.setup();
    renderFeed();

    await screen.findByText('Выучить испанский до уровня B1');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Сортировка' }), 'oldest');

    expect(await screen.findByText('Научиться готовить пасту')).toBeInTheDocument();
    const titles = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent);
    expect(titles[0]).toBe('Научиться готовить пасту');
  });

  it('filters publications by result', async () => {
    const user = userEvent.setup();
    renderFeed();

    await screen.findByText('Выучить испанский до уровня B1');
    await user.click(screen.getByRole('button', { name: 'Частично' }));

    expect(await screen.findByText('Прочитать 12 книг за год')).toBeInTheDocument();
    expect(screen.getByText('Научиться готовить пасту')).toBeInTheDocument();
    expect(screen.queryByText('Выучить испанский до уровня B1')).not.toBeInTheDocument();
  });

  it('adds a support reaction', async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.click(await screen.findByRole('button', { name: 'Поддержка 20' }));

    expect(await screen.findByRole('button', { name: 'Поддержка 21' })).toBeInTheDocument();
  });

  it('does not allow reacting to the own publication', async () => {
    renderFeed();

    await screen.findByRole('button', { name: 'Скрыть' });
    expect(screen.getByRole('button', { name: 'Поддержка 7' })).toBeDisabled();
  });

  it('hides the own publication', async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.click(await screen.findByRole('button', { name: 'Скрыть' }));

    await waitFor(() => {
      expect(screen.queryByText('Съездить в горы')).not.toBeInTheDocument();
    });
  });

  it('deletes the own publication after confirmation', async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.click(await screen.findByRole('button', { name: 'Удалить' }));
    const dialog = screen.getByRole('dialog', { name: 'Удалить публикацию?' });
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));

    await waitFor(() => {
      expect(screen.queryByText('Съездить в горы')).not.toBeInTheDocument();
    });
  });

  it('loads the next page of publications', async () => {
    const user = userEvent.setup();
    renderFeed();

    await screen.findByText('Выучить испанский до уровня B1');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4);

    await user.click(screen.getByRole('button', { name: 'Показать ещё' }));

    expect(await screen.findByText('Научиться готовить пасту')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6);
  });

  it('shows an unavailable feed error', async () => {
    server.use(
      http.get('*/api/v1/feed', () =>
        HttpResponse.json(
          {
            code: 'STREAM_UNAVAILABLE',
            message: 'Лента временно недоступна',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 503 },
        ),
      ),
    );

    renderFeed();

    expect(await screen.findByText('Лента временно недоступна')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
  });
});
