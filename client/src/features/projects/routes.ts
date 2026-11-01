import { createElement } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { lazyPage } from '@/lib/lazyPage'

const ProjectsPage = lazyPage(
  () => import('./pages/ProjectsPage'),
  (module) => module.ProjectsPage,
)

export const projectRoutes: RouteObject[] = [
  {
    path: '/',
    Component: ProtectedRoute,
    children: [
      {
        index: true,
        element: createElement(Navigate, { to: '/projects', replace: true }),
      },
      { path: 'projects', Component: ProjectsPage },
      { path: 'projects/:projectId/*', Component: ProjectsPage },
    ],
  },
]
