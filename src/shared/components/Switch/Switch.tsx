import { forwardRef, type InputHTMLAttributes } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Switch.module.css';

interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ label, className, ...props }, ref) => (
    <label className={classNames(styles.switch, className)}>
      <input {...props} ref={ref} type="checkbox" aria-label={label} className={styles.input} />
      <span className={styles.slider} />
    </label>
  ),
);

Switch.displayName = 'Switch';
