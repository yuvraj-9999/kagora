import { createBrowserRouter } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { NotFoundPage } from '@/components/layout/NotFoundPage'
import { HomePage } from '@/features/movies/pages/HomePage'
import { MoviesPage } from '@/features/movies/pages/MoviesPage'
import { MovieDetailsPage } from '@/features/movies/pages/MovieDetailsPage'
import { PeoplePage } from '@/features/people/pages/PeoplePage'
import { PersonDetailsPage } from '@/features/people/pages/PersonDetailsPage'
import { CollectionsPage } from '@/features/collections/pages/CollectionsPage'
import { CollectionDetailPage } from '@/features/collections/pages/CollectionDetailPage'
import { CompanionPage } from '@/features/companion/pages/CompanionPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { VerifyEmailPage } from '@/features/auth/pages/VerifyEmailPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { GuestOnlyRoute } from '@/features/auth/components/GuestOnlyRoute'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'movies',
        element: <MoviesPage />,
      },
      {
        path: 'movies/:id',
        element: <MovieDetailsPage />,
      },
      {
        path: 'people',
        element: <PeoplePage />,
      },
      {
        path: 'people/:id',
        element: <PersonDetailsPage />,
      },
      {
        path: 'verify-email/:token',
        element: <VerifyEmailPage />,
      },
      {
        path: 'reset-password/:token',
        element: <ResetPasswordPage />,
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: 'collections',
            element: <CollectionsPage />,
          },
          {
            path: 'collections/favorites',
            element: <CollectionDetailPage collection="favorites" />,
          },
          {
            path: 'collections/watchlist',
            element: <CollectionDetailPage collection="watchlist" />,
          },
          {
            path: 'companion',
            element: <CompanionPage />,
          },
        ],
      },
      {
        element: <GuestOnlyRoute />,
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
            path: 'forgot-password',
            element: <ForgotPasswordPage />,
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])
