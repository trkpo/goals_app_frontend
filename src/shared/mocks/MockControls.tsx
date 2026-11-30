import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/shared/components/Button/Button';
import { expireMockAccessToken, expireMockRefreshToken, resetMockDb } from './db';
import styles from './MockControls.module.css';
export const MockControls = () => {
  const queryClient = useQueryClient();
  const expireAccess = () => {
    expireMockAccessToken();
    void queryClient.invalidateQueries();
  };
  const expireSession = () => {
    expireMockRefreshToken();
    expireMockAccessToken();
    void queryClient.invalidateQueries();
  };
  const reset = () => {
    resetMockDb();
    window.location.reload();
  };
  return (
    <aside className={styles.panel} aria-label="Управление моками">
      <span className={styles.label}>Mock API</span>
      <Button size="sm" variant="secondary" onClick={expireAccess}>
        Истёк access
      </Button>
      <Button size="sm" variant="secondary" onClick={expireSession}>
        Истёк сеанс
      </Button>
      <Button size="sm" variant="ghost" onClick={reset}>
        Сбросить
      </Button>
    </aside>
  );
};
