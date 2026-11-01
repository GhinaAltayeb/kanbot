import type { RouteObject } from 'react-router'
import { NotFoundPage } from '@/components/NotFoundPage'
import { authRoutes } from '@/features/auth/routes'
import { projectRoutes } from '@/features/projects/routes'

export const routes: RouteObject[] = [
  ...authRoutes,
  ...projectRoutes,
  { path: '*', Component: NotFoundPage },
]
