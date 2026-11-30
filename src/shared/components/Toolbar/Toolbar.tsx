import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Toolbar.module.css';

interface ToolbarProps {
  children: ReactNode;
  between?: boolean;
  className?: string;
}

export const Toolbar = ({ children, between = true, className }: ToolbarProps) => (
  <div className={classNames(styles.toolbar, between && styles.between, className)}>{children}</div>
);
