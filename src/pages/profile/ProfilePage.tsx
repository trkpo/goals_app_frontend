import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAvatars } from '@/features/profile/api/useAvatars';
import { useChangePassword } from '@/features/profile/api/useChangePassword';
import { useDeleteAccount } from '@/features/profile/api/useDeleteAccount';
import { useMyProfile } from '@/features/profile/api/useMyProfile';
import { useUpdateProfile, type UpdateProfileInput } from '@/features/profile/api/useUpdateProfile';
import { getFieldErrors, toApiFailure } from '@/shared/api/errors';
import type { components } from '@/shared/api/schema';
import {
  Avatar,
  AvatarPicker,
  Banner,
  Button,
  Card,
  Checkbox,
  Dialog,
  FormError,
  FormField,
  Input,
  PageLoader,
  PasswordInput,
  StatGrid,
} from '@/shared/components';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import {
  NICKNAME_MESSAGE,
  nicknameSchema,
  passwordSchema,
  REQUIRED_MESSAGE,
} from '@/shared/forms/schemas';
import styles from './ProfilePage.module.css';

type Profile = components['schemas']['MyProfile'];

const profileFormSchema = z.object({ nickname: nicknameSchema });
const passwordFormSchema = z.object({
  currentPassword: z.string().min(1, REQUIRED_MESSAGE),
  newPassword: passwordSchema,
});

type ProfileValues = z.infer<typeof profileFormSchema>;
type PasswordValues = z.infer<typeof passwordFormSchema>;

const avatarNumber = (avatarId: string) => {
  const match = /(\d+)$/.exec(avatarId);
  const value = match ? Number(match[1]) : 1;
  return Math.min(16, Math.max(1, value));
};

const avatarIdFromNumber = (avatarNumberValue: number) =>
  `avatar_${String(avatarNumberValue).padStart(2, '0')}`;

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

const formatScore = (value: number) => value.toFixed(1).replace('.', ',');

const normalizePasswordErrors = (fieldErrors: Record<string, string>) => {
  const normalized: Record<string, string> = {};

  Object.entries(fieldErrors).forEach(([field, message]) => {
    if (field === 'current_password') {
      normalized.currentPassword = message;
    } else if (field === 'new_password') {
      normalized.newPassword = message;
    } else {
      normalized[field] = message;
    }
  });

  return normalized;
};

interface ProfileEditorProps {
  profile: Profile;
  avatars: number[];
  avatarsUnavailable: boolean;
}

const ProfileEditor = ({ profile, avatars, avatarsUnavailable }: ProfileEditorProps) => {
  const updateProfile = useUpdateProfile();
  const [selectedAvatar, setSelectedAvatar] = useState(() => avatarNumber(profile.avatar_id));
  const [success, setSuccess] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { nickname: profile.nickname },
    mode: 'onBlur',
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setSuccess(undefined);
    setFormError(undefined);

    const payload: UpdateProfileInput = { nickname: values.nickname };

    if (!avatarsUnavailable && selectedAvatar !== avatarNumber(profile.avatar_id)) {
      payload.avatar_id = avatarIdFromNumber(selectedAvatar);
    }

    try {
      await updateProfile.mutateAsync(payload);
      setSuccess('Профиль сохранён');
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (fieldErrors.nickname) {
        applyServerErrors(form.setError, form.setFocus, { nickname: fieldErrors.nickname });
        return;
      }

      if (fieldErrors.avatar_id) {
        setFormError(fieldErrors.avatar_id);
        return;
      }

      setFormError(failure.message);
    }
  });

  return (
    <Card>
      <h2 className={styles.sectionTitle}>Редактирование профиля</h2>
      <FormError message={formError} />
      {success ? (
        <Banner className={styles.banner} variant="info">
          {success}
        </Banner>
      ) : null}
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
        <FormField
          label="Никнейм"
          htmlFor="profile-nickname"
          error={form.formState.errors.nickname?.message}
          hint={NICKNAME_MESSAGE}
        >
          <Input id="profile-nickname" autoComplete="nickname" {...form.register('nickname')} />
        </FormField>
        <div className={styles.avatarField}>
          <span className={styles.avatarLabel}>Аватар</span>
          {avatarsUnavailable ? (
            <Banner className={styles.banner} variant="warning" icon={<TriangleAlert size={16} />}>
              Набор аватаров временно недоступен. Остальные функции приложения работают, попробуйте
              позже.
            </Banner>
          ) : null}
          <AvatarPicker
            value={selectedAvatar}
            onChange={(value) => {
              setSelectedAvatar(value);
              setSuccess(undefined);
            }}
            avatars={avatars.length > 0 ? avatars : undefined}
            disabled={avatarsUnavailable || updateProfile.isPending}
          />
        </div>
        <Button type="submit" isLoading={updateProfile.isPending}>
          Сохранить
        </Button>
      </form>
    </Card>
  );
};

