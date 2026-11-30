import type { HTMLAttributes, ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Card.module.css';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export const Card = ({ className, children, ...props }: CardProps) => (
  <section {...props} className={classNames(styles.card, className)}>
    {children}
  </section>
);
