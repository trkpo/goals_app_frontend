import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { sessionStore } from '@/features/auth/model/sessionStore';
import { createQueryClient } from '@/shared/api/queryClient';
import { getMockProfile, getMockProfileEtag } from '@/shared/mocks/db';
import { server } from '@/shared/mocks/server';
import { ProfilePage } from './ProfilePage';

const renderProfilePage = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/reminders" element={<div>Reminders page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const enterCode = async (user: ReturnType<typeof userEvent.setup>, code: string) => {
  for (let index = 0; index < code.length; index += 1) {
    await user.type(
      screen.getByLabelText(`Код подтверждения, цифра ${index + 1}`),
      code[index] ?? '',
    );
  }
};

describe('ProfilePage', () => {
  beforeEach(() => {
    sessionStore.setSession('mock-access-token');
  });

  it('shows the profile details and statistics', async () => {
    renderProfilePage();

    expect(await screen.findByRole('heading', { name: 'Марина К.' })).toBeInTheDocument();
    expect(screen.getAllByText(/user@example\.com/).length).toBeGreaterThan(0);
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

  it('sends If-Match with the current profile version', async () => {
    let requestVersion: string | null = null;

    server.use(
      http.patch('*/api/v1/profiles/me', ({ request }) => {
        requestVersion = request.headers.get('If-Match');
        return HttpResponse.json(getMockProfile(), {
          headers: { ETag: getMockProfileEtag() },
        });
      }),
    );

    const user = userEvent.setup();
    renderProfilePage();

    const input = await screen.findByLabelText('Никнейм');
    await user.clear(input);
    await user.type(input, 'Версионный ник');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Профиль сохранён')).toBeInTheDocument();
    expect(requestVersion).toBe(getMockProfileEtag());
  });

  it('shows a conflict when the profile version is stale', async () => {
    server.use(
      http.patch('*/api/v1/profiles/me', () =>
        HttpResponse.json(
          {
            code: 'VERSION_CONFLICT',
            message: 'Данные уже изменены, обновите страницу',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 409, headers: { ETag: getMockProfileEtag() } },
        ),
      ),
    );

    const user = userEvent.setup();
    renderProfilePage();

    const input = await screen.findByLabelText('Никнейм');
    await user.clear(input);
    await user.type(input, 'Конфликтный ник');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Данные уже изменены, обновите страницу')).toBeInTheDocument();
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

  it('navigates to reminders from the profile', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    await user.click(await screen.findByRole('button', { name: 'Перейти' }));

    expect(await screen.findByText('Reminders page')).toBeInTheDocument();
  });

  it('shows a cooldown when profile saving is rate limited', async () => {
    server.use(
      http.patch('*/api/v1/profiles/me', () =>
        HttpResponse.json(
          {
            code: 'TOO_MANY_REQUESTS',
            message: 'Слишком много запросов',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 429, headers: { 'Retry-After': '20' } },
        ),
      ),
    );

    const user = userEvent.setup();
    renderProfilePage();

    await user.click(await screen.findByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Повторите через 0:20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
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

  it('changes the email only after confirmation', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    await screen.findAllByText(/user@example\.com/);
    await user.click(screen.getByRole('button', { name: 'Изменить' }));
    await user.type(screen.getByLabelText('Новый e-mail'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));

    expect(await screen.findByText(/Код отправлен на/)).toBeInTheDocument();
    expect(screen.getAllByText(/user@example\.com/).length).toBeGreaterThan(0);

    await enterCode(user, '123456');
    await user.click(screen.getByRole('button', { name: 'Подтвердить' }));

    expect(await screen.findByText('E-mail изменён')).toBeInTheDocument();
    expect((await screen.findAllByText(/new@example\.com/)).length).toBeGreaterThan(0);
    expect(screen.queryAllByText(/user@example\.com/)).toHaveLength(0);
  });

  it('shows an email taken error near the field', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    await user.click(await screen.findByRole('button', { name: 'Изменить' }));
    await user.type(screen.getByLabelText('Новый e-mail'), 'taken@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));

    expect(await screen.findByText('Этот e-mail уже зарегистрирован')).toBeInTheDocument();
  });

  it('shows an invalid confirmation code', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    await user.click(await screen.findByRole('button', { name: 'Изменить' }));
    await user.type(screen.getByLabelText('Новый e-mail'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));
    await enterCode(user, '000000');
    await user.click(screen.getByRole('button', { name: 'Подтвердить' }));

    expect(await screen.findByText('Код подтверждения некорректный')).toBeInTheDocument();
    expect(screen.getAllByText(/user@example\.com/).length).toBeGreaterThan(0);
  });

  it('shows the retry cooldown when the email request is rate limited', async () => {
    server.use(
      http.patch('*/api/v1/profiles/me', () =>
        HttpResponse.json(
          {
            code: 'TOO_MANY_REQUESTS',
            message: 'Слишком много запросов',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 429, headers: { 'Retry-After': '120' } },
        ),
      ),
    );

    const user = userEvent.setup();
    renderProfilePage();

    await user.click(await screen.findByRole('button', { name: 'Изменить' }));
    await user.type(screen.getByLabelText('Новый e-mail'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));

    expect(await screen.findByText('Слишком много запросов')).toBeInTheDocument();
    expect(screen.getByText(/Повторно через \d:\d\d/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отправить код' })).toBeDisabled();
  });
});
