import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Stack.module.css';

interface StackProps {
  children: ReactNode;
  gap?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Stack = ({ children, gap = 'md', className }: StackProps) => (
  <div className={classNames(styles.stack, styles[gap], className)}>{children}</div>
);
