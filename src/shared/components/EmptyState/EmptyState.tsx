import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './EmptyState.module.css';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export const EmptyState = ({ title, description, icon, action, className }: EmptyStateProps) => (
  <section className={classNames(styles.empty, className)}>
    {icon ? <div className={styles.icon}>{icon}</div> : null}
    <h2 className={styles.title}>{title}</h2>
    {description ? <p className={styles.description}>{description}</p> : null}
    {action ? <div className={styles.action}>{action}</div> : null}
  </section>
);
