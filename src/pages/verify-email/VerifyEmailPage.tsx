import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useConfirmEmail } from '@/features/auth/api/useConfirmEmail';
import { useResendEmailCode } from '@/features/auth/api/useResendEmailCode';
import { getFieldErrors, toApiFailure } from '@/shared/api/errors';
import { Button } from '@/shared/components/Button/Button';
import { CodeInput } from '@/shared/components/CodeInput/CodeInput';
import { FormError } from '@/shared/components/FormError/FormError';
import { FormField } from '@/shared/components/FormField/FormField';
import authStyles from '../AuthPage.module.css';
import styles from './VerifyEmailPage.module.css';

interface VerifyEmailState {
  email?: string;
  expiresIn?: number;
}

const RESEND_DELAY_SECONDS = 5 * 60;

const formatTime = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

export const VerifyEmailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as VerifyEmailState | null;
  const email = state?.email;
  const confirmEmail = useConfirmEmail();
  const resendCode = useResendEmailCode();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [secondsLeft, setSecondsLeft] = useState(RESEND_DELAY_SECONDS);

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

  const handleCodeChange = (value: string) => {
    setCode(value);
    setCodeError(undefined);
    setFormError(undefined);
  };

  const handleConfirm = async () => {
    if (!email) {
      return;
    }

    setCodeError(undefined);
    setFormError(undefined);

    try {
      await confirmEmail.mutateAsync({ email, code });
      void navigate('/login', { replace: true });
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (fieldErrors.code) {
        setCodeError(fieldErrors.code);
        return;
      }

      setFormError(failure.message);

      if (failure.retryAfter) {
        setSecondsLeft(failure.retryAfter);
      }
    }
  };

  const handleResend = async () => {
    if (!email) {
      return;
    }

    setCodeError(undefined);
    setFormError(undefined);

    try {
      await resendCode.mutateAsync(email);
      setSecondsLeft(RESEND_DELAY_SECONDS);
    } catch (error) {
      const failure = toApiFailure(error);
      setFormError(failure.message);

      if (failure.retryAfter) {
        setSecondsLeft(failure.retryAfter);
      }
    }
  };

  if (!email) {
    return (
      <div className={authStyles.page}>
        <h1 className={authStyles.title}>Подтверждение e-mail</h1>
        <p className={authStyles.subtitle}>
          Не удалось определить адрес. Вернитесь к регистрации и создайте аккаунт заново.
        </p>
        <Link className={styles.link} to="/register">
          Перейти к регистрации
        </Link>
      </div>
    );
  }

  return (
    <div className={authStyles.page}>
      <h1 className={authStyles.title}>Подтверждение e-mail</h1>
      <p className={authStyles.subtitle}>
        Введите 6-значный код из письма, отправленного на <strong>{email}</strong>.
      </p>
      <FormError message={formError} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleConfirm();
        }}
        noValidate
      >
        <FormField
          label="Код из письма"
          htmlFor="verify-code"
          error={codeError}
          hint="Код действует 10 минут."
        >
          <CodeInput
            id="verify-code"
            value={code}
            onChange={handleCodeChange}
            hasError={Boolean(codeError)}
            disabled={confirmEmail.isPending}
          />
        </FormField>
        <Button
          className={authStyles.submit}
          type="submit"
          disabled={code.length !== 6}
          isLoading={confirmEmail.isPending}
        >
          Подтвердить
        </Button>
      </form>
      <div className={styles.codeMeta}>
        <span>Код действует 10 минут</span>
        <span>
          {secondsLeft > 0
            ? `Повторно через ${formatTime(secondsLeft)}`
            : 'Можно отправить новый код'}
        </span>
      </div>
      <Button
        variant="link"
        className={styles.resend}
        disabled={secondsLeft > 0 || resendCode.isPending}
        isLoading={resendCode.isPending}
        onClick={() => {
          void handleResend();
        }}
      >
        Отправить код повторно
      </Button>
      <div className={authStyles.footer}>
        <Link to="/login">Вернуться ко входу</Link>
      </div>
    </div>
  );
};
