import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { server } from '@/shared/mocks/server';
import { GoalEditorPage } from './GoalEditorPage';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderEditor = (path: string) =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/goals/new" element={<GoalEditorPage />} />
          <Route path="/goals/:goalId/edit" element={<GoalEditorPage />} />
          <Route path="/goals/:goalId" element={<div>Goal detail page</div>} />
          <Route path="/goals" element={<div>Goals page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const fillGoalForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText('Название'), 'Новая цель');
  await user.type(screen.getByLabelText('Цель'), 'Описание цели');
  await user.type(screen.getByLabelText('Путь к цели'), 'План действий');
  await user.type(screen.getByLabelText('Ожидаемый результат'), 'Результат');
  fireEvent.change(screen.getByLabelText('Планируемая дата завершения'), {
    target: { value: '2027-05-01' },
  });
};

describe('GoalEditorPage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('creates a draft goal', async () => {
    const user = userEvent.setup();
    renderEditor('/goals/new');

    await fillGoalForm(user);
    await user.click(screen.getByRole('button', { name: 'Сохранить черновик' }));

    expect(await screen.findByText('Goal detail page')).toBeInTheDocument();
  });

  it('validates required fields', async () => {
    const user = userEvent.setup();
    renderEditor('/goals/new');

    await user.click(screen.getByRole('button', { name: 'Сохранить черновик' }));

    expect(await screen.findByText('Название: от 3 до 100 символов')).toBeInTheDocument();
    expect(screen.getAllByText('Заполните поле').length).toBeGreaterThan(0);
    expect(screen.getByText('Укажите дату')).toBeInTheDocument();
  });

  it('opens an active goal in readonly mode', async () => {
    renderEditor('/goals/11111111-1111-4111-8111-111111111101/edit');

    expect(
      await screen.findByText(
        'Активная цель: текст цели заблокирован, изменить можно только через карточку цели.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Название')).toBeDisabled();
    expect(screen.getByLabelText('Цель')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Сохранить' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Опубликовать' })).not.toBeInTheDocument();
  });

  it('updates a draft goal', async () => {
    const user = userEvent.setup();
    renderEditor('/goals/11111111-1111-4111-8111-111111111102/edit');

    const title = await screen.findByLabelText('Название');
    await user.clear(title);
    await user.type(title, 'Домашний сервер');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Goal detail page')).toBeInTheDocument();
  });

  it('shows a version conflict message', async () => {
    server.use(
      http.patch('*/api/v1/goals/:goalId', () =>
        HttpResponse.json(
          {
            code: 'VERSION_CONFLICT',
            message: 'Цель изменена в другом месте',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 409 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderEditor('/goals/11111111-1111-4111-8111-111111111102/edit');

    const title = await screen.findByLabelText('Название');
    await user.clear(title);
    await user.type(title, 'Домашний сервер');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(
      await screen.findByText('Цель изменена в другом месте. Загружена актуальная версия.'),
    ).toBeInTheDocument();
  });

  it('handles a version conflict during autosave', async () => {
    server.use(
      http.patch('*/api/v1/goals/:goalId', () =>
        HttpResponse.json(
          {
            code: 'VERSION_CONFLICT',
            message: 'Цель изменена в другом месте',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 409 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderEditor('/goals/11111111-1111-4111-8111-111111111102/edit');

    const title = await screen.findByLabelText('Название');
    await user.clear(title);
    await user.type(title, 'Домашний сервер');

    expect(
      await screen.findByText(
        'Цель изменена в другом месте. Загружена актуальная версия.',
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Сохранение…')).not.toBeInTheDocument();
  });

  it('publishes a draft goal', async () => {
    const user = userEvent.setup();
    renderEditor('/goals/11111111-1111-4111-8111-111111111102/edit');

    await user.click(await screen.findByRole('button', { name: 'Опубликовать' }));

    expect(await screen.findByText('Goal detail page')).toBeInTheDocument();
  });
});
