import { useId, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import { FieldContext } from './FieldContext';
import styles from './FormField.module.css';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export const FormField = ({ label, htmlFor, error, hint, children }: FormFieldProps) => {
  const errorId = useId();
  const hasError = Boolean(error);

  return (
    <div className={classNames(styles.field, hasError && styles.hasError)}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
      </label>
      <FieldContext.Provider value={{ hasError, errorId: hasError ? errorId : undefined }}>
        {children}
      </FieldContext.Provider>
      {hint && !hasError ? <p className={styles.hint}>{hint}</p> : null}
      {hasError ? (
        <p className={styles.error} id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};
