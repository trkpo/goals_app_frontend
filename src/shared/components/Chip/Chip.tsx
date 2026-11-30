import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Chip.module.css';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: ReactNode;
}

export const Chip = ({
  active = false,
  className,
  children,
  type = 'button',
  ...props
}: ChipProps) => (
  <button
    {...props}
    type={type}
    aria-pressed={active}
    className={classNames(styles.chip, active && styles.active, className)}
  >
    {children}
  </button>
);
