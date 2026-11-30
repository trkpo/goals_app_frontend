import { classNames } from '@/shared/lib/classNames';
import styles from './Avatar.module.css';

export type AvatarSize = 'sm' | 'md' | 'xl';

interface AvatarProps {
  avatarId: number;
  size?: AvatarSize;
  label?: string;
  decorative?: boolean;
  className?: string;
}

export const Avatar = ({
  avatarId,
  size = 'md',
  label,
  decorative = false,
  className,
}: AvatarProps) => {
  const normalizedId = Math.min(16, Math.max(1, avatarId));

  return (
    <span
      className={classNames(
        styles.avatar,
        styles[size],
        styles[`avatar${normalizedId}`],
        className,
      )}
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : (label ?? `Аватар ${normalizedId}`)}
    />
  );
};
