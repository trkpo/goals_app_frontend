import { Link } from 'react-router-dom';
import { PlaceholderPage } from './PlaceholderPage';

export const NotFoundPage = () => (
  <PlaceholderPage
    title="Страница не найдена"
    description="Проверьте адрес или вернитесь на вкладку «Мои цели»."
  >
    <Link to="/goals">Перейти к целям</Link>
  </PlaceholderPage>
);
