import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { GoalsPage } from '@/pages/goals/GoalsPage';
import { GoalDetailPage } from '@/pages/goals/GoalDetailPage';
import { GoalEditorPage } from '@/pages/goals/GoalEditorPage';
import { LoginPage } from '@/pages/login/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { PublicProfilePage } from '@/pages/profile/PublicProfilePage';
import { RecoveryPage } from '@/pages/recovery/RecoveryPage';
import { RegisterPage } from '@/pages/register/RegisterPage';
import { VerifyEmailPage } from '@/pages/verify-email/VerifyEmailPage';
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
                element: <LoginPage />,
              },
              {
                path: 'register',
                element: <RegisterPage />,
              },
              {
                path: 'verify-email',
                element: <VerifyEmailPage />,
              },
              {
                path: 'recovery',
                element: <RecoveryPage />,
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
                element: <GoalsPage />,
              },
              {
                path: 'goals/new',
                element: <GoalEditorPage />,
              },
              {
                path: 'goals/:goalId/edit',
                element: <GoalEditorPage />,
              },
              {
                path: 'goals/:goalId',
                element: <GoalDetailPage />,
              },
              {
                path: 'profile',
                element: <ProfilePage />,
              },
              {
                path: 'users/:userId',
                element: <PublicProfilePage />,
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
