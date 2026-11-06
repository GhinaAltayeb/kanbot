import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ApiError, fieldErrors } from '@/api/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/toast-context'
import { useCreateProject, useUpdateProject } from '@/features/projects/hooks/useProjects'
import { projectFormSchema, type ProjectFormValues } from '@/schemas/project'
import type { Project } from '@/types/api'

interface ProjectFormDialogProps {
  open: boolean
  project: Project | null
  onOpenChange: (open: boolean) => void
  onCreated: (projectId: string) => void
}

export function ProjectFormDialog({
  open,
  project,
  onOpenChange,
  onCreated,
}: ProjectFormDialogProps) {
  const showToast = useToast()
  const createProject = useCreateProject()
  const updateProject = useUpdateProject()
  const isPending = createProject.isPending || updateProject.isPending
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: { name: '', key: '', description: '' },
  })

  useEffect(() => {
    if (open) {
      reset({
        name: project?.name ?? '',
        key: project?.key ?? '',
        description: project?.description ?? '',
      })
    }
  }, [open, project, reset])

  const onSubmit = async (values: ProjectFormValues) => {
    const data = {
      name: values.name,
      ...(values.key ? { key: values.key } : {}),
      ...(values.description ? { description: values.description } : {}),
    }

    try {
      if (project) {
        await updateProject.mutateAsync({ projectId: project.id, data })
        showToast({ message: 'Project updated.', tone: 'success' })
        onOpenChange(false)
        return
      }

      const createdProject = await createProject.mutateAsync(data)
      showToast({ message: 'Project created.', tone: 'success' })
      onOpenChange(false)
      onCreated(createdProject.id)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          setError('key', { type: 'server', message: 'This key is already used' })
          return
        }

        const errorsByField = fieldErrors(error)
        for (const [field, message] of Object.entries(errorsByField)) {
          if (field === 'name' || field === 'key' || field === 'description') {
            setError(field, { type: 'server', message })
          }
        }
      }

      showToast({
        message: error instanceof Error ? error.message : 'Unable to save the project.',
        tone: 'error',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{project ? 'Edit project' : 'Create a project'}</DialogTitle>
          <DialogDescription>
            {project
              ? 'Update your project details.'
              : 'Set up a project to organize your backlog and sprints.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="project-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="project-name"
              autoFocus
              maxLength={80}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'project-name-error' : undefined}
              {...register('name')}
            />
            {errors.name ? (
              <p
                id="project-name-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="project-key" className="text-sm font-medium">
              Key <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="project-key"
              maxLength={6}
              autoCapitalize="characters"
              aria-invalid={Boolean(errors.key)}
              aria-describedby={
                errors.key
                  ? 'project-key-error'
                  : project
                    ? 'project-key-hint'
                    : undefined
              }
              {...register('key', {
                onChange: (event) => {
                  const key = event.target.value.toUpperCase()
                  event.target.value = key
                  setValue('key', key, { shouldDirty: true, shouldValidate: true })
                },
              })}
            />
            {errors.key ? (
              <p id="project-key-error" role="alert" className="text-sm text-destructive">
                {errors.key.message}
              </p>
            ) : project ? (
              <p id="project-key-hint" className="text-sm text-muted-foreground">
                Changing the key won&apos;t change existing todo keys.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Use 2 to 6 letters. Leave blank to generate one automatically.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="project-description" className="text-sm font-medium">
              Description{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="project-description"
              maxLength={500}
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 motion-reduce:transition-none"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? 'project-description-error' : undefined
              }
              {...register('description')}
            />
            {errors.description ? (
              <p
                id="project-description-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving…' : project ? 'Save changes' : 'Create project'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
