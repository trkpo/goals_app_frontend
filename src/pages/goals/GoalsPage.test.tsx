import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { server } from '@/shared/mocks/server';
import { GoalsPage } from './GoalsPage';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderGoalsPage = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={['/goals']}>
        <Routes>
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/goals/new" element={<div>Goal editor page</div>} />
          <Route path="/goals/:goalId" element={<div>Goal detail page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('GoalsPage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows goals with statuses and dates', async () => {
    renderGoalsPage();

    expect(await screen.findByText('Выучить испанский до уровня B1')).toBeInTheDocument();
    expect(screen.getByText('Собрать домашний сервер')).toBeInTheDocument();
    expect(screen.getByText('Пробежать 10 км без остановки')).toBeInTheDocument();
    expect(screen.getAllByText('Активен').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Черновик').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Завершён').length).toBeGreaterThan(0);
  });

  it('filters goals by status', async () => {
    const user = userEvent.setup();
    renderGoalsPage();

    await screen.findByText('Выучить испанский до уровня B1');
    await user.click(screen.getByRole('button', { name: 'Завершён' }));

    expect(await screen.findByText('Пробежать 10 км без остановки')).toBeInTheDocument();
    expect(screen.queryByText('Выучить испанский до уровня B1')).not.toBeInTheDocument();
    expect(screen.getByText('Съездить в горы')).toBeInTheDocument();
  });

  it('sorts goals by creation date', async () => {
    const user = userEvent.setup();
    renderGoalsPage();

    await screen.findByText('Выучить испанский до уровня B1');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Сортировка' }), 'created_asc');

    expect(await screen.findByText('Прочитать 12 книг за год')).toBeInTheDocument();
    const titles = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent);
    expect(titles[0]).toBe('Прочитать 12 книг за год');
  });

  it('loads the next page of goals', async () => {
    const user = userEvent.setup();
    renderGoalsPage();

    await screen.findByText('Выучить испанский до уровня B1');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6);

    await user.click(screen.getByRole('button', { name: 'Показать ещё' }));

    expect(await screen.findByText('Выучить 100 английских слов')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(8);
  });

  it('shows the empty state when there are no goals', async () => {
    server.use(
      http.get('*/api/v1/goals', () =>
        HttpResponse.json({ items: [], next_cursor: null, empty: true }),
      ),
    );

    renderGoalsPage();

    expect(await screen.findByText('Нет целей')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Создать цель' })).toHaveLength(2);
  });

  it('opens the goal detail from the list', async () => {
    const user = userEvent.setup();
    renderGoalsPage();

    await user.click(await screen.findByText('Выучить испанский до уровня B1'));

    expect(await screen.findByText('Goal detail page')).toBeInTheDocument();
  });

  it('shows a load error', async () => {
    server.use(
      http.get('*/api/v1/goals', () =>
        HttpResponse.json(
          {
            code: 'INTERNAL_ERROR',
            message: 'Что-то пошло не так, попробуйте позже',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 500 },
        ),
      ),
    );

    renderGoalsPage();

    expect(await screen.findByText('Что-то пошло не так, попробуйте позже')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
  });
});
