import { useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAvatars } from '@/features/profile/api/useAvatars';
import { useChangePassword } from '@/features/profile/api/useChangePassword';
import { useConfirmProfileEmail } from '@/features/profile/api/useConfirmProfileEmail';
import { useDeleteAccount } from '@/features/profile/api/useDeleteAccount';
import { useMyProfile } from '@/features/profile/api/useMyProfile';
import { useUpdateProfile, type UpdateProfileInput } from '@/features/profile/api/useUpdateProfile';
import { getFieldErrors, toApiFailure } from '@/shared/api/errors';
import { authKeys, profileKeys } from '@/shared/api/queryKeys';
import type { components } from '@/shared/api/schema';
import {
  Avatar,
  AvatarPicker,
  Banner,
  Button,
  Card,
  Checkbox,
  CodeInput,
  Dialog,
  FormError,
  FormField,
  Input,
  PageLoader,
  PasswordInput,
  Row,
  SettingsRow,
  StatGrid,
} from '@/shared/components';
import { applyServerErrors } from '@/shared/forms/applyServerErrors';
import { formatCooldown, useRetryCooldown } from '@/shared/lib/useRetryCooldown';
import { avatarUrl } from '@/shared/lib/avatarUrl';
import {
  emailSchema,
  NICKNAME_MESSAGE,
  nicknameSchema,
  passwordSchema,
  REQUIRED_MESSAGE,
} from '@/shared/forms/schemas';
import styles from './ProfilePage.module.css';

type Profile = components['schemas']['MyProfile'];

const profileFormSchema = z.object({ nickname: nicknameSchema });
const emailFormSchema = z.object({ email: emailSchema });
const passwordFormSchema = z.object({
  currentPassword: z.string().min(1, REQUIRED_MESSAGE),
  newPassword: passwordSchema,
});

type ProfileValues = z.infer<typeof profileFormSchema>;
type EmailValues = z.infer<typeof emailFormSchema>;
type PasswordValues = z.infer<typeof passwordFormSchema>;

const RESEND_DELAY_SECONDS = 5 * 60;

const formatTime = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const avatarNumber = (avatarId?: string | null) => {
  const match = avatarId ? /(\d+)$/.exec(avatarId) : null;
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

const EmailCard = ({ profile, etag }: { profile: Profile; etag: string }) => {
  const queryClient = useQueryClient();
  const updateProfile = useUpdateProfile(etag);
  const confirmEmail = useConfirmProfileEmail();
  const [pendingEmail, setPendingEmail] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [secondsLeft, setSecondsLeft] = useState(0);
  const form = useForm<EmailValues>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: { email: '' },
    mode: 'onBlur',
  });

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [secondsLeft]);

  const startEditing = () => {
    form.reset({ email: '' });
    setEditing(true);
    setFormError(undefined);
    setSuccess(undefined);
  };

  const cancelEditing = () => {
    setEditing(false);
    setPendingEmail(undefined);
    setCode('');
    setCodeError(undefined);
    setFormError(undefined);
    setSecondsLeft(0);
  };

  const handleRequest = form.handleSubmit(async (values) => {
    setFormError(undefined);
    setSuccess(undefined);

    if (values.email.toLowerCase() === profile.email.toLowerCase()) {
      form.setError('email', { type: 'server', message: 'Укажите другой e-mail' });
      return;
    }

    try {
      await updateProfile.mutateAsync({ email: values.email });
      setPendingEmail(values.email);
      setCode('');
      setCodeError(undefined);
      setSecondsLeft(RESEND_DELAY_SECONDS);
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (fieldErrors.email) {
        applyServerErrors(form.setError, form.setFocus, { email: fieldErrors.email });
        return;
      }

      if (failure.code === 'VERSION_CONFLICT' || failure.code === 'PRECONDITION_REQUIRED') {
        void queryClient.invalidateQueries({ queryKey: profileKeys.me });
      }

      setFormError(failure.message);

      if (failure.retryAfter) {
        setSecondsLeft(failure.retryAfter);
      }
    }
  });

  const handleConfirm = async () => {
    if (!pendingEmail) {
      return;
    }

    setCodeError(undefined);
    setFormError(undefined);

    try {
      await confirmEmail.mutateAsync(code);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKeys.me }),
        queryClient.invalidateQueries({ queryKey: authKeys.currentUser }),
      ]);
      setPendingEmail(undefined);
      setEditing(false);
      setCode('');
      setSecondsLeft(0);
      setSuccess('E-mail изменён');
    } catch (error) {
      const failure = toApiFailure(error);
      const fieldErrors = getFieldErrors(failure);

      if (fieldErrors.code) {
        setCodeError(fieldErrors.code);
        return;
      }

      setFormError(failure.message);

      if (failure.retryAfter) {
        setSecondsLeft(failure.retryAfter);
      }
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) {
      return;
    }

    setFormError(undefined);

    try {
      await updateProfile.mutateAsync({ email: pendingEmail });
      setSecondsLeft(RESEND_DELAY_SECONDS);
    } catch (error) {
      const failure = toApiFailure(error);
      setFormError(failure.message);

      if (failure.retryAfter) {
        setSecondsLeft(failure.retryAfter);
      }
    }
  };

  return (
    <Card>
      <h2 className={styles.sectionTitle}>E-mail</h2>
      <FormError message={formError} />
      {success ? (
        <Banner className={styles.banner} variant="info">
          {success}
        </Banner>
      ) : null}

      {pendingEmail ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleConfirm();
          }}
          noValidate
        >
          <p className={styles.muted}>
            Текущий e-mail: <strong>{profile.email}</strong>. Новый адрес вступит в силу после
            подтверждения. Код отправлен на <strong>{pendingEmail}</strong>.
          </p>
          <FormField
            label="Код из письма"
            htmlFor="profile-email-code"
            error={codeError}
            hint="Код действует 10 минут."
          >
            <CodeInput
              id="profile-email-code"
              value={code}
              onChange={(value) => {
                setCode(value);
                setCodeError(undefined);
              }}
              hasError={Boolean(codeError)}
              disabled={confirmEmail.isPending}
            />
          </FormField>
          <div className={styles.codeMeta}>
            {secondsLeft > 0
              ? `Повторно через ${formatTime(secondsLeft)}`
              : 'Можно отправить новый код'}
          </div>
          <Row between>
            <Button variant="ghost" onClick={cancelEditing}>
              Отмена
            </Button>
            <Button type="submit" disabled={code.length !== 6} isLoading={confirmEmail.isPending}>
              Подтвердить
            </Button>
          </Row>
          <Button
            variant="link"
            className={styles.resend}
            disabled={secondsLeft > 0 || updateProfile.isPending}
            isLoading={updateProfile.isPending}
            onClick={() => {
              void handleResend();
            }}
          >
            Отправить код повторно
          </Button>
        </form>
      ) : (
        <>
          <div className={styles.emailRow}>
            <span className={styles.emailValue}>{profile.email}</span>
            {editing ? null : (
              <Button variant="ghost" size="sm" onClick={startEditing}>
                Изменить
              </Button>
            )}
          </div>
          {editing ? (
            <form
              onSubmit={(event) => {
                void handleRequest(event);
              }}
              noValidate
            >
              <FormField
                label="Новый e-mail"
                htmlFor="profile-email"
                error={form.formState.errors.email?.message}
                hint="Код подтверждения придёт на новый адрес."
              >
                <Input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  {...form.register('email')}
                />
              </FormField>
              {secondsLeft > 0 ? (
                <p className={styles.codeMeta}>Повторно через {formatTime(secondsLeft)}</p>
              ) : null}
              <Row between>
                <Button variant="ghost" onClick={cancelEditing}>
                  Отмена
                </Button>
                <Button
                  type="submit"
                  disabled={secondsLeft > 0}
                  isLoading={updateProfile.isPending}
                >
                  Отправить код
                </Button>
              </Row>
            </form>
          ) : null}
        </>
      )}
    </Card>
  );
};

