import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { ActiveSprintBoard } from '@/features/board/components/ActiveSprintBoard'
import { BoardLoadingState } from '@/features/board/components/BoardLoadingState'
import { useActiveSprintBoard } from '@/features/board/hooks/useSprintBoard'

function BoardErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
    >
      <p className="text-sm text-destructive">{message}</p>
      <Button type="button" variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </section>
  )
}

function NoActiveSprintState({ projectId }: { projectId: string }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-primary">Project board</p>
        <h1 className="text-2xl font-semibold tracking-tight">Active Sprint</h1>
      </header>
      <EmptyState
        title="No active sprint"
        description="Plan a sprint in your backlog, then start it to track work on the board."
        action={
          <Button asChild>
            <Link to={`/projects/${encodeURIComponent(projectId)}/backlog`}>
              Go to backlog
            </Link>
          </Button>
        }
      />
    </div>
  )
}

export function BoardPage() {
  const { projectId } = useParams()
  const { sprintsQuery, activeSprint, boardQuery } = useActiveSprintBoard(projectId)

  if (!projectId) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-border bg-card p-6 text-sm text-destructive"
      >
        A project id is required to load the board.
      </section>
    )
  }

  if (sprintsQuery.isPending || (activeSprint && boardQuery.isPending)) {
    return <BoardLoadingState />
  }

  if (sprintsQuery.isError) {
    return (
      <BoardErrorState
        message={
          sprintsQuery.error instanceof Error
            ? sprintsQuery.error.message
            : 'Unable to load sprint data.'
        }
        onRetry={() => void sprintsQuery.refetch()}
      />
    )
  }

  if (boardQuery.isError) {
    return (
      <BoardErrorState
        message={
          boardQuery.error instanceof Error
            ? boardQuery.error.message
            : 'Unable to load the sprint board.'
        }
        onRetry={() => void boardQuery.refetch()}
      />
    )
  }

  if (!activeSprint || !boardQuery.data) {
    return <NoActiveSprintState projectId={projectId} />
  }

  return (
    <ActiveSprintBoard
      projectId={projectId}
      sprint={activeSprint}
      plannedSprints={sprintsQuery.data.filter((sprint) => sprint.status === 'planned')}
      board={boardQuery.data}
    />
  )
}
