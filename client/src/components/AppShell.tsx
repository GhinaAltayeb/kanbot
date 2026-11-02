import { useState } from 'react'
import {
  Sparkles,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { useAuthStore } from '@/features/auth/auth-store'
import { useProject, useProjects } from '@/features/projects/hooks/useProjects'
import kanbotLogo from '@/assets/kanbot-logo.svg'

const navigationItems = [
  { label: 'Backlog', path: 'backlog', icon: ListTodo },
  { label: 'Board', path: 'board', icon: LayoutDashboard },
  { label: 'Sprints', path: 'sprints', icon: FolderKanban },
]

export function AppShell() {
  const [assistantOpen, setAssistantOpen] = useState(false)
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const projectsQuery = useProjects()
  const projectQuery = useProject(projectId)
  const selectedProject =
    projectQuery.data ?? projectsQuery.data?.find((project) => project.id === projectId)

  const pageTitle =
    location.pathname === '/projects'
      ? 'Projects'
      : (navigationItems.find((item) => location.pathname.endsWith(`/${item.path}`))
          ?.label ?? 'Project')

  const handleProjectChange = (nextProjectId: string) => {
    navigate(nextProjectId ? `/projects/${nextProjectId}/backlog` : '/projects')
  }

  const handleLogout = () => {
    logout()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <aside className="flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 text-sidebar-foreground">
        <NavLink to="/projects" aria-label="Kanbot home" className="mb-8 inline-flex">
          <img src={kanbotLogo} alt="Kanbot" className="h-auto w-36" />
        </NavLink>

        <label
          htmlFor="project-switcher"
          className="mb-2 text-xs font-medium text-muted-foreground"
        >
          PROJECT
        </label>
        <Select
          value={projectId ?? 'all'}
          onValueChange={(value) => handleProjectChange(value === 'all' ? '' : value)}
          disabled={projectsQuery.isPending || projectsQuery.isError}
        >
          <SelectTrigger id="project-switcher" aria-label="Select project">
            <span className="flex min-w-0 items-center gap-2">
              <FolderKanban aria-hidden="true" className="size-4 shrink-0 text-primary" />
              <span className="truncate">
                {selectedProject?.name ?? 'All projects'}
              </span>
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              <span className="flex min-w-0 items-center gap-2">
                <FolderKanban
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span>All projects</span>
              </span>
            </SelectItem>
            {projectsQuery.data?.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <FolderKanban
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                  <span className="shrink-0 rounded-md bg-background-subtle px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {project.key}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedProject ? (
          <p className="mt-2 truncate px-1 text-xs text-muted-foreground">
            {selectedProject.key} · {selectedProject.name}
          </p>
        ) : null}
        {projectId && projectQuery.isError ? (
          <p role="alert" className="mt-2 px-1 text-xs text-destructive">
            {projectQuery.error instanceof Error
              ? projectQuery.error.message
              : 'Unable to load the current project.'}
          </p>
        ) : null}

        <nav aria-label="Project navigation" className="mt-8 space-y-1">
          {navigationItems.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={projectId ? `/projects/${projectId}/${path}` : '/projects'}
              aria-disabled={!projectId}
              onClick={(event) => {
                if (!projectId) event.preventDefault()
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive && projectId
                    ? 'bg-primary-soft text-primary'
                    : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                } ${!projectId ? 'cursor-not-allowed opacity-50' : ''}`
              }
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto border-t border-sidebar-border pt-4">
          <p className="truncate px-3 text-sm font-medium">{user?.name}</p>
          <p className="truncate px-3 pt-1 text-xs text-muted-foreground">
            {user?.email}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="mt-3 w-full justify-start gap-3 text-muted-foreground"
            onClick={handleLogout}
          >
            <LogOut aria-hidden="true" className="size-4" />
            Log out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-6">
          <h1 className="text-lg font-semibold">{pageTitle}</h1>
          <Button type="button" variant="outline" onClick={() => setAssistantOpen(true)}>
            <Sparkles aria-hidden="true" className="size-4" />
            Ask AI
          </Button>
        </header>
        <main className="flex-1 px-6 py-8">
          <Outlet />
        </main>
      </div>

      <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}>
        <DialogContent className="inset-y-0 right-0 left-auto h-dvh w-[min(100vw,28rem)] max-w-none translate-x-0 translate-y-0 rounded-none border-y-0 border-r-0">
          <DialogHeader>
            <DialogTitle>AI assistant</DialogTitle>
            <DialogDescription>
              Ask questions about your project and backlog.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-64 flex-1" />
        </DialogContent>
      </Dialog>
    </div>
  )
}
