import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { server } from '@/shared/mocks/server';
import { RemindersPage } from './RemindersPage';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderReminders = () =>
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={['/reminders']}>
        <Routes>
          <Route path="/reminders" element={<RemindersPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('RemindersPage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows active goals and the email delivery error', async () => {
    renderReminders();

    expect((await screen.findAllByText('Выучить испанский до уровня B1')).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText(
        'Не удалось отправить письмо. Уведомление в веб-приложении сохранено, повторная отправка e-mail не выполняется.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Письмо не отправлено')).toBeInTheDocument();
  });

  it('toggles email duplication', async () => {
    const user = userEvent.setup();
    renderReminders();

    const toggle = await screen.findByRole('checkbox', {
      name: 'Дублировать напоминания на e-mail',
    });
    expect(toggle).not.toBeChecked();

    await user.click(toggle);

    await waitFor(() => {
      expect(toggle).toBeChecked();
    });
  });

  it('disables a goal reminder', async () => {
    const user = userEvent.setup();
    renderReminders();

    const toggle = await screen.findByRole('checkbox', {
      name: 'Напоминание для Выучить испанский до уровня B1',
    });
    await user.click(toggle);

    expect((await screen.findAllByText('Напоминание отключено')).length).toBeGreaterThanOrEqual(2);
    expect(toggle).not.toBeChecked();
    expect(
      screen.getByRole('spinbutton', {
        name: 'Напомнить через дней для Выучить испанский до уровня B1',
      }),
    ).toBeDisabled();
  });

  it('updates the reminder interval', async () => {
    const user = userEvent.setup();
    renderReminders();

    const days = await screen.findByRole('spinbutton', {
      name: 'Напомнить через дней для Выучить испанский до уровня B1',
    });
    await user.clear(days);
    await user.type(days, '14');
    await user.tab();

    expect((await screen.findAllByText(/26 сентября/)).length).toBeGreaterThan(0);
  });

  it('loads saved reminder state from notifications', async () => {
    renderReminders();

    const savedDays = await screen.findByRole('spinbutton', {
      name: 'Напомнить через дней для Прочитать 12 книг за год',
    });
    expect(savedDays).toHaveValue(7);

    const delivered = screen.getByRole('checkbox', {
      name: 'Напоминание для Прочитать 12 книг за год',
    });
    expect(delivered).not.toBeChecked();

    const defaultEnabled = screen.getByRole('checkbox', {
      name: 'Напоминание для Научиться готовить пасту',
    });
    expect(defaultEnabled).toBeChecked();
  });

  it('loads reminder state from the activity endpoint', async () => {
    server.use(
      http.get('*/api/v1/notifications/activity', () =>
        HttpResponse.json({
          items: [
            {
              goal_id: '11111111-1111-4111-8111-111111111101',
              enabled: false,
              remind_after_days: 30,
            },
          ],
        }),
      ),
    );

    renderReminders();

    const days = await screen.findByRole('spinbutton', {
      name: 'Напомнить через дней для Выучить испанский до уровня B1',
    });
    expect(days).toHaveValue(30);
    expect(days).toBeDisabled();
    expect(
      screen.getByRole('checkbox', {
        name: 'Напоминание для Выучить испанский до уровня B1',
      }),
    ).not.toBeChecked();
  });

  it('re-enables a delivered reminder with the default interval', async () => {
    let requested: unknown;
    server.use(
      http.put('*/api/v1/notifications/activity', async ({ request }) => {
        requested = await request.json();
        return HttpResponse.json({
          goal_id: '11111111-1111-4111-8111-111111111104',
          enabled: true,
          remind_after_days: 7,
        });
      }),
    );

    const user = userEvent.setup();
    renderReminders();

    const toggle = await screen.findByRole('checkbox', {
      name: 'Напоминание для Прочитать 12 книг за год',
    });
    await user.click(toggle);

    await waitFor(() => {
      expect(requested).toEqual({
        goal_id: '11111111-1111-4111-8111-111111111104',
        enabled: true,
        remind_after_days: 7,
      });
    });
  });

  it('does not save an invalid reminder interval', async () => {
    let requested = false;
    server.use(
      http.put('*/api/v1/notifications/activity', () => {
        requested = true;
        return HttpResponse.json(
          {
            goal_id: '11111111-1111-4111-8111-111111111101',
            enabled: true,
            remind_after_days: 7,
          },
          { status: 200 },
        );
      }),
    );

    const user = userEvent.setup();
    renderReminders();

    const days = await screen.findByRole('spinbutton', {
      name: 'Напомнить через дней для Выучить испанский до уровня B1',
    });
    await user.clear(days);
    await user.type(days, '0');
    await user.tab();

    expect(await screen.findByText('Интервал должен быть от 1 до 365 дней')).toBeInTheDocument();
    expect(requested).toBe(false);
  });

  it('shows an empty state without active goals', async () => {
    server.use(
      http.get('*/api/v1/goals', () =>
        HttpResponse.json({ items: [], next_cursor: null, empty: true }),
      ),
    );

    renderReminders();

    expect(await screen.findByText('Нет активных целей')).toBeInTheDocument();
  });
});
