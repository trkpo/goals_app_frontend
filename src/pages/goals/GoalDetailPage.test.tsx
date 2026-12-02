import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { findMockGoal } from '@/shared/mocks/goalsDb';
import { server } from '@/shared/mocks/server';
import { GoalDetailPage } from './GoalDetailPage';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderDetail = (goalId: string) =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[`/goals/${goalId}`]}>
        <Routes>
          <Route path="/goals/:goalId" element={<GoalDetailPage />} />
          <Route path="/goals/:goalId/edit" element={<div>Goal editor page</div>} />
          <Route path="/goals" element={<div>Goals page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('GoalDetailPage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows an active goal with its fields', async () => {
    renderDetail('11111111-1111-4111-8111-111111111101');

    expect(
      await screen.findByRole('heading', { name: 'Выучить испанский до уровня B1' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Активен')).toBeInTheDocument();
    expect(screen.getByText('Свободный разговор на бытовые темы.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'План', level: 4 })).toBeInTheDocument();
    expect(screen.getByText('Заниматься 3 раза в неделю.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Завершить цель' })).toBeInTheDocument();
  });

  it('completes a goal with a reflection', async () => {
    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111101');

    await user.click(await screen.findByRole('button', { name: 'Завершить цель' }));

    const dialog = screen.getByRole('dialog', { name: 'Завершить цель' });
    const score = within(dialog).getByLabelText('Самооценка');
    await user.clear(score);
    await user.type(score, '9');
    await user.click(within(dialog).getByRole('button', { name: 'Завершить' }));

    expect(await screen.findByText('Сбылось')).toBeInTheDocument();
    expect(screen.getByText('Самооценка: 9 / 10')).toBeInTheDocument();
  });

  it('requires a fact for an unsuccessful result', async () => {
    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111101');

    await user.click(await screen.findByRole('button', { name: 'Завершить цель' }));
    const dialog = screen.getByRole('dialog', { name: 'Завершить цель' });

    await user.selectOptions(within(dialog).getByLabelText('Результат'), 'failed');
    await user.click(within(dialog).getByRole('button', { name: 'Завершить' }));

    expect(await screen.findByText('Опишите, что получилось')).toBeInTheDocument();
  });

  it('maps reflection field errors from the server', async () => {
    server.use(
      http.patch('*/api/v1/goals/:goalId/status', () =>
        HttpResponse.json(
          {
            code: 'INVALID_SCORE',
            message: 'Оценка от 1 до 10',
            field: 'reflection.self_score',
            request_id: 'mock-request-id',
          },
          { status: 422 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111101');

    await user.click(await screen.findByRole('button', { name: 'Завершить цель' }));
    const dialog = screen.getByRole('dialog', { name: 'Завершить цель' });
    await user.click(within(dialog).getByRole('button', { name: 'Завершить' }));

    expect(await screen.findByText('Оценка от 1 до 10')).toBeInTheDocument();
  });

  it('keeps single line breaks in the goal path', async () => {
    const { container } = renderDetail('11111111-1111-4111-8111-111111111108');

    expect(await screen.findByText(/Первая строка/)).toBeInTheDocument();
    expect(container.querySelector('br')).not.toBeNull();
  });

  it('activates a draft goal', async () => {
    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111102');

    await user.click(await screen.findByRole('button', { name: 'Активировать' }));

    expect(await screen.findByText('Активен')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Завершить цель' })).toBeInTheDocument();
  });

  it('publishes a completed goal to the feed', async () => {
    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111103');

    await user.click(await screen.findByRole('button', { name: 'Опубликовать в ленту' }));

    expect(await screen.findByText('Итог опубликован в ленте')).toBeInTheDocument();
    expect(screen.getByText('Итог опубликован в ленте.')).toBeInTheDocument();
  });

  it('publishes a completed goal even when the goal response is cached', async () => {
    const staleGoal = structuredClone(findMockGoal('11111111-1111-4111-8111-111111111103'));
    server.use(http.get('*/api/v1/goals/:goalId', () => HttpResponse.json(staleGoal)));

    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111103');

    await user.click(await screen.findByRole('button', { name: 'Опубликовать в ленту' }));

    expect(await screen.findByText('Итог опубликован в ленте')).toBeInTheDocument();
    expect(screen.getByText('Итог опубликован в ленте.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Опубликовать в ленту' })).not.toBeInTheDocument();
  });

  it('deletes the goal after confirmation', async () => {
    const user = userEvent.setup();
    renderDetail('11111111-1111-4111-8111-111111111102');

    await user.click(await screen.findByRole('button', { name: 'Удалить' }));
    const dialog = screen.getByRole('dialog', { name: 'Удалить цель?' });
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));

    expect(await screen.findByText('Goals page')).toBeInTheDocument();
  });
});
