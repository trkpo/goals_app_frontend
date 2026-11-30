import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Toast.module.css';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

interface ToastProps {
  variant?: ToastVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export const Toast = ({ variant = 'info', icon, children, className }: ToastProps) => (
  <div
    className={classNames(styles.toast, styles[variant], className)}
    role={variant === 'error' ? 'alert' : 'status'}
  >
    {icon ? <span className={styles.icon}>{icon}</span> : null}
    <span>{children}</span>
  </div>
);
