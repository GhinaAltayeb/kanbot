import { format, parseISO } from 'date-fns'
import ReactMarkdown from 'react-markdown'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import * as sprintsApi from '@/api/sprints'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { boardQueryKeys } from '@/features/board/hooks/useSprintBoard'
import { PriorityBadge } from '@/features/todos/components/PriorityBadge'
import { PointsBadge } from '@/features/todos/components/PointsBadge'
import { TypeIcon } from '@/features/todos/components/TypeIcon'
import { SprintStatusBadge } from '@/features/sprints/components/SprintStatusBadge'
import { useSprint } from '@/features/sprints/hooks/useSprints'
import type { TodoStatus } from '@/types/api'

const statusLabels: Record<TodoStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

function formatSprintDates(startDate: string | null, endDate: string | null) {
  const formatDate = (date: string) => format(parseISO(date), 'MMM d, yyyy')
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`
  if (startDate) return `Starts ${formatDate(startDate)}`
  if (endDate) return `Ends ${formatDate(endDate)}`
  return 'Dates not set'
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <section className="space-y-2 rounded-xl border border-border bg-background-subtle p-4">
      <h2 className="text-xs font-medium text-muted-foreground">{label}</h2>
      <p className="text-2xl font-semibold tracking-tight text-foreground">{value}</p>
    </section>
  )
}

function SprintNotFound({ projectId }: { projectId: string }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <EmptyState
        title="Sprint not found"
        description="This sprint may have been deleted or does not belong to this project."
        action={
          <Button asChild variant="outline">
            <Link to={`/projects/${encodeURIComponent(projectId)}/sprints`}>
              Back to sprints
            </Link>
          </Button>
        }
      />
    </div>
  )
}

export function SprintDetailsPage() {
  const { projectId, sprintId } = useParams()
  const sprintQuery = useSprint(sprintId)
  const boardQuery = useQuery({
    queryKey: boardQueryKeys.sprint(sprintId ?? ''),
    queryFn: () => {
      if (!sprintId) throw new Error('A sprint id is required to load its todos.')
      return sprintsApi.getSprintBoard(sprintId)
    },
    enabled: Boolean(sprintId && sprintQuery.data),
  })

  if (!projectId || !sprintId) {
    return (
      <section role="alert" className="rounded-xl border border-border bg-card p-6 text-sm text-destructive">
        A project and sprint id are required to load sprint details.
      </section>
    )
  }

  if (sprintQuery.isPending || (sprintQuery.data && boardQuery.isPending)) {
    return <Spinner label="Loading sprint details" />
  }

  if (sprintQuery.isError) {
    if (sprintQuery.error instanceof ApiError && sprintQuery.error.status === 404) {
      return <SprintNotFound projectId={projectId} />
    }
    return (
      <section
        role="alert"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
      >
        <p className="text-sm text-destructive">
          {sprintQuery.error instanceof Error
            ? sprintQuery.error.message
            : 'Unable to load sprint details.'}
        </p>
        <Button type="button" variant="outline" onClick={() => void sprintQuery.refetch()}>
          Try again
        </Button>
      </section>
    )
  }

  const sprint = sprintQuery.data
  if (!sprint || sprint.projectId !== projectId) {
    return <SprintNotFound projectId={projectId} />
  }

  if (boardQuery.isError) {
    if (boardQuery.error instanceof ApiError && boardQuery.error.status === 404) {
      return <SprintNotFound projectId={projectId} />
    }
    return (
      <section
        role="alert"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
      >
        <p className="text-sm text-destructive">
          {boardQuery.error instanceof Error
            ? boardQuery.error.message
            : 'Unable to load sprint todos.'}
        </p>
        <Button type="button" variant="outline" onClick={() => void boardQuery.refetch()}>
          Try again
        </Button>
      </section>
    )
  }

  if (!boardQuery.data) return <Spinner label="Loading sprint todos" />

  const stats =
    sprint.status === 'completed' && sprint.completedStats
      ? sprint.completedStats
      : sprint.stats
  const completionPercent =
    stats.totalTodos > 0 ? Math.round((stats.doneTodos / stats.totalTodos) * 100) : 0
  const todos = (['todo', 'in_progress', 'in_review', 'done'] as const).flatMap(
    (status) => boardQuery.data.columns[status],
  )

  return (
    <section className="space-y-6">
      <header className="space-y-3">
        <Link
          to={`/projects/${encodeURIComponent(projectId)}/sprints`}
          className="text-sm font-medium text-primary hover:underline"
        >
          Sprints
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{sprint.name}</h1>
          <SprintStatusBadge status={sprint.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {formatSprintDates(sprint.startDate, sprint.endDate)}
          {sprint.goal ? ` · Goal: ${sprint.goal}` : ''}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Completed todos" value={stats.doneTodos} />
        <StatTile label="Points done" value={`${stats.donePoints} / ${stats.totalPoints}`} />
        <StatTile
          label="Carried over"
          value={`${sprint.completedStats?.carriedOver ?? 0} ${
            (sprint.completedStats?.carriedOver ?? 0) === 1 ? 'todo' : 'todos'
          }`}
        />
        <StatTile label="Completion" value={`${completionPercent}%`} />
      </div>

      <section className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Todos</h2>
        {todos.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            This sprint has no todos.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="w-20 shrink-0 font-mono text-xs font-medium text-muted-foreground">
                  {todo.key}
                </span>
                <span className="min-w-40 flex-1 text-sm font-medium text-foreground">
                  {todo.title}
                </span>
                <TypeIcon type={todo.type} />
                <PriorityBadge priority={todo.priority} />
                <PointsBadge points={todo.storyPoints} />
                <span className="w-24 text-right text-xs text-muted-foreground">
                  {statusLabels[todo.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">AI Summary</h2>
        {sprint.summary ? (
          <div className="space-y-3 text-sm text-secondary-foreground [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-6 [&_ul]:space-y-1">
            <ReactMarkdown>{sprint.summary.content}</ReactMarkdown>
            <p className="text-xs text-muted-foreground">
              Generated {format(parseISO(sprint.summary.generatedAt), 'MMM d, yyyy')}
            </p>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No AI summary is available for this sprint yet.
          </p>
        )}
      </section>
    </section>
  )
}
