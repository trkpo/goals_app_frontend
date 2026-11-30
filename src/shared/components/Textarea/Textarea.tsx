import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { classNames } from '@/shared/lib/classNames';
import { useFieldContext } from '../FormField/FieldContext';
import styles from './Textarea.module.css';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, 'aria-describedby': describedBy, ...props }, ref) => {
    const { hasError, errorId } = useFieldContext();

    return (
      <textarea
        {...props}
        ref={ref}
        className={classNames(styles.textarea, className)}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy ?? errorId}
      />
    );
  },
);

Textarea.displayName = 'Textarea';
