import { Button } from '@/shared/components/Button/Button';
import { useAuth } from '../model/useAuth';
import styles from './SessionUnavailablePage.module.css';
export const SessionUnavailablePage = () => {
  const { retry } = useAuth();
  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <h1>Не удалось восстановить сеанс</h1>
        <p className={styles.description}>
          Сервер временно недоступен. Сессия не завершена — попробуйте восстановить её ещё раз.
        </p>
        <Button onClick={() => void retry()}>Повторить</Button>
      </div>
    </section>
  );
};
