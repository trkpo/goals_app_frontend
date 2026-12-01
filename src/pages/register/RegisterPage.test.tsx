import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { createQueryClient } from '@/shared/api/queryClient';
import { server } from '@/shared/mocks/server';
import { RegisterPage } from './RegisterPage';

const renderRegisterPage = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/verify-email" element={<div>Verify email page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('RegisterPage', () => {
  it('validates the password on the client', async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('E-mail'), 'new@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'short');
    await user.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    expect(await screen.findByText(/Пароль:/)).toBeInTheDocument();
  });

  it('shows an email taken error near the field', async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    expect(await screen.findByText('Этот e-mail уже зарегистрирован')).toBeInTheDocument();
  });

  it('navigates to email confirmation after a successful registration', async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('E-mail'), 'new@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    expect(await screen.findByText('Verify email page')).toBeInTheDocument();
  });

  it('shows a cooldown on 429', async () => {
    server.use(
      http.post('*/api/v1/identity/auth/register', () =>
        HttpResponse.json(
          {
            code: 'TOO_MANY_REQUESTS',
            message: 'Слишком много попыток',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 429, headers: { 'Retry-After': '45' } },
        ),
      ),
    );

    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('E-mail'), 'new@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Создать аккаунт' }));

    expect(await screen.findByText('Повторите через 0:45')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Создать аккаунт' })).toBeDisabled();
  });
});
