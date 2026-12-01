import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { createQueryClient } from '@/shared/api/queryClient';
import { server } from '@/shared/mocks/server';
import { ProfilePage } from './ProfilePage';

const renderProfilePage = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/login" element={<div>Login page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('ProfilePage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows the profile details and statistics', async () => {
    renderProfilePage();

    expect(await screen.findByRole('heading', { name: 'Марина К.' })).toBeInTheDocument();
    expect(screen.getByText(/user@example\.com/)).toBeInTheDocument();
    expect(screen.getByText('Создано целей')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('7,4')).toBeInTheDocument();
  });

  it('saves the nickname', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    const input = await screen.findByLabelText('Никнейм');
    await user.clear(input);
    await user.type(input, 'Новый ник');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Профиль сохранён')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Новый ник' })).toBeInTheDocument();
  });

  it('validates the nickname length', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    const input = await screen.findByLabelText('Никнейм');
    await user.clear(input);
    await user.type(input, 'М');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Никнейм должен быть от 2 до 30 символов')).toBeInTheDocument();
  });

  it('changes the password', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    await user.type(await screen.findByLabelText('Текущий пароль'), 'Secret123');
    await user.type(screen.getByLabelText('Новый пароль'), 'NewSecret456');
    await user.click(screen.getByRole('button', { name: 'Сохранить пароль' }));

    expect(await screen.findByText('Пароль изменён')).toBeInTheDocument();
  });

  it('shows a server error near the current password field', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    await user.type(await screen.findByLabelText('Текущий пароль'), 'Wrong1234');
    await user.type(screen.getByLabelText('Новый пароль'), 'NewSecret456');
    await user.click(screen.getByRole('button', { name: 'Сохранить пароль' }));

    expect(await screen.findByText('Неверный пароль')).toBeInTheDocument();
    expect(sessionStore.getState().status).toBe('authenticated');
    expect(sessionStore.getState().sessionExpired).toBe(false);
  });

  it('requires confirmation before deleting the account', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    const deleteButton = await screen.findByRole('button', { name: 'Удалить аккаунт' });
    expect(deleteButton).toBeDisabled();

    await user.click(screen.getByLabelText('Я понимаю, что действие необратимо'));
    expect(deleteButton).toBeEnabled();

    await user.click(deleteButton);
    expect(screen.getByRole('dialog', { name: 'Удалить аккаунт?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('keeps the profile usable when avatars are unavailable', async () => {
    server.use(
      http.get('*/api/v1/profiles/avatars', () =>
        HttpResponse.json(
          {
            code: 'AVATARS_UNAVAILABLE',
            message: 'Набор аватаров временно недоступен',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 503 },
        ),
      ),
    );

    renderProfilePage();

    expect(
      await screen.findByText(
        'Набор аватаров временно недоступен. Остальные функции приложения работают, попробуйте позже.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Никнейм')).toBeEnabled();
  });
});
