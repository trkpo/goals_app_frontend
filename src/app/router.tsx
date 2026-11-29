import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { RootLayout } from './layouts/RootLayout';
import { GuestOnly } from './routes/GuestOnly';
import { RequireAuth } from './routes/RequireAuth';

export const appRoutes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/goals" replace />,
      },
      {
        element: <AuthLayout />,
        children: [
          {
            element: <GuestOnly />,
            children: [
              {
                path: 'login',
                element: (
                  <PlaceholderPage
                    title="Вход"
                    description="Экран входа будет реализован в задаче #3."
                  />
                ),
              },
              {
                path: 'register',
                element: (
                  <PlaceholderPage
                    title="Регистрация"
                    description="Экран регистрации будет реализован в задаче #3."
                  />
                ),
              },
              {
                path: 'verify-email',
                element: (
                  <PlaceholderPage
                    title="Подтверждение e-mail"
                    description="Экран подтверждения e-mail будет реализован в задаче #4."
                  />
                ),
              },
              {
                path: 'recovery',
                element: (
                  <PlaceholderPage
                    title="Восстановление пароля"
                    description="Экран восстановления пароля будет реализован в задаче #5."
                  />
                ),
              },
            ],
          },
        ],
      },
      {
        element: <AppLayout />,
        children: [
          {
            path: 'feed',
            element: (
              <PlaceholderPage
                title="Лента"
                description="Лента публикаций будет реализована в отдельной задаче."
              />
            ),
          },
          {
            element: <RequireAuth />,
            children: [
              {
                path: 'goals',
                element: (
                  <PlaceholderPage
                    title="Мои цели"
                    description="Список целей будет реализован в отдельной задаче."
                  />
                ),
              },
              {
                path: 'goals/new',
                element: (
                  <PlaceholderPage
                    title="Новая цель"
                    description="Редактор цели будет реализован в отдельной задаче."
                  />
                ),
              },
              {
                path: 'goals/:goalId',
                element: (
                  <PlaceholderPage
                    title="Цель"
                    description="Карточка цели будет реализована в отдельной задаче."
                  />
                ),
              },
              {
                path: 'profile',
                element: (
                  <PlaceholderPage
                    title="Профиль"
                    description="Экран профиля будет реализован в задаче #6."
                  />
                ),
              },
              {
                path: 'reminders',
                element: (
                  <PlaceholderPage
                    title="Напоминания"
                    description="Экран напоминаний будет реализован в отдельной задаче."
                  />
                ),
              },
            ],
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
];

export const appRouter = createBrowserRouter(appRoutes);
