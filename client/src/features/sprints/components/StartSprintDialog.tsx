import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useStartSprint } from '@/features/sprints/hooks/useSprints'
import { startSprintSchema, type StartSprintFormValues } from '@/schemas/sprint'
import type { Sprint } from '@/types/api'

function formatDateInput(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDefaultDates(): StartSprintFormValues {
  const start = new Date()
  const end = new Date(start)
  end.setDate(end.getDate() + 14)
  return {
    startDate: formatDateInput(start),
    endDate: formatDateInput(end),
  }
}

interface StartSprintDialogProps {
  projectId: string
  sprint: Sprint
  open: boolean
  onOpenChange: (open: boolean) => void
  onStarted: () => void
}

export function StartSprintDialog({
  projectId,
  sprint,
  open,
  onOpenChange,
  onStarted,
}: StartSprintDialogProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const startSprint = useStartSprint(projectId)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<StartSprintFormValues>({
    resolver: zodResolver(startSprintSchema),
    defaultValues: getDefaultDates(),
  })

  useEffect(() => {
    if (open) {
      reset(getDefaultDates())
    }
  }, [open, reset])

  const handleStart = async (values: StartSprintFormValues) => {
    setFormError(null)
    try {
      await startSprint.mutateAsync({
        sprintId: sprint.id,
        data: values,
      })
      onOpenChange(false)
      onStarted()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError(
          'Another sprint is already active. Complete it before starting this sprint.',
        )
        return
      }

      if (error instanceof ApiError) {
        for (const detail of error.details) {
          if (detail.path === 'startDate' || detail.path === 'endDate') {
            setError(detail.path, { type: 'server', message: detail.message })
          } else {
            setFormError(error.message)
          }
        }
        if (error.details.length === 0) setFormError(error.message)
        return
      }

      setFormError(error instanceof Error ? error.message : 'Unable to start the sprint.')
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (startSprint.isPending && !nextOpen) return
        if (nextOpen) setFormError(null)
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start {sprint.name}?</DialogTitle>
          <DialogDescription>
            Choose the dates for this sprint. Starting it will open the board.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleStart)} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">
            Start date
            <Input
              type="date"
              aria-invalid={Boolean(errors.startDate)}
              {...register('startDate')}
            />
            {errors.startDate?.message ? (
              <span role="alert" className="block text-xs text-destructive">
                {errors.startDate.message}
              </span>
            ) : null}
          </label>

          <label className="block space-y-1.5 text-sm font-medium">
            End date
            <Input
              type="date"
              aria-invalid={Boolean(errors.endDate)}
              {...register('endDate')}
            />
            {errors.endDate?.message ? (
              <span role="alert" className="block text-xs text-destructive">
                {errors.endDate.message}
              </span>
            ) : null}
          </label>

          {formError ? (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={startSprint.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={startSprint.isPending}>
              {startSprint.isPending ? 'Starting…' : 'Start sprint'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
