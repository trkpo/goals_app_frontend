import { classNames } from '@/shared/lib/classNames';
import styles from './Avatar.module.css';

export type AvatarSize = 'sm' | 'md' | 'xl';

interface AvatarProps {
  avatarId: number;
  src?: string;
  size?: AvatarSize;
  label?: string;
  decorative?: boolean;
  className?: string;
}

export const Avatar = ({
  avatarId,
  src,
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
    >
      {src ? (
        <img
          className={styles.image}
          src={src}
          alt=""
          aria-hidden="true"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      ) : null}
    </span>
  );
};
