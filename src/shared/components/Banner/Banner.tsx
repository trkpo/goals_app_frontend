import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Banner.module.css';

export type BannerVariant = 'info' | 'warning' | 'error';

interface BannerProps {
  variant?: BannerVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export const Banner = ({ variant = 'info', icon, children, className }: BannerProps) => (
  <div className={classNames(styles.banner, styles[variant], className)} role="status">
    {icon ? <span className={styles.icon}>{icon}</span> : null}
    <div>{children}</div>
  </div>
);
