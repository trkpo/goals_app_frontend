import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useRequestPasswordReset } from '@/features/auth/api/useRequestPasswordReset';
import { useResetPassword } from '@/features/auth/api/useResetPassword';
import { useVerifyResetCode } from '@/features/auth/api/useVerifyResetCode';
import { getFieldErrors, toApiFailure } from '@/shared/api/errors';
import { Button } from '@/shared/components/Button/Button';
import { CodeInput } from '@/shared/components/CodeInput/CodeInput';
import { FormError } from '@/shared/components/FormError/FormError';
import { FormField } from '@/shared/components/FormField/FormField';
import { Input } from '@/shared/components/Input/Input';
import { PasswordInput } from '@/shared/components/PasswordInput/PasswordInput';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import { emailSchema, passwordSchema } from '@/shared/forms/schemas';
import authStyles from '../AuthPage.module.css';
import styles from './RecoveryPage.module.css';

const emailFormSchema = z.object({ email: emailSchema });
const passwordFormSchema = z.object({ password: passwordSchema });

type EmailValues = z.infer<typeof emailFormSchema>;
type PasswordValues = z.infer<typeof passwordFormSchema>;
type RecoveryStep = 'email' | 'code' | 'password';

const RESEND_DELAY_SECONDS = 5 * 60;

const formatTime = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const normalizeFieldErrors = (fieldErrors: Record<string, string>) => {
  const normalized: Record<string, string> = {};

  Object.entries(fieldErrors).forEach(([field, message]) => {
    normalized[field === 'new_password' ? 'password' : field] = message;
  });

  return normalized;
};

