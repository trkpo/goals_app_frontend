import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { createQueryClient } from '@/shared/api/queryClient';
import { confirmMockEmail, registerMockUser } from '@/shared/mocks/db';
import { server } from '@/shared/mocks/server';
import { LoginPage } from './LoginPage';

const renderLoginPage = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/goals" element={<div>Goals page</div>} />
          <Route path="/register" element={<div>Register page</div>} />
          <Route path="/recovery" element={<div>Recovery page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe('LoginPage', () => {
  it('keeps the submit button disabled until both fields are filled', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const submit = screen.getByRole('button', { name: 'Войти' });
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    expect(submit).toBeEnabled();
  });

  it('shows an invalid email error near the field', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Некорректный адрес')).toBeInTheDocument();
  });

  it('shows a server error for an invalid password', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Неверный пароль')).toBeInTheDocument();
  });

  it('navigates to goals after a successful login', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Goals page')).toBeInTheDocument();
  });

  it('rejects login until the email is confirmed', async () => {
    const user = userEvent.setup();
    registerMockUser('new@example.com', 'Secret123');
    renderLoginPage();

    await user.type(screen.getByLabelText('E-mail'), 'new@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Пользователь с таким e-mail не найден')).toBeInTheDocument();

    confirmMockEmail('new@example.com');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Goals page')).toBeInTheDocument();
  });

  it('shows a cooldown on 429', async () => {
    server.use(
      http.post('*/api/v1/identity/auth/login', () =>
        HttpResponse.json(
          {
            code: 'TOO_MANY_REQUESTS',
            message: 'Слишком много попыток',
            field: null,
            request_id: 'mock-request-id',
          },
          { status: 429, headers: { 'Retry-After': '30' } },
        ),
      ),
    );

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('E-mail'), 'user@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Повторите через 0:30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Войти' })).toBeDisabled();
  });
});
