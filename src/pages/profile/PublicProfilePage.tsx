import { useParams } from 'react-router-dom';
import { usePublicProfile } from '@/features/profile/api/usePublicProfile';
import { toApiFailure } from '@/shared/api/errors';
import { Avatar, Card, EmptyState, FormError, PageLoader, StatGrid } from '@/shared/components';
import { avatarUrl } from '@/shared/lib/avatarUrl';
import styles from './PublicProfilePage.module.css';

const avatarNumber = (avatarId?: string | null) => {
  const match = avatarId ? /(\d+)$/.exec(avatarId) : null;
  const value = match ? Number(match[1]) : 1;
  return Math.min(16, Math.max(1, value));
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));

export const PublicProfilePage = () => {
  const { userId = '' } = useParams();
  const profileQuery = usePublicProfile(userId);

  if (profileQuery.isLoading) {
    return <PageLoader />;
  }

  if (profileQuery.isError) {
    return <FormError message={toApiFailure(profileQuery.error).message} />;
  }

  if (!profileQuery.data) {
    return <FormError message="Профиль не найден" />;
  }

  const profile = profileQuery.data;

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
          <p className={styles.meta}>Регистрация: {formatDate(profile.registered_at)}</p>
        </div>
      </Card>

      <StatGrid
        className={styles.stats}
        items={[
          { label: 'Создано целей', value: profile.stats.goals_created },
          { label: 'Опубликовано', value: profile.stats.results_published },
        ]}
      />

      {profile.stats.results_published === 0 ? (
        <EmptyState
          title="Пока нет завершённых целей"
          description="Когда пользователь завершит цель и опубликует итог, он появится здесь."
        />
      ) : null}
    </div>
  );
};
