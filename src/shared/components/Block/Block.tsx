import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Block.module.css';

interface BlockProps {
  title: string;
  children: ReactNode;
  variant?: 'default' | 'result';
  className?: string;
}

export const Block = ({ title, children, variant = 'default', className }: BlockProps) => (
  <section className={classNames(styles.block, variant === 'result' && styles.result, className)}>
    <h3 className={styles.title}>{title}</h3>
    <div className={styles.body}>{children}</div>
  </section>
);
