import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './StatGrid.module.css';

export interface StatItem {
  label: string;
  value: ReactNode;
}

interface StatGridProps {
  items: StatItem[];
  className?: string;
}

export const StatGrid = ({ items, className }: StatGridProps) => (
  <div className={classNames(styles.grid, className)}>
    {items.map((item) => (
      <div key={item.label} className={styles.stat}>
        <div className={styles.value}>{item.value}</div>
        <div className={styles.label}>{item.label}</div>
      </div>
    ))}
  </div>
);
