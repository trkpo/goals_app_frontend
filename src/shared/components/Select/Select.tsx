import { forwardRef, type SelectHTMLAttributes } from 'react';
import { classNames } from '@/shared/lib/classNames';
import { useFieldContext } from '../FormField/FieldContext';
import styles from './Select.module.css';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, 'aria-describedby': describedBy, ...props }, ref) => {
    const { hasError, errorId } = useFieldContext();

    return (
      <select
        {...props}
        ref={ref}
        className={classNames(styles.select, className)}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy ?? errorId}
      />
    );
  },
);

Select.displayName = 'Select';
