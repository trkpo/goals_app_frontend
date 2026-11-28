import type { ReactNode } from 'react';
import styles from './PlaceholderPage.module.css';

interface PlaceholderPageProps {
  title: string;
  description: string;
  children?: ReactNode;
}

export const PlaceholderPage = ({ title, description, children }: PlaceholderPageProps) => (
  <section className={styles.page}>
    <h1>{title}</h1>
    <p className={styles.description}>{description}</p>
    {children}
  </section>
);
