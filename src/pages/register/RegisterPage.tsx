import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useRegister } from '@/features/auth/api/useRegister';
import { toApiFailure, getFieldErrors } from '@/shared/api/errors';
import { Button } from '@/shared/components/Button/Button';
import { FormError } from '@/shared/components/FormError/FormError';
import { FormField } from '@/shared/components/FormField/FormField';
import { Input } from '@/shared/components/Input/Input';
import { PasswordInput } from '@/shared/components/PasswordInput/PasswordInput';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import { emailSchema, passwordSchema } from '@/shared/forms/schemas';
import styles from '../AuthPage.module.css';

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

type RegisterValues = z.infer<typeof registerSchema>;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const registerUser = useRegister();
  const [formError, setFormError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    setFocus,
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);

    try {
      const response = await registerUser.mutateAsync(values);
      void navigate('/verify-email', {
        state: {
          email: response.email,
          expiresIn: response.email_confirmation_expires_in,
        },
      });
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (Object.keys(fieldErrors).length > 0) {
        applyServerErrors(setError, setFocus, fieldErrors);
        return;
      }

      setFormError(failure.message);
    }
  });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Регистрация</h1>
      <p className={styles.subtitle}>Создайте аккаунт по e-mail и паролю.</p>
      <FormError message={formError} />
      <form
        onSubmit={(event) => {
          void onSubmit(event);
        }}
        noValidate
      >
        <FormField
          label="E-mail"
          htmlFor="register-email"
          error={errors.email?.message}
          hint="На этот адрес придёт код подтверждения."
        >
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="user@example.com"
            {...register('email')}
          />
        </FormField>
        <FormField
          label="Пароль"
          htmlFor="register-password"
          error={errors.password?.message}
          hint="8–32 символа ASCII, минимум одна цифра и одна заглавная буква."
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            {...register('password')}
          />
        </FormField>
        <Button
          className={styles.submit}
          type="submit"
          isLoading={isSubmitting || registerUser.isPending}
        >
          Создать аккаунт
        </Button>
      </form>
      <div className={styles.footer}>
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </div>
    </div>
  );
};
