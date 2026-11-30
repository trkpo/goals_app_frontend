import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './SettingsRow.module.css';

interface SettingsRowProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export const SettingsRow = ({ title, description, action, className }: SettingsRowProps) => (
  <div className={classNames(styles.row, className)}>
    <div className={styles.content}>
      <div className={styles.title}>{title}</div>
      {description ? <div className={styles.description}>{description}</div> : null}
    </div>
    {action ? <div className={styles.action}>{action}</div> : null}
  </div>
);
