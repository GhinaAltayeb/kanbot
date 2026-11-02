import { useState } from 'react'
import { FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/components/toast-context'
import { ProjectFormDialog } from '@/features/projects/components/ProjectFormDialog'
import { useDeleteProject, useProjects } from '@/features/projects/hooks/useProjects'
import type { ProjectWithStats } from '@/types/api'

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
    <section className="mx-auto max-w-5xl space-y-6">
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
        <div className="space-y-3">
          {projectsQuery.data.map((project) => (
            <article
              key={project.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-sm"
            >
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => navigate(`/projects/${project.id}/backlog`)}
              >
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="truncate text-base font-semibold text-foreground">
                    {project.name}
                  </span>
                  <span className="rounded-full border border-border bg-background-subtle px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {project.key}
                  </span>
                </span>
                <span className="mt-2 block truncate text-sm text-muted-foreground">
                  {project.description || 'No description'}
                </span>
                <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  <span>{project.stats.backlogCount} backlog todos</span>
                  <span>Active sprint: {project.stats.activeSprint?.name ?? 'None'}</span>
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Edit ${project.name}`}
                  onClick={() => openEditDialog(project)}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  <span className="sr-only">Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  aria-label={`Delete ${project.name}`}
                  onClick={() => setProjectToDelete(project)}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  <span className="sr-only">Delete</span>
                </Button>
              </div>
            </article>
          ))}
        </div>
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

      <Dialog
        open={projectToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteProject.isPending) setProjectToDelete(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {projectToDelete?.name}?</DialogTitle>
            <DialogDescription>
              This will permanently delete {projectToDelete?.name}, including all its
              todos and sprints. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={deleteProject.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteProject.isPending}
              onClick={() => void handleDelete()}
            >
              {deleteProject.isPending ? 'Deleting…' : 'Delete project'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
