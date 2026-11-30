import { classNames } from '@/shared/lib/classNames';
import styles from './FormError.module.css';

export const FormError = ({ message, className }: { message?: string; className?: string }) => {
  if (!message) {
    return null;
  }

  return (
    <p className={classNames(styles.error, className)} role="alert">
      {message}
    </p>
  );
};
