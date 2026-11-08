import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { ApiError } from '@/api/client'
import * as sprintsApi from '@/api/sprints'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/EmptyState'
import { RetryErrorState } from '@/components/RetryErrorState'
import { Spinner } from '@/components/Spinner'
import { useToast } from '@/components/toast-context'
import { queryKeys } from '@/lib/query-keys'
import { downloadBlob, sprintToMarkdown } from '@/lib/export'
import { SprintSummarySection } from '@/features/ai/components/SprintSummarySection'
import { formatSprintDates } from '@/features/sprints/sprint-utils'
import { PriorityBadge } from '@/features/todos/components/PriorityBadge'
import { PointsBadge } from '@/features/todos/components/PointsBadge'
import { TypeIcon } from '@/features/todos/components/TypeIcon'
import { SprintStatusBadge } from '@/features/sprints/components/SprintStatusBadge'
import { useSprint } from '@/features/sprints/hooks/useSprints'
import { useProject } from '@/features/projects/hooks/useProjects'
import type { TodoStatus } from '@/types/api'

const statusLabels: Record<TodoStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-4 shadow-sm">
      <h2 className="text-xs font-medium text-muted-foreground">{label}</h2>
      <p className="text-xl font-semibold tracking-tight text-foreground">{value}</p>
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
    queryKey: queryKeys.board.sprint(sprintId ?? ''),
    queryFn: () => {
      if (!sprintId) throw new Error('A sprint id is required to load its todos.')
      return sprintsApi.getSprintBoard(sprintId)
    },
    enabled: Boolean(sprintId && sprintQuery.data),
  })

  const projectQuery = useProject(projectId)
  const showToast = useToast()

  const handleExportMarkdown = () => {
    if (!sprintQuery.data || !boardQuery.data) return
    const projectKey = projectQuery.data?.key ?? projectId ?? 'sprint'
    const sprintSlug = sprintQuery.data.name.toLowerCase().replace(/\s+/g, '-')
    const filename = `${projectKey}-${sprintSlug}.md`
    downloadBlob(
      sprintToMarkdown(sprintQuery.data, boardQuery.data),
      filename,
      'text/markdown;charset=utf-8;',
    )
    showToast({ message: `Exported ${filename}`, tone: 'success' })
  }

  if (!projectId || !sprintId) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-border bg-card p-6 text-sm text-destructive"
      >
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
      <RetryErrorState
        message={
          sprintQuery.error instanceof Error
            ? sprintQuery.error.message
            : 'Unable to load sprint details.'
        }
        onRetry={() => void sprintQuery.refetch()}
        retrying={sprintQuery.isFetching}
      />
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
      <RetryErrorState
        message={
          boardQuery.error instanceof Error
            ? boardQuery.error.message
            : 'Unable to load sprint todos.'
        }
        onRetry={() => void boardQuery.refetch()}
        retrying={boardQuery.isFetching}
      />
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{sprint.name}</h1>
            <SprintStatusBadge status={sprint.status} />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportMarkdown}
            disabled={!boardQuery.data}
            title={!boardQuery.data ? 'Loading sprint data…' : undefined}
          >
            <Download aria-hidden="true" className="size-4" />
            Export summary
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {formatSprintDates(sprint.startDate, sprint.endDate)}
          {sprint.goal ? ` · Goal: ${sprint.goal}` : ''}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Completed todos" value={stats.doneTodos} />
        <StatTile
          label="Points done"
          value={`${stats.donePoints} / ${stats.totalPoints}`}
        />
        <StatTile
          label="Carried over"
          value={`${sprint.completedStats?.carriedOver ?? 0} ${
            (sprint.completedStats?.carriedOver ?? 0) === 1 ? 'todo' : 'todos'
          }`}
        />
        <StatTile label="Completion" value={`${completionPercent}%`} />
      </div>

      <section className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-sm">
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
                className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1.5 py-3 transition-colors duration-150 first:pt-0 last:pb-0 hover:bg-primary-faint/40 motion-reduce:transition-none sm:flex sm:flex-wrap sm:items-center sm:gap-3"
              >
                <span className="font-mono text-xs font-medium text-muted-foreground">
                  {todo.key}
                </span>
                <span className="min-w-0 truncate text-sm font-medium text-foreground">
                  {todo.title}
                </span>
                <div className="col-span-2 flex flex-wrap items-center gap-1.5 sm:contents">
                  <TypeIcon type={todo.type} />
                  <PriorityBadge priority={todo.priority} />
                  <PointsBadge points={todo.storyPoints} />
                  <span className="ml-auto text-xs text-muted-foreground sm:w-24 sm:text-right">
                    {statusLabels[todo.status]}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sprint.status !== 'planned' ? <SprintSummarySection sprint={sprint} /> : null}
    </section>
  )
}
