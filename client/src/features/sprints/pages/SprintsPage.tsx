import { format, parseISO } from 'date-fns'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { SprintStatusBadge } from '@/features/sprints/components/SprintStatusBadge'
import { useProjectSprints } from '@/features/sprints/hooks/useSprints'

function formatSprintDates(startDate: string | null, endDate: string | null) {
  const formatDate = (date: string) => format(parseISO(date), 'MMM d, yyyy')
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`
  if (startDate) return `Starts ${formatDate(startDate)}`
  if (endDate) return `Ends ${formatDate(endDate)}`
  return 'Dates not set'
}

export function SprintsPage() {
  const { projectId } = useParams()
  const sprintsQuery = useProjectSprints(projectId)

  if (!projectId) {
    return (
      <section role="alert" className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
        A project id is required to load sprints.
      </section>
    )
  }

  if (sprintsQuery.isPending) {
    return <Spinner label="Loading sprints" />
  }

  if (sprintsQuery.isError) {
    return (
      <section
        role="alert"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
      >
        <p className="text-sm text-destructive">
          {sprintsQuery.error instanceof Error
            ? sprintsQuery.error.message
            : 'Unable to load sprints.'}
        </p>
        <Button type="button" variant="outline" onClick={() => void sprintsQuery.refetch()}>
          Try again
        </Button>
      </section>
    )
  }

  const sprints = sprintsQuery.data

  return (
    <section className="mx-auto max-w-5xl space-y-6">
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
        <ul aria-label="All sprints" className="space-y-3">
          {sprints.map((sprint) => {
            const stats =
              sprint.status === 'completed' && sprint.completedStats
                ? sprint.completedStats
                : sprint.stats

            return (
              <li key={sprint.id}>
                <Link
                  to={`/projects/${encodeURIComponent(projectId)}/sprints/${encodeURIComponent(sprint.id)}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-4 outline-none transition-colors hover:border-ring focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-medium text-foreground">{sprint.name}</h2>
                      <SprintStatusBadge status={sprint.status} />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatSprintDates(sprint.startDate, sprint.endDate)}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-secondary-foreground">
                    {stats.donePoints} / {stats.totalPoints} pts
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
