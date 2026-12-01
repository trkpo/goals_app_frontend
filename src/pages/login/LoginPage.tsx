import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useLogin } from '@/features/auth/api/useLogin';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import { emailSchema, REQUIRED_MESSAGE } from '@/shared/forms/schemas';
import { toApiFailure, getFieldErrors } from '@/shared/api/errors';
import { Button } from '@/shared/components/Button/Button';
import { FormError } from '@/shared/components/FormError/FormError';
import { FormField } from '@/shared/components/FormField/FormField';
import { Input } from '@/shared/components/Input/Input';
import { PasswordInput } from '@/shared/components/PasswordInput/PasswordInput';
import { formatCooldown, useRetryCooldown } from '@/shared/lib/useRetryCooldown';
import styles from '../AuthPage.module.css';

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, REQUIRED_MESSAGE),
});

type LoginValues = z.infer<typeof loginSchema>;

export const LoginPage = () => {
  const navigate = useNavigate();
  const login = useLogin();
  const cooldown = useRetryCooldown();
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    setFocus,
    control,
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  });

  const email = useWatch({ control, name: 'email' });
  const password = useWatch({ control, name: 'password' });
  const isSubmitDisabled = !email?.trim() || !password;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);

    try {
      await login.mutateAsync(values);
      void navigate('/goals', { replace: true });
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (Object.keys(fieldErrors).length > 0) {
        applyServerErrors(setError, setFocus, fieldErrors);
        return;
      }

      setFormError(failure.message);
      cooldown.start(failure.retryAfter);
    }
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Вход</h1>
      <p className={styles.subtitle}>Войдите, чтобы продолжить работу с целями.</p>
      <FormError message={formError} />
      <form
        onSubmit={(event) => {
          void onSubmit(event);
        }}
        noValidate
      >
        <FormField label="E-mail" htmlFor="login-email" error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="user@example.com"
            {...register('email')}
          />
        </FormField>
        <FormField label="Пароль" htmlFor="login-password" error={errors.password?.message}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            {...register('password')}
          />
        </FormField>
        <Button
          className={styles.submit}
          type="submit"
          disabled={isSubmitDisabled || cooldown.isBlocked}
          isLoading={isSubmitting || login.isPending}
        >
          Войти
        </Button>
        {cooldown.isBlocked ? (
          <p className={styles.footer}>Повторите через {formatCooldown(cooldown.secondsLeft)}</p>
        ) : null}
      </form>
      <div className={styles.footer}>
        <Link to="/recovery">Забыли пароль?</Link>
      </div>
      <div className={styles.footer}>
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </div>
    </div>
  );
};
