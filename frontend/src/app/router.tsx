import { createBrowserRouter } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { NotFoundPage } from '@/components/layout/NotFoundPage'
import { HomePage } from '@/features/movies/pages/HomePage'
import { MoviesPage } from '@/features/movies/pages/MoviesPage'
import { PeoplePage } from '@/features/people/pages/PeoplePage'
import { CollectionsPage } from '@/features/collections/pages/CollectionsPage'
import { CompanionPage } from '@/features/companion/pages/CompanionPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'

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
        path: 'people',
        element: <PeoplePage />,
      },
      {
        path: 'collections',
        element: <CollectionsPage />,
      },
      {
        path: 'companion',
        element: <CompanionPage />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])
