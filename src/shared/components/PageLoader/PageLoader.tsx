import { Spinner } from '../Spinner/Spinner';
import styles from './PageLoader.module.css';

export const PageLoader = () => (
  <div className={styles.loader}>
    <Spinner />
    <span>Загрузка…</span>
  </div>
);
