import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Badge.module.css';

export type BadgeVariant = 'draft' | 'active' | 'done' | 'success' | 'partial' | 'fail';

interface BadgeProps {
  variant: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export const Badge = ({ variant, children, className }: BadgeProps) => (
  <span className={classNames(styles.badge, styles[variant], className)}>{children}</span>
);
