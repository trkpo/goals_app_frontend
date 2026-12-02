import { classNames } from '@/shared/lib/classNames';
import { Avatar } from '../Avatar/Avatar';
import styles from './AvatarPicker.module.css';

const DEFAULT_AVATARS = Array.from({ length: 16 }, (_, index) => index + 1);

interface AvatarPickerProps {
  value?: number;
  onChange: (avatarId: number) => void;
  avatars?: number[];
  avatarUrls?: Record<number, string>;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export const AvatarPicker = ({
  value,
  onChange,
  avatars = DEFAULT_AVATARS,
  avatarUrls,
  disabled = false,
  label = 'Выбор аватара',
  className,
}: AvatarPickerProps) => (
  <div
    className={classNames(styles.picker, disabled && styles.disabled, className)}
    role="group"
    aria-label={label}
  >
    {avatars.map((avatarId) => (
      <button
        key={avatarId}
        type="button"
        className={classNames(styles.item, value === avatarId && styles.selected)}
        onClick={() => onChange(avatarId)}
        aria-label={`Аватар ${avatarId}`}
        aria-pressed={value === avatarId}
        disabled={disabled}
      >
        <Avatar
          avatarId={avatarId}
          src={avatarUrls?.[avatarId]}
          className={styles.avatar}
          decorative
        />
      </button>
    ))}
  </div>
);
