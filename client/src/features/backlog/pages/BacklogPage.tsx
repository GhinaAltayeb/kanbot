import { useMemo, useRef, useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { BacklogFilters } from '@/features/backlog/components/BacklogFilters'
import { BacklogTodoList } from '@/features/backlog/components/BacklogTodoList'
import { QuickCreateTodo } from '@/features/backlog/components/QuickCreateTodo'
import { useBacklog } from '@/features/backlog/hooks/useBacklog'
import { useBacklogFilters } from '@/features/backlog/hooks/useBacklogFilters'
import { PlannedSprintSection } from '@/features/sprints/components/PlannedSprintSection'
import { SprintFormDialog } from '@/features/sprints/components/SprintFormDialog'
import { useProjectSprints } from '@/features/sprints/hooks/useSprints'
import { TodoDeleteDialog } from '@/features/todos/components/TodoDeleteDialog'
import { TodoDetailsDialog } from '@/features/todos/components/TodoDetailsDialog'
import type { Todo } from '@/types/api'

export function BacklogPage() {
  const { projectId } = useParams()
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [todoToDelete, setTodoToDelete] = useState<Todo | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [createSprintOpen, setCreateSprintOpen] = useState(false)
  
  const backlogFilters = useBacklogFilters()
  const backlogQuery = useBacklog(projectId, backlogFilters.filters)
  const sprintsQuery = useProjectSprints(projectId)

  const todos = backlogQuery.data ?? []
  const totalPoints = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0)
  const plannedSprints = useMemo(
    () => sprintsQuery.data?.filter((sprint) => sprint.status === 'planned') ?? [],
    [sprintsQuery.data],
  )
  const defaultSprintName = useMemo(() => {
    const highestSprintNumber = (sprintsQuery.data ?? []).reduce((maxNumber, sprint) => {
      const number = /^Sprint (\d+)$/i.exec(sprint.name)?.[1]
      return number ? Math.max(maxNumber, Number(number)) : maxNumber
    }, 0)
    return `Sprint ${highestSprintNumber + 1}`
  }, [sprintsQuery.data])

  const openDeleteDialog = (todo: Todo) => {
    setTodoToDelete(todo)
    setDeleteOpen(true)
  }

  if (!projectId) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-border bg-card p-6 text-sm text-destructive"
      >
        A project id is required to load the backlog.
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium text-primary">Project backlog</p>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-2xl font-semibold tracking-tight">Backlog</h2>
            {backlogQuery.data ? (
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {todos.length} {todos.length === 1 ? 'todo' : 'todos'} · {totalPoints}{' '}
                {totalPoints === 1 ? 'point' : 'points'}
              </p>
            ) : null}
          </div>
        </div>
        <Button
          type="button"
          onClick={() => setCreateSprintOpen(true)}
          disabled={sprintsQuery.isPending || sprintsQuery.isError}
          title={
            sprintsQuery.isError
              ? 'Reload sprint data before creating a sprint.'
              : undefined
          }
        >
          <CalendarPlus aria-hidden="true" className="size-4" />
          Create sprint
        </Button>
      </header>

      <BacklogFilters
        filters={backlogFilters.filters}
        searchValue={backlogFilters.searchValue}
        onSearchChange={backlogFilters.setSearchValue}
        onFilterChange={backlogFilters.setFilter}
        onClear={backlogFilters.clearFilters}
      />

      {sprintsQuery.isError ? (
        <section
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
        >
          <p className="text-sm text-destructive">
            {sprintsQuery.error instanceof Error
              ? sprintsQuery.error.message
              : 'Unable to load planned sprints.'}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void sprintsQuery.refetch()}
          >
            Try again
          </Button>
        </section>
      ) : null}

      {plannedSprints.map((sprint) => (
        <PlannedSprintSection
          key={sprint.id}
          projectId={projectId}
          sprint={sprint}
          defaultName={defaultSprintName}
          onTodoSelect={setSelectedTodo}
          onTodoDelete={openDeleteDialog}
        />
      ))}

      <BacklogTodoList
        query={backlogQuery}
        hasFilters={backlogFilters.hasFilters}
        onClearFilters={backlogFilters.clearFilters}
        onCreateTodo={() => inputRef.current?.focus()}
        onTodoSelect={setSelectedTodo}
        onTodoDelete={openDeleteDialog}
      />

      <QuickCreateTodo projectId={projectId} inputRef={inputRef} />
      
      <SprintFormDialog
        projectId={projectId}
        open={createSprintOpen}
        sprint={null}
        defaultName={defaultSprintName}
        onOpenChange={setCreateSprintOpen}
      />
      
      <TodoDetailsDialog
        todo={selectedTodo}
        open={selectedTodo !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTodo(null)
        }}
        onDeleted={() => setSelectedTodo(null)}
      />
      
      <TodoDeleteDialog
        todo={todoToDelete}
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open)
          if (!open) setTodoToDelete(null)
        }}
        onDeleted={() => setTodoToDelete(null)}
      />
    </section>
  )
}
