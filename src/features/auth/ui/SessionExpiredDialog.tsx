import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/components/Button/Button';
import { Dialog } from '@/shared/components/Dialog/Dialog';
import { sessionStore } from '../model/sessionStore';
import { useSession } from '../model/useSession';
export const SessionExpiredDialog = () => {
  const session = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const handleLogin = () => {
    sessionStore.clearExpired();
    queryClient.clear();
    void navigate('/login', { replace: true });
  };
  return (
    <Dialog
      open={session.sessionExpired}
      title="Сеанс завершён"
      actions={<Button onClick={handleLogin}>Войти снова</Button>}
    >
      <p>Время сеанса истекло. Войдите снова, чтобы продолжить.</p>
    </Dialog>
  );
};
