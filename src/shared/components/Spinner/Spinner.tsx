import { classNames } from '@/shared/lib/classNames';
import styles from './Spinner.module.css';

export const Spinner = ({ className }: { className?: string }) => (
  <span className={classNames(styles.spinner, className)} role="status" aria-label="Загрузка" />
);
