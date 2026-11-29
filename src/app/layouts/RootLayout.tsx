import { Outlet } from 'react-router-dom';
import { SessionExpiredDialog } from '@/features/auth/ui/SessionExpiredDialog';
import styles from './RootLayout.module.css';

export const RootLayout = () => (
  <div className={styles.root}>
    <Outlet />
    <SessionExpiredDialog />
  </div>
);
