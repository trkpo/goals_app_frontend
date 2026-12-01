import { useRef, type KeyboardEvent } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './CodeInput.module.css';

interface CodeInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
  label?: string;
}

export const CodeInput = ({
  id,
  value,
  onChange,
  length = 6,
  disabled = false,
  hasError = false,
  label = 'Код подтверждения',
}: CodeInputProps) => {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');

  const focusInput = (index: number) => {
    inputs.current[index]?.focus();
  };

  const updateDigit = (index: number, rawValue: string) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    onChange(next.join('').slice(0, length));

    if (digit && index < length - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      focusInput(index - 1);
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusInput(index - 1);
    }

    if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault();
      focusInput(index + 1);
    }
  };

  return (
    <div
      className={classNames(styles.group, hasError && styles.hasError)}
      role="group"
      aria-label={label}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          id={index === 0 ? id : undefined}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          className={styles.input}
          value={digit}
          onChange={(event) => updateDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          maxLength={1}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`${label}, цифра ${index + 1}`}
          disabled={disabled}
        />
      ))}
    </div>
  );
};
