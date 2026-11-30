import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Row.module.css';

interface RowProps {
  children: ReactNode;
  between?: boolean;
  wrap?: boolean;
  className?: string;
}

export const Row = ({ children, between = false, wrap = false, className }: RowProps) => (
  <div
    className={classNames(styles.row, between && styles.between, wrap && styles.wrap, className)}
  >
    {children}
  </div>
);
