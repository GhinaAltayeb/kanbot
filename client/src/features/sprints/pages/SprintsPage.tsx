import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { RetryErrorState } from '@/components/RetryErrorState'
import { Spinner } from '@/components/Spinner'
import { SprintStatusBadge } from '@/features/sprints/components/SprintStatusBadge'
import { formatSprintDates } from '@/features/sprints/sprint-utils'
import { useProjectSprints } from '@/features/sprints/hooks/useSprints'

export function SprintsPage() {
  const { projectId } = useParams()
  const sprintsQuery = useProjectSprints(projectId)

  if (!projectId) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-border bg-card p-6 text-sm text-destructive"
      >
        A project id is required to load sprints.
      </section>
    )
  }

  if (sprintsQuery.isPending) {
    return <Spinner label="Loading sprints" />
  }

  if (sprintsQuery.isError) {
    return (
      <RetryErrorState
        message={
          sprintsQuery.error instanceof Error
            ? sprintsQuery.error.message
            : 'Unable to load sprints.'
        }
        onRetry={() => void sprintsQuery.refetch()}
        retrying={sprintsQuery.isFetching}
      />
    )
  }

  const sprints = sprintsQuery.data

  return (
    <section className="mx-auto space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-primary">Project history</p>
        <h1 className="text-2xl font-semibold tracking-tight">Sprints</h1>
        <p className="text-sm text-muted-foreground">
          {sprints.length} {sprints.length === 1 ? 'sprint' : 'sprints'}
        </p>
      </header>

      {sprints.length === 0 ? (
        <EmptyState
          title="No sprints yet"
          description="Create a sprint from the backlog to start planning your work."
          action={
            <Button asChild>
              <Link to={`/projects/${encodeURIComponent(projectId)}/backlog`}>
                Go to backlog
              </Link>
            </Button>
          }
        />
      ) : (
        <ul
          aria-label="All sprints"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {sprints.map((sprint) => {
            const stats =
              sprint.status === 'completed' && sprint.completedStats
                ? sprint.completedStats
                : sprint.stats

            return (
              <li key={sprint.id}>
                <Link
                  to={`/projects/${encodeURIComponent(projectId)}/sprints/${encodeURIComponent(sprint.id)}`}
                  className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 outline-none transition-[background-color,border-color,box-shadow] duration-150 hover:border-primary/40 hover:bg-primary-faint/40 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <h2 className="min-w-0 truncate text-sm font-semibold text-foreground">
                        {sprint.name}
                      </h2>
                      <SprintStatusBadge status={sprint.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatSprintDates(sprint.startDate, sprint.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground">Points done</span>
                    <span className="text-sm font-semibold text-foreground">
                      {stats.donePoints}
                      <span className="font-normal text-muted-foreground">
                        {' '}/ {stats.totalPoints}
                      </span>
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
