import { lazy, Suspense, useEffect, useState } from 'react'
import {
  CircleHelp,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Sparkle,
  X,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/Spinner'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { useAiChatStore } from '@/features/ai/ai-chat-store'
import { useAiStatus } from '@/features/ai/hooks/useAi'
import { useAuthStore } from '@/features/auth/auth-store'
import { useProject, useProjects } from '@/features/projects/hooks/useProjects'
import { ThemeToggle } from '@/features/theme/ThemeToggle'
import { KeyboardShortcutsDialog } from '@/components/KeyboardShortcutsDialog'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { KanbotLogo } from '@/components/KanbotLogo'

type AiAssistantDrawerModule = typeof import('@/features/ai/components/AiAssistantDrawer')

let aiAssistantDrawerPromise: Promise<AiAssistantDrawerModule> | undefined

function loadAiAssistantDrawer() {
  if (!aiAssistantDrawerPromise) {
    aiAssistantDrawerPromise = import('@/features/ai/components/AiAssistantDrawer').catch(
      (error: unknown) => {
        aiAssistantDrawerPromise = undefined
        throw error
      },
    )
  }
  return aiAssistantDrawerPromise
}

const LazyAiAssistantDrawer = lazy(() =>
  loadAiAssistantDrawer().then((module) => ({ default: module.AiAssistantDrawer })),
)

const navigationItems = [
  { label: 'Backlog', path: 'backlog', icon: ListTodo },
  { label: 'Board', path: 'board', icon: LayoutDashboard },
  { label: 'Sprints', path: 'sprints', icon: FolderKanban },
]

const projectAvatarColors = [
  'bg-avatar-teal',
  'bg-avatar-orange',
  'bg-avatar-rose',
  'bg-avatar-violet',
  'bg-avatar-green',
]

function getProjectAvatarColor(projectKey: string) {
  const hash = [...projectKey].reduce((value, character) => value + character.charCodeAt(0), 0)
  return projectAvatarColors[hash % projectAvatarColors.length]
}

function preloadAiAssistantDrawer() {
  void loadAiAssistantDrawer().catch((error: unknown) => {
    console.error('Unable to preload the AI assistant drawer.', error)
  })
}

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const assistantOpen = useAiChatStore((state) => state.assistantOpen)
  const setAssistantOpen = useAiChatStore((state) => state.setAssistantOpen)
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const keyboardShortcuts = useKeyboardShortcuts()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const setChatProjectId = useAiChatStore((state) => state.setProjectId)
  const aiStatusQuery = useAiStatus()
  const projectsQuery = useProjects()
  const projectQuery = useProject(projectId)
  const selectedProject =
    projectQuery.data ?? projectsQuery.data?.find((project) => project.id === projectId)

  useEffect(() => {
    setChatProjectId(projectId ?? null)
  }, [projectId, setChatProjectId])

  const pageTitle =
    location.pathname === '/projects'
      ? 'Projects'
      : (navigationItems.find((item) => location.pathname.endsWith(`/${item.path}`))
          ?.label ?? 'Project')

  const handleProjectChange = (nextProjectId: string) => {
    setSidebarOpen(false)
    navigate(nextProjectId ? `/projects/${nextProjectId}/backlog` : '/projects')
  }

  const handleLogout = () => {
    logout()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <aside id="app-sidebar" className={`fixed inset-y-0 left-0 z-40 flex h-svh w-64 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar px-4 py-6 text-sidebar-foreground transition-transform duration-200 motion-reduce:transition-none lg:translate-x-0 lg:z-30 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <NavLink to="/projects" aria-label="Kanbot home" className="mb-8 inline-flex" onClick={() => setSidebarOpen(false)}>
          <KanbotLogo className="h-auto w-36 text-sidebar-foreground" aria-hidden={true} />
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
              {selectedProject ? (
                <span
                  aria-hidden="true"
                  className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${getProjectAvatarColor(selectedProject.key)}`}
                >
                  {selectedProject.key.charAt(0).toUpperCase()}
                </span>
              ) : (
                <FolderKanban aria-hidden="true" className="size-4 shrink-0 text-primary" />
              )}
              <span className="truncate">{selectedProject?.name ?? 'All projects'}</span>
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
                  <span
                    aria-hidden="true"
                    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${getProjectAvatarColor(project.key)}`}
                  >
                    {project.key.charAt(0).toUpperCase()}
                  </span>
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
                else setSidebarOpen(false)
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive && projectId
                    ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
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
          <div className="mt-3 flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="ghost"
              className="flex-1 justify-start gap-3 text-muted-foreground"
              onClick={handleLogout}
            >
              <LogOut aria-hidden="true" className="size-4" />
              Log out
            </Button>
          </div>
        </div>
      </aside>

      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-foreground/30 lg:hidden"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card px-4 shadow-sm lg:px-9">
          <button
            type="button"
            aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={sidebarOpen}
            aria-controls="app-sidebar"
            onClick={() => setSidebarOpen((open) => !open)}
            className="mr-1 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
          >
            {sidebarOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold text-foreground">{pageTitle}</h1>
            {selectedProject ? (
              <p className="truncate text-xs text-muted-foreground">
                {selectedProject.key} · {selectedProject.name}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Press question mark to view keyboard shortcuts"
              title="Press ? to view keyboard shortcuts"
              onClick={() => keyboardShortcuts.setHelpOpen(true)}
              className="gap-2 text-muted-foreground"
            >
              <CircleHelp aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Press</span>
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                ?
              </kbd>
              <span className="hidden sm:inline">for shortcuts</span>
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={() => setAssistantOpen(true)}
              onMouseEnter={preloadAiAssistantDrawer}
              onFocus={preloadAiAssistantDrawer}
              disabled={!projectId}
              className="gap-2 shadow-sm"
            >
              <Sparkle aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Ask AI</span>
            </Button>
          </div>
        </header>
        <main className="flex-1 px-6 lg:px-9 py-8">
          <Outlet />
        </main>
      </div>

      <KeyboardShortcutsDialog
        open={keyboardShortcuts.helpOpen}
        onOpenChange={keyboardShortcuts.setHelpOpen}
        enabled={keyboardShortcuts.shortcutsEnabled}
        onEnabledChange={keyboardShortcuts.setShortcutsEnabled}
      />

      {projectId ? (
        <Suspense fallback={<Spinner label="Loading AI assistant" />}>
          <LazyAiAssistantDrawer
            key={projectId}
            open={assistantOpen}
            onOpenChange={setAssistantOpen}
            projectId={projectId}
            isMock={aiStatusQuery.data?.mode === 'mock'}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