interface ProfileEditorProps {
  profile: Profile;
  etag: string;
  avatars: number[];
  avatarUrls: Record<number, string>;
  avatarsUnavailable: boolean;
}

const ProfileEditor = ({
  profile,
  etag,
  avatars,
  avatarUrls,
  avatarsUnavailable,
}: ProfileEditorProps) => {
  const queryClient = useQueryClient();
  const updateProfile = useUpdateProfile(etag);
  const cooldown = useRetryCooldown();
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
      const saved = await updateProfile.mutateAsync(payload);
      form.reset({ nickname: saved.profile.nickname });
      setSelectedAvatar(avatarNumber(saved.profile.avatar_id));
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

      if (failure.code === 'VERSION_CONFLICT' || failure.code === 'PRECONDITION_REQUIRED') {
        void queryClient.invalidateQueries({ queryKey: profileKeys.me });
      }

      setFormError(failure.message);
      cooldown.start(failure.retryAfter);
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
            avatarUrls={avatarUrls}
            disabled={avatarsUnavailable || updateProfile.isPending}
          />
        </div>
        <Button type="submit" disabled={cooldown.isBlocked} isLoading={updateProfile.isPending}>
          Сохранить
        </Button>
        {cooldown.isBlocked ? (
          <p className={styles.muted}>Повторите через {formatCooldown(cooldown.secondsLeft)}</p>
        ) : null}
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

const RemindersCard = () => {
  const navigate = useNavigate();

  return (
    <Card>
      <h2 className={styles.sectionTitle}>Напоминания</h2>
      <SettingsRow
        title="Список напоминаний по целям"
        description="Настраивается по каждой цели отдельно"
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void navigate('/reminders');
            }}
          >
            Перейти
          </Button>
        }
      />
      <SettingsRow
        title="Дублирование на e-mail"
        description="Глобальная настройка профиля"
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void navigate('/reminders');
            }}
          >
            Открыть
          </Button>
        }
      />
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

  const { profile, etag } = profileQuery.data;
  const avatars = avatarsQuery.data?.items.map((item) => avatarNumber(item.avatar_id)) ?? [];
  const avatarUrls = (avatarsQuery.data?.items ?? []).reduce<Record<number, string>>(
    (acc, item) => {
      const url = item.url || avatarUrl(item.avatar_id);

      if (url) {
        acc[avatarNumber(item.avatar_id)] = url;
      }

      return acc;
    },
    {},
  );

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Профиль</h1>
      <Card className={styles.head}>
        <Avatar
          avatarId={avatarNumber(profile.avatar_id)}
          src={avatarUrl(profile.avatar_id)}
          size="xl"
          label={profile.nickname}
        />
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
      <EmailCard profile={profile} etag={etag ?? ''} />
      <ProfileEditor
        profile={profile}
        etag={etag ?? ''}
        avatars={avatars}
        avatarUrls={avatarUrls}
        avatarsUnavailable={avatarsQuery.isError}
      />
      <PasswordCard />
      <RemindersCard />
      <DeleteAccountCard />
    </div>
  );
};
