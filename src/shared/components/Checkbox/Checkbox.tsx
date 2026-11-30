import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Checkbox.module.css';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, className, ...props }, ref) => (
    <label className={classNames(styles.label, className)}>
      <input {...props} ref={ref} type="checkbox" className={styles.input} />
      <span className={styles.text}>{label}</span>
    </label>
  ),
);

Checkbox.displayName = 'Checkbox';
