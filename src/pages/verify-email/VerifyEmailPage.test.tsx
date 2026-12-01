import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { createQueryClient } from '@/shared/api/queryClient';
import { VerifyEmailPage } from './VerifyEmailPage';

const renderVerifyPage = () =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter
        initialEntries={[
          { pathname: '/verify-email', state: { email: 'user@example.com' } },
        ]}
      >
        <Routes>
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/register" element={<div>Register page</div>} />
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

describe('VerifyEmailPage', () => {
  it('keeps resend disabled while the cooldown is active', () => {
    renderVerifyPage();

    expect(screen.getByRole('button', { name: 'Отправить код повторно' })).toBeDisabled();
  });

  it('shows the invalid code message from the server', async () => {
    const user = userEvent.setup();
    renderVerifyPage();

    await enterCode(user, '000000');
    await user.click(screen.getByRole('button', { name: 'Подтвердить' }));

    expect(await screen.findByText('Код подтверждения некорректный')).toBeInTheDocument();
  });

  it('navigates to login after successful confirmation', async () => {
    const user = userEvent.setup();
    renderVerifyPage();

    await enterCode(user, '123456');
    await user.click(screen.getByRole('button', { name: 'Подтвердить' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });
});
