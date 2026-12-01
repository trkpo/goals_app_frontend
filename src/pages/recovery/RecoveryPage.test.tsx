import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { createQueryClient } from '@/shared/api/queryClient';
import { server } from '@/shared/mocks/server';
import { RecoveryPage } from './RecoveryPage';

const renderRecoveryPage = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/recovery']}>
        <Routes>
          <Route path="/recovery" element={<RecoveryPage />} />
          <Route path="/login" element={<div>Login page</div>} />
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

describe('RecoveryPage', () => {
  it('validates the email before requesting a code', async () => {
    const user = userEvent.setup();
    renderRecoveryPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));

    expect(await screen.findByText('Некорректный адрес')).toBeInTheDocument();
  });

  it('shows the invalid code message', async () => {
    const user = userEvent.setup();
    renderRecoveryPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));
    await enterCode(user, '000000');
    await user.click(screen.getByRole('button', { name: 'Проверить код' }));

    expect(await screen.findByText('Код подтверждения некорректный')).toBeInTheDocument();
  });

  it('navigates to login after setting a new password', async () => {
    const user = userEvent.setup();
    renderRecoveryPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));
    await enterCode(user, '123456');
    await user.click(screen.getByRole('button', { name: 'Проверить код' }));

    await user.type(screen.getByLabelText('Новый пароль'), 'NewSecret456');
    await user.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('returns to the email step when the reset token is invalid', async () => {
    server.use(
      http.post('*/api/v1/identity/password/reset', () =>
        HttpResponse.json(
          {
            code: 'RESET_TOKEN_INVALID',
            message: 'Токен восстановления пароля недействителен',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 401 },
        ),
      ),
    );

    const user = userEvent.setup();
    renderRecoveryPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.click(screen.getByRole('button', { name: 'Отправить код' }));
    await enterCode(user, '123456');
    await user.click(screen.getByRole('button', { name: 'Проверить код' }));

    await user.type(screen.getByLabelText('Новый пароль'), 'NewSecret456');
    await user.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    expect(
      await screen.findByText('Токен восстановления пароля недействителен'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отправить код' })).toBeInTheDocument();
  });
});
