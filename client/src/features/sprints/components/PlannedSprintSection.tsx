import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CalendarDays, ChevronDown, Pencil, Play, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/Spinner'
import { TodoRow } from '@/features/todos/components/TodoRow'
import { SprintFormDialog } from '@/features/sprints/components/SprintFormDialog'
import { StartSprintDialog } from '@/features/sprints/components/StartSprintDialog'
import {
  useDeleteSprint,
  useSprintTodos,
  type SprintTodoFilters,
} from '@/features/sprints/hooks/useSprints'
import type { Sprint, Todo } from '@/types/api'

function formatDate(date: string | null) {
  if (!date) return null
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${date}T00:00:00`))
}

interface PlannedSprintSectionProps {
  projectId: string
  sprint: Sprint
  defaultName: string
  sprints: Sprint[]
  hasActiveSprint: boolean
  sprintsReady: boolean
  dragDisabled: boolean
  filters: SprintTodoFilters
  hasFilters: boolean
  onClearFilters: () => void
  onTodoSelect: (todo: Todo) => void
  onTodoDelete: (todo: Todo) => void
  onMoveTodo: (
    todo: Todo,
    targetSprintId: string | null,
    placement: 'up' | 'down' | 'top' | 'bottom',
  ) => void
}

export function PlannedSprintSection({
  projectId,
  sprint,
  defaultName,
  sprints,
  hasActiveSprint,
  sprintsReady,
  dragDisabled,
  filters,
  hasFilters,
  onClearFilters,
  onTodoSelect,
  onTodoDelete,
  onMoveTodo,
}: PlannedSprintSectionProps) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [startOpen, setStartOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const sprintTodos = useSprintTodos(projectId, sprint.id, filters)
  const { isOver, setNodeRef } = useDroppable({
    id: `list:sprint:${sprint.id}`,
    data: { type: 'list', sprintId: sprint.id },
    disabled: dragDisabled || !expanded || sprintTodos.isPending || sprintTodos.isError,
  })
  const deleteSprint = useDeleteSprint(projectId)
  const todos = sprintTodos.data ?? []
  const totalPoints = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0)
  const startDate = formatDate(sprint.startDate)
  const endDate = formatDate(sprint.endDate)
  const dateRange =
    startDate && endDate ? `${startDate} – ${endDate}` : (startDate ?? endDate)
  const startBlockedReason = hasActiveSprint
    ? 'An active sprint already exists. Complete it before starting another.'
    : !sprintsReady
      ? 'Sprint data must load before starting a sprint.'
      : undefined

  const handleDelete = async () => {
    setDeleteError(null)
    try {
      await deleteSprint.mutateAsync(sprint.id)
      setDeleteOpen(false)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Unable to delete the sprint.',
      )
    }
  }

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 bg-background-subtle px-4 py-3">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <ChevronDown
              aria-hidden="true"
              className={`size-4 shrink-0 text-muted-foreground transition-transform ${
                expanded ? '' : '-rotate-90'
              }`}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">
                {sprint.name}
                <span className="ml-2 rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
                  Planned
                </span>
              </span>
              {sprint.goal ? (
                <span className="mt-1 block truncate text-xs text-muted-foreground">
                  {sprint.goal}
                </span>
              ) : null}
            </span>
            <span className="shrink-0 items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              {dateRange ? (
                <>
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  {dateRange}
                </>
              ) : (
                'No dates'
              )}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {sprintTodos.data
                ? `${todos.length} ${todos.length === 1 ? 'todo' : 'todos'} · ${totalPoints} pts`
                : 'Loading totals…'}
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              size="sm"
              disabled={Boolean(startBlockedReason)}
              title={startBlockedReason}
              aria-label={`Start ${sprint.name}`}
              aria-describedby={
                startBlockedReason ? `start-sprint-${sprint.id}-reason` : undefined
              }
              onClick={() => setStartOpen(true)}
            >
              <Play aria-hidden="true" />
              <span className="hidden sm:inline">Start sprint</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`Edit ${sprint.name}`}
              onClick={() => setEditOpen(true)}
            >
              <Pencil aria-hidden="true" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              aria-label={`Delete ${sprint.name}`}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 aria-hidden="true" />
              <span className="hidden sm:inline">Delete</span>
            </Button>
          </div>
        </div>
        {startBlockedReason ? (
          <p
            id={`start-sprint-${sprint.id}-reason`}
            className="px-4 pb-3 text-xs text-muted-foreground"
          >
            {startBlockedReason}
          </p>
        ) : null}

        {expanded ? (
          <div
            ref={setNodeRef}
            className={`min-h-24 border-t border-border ${isOver ? 'bg-primary-soft' : ''}`}
          >
            <SortableContext
              items={todos.map((todo) => todo.id)}
              strategy={verticalListSortingStrategy}
            >
              {sprintTodos.isPending ? (
                <div className="flex justify-center px-4 py-6">
                  <Spinner label={`Loading ${sprint.name}`} />
                </div>
              ) : sprintTodos.isError ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-5"
                >
                  <p className="text-sm text-destructive">
                    {sprintTodos.error instanceof Error
                      ? sprintTodos.error.message
                      : `Unable to load ${sprint.name}.`}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void sprintTodos.refetch()}
                  >
                    Try again
                  </Button>
                </div>
              ) : todos.length === 0 ? (
                hasFilters ? (
                  <EmptyState
                    title="No todos match your filters"
                    description={`No todos in ${sprint.name} match the current search and filters.`}
                    action={
                      <Button type="button" variant="outline" onClick={onClearFilters}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    title="No todos in this sprint"
                    description="Todos added to this sprint will appear here."
                  />
                )
              ) : (
                <ul
                  aria-label={`${sprint.name} todos`}
                  className="divide-y divide-border"
                >
                  {todos.map((todo) => (
                    <TodoRow
                      key={todo.id}
                      todo={todo}
                      sprints={sprints}
                      dragDisabled={dragDisabled}
                      onSelect={onTodoSelect}
                      onDelete={onTodoDelete}
                      onMoveTodo={onMoveTodo}
                    />
                  ))}
                </ul>
              )}
            </SortableContext>
          </div>
        ) : null}
      </section>

      <SprintFormDialog
        projectId={projectId}
        open={editOpen}
        sprint={sprint}
        defaultName={defaultName}
        onOpenChange={setEditOpen}
      />

      <StartSprintDialog
        projectId={projectId}
        sprint={sprint}
        open={startOpen}
        onOpenChange={setStartOpen}
        onStarted={() => navigate(`/projects/${projectId}/board`)}
      />

      <Dialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!deleteSprint.isPending) {
            setDeleteOpen(open)
            if (open) setDeleteError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {sprint.name}?</DialogTitle>
            <DialogDescription>
              This will delete the planned sprint. Its todos will be moved back to the
              backlog.
            </DialogDescription>
          </DialogHeader>
          {deleteError ? (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleteSprint.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteSprint.isPending}
            >
              {deleteSprint.isPending ? 'Deleting…' : 'Delete sprint'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
