import { Link, Outlet } from 'react-router-dom';
import styles from './AuthLayout.module.css';

export const AuthLayout = () => (
  <main className={styles.main}>
    <div className={styles.card}>
      <Link className={styles.logo} to="/feed">
        Цели<span>.</span>
      </Link>
      <Outlet />
    </div>
  </main>
);
