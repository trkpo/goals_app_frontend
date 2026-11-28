import { forwardRef, type InputHTMLAttributes } from 'react';
import { classNames } from '@/shared/lib/classNames';
import { useFieldContext } from '../FormField/FieldContext';
import styles from './Input.module.css';

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, 'aria-describedby': describedBy, ...props }, ref) => {
    const { hasError, errorId } = useFieldContext();

    return (
      <input
        {...props}
        ref={ref}
        className={classNames(styles.input, className)}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy ?? errorId}
      />
    );
  },
);

Input.displayName = 'Input';