export const RecoveryPage = () => {
  const navigate = useNavigate();
  const requestReset = useRequestPasswordReset();
  const verifyCode = useVerifyResetCode();
  const resetPassword = useResetPassword();
  const [step, setStep] = useState<RecoveryStep>('email');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [secondsLeft, setSecondsLeft] = useState(0);

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailFormSchema),
    mode: 'onBlur',
  });
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordFormSchema),
    mode: 'onBlur',
  });

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [secondsLeft]);

  const showRetryAfter = (seconds?: number) => {
    if (seconds) {
      setSecondsLeft(seconds);
    }
  };

  const handleRequest = emailForm.handleSubmit(async (values) => {
    setFormError(undefined);

    try {
      await requestReset.mutateAsync(values.email);
      setEmail(values.email);
      setCode('');
      setCodeError(undefined);
      setStep('code');
      setSecondsLeft(RESEND_DELAY_SECONDS);
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (Object.keys(fieldErrors).length > 0) {
        applyServerErrors(emailForm.setError, emailForm.setFocus, fieldErrors);
        return;
      }

      setFormError(failure.message);
      showRetryAfter(failure.retryAfter);
    }
  });

  const handleVerify = async () => {
    setCodeError(undefined);
    setFormError(undefined);

    try {
      const response = await verifyCode.mutateAsync({ email, code });
      setResetToken(response.reset_token);
      setStep('password');
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (fieldErrors.code) {
        setCodeError(fieldErrors.code);
        return;
      }

      setFormError(failure.message);
      showRetryAfter(failure.retryAfter);
    }
  };

  const handleResend = async () => {
    setFormError(undefined);

    try {
      await requestReset.mutateAsync(email);
      setCode('');
      setCodeError(undefined);
      setSecondsLeft(RESEND_DELAY_SECONDS);
    } catch (error) {
      const failure = toApiFailure(error);
      setFormError(failure.message);
      showRetryAfter(failure.retryAfter);
    }
  };

  const handleReset = passwordForm.handleSubmit(async (values) => {
    setFormError(undefined);

    try {
      await resetPassword.mutateAsync({
        resetToken,
        newPassword: values.password,
      });
      void navigate('/login', { replace: true });
    } catch (error) {
      const failure = toApiFailure(error);

      if (failure.code === 'RESET_TOKEN_INVALID' || failure.code === 'RESET_TOKEN_EXPIRED') {
        setFormError(failure.message);
        setResetToken('');
        setStep('email');
        setSecondsLeft(0);
        return;
      }

      const fieldErrors = normalizeFieldErrors(getFieldErrors(failure));

      if (Object.keys(fieldErrors).length > 0) {
        applyServerErrors(passwordForm.setError, passwordForm.setFocus, fieldErrors);
        return;
      }

      setFormError(failure.message);
    }
  });

  const restart = () => {
    setStep('email');
    setCode('');
    setCodeError(undefined);
    setResetToken('');
    setFormError(undefined);
    setSecondsLeft(0);
  };

  return (
    <div className={authStyles.page}>
      <h1 className={authStyles.title}>Восстановление пароля</h1>
      <div className={styles.steps}>
        <span className={step === 'email' ? styles.activeStep : styles.step}>1. E-mail</span>
        <span className={step === 'code' ? styles.activeStep : styles.step}>2. Код</span>
        <span className={step === 'password' ? styles.activeStep : styles.step}>3. Пароль</span>
      </div>
      <FormError message={formError} />

      {step === 'email' && (
        <form
          onSubmit={(event) => {
            void handleRequest(event);
          }}
          noValidate
        >
          <p className={authStyles.subtitle}>
            Укажите e-mail аккаунта. Если адрес зарегистрирован, мы отправим код.
          </p>
          <FormField
            label="E-mail"
            htmlFor="recovery-email"
            error={emailForm.formState.errors.email?.message}
          >
            <Input
              id="recovery-email"
              type="email"
              autoComplete="email"
              placeholder="user@example.com"
              {...emailForm.register('email')}
            />
          </FormField>
          <Button className={authStyles.submit} type="submit" isLoading={requestReset.isPending}>
            Отправить код
          </Button>
        </form>
      )}

      {step === 'code' && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleVerify();
          }}
          noValidate
        >
          <p className={authStyles.subtitle}>
            Введите 6-значный код из письма, отправленного на <strong>{email}</strong>.
          </p>
          <FormField
            label="Код из письма"
            htmlFor="recovery-code"
            error={codeError}
            hint="Код действует 10 минут."
          >
            <CodeInput
              id="recovery-code"
              value={code}
              onChange={(value) => {
                setCode(value);
                setCodeError(undefined);
              }}
              hasError={Boolean(codeError)}
              disabled={verifyCode.isPending}
            />
          </FormField>
          <Button
            className={authStyles.submit}
            type="submit"
            disabled={code.length !== 6}
            isLoading={verifyCode.isPending}
          >
            Проверить код
          </Button>
          <div className={styles.codeMeta}>
            <span>Код действует 10 минут</span>
            <span>
              {secondsLeft > 0
                ? `Повторно через ${formatTime(secondsLeft)}`
                : 'Можно запросить новый код'}
            </span>
          </div>
          <Button
            variant="link"
            className={styles.resend}
            disabled={secondsLeft > 0 || requestReset.isPending}
            isLoading={requestReset.isPending}
            onClick={() => {
              void handleResend();
            }}
          >
            Отправить код повторно
          </Button>
        </form>
      )}

      {step === 'password' && (
        <form
          onSubmit={(event) => {
            void handleReset(event);
          }}
          noValidate
        >
          <p className={authStyles.subtitle}>Придумайте новый пароль для аккаунта.</p>
          <FormField
            label="Новый пароль"
            htmlFor="recovery-password"
            error={passwordForm.formState.errors.password?.message}
            hint="8–32 символа ASCII, минимум одна цифра и одна заглавная буква."
          >
            <PasswordInput
              id="recovery-password"
              autoComplete="new-password"
              {...passwordForm.register('password')}
            />
          </FormField>
          <Button className={authStyles.submit} type="submit" isLoading={resetPassword.isPending}>
            Сменить пароль
          </Button>
          <Button variant="link" className={styles.resend} onClick={restart}>
            Запросить код заново
          </Button>
        </form>
      )}

      <div className={authStyles.footer}>
        <Link to="/login">Вернуться ко входу</Link>
      </div>
    </div>
  );
};
