import { useState, type FormEvent } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AiErrorState } from '@/features/ai/components/AiErrorState'
import { AiLoadingState } from '@/features/ai/components/AiLoadingState'
import { useGenerateSprintSummary } from '@/features/ai/hooks/useAi'
import { useCompleteSprint } from '@/features/sprints/hooks/useSprints'
import type { Sprint } from '@/types/api'

interface CompleteSprintDialogProps {
  projectId: string
  sprint: Sprint
  plannedSprints: Sprint[]
  doneTodos: number
  notDoneTodos: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onCompleted: (sprint: Sprint) => void
}

export function CompleteSprintDialog({
  projectId,
  sprint,
  plannedSprints,
  doneTodos,
  notDoneTodos,
  open,
  onOpenChange,
  onCompleted,
}: CompleteSprintDialogProps) {
  const [moveUnfinishedTo, setMoveUnfinishedTo] = useState('backlog')
  const [generateSummary, setGenerateSummary] = useState(false)
  const [completedSprint, setCompletedSprint] = useState<Sprint | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const completeSprint = useCompleteSprint(projectId)
  const summaryMutation = useGenerateSprintSummary(sprint.id)
  const isPending = completeSprint.isPending || summaryMutation.isPending

  const finishCompletion = (completed: Sprint) => {
    onOpenChange(false)
    onCompleted(completed)
  }

  const retrySummary = () => {
    summaryMutation.mutate(undefined, {
      onSuccess: (response) => finishCompletion(response.sprint),
    })
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return
    if (nextOpen) {
      setMoveUnfinishedTo('backlog')
      setGenerateSummary(false)
      setCompletedSprint(null)
      setErrorMessage(null)
      summaryMutation.reset()
    }
    if (!nextOpen && completedSprint) {
      finishCompletion(completedSprint)
      return
    }
    onOpenChange(nextOpen)
  }

  const handleComplete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    if (completedSprint) return
    try {
      const completedSprint = await completeSprint.mutateAsync({
        sprintId: sprint.id,
        data: { moveUnfinishedTo },
      })
      if (!generateSummary) {
        finishCompletion(completedSprint)
        return
      }

      setCompletedSprint(completedSprint)
      summaryMutation.mutate(undefined, {
        onSuccess: (response) => finishCompletion(response.sprint),
      })
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to complete the sprint.',
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Complete {sprint.name}</DialogTitle>
          <DialogDescription>
            Review the sprint results and choose where unfinished todos should go.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleComplete} className="space-y-5">
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              {doneTodos} {doneTodos === 1 ? 'todo' : 'todos'} done, {notDoneTodos} not
              finished
            </p>
            <p className="text-sm text-muted-foreground">
              {sprint.stats.donePoints} of {sprint.stats.totalPoints} story points
              completed.
            </p>
          </div>

          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-medium">Move unfinished to:</legend>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="moveUnfinishedTo"
                value="backlog"
                checked={moveUnfinishedTo === 'backlog'}
                onChange={() => setMoveUnfinishedTo('backlog')}
                className="size-4 accent-primary"
              />
              Backlog
            </label>
            {plannedSprints.map((plannedSprint) => (
              <label key={plannedSprint.id} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="moveUnfinishedTo"
                  value={plannedSprint.id}
                  checked={moveUnfinishedTo === plannedSprint.id}
                  onChange={() => setMoveUnfinishedTo(plannedSprint.id)}
                  className="size-4 accent-primary"
                />
                {plannedSprint.name}
              </label>
            ))}
          </fieldset>

          <div className="border-t border-border pt-4">
            <label className="flex items-start gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={generateSummary}
                onChange={(event) => setGenerateSummary(event.target.checked)}
                disabled={isPending || completedSprint !== null}
                className="mt-0.5 size-4 accent-primary"
              />
              <span>Generate AI summary</span>
            </label>
            <p className="mt-1 pl-6 text-xs text-muted-foreground">
              Generate a saved summary after the sprint is completed.
            </p>
          </div>

          {summaryMutation.isPending ? (
            <AiLoadingState label="Generating sprint summary…" />
          ) : null}
          {summaryMutation.isError ? (
            <div className="space-y-3">
              <AiErrorState
                error={summaryMutation.error}
                onRetry={retrySummary}
                retryDisabled={isPending}
              />
              {completedSprint ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => finishCompletion(completedSprint)}
                >
                  Continue without summary
                </Button>
              ) : null}
            </div>
          ) : null}

          <p className="text-center text-xs text-muted-foreground">
            AI can make mistakes. Review before saving.
          </p>

          {errorMessage ? (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() =>
                completedSprint
                  ? finishCompletion(completedSprint)
                  : handleOpenChange(false)
              }
            >
              {completedSprint ? 'Continue' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={isPending || completedSprint !== null}>
              {completeSprint.isPending
                ? 'Completing…'
                : summaryMutation.isPending
                  ? 'Generating summary…'
                  : 'Complete sprint'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
