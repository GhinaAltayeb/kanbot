import { useState } from 'react'
import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useToast } from '@/components/toast-context'
import { ProjectFormDialog } from '@/features/projects/components/ProjectFormDialog'
import { useDeleteProject, useProjects } from '@/features/projects/hooks/useProjects'
import type { ProjectWithStats } from '@/types/api'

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

export function ProjectsPage() {
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [projectToEdit, setProjectToEdit] = useState<ProjectWithStats | null>(null)
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithStats | null>(null)
  const projectsQuery = useProjects()
  const deleteProject = useDeleteProject()
  const showToast = useToast()
  const navigate = useNavigate()

  const openCreateDialog = () => {
    setProjectToEdit(null)
    setProjectDialogOpen(true)
  }

  const openEditDialog = (project: ProjectWithStats) => {
    setProjectToEdit(project)
    setProjectDialogOpen(true)
  }

  const handleCreated = (projectId: string) => {
    navigate(`/projects/${projectId}/backlog`)
  }

  const handleDelete = async () => {
    if (!projectToDelete) return

    try {
      await deleteProject.mutateAsync(projectToDelete.id)
      showToast({ message: 'Project deleted.', tone: 'success' })
      setProjectToDelete(null)
      navigate('/projects', { replace: true })
    } catch (error) {
      showToast({
        message:
          error instanceof ApiError
            ? error.message
            : error instanceof Error
              ? error.message
              : 'Unable to delete the project.',
        tone: 'error',
      })
    }
  }

  return (
    <section className="mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium text-primary">Your workspace</p>
          <h2 className="text-2xl font-semibold tracking-tight">Projects</h2>
          <p className="text-sm text-muted-foreground">
            Plan work and track progress across your projects.
          </p>
        </div>
        <Button type="button" onClick={openCreateDialog}>
          <Plus aria-hidden="true" className="size-4" />
          New project
        </Button>
      </div>

      {projectsQuery.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner label="Loading projects" />
        </div>
      ) : projectsQuery.isError ? (
        <section
          role="alert"
          className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card px-6 py-10 text-center"
        >
          <p className="text-sm text-destructive">
            {projectsQuery.error instanceof Error
              ? projectsQuery.error.message
              : 'Unable to load projects.'}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void projectsQuery.refetch()}
          >
            Try again
          </Button>
        </section>
      ) : projectsQuery.data.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-8" />}
          title="No projects yet"
          description="Create a project to start organizing your backlog and sprints."
          action={
            <Button type="button" onClick={openCreateDialog}>
              <Plus aria-hidden="true" className="size-4" />
              Create your first project
            </Button>
          }
        />
      ) : (
        <ul
          aria-label="All projects"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {projectsQuery.data.map((project) => (
            <li key={project.id}>
              <article className="group flex h-full flex-col rounded-xl border border-border bg-card shadow-sm transition-[background-color,border-color,box-shadow] duration-150 hover:border-primary/40 hover:shadow-md motion-reduce:transition-none">
                <button
                  type="button"
                  className="min-w-0 flex-1 rounded-t-xl p-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => navigate(`/projects/${project.id}/backlog`)}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${getProjectAvatarColor(project.key)}`}
                    >
                      {project.key.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate text-base font-semibold text-foreground">
                          {project.name}
                        </span>
                        <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {project.key}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {project.description || 'No description'}
                      </span>
                    </span>
                  </span>
                  <span className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{project.stats.backlogCount} backlog todos</span>
                    <span>
                      Sprint:{' '}
                      <span className="font-medium text-foreground">
                        {project.stats.activeSprint?.name ?? 'None'}
                      </span>
                    </span>
                  </span>
                </button>
                <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Edit ${project.name}`}
                    onClick={() => openEditDialog(project)}
                  >
                    <Pencil aria-hidden="true" className="size-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    aria-label={`Delete ${project.name}`}
                    onClick={() => setProjectToDelete(project)}
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Delete
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {projectDialogOpen ? (
        <ProjectFormDialog
          open={projectDialogOpen}
          project={projectToEdit}
          onOpenChange={(open) => {
            setProjectDialogOpen(open)
            if (!open) setProjectToEdit(null)
          }}
          onCreated={handleCreated}
        />
      ) : null}

      <ConfirmDialog
        open={projectToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteProject.isPending) setProjectToDelete(null)
        }}
        title={`Delete ${projectToDelete?.name ?? ''}?`}
        description={`This will permanently delete ${projectToDelete?.name ?? ''}, including all its todos and sprints. This action cannot be undone.`}
        confirmLabel="Delete project"
        pendingLabel="Deleting…"
        isPending={deleteProject.isPending}
        onConfirm={() => void handleDelete()}
      />
    </section>
  )
}
