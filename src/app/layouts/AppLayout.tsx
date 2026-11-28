import { Newspaper, Target, User } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/model/useAuth';
import { IS_MOCK_ENABLED } from '@/shared/config/env';
import { classNames } from '@/shared/lib/classNames';
import { MockControls } from '@/shared/mocks/MockControls';
import styles from './AppLayout.module.css';

const tabs = [
  { to: '/goals', label: 'Мои цели', icon: Target },
  { to: '/feed', label: 'Лента', icon: Newspaper },
  { to: '/profile', label: 'Профиль', icon: User },
];

export const AppLayout = () => {
  const { user } = useAuth();

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link className={styles.logo} to="/goals">
            Цели<span>.</span>
          </Link>
          <nav className={styles.nav} aria-label="Основная навигация">
            {tabs.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                className={({ isActive }) => classNames(styles.navLink, isActive && styles.active)}
                to={to}
              >
                <Icon size={15} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className={styles.actions}>
            {user ? (
              <span className={styles.email}>{user.email}</span>
            ) : (
              <Link className={styles.login} to="/login">
                Войти
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>
      {IS_MOCK_ENABLED ? <MockControls /> : null}
    </div>
  );
};
