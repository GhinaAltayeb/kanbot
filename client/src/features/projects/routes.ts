import { createElement } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { lazyPage } from '@/lib/lazyPage'

const ProjectsPage = lazyPage(
  () => import('./pages/ProjectsPage'),
  (module) => module.ProjectsPage,
)
const BacklogPage = lazyPage(
  () => import('@/features/backlog/pages/BacklogPage'),
  (module) => module.BacklogPage,
)
const BoardPage = lazyPage(
  () => import('@/features/board/pages/BoardPage'),
  (module) => module.BoardPage,
)
const SprintsPage = lazyPage(
  () => import('@/features/sprints/pages/SprintsPage'),
  (module) => module.SprintsPage,
)
const SprintDetailsPage = lazyPage(
  () => import('@/features/sprints/pages/SprintDetailsPage'),
  (module) => module.SprintDetailsPage,
)
const ProjectSectionPlaceholder = lazyPage(
  () => import('./pages/ProjectSectionPlaceholder'),
  (module) => module.ProjectSectionPlaceholder,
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
      {
        Component: AppShell,
        children: [
          { path: 'projects', Component: ProjectsPage },
          {
            path: 'projects/:projectId',
            element: createElement(Navigate, { to: 'backlog', replace: true }),
          },
          {
            path: 'projects/:projectId/backlog',
            Component: BacklogPage,
          },
          {
            path: 'projects/:projectId/board',
            Component: BoardPage,
          },
          {
            path: 'projects/:projectId/sprints',
            Component: SprintsPage,
          },
          {
            path: 'projects/:projectId/sprints/:sprintId',
            Component: SprintDetailsPage,
          },
          { path: 'projects/:projectId/*', Component: ProjectSectionPlaceholder },
        ],
      },
    ],
  },
]
