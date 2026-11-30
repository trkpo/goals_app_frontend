import type { ReactNode } from 'react';
import { classNames } from '@/shared/lib/classNames';
import styles from './Tabs.module.css';

export interface TabItem {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
}

export const Tabs = ({ items, value, onChange, label, className }: TabsProps) => (
  <div className={classNames(styles.tabs, className)} role="tablist" aria-label={label}>
    {items.map((item) => {
      const active = item.id === value;

      return (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active}
          className={classNames(styles.tab, active && styles.active)}
          onClick={() => onChange(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      );
    })}
  </div>
);