const PasswordCard = () => {
  const changePassword = useChangePassword();
  const [success, setSuccess] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
    mode: 'onBlur',
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setSuccess(undefined);
    setFormError(undefined);

    try {
      await changePassword.mutateAsync(values);
      form.reset();
      setSuccess('Пароль изменён');
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = normalizePasswordErrors(getFieldErrors(failure));

      if (fieldErrors.currentPassword || fieldErrors.newPassword) {
        applyServerErrors(form.setError, form.setFocus, fieldErrors);
        return;
      }

      setFormError(failure.message);
    }
  });

  return (
    <Card>
      <h2 className={styles.sectionTitle}>Смена пароля</h2>
      <FormError message={formError} />
      {success ? (
        <Banner className={styles.banner} variant="info">
          {success}
        </Banner>
      ) : null}
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
        <FormField
          label="Текущий пароль"
          htmlFor="profile-current-password"
          error={form.formState.errors.currentPassword?.message}
        >
          <PasswordInput
            id="profile-current-password"
            autoComplete="current-password"
            {...form.register('currentPassword')}
          />
        </FormField>
        <FormField
          label="Новый пароль"
          htmlFor="profile-new-password"
          error={form.formState.errors.newPassword?.message}
          hint="8–32 символа, минимум одна цифра и одна заглавная буква."
        >
          <PasswordInput
            id="profile-new-password"
            autoComplete="new-password"
            {...form.register('newPassword')}
          />
        </FormField>
        <Button type="submit" isLoading={changePassword.isPending}>
          Сохранить пароль
        </Button>
      </form>
    </Card>
  );
};

const DeleteAccountCard = () => {
  const navigate = useNavigate();
  const deleteAccount = useDeleteAccount();
  const [confirmed, setConfirmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string>();

  const handleDelete = async () => {
    setFormError(undefined);

    try {
      await deleteAccount.mutateAsync();
      void navigate('/login', { replace: true });
    } catch (error) {
      setOpen(false);
      setFormError(toApiFailure(error).message);
    }
  };

  return (
    <Card>
      <h2 className={styles.sectionTitle}>Удаление аккаунта</h2>
      <p className={styles.muted}>
        После подтверждения доступ к личным целям и публикациям прекратится немедленно. Данные
        удаляются в течение 24 часов.
      </p>
      <FormError message={formError} />
      <Checkbox
        label="Я понимаю, что действие необратимо"
        checked={confirmed}
        onChange={(event) => setConfirmed(event.target.checked)}
      />
      <Button
        className={styles.deleteButton}
        variant="danger"
        disabled={!confirmed}
        onClick={() => setOpen(true)}
      >
        Удалить аккаунт
      </Button>
      <Dialog
        open={open}
        title="Удалить аккаунт?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              isLoading={deleteAccount.isPending}
              onClick={() => {
                void handleDelete();
              }}
            >
              Удалить
            </Button>
          </>
        }
      >
        <p>Профиль, цели, публикации и напоминания будут удалены. Отменить это действие нельзя.</p>
      </Dialog>
    </Card>
  );
};

export const ProfilePage = () => {
  const profileQuery = useMyProfile();
  const avatarsQuery = useAvatars();

  if (profileQuery.isLoading) {
    return <PageLoader />;
  }

  if (profileQuery.isError) {
    return <FormError message={toApiFailure(profileQuery.error).message} />;
  }

  if (!profileQuery.data) {
    return <PageLoader />;
  }

  const profile = profileQuery.data;
  const avatars = avatarsQuery.data?.items.map((item) => avatarNumber(item.avatar_id)) ?? [];

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Профиль</h1>
      <Card className={styles.head}>
        <Avatar avatarId={avatarNumber(profile.avatar_id)} size="xl" label={profile.nickname} />
        <div className={styles.headInfo}>
          <h2 className={styles.name}>{profile.nickname}</h2>
          <p className={styles.meta}>
            {profile.email} · {profile.email_visible_to_others ? 'виден другим' : 'скрыт от других'}
          </p>
          <p className={styles.meta}>Регистрация: {formatDate(profile.registered_at)}</p>
        </div>
      </Card>
      <StatGrid
        className={styles.stats}
        items={[
          { label: 'Создано целей', value: profile.stats.goals_created },
          { label: 'Опубликовано', value: profile.stats.results_published },
          { label: 'Средняя самооценка', value: formatScore(profile.stats.average_self_score) },
        ]}
      />
      <ProfileEditor
        profile={profile}
        avatars={avatars}
        avatarsUnavailable={avatarsQuery.isError}
      />
      <PasswordCard />
      <DeleteAccountCard />
    </div>
  );
};
