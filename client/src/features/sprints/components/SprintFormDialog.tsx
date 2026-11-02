import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ApiError, fieldErrors } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useCreateSprint, useUpdateSprint } from '@/features/sprints/hooks/useSprints'
import { sprintFormSchema, type SprintFormValues } from '@/schemas/sprint'
import type { Sprint } from '@/types/api'

interface SprintFormDialogProps {
  projectId: string
  open: boolean
  sprint: Sprint | null
  defaultName: string
  onOpenChange: (open: boolean) => void
}

export function SprintFormDialog({
  projectId,
  open,
  sprint,
  defaultName,
  onOpenChange,
}: SprintFormDialogProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const createSprint = useCreateSprint(projectId)
  const updateSprint = useUpdateSprint(projectId)
  const isPending = createSprint.isPending || updateSprint.isPending
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<SprintFormValues>({
    resolver: zodResolver(sprintFormSchema),
    defaultValues: {
      name: defaultName,
      goal: '',
      startDate: '',
      endDate: '',
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        name: sprint?.name ?? defaultName,
        goal: sprint?.goal ?? '',
        startDate: sprint?.startDate ?? '',
        endDate: sprint?.endDate ?? '',
      })
    }
  }, [defaultName, open, reset, sprint])

  const submit = async (values: SprintFormValues) => {
    setFormError(null)
    const data = {
      name: values.name,
      goal: values.goal,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
    }

    try {
      if (sprint) {
        await updateSprint.mutateAsync({ sprintId: sprint.id, data })
      } else {
        await createSprint.mutateAsync(data)
      }
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError) {
        const messages = fieldErrors(error)
        let hasFieldErrors = false
        for (const field of ['name', 'goal', 'startDate', 'endDate'] as const) {
          if (messages[field]) {
            setError(field, { type: 'server', message: messages[field] })
            hasFieldErrors = true
          }
        }
        if (!hasFieldErrors) setFormError(error.message)
      } else {
        setFormError(
          error instanceof Error ? error.message : 'Unable to save the sprint.',
        )
      }
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isPending) return
    setFormError(null)
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{sprint ? 'Edit sprint' : 'Create a sprint'}</DialogTitle>
          <DialogDescription>
            {sprint
              ? 'Update the sprint name, goal, and dates.'
              : 'Create a planned sprint for your project.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">
            Sprint name
            <Input
              autoFocus
              maxLength={80}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name ? (
              <span role="alert" className="block text-xs text-destructive">
                {errors.name.message}
              </span>
            ) : null}
          </label>

          <label className="block space-y-1.5 text-sm font-medium">
            Goal <span className="font-normal text-muted-foreground">(optional)</span>
            <textarea
              rows={3}
              maxLength={300}
              className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive"
              aria-invalid={Boolean(errors.goal)}
              {...register('goal')}
            />
            {errors.goal ? (
              <span role="alert" className="block text-xs text-destructive">
                {errors.goal.message}
              </span>
            ) : null}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm font-medium">
              Start date{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
              <Input
                type="date"
                aria-invalid={Boolean(errors.startDate)}
                {...register('startDate')}
              />
              {errors.startDate ? (
                <span role="alert" className="block text-xs text-destructive">
                  {errors.startDate.message}
                </span>
              ) : null}
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              End date{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
              <Input
                type="date"
                aria-invalid={Boolean(errors.endDate)}
                {...register('endDate')}
              />
              {errors.endDate ? (
                <span role="alert" className="block text-xs text-destructive">
                  {errors.endDate.message}
                </span>
              ) : null}
            </label>
          </div>

          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving…' : sprint ? 'Save changes' : 'Create sprint'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
