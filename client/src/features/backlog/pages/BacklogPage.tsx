import { useEffect, useMemo, useRef, useState } from 'react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { CalendarPlus, Download, Sparkles } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { GenerateTodosDialog } from '@/features/ai/components/GenerateTodosDialog'
import { PlanSprintDialog } from '@/features/ai/components/PlanSprintDialog'
import { BacklogFilters } from '@/features/backlog/components/BacklogFilters'
import { BacklogTodoList } from '@/features/backlog/components/BacklogTodoList'
import { QuickCreateTodo } from '@/features/backlog/components/QuickCreateTodo'
import { useBacklog } from '@/features/backlog/hooks/useBacklog'
import { useBacklogDnd } from '@/features/backlog/hooks/useBacklogDnd'
import { useBacklogFilters } from '@/features/backlog/hooks/useBacklogFilters'
import { PlannedSprintSection } from '@/features/sprints/components/PlannedSprintSection'
import { SprintFormDialog } from '@/features/sprints/components/SprintFormDialog'
import { useProjectSprints } from '@/features/sprints/hooks/useSprints'
import { TodoDeleteDialog } from '@/features/todos/components/TodoDeleteDialog'
import { TodoDetailsDialog } from '@/features/todos/components/TodoDetailsDialog'
import { TodoDragPreview } from '@/features/todos/components/TodoRow'
import type { Todo } from '@/types/api'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/toast-context'
import { useProject } from '@/features/projects/hooks/useProjects'
import { downloadBlob, todosToCSV, todosToMarkdown } from '@/lib/export'

export function BacklogPage() {
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const shouldFocusQuickCreate =
    typeof location.state === 'object' &&
    location.state !== null &&
    'keyboardShortcut' in location.state &&
    location.state.keyboardShortcut === 'createTodo'
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [todoToDelete, setTodoToDelete] = useState<Todo | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [createSprintOpen, setCreateSprintOpen] = useState(false)
  const [generateTodosOpen, setGenerateTodosOpen] = useState(false)
  const [planSprintOpen, setPlanSprintOpen] = useState(false)

  useEffect(() => {
    if (!shouldFocusQuickCreate) return

    inputRef.current?.focus()
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: null,
    })
  }, [
    location.hash,
    location.pathname,
    location.search,
    navigate,
    shouldFocusQuickCreate,
  ])

  const backlogFilters = useBacklogFilters()
  const backlogQuery = useBacklog(projectId, backlogFilters.filters)
  const sprintsQuery = useProjectSprints(projectId)
  const draggingDisabled = backlogFilters.hasFilters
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

  const backlogDnd = useBacklogDnd({
    projectId,
    filters: backlogFilters.filters,
    sprints: sprintsQuery.data ?? [],
    disabled: draggingDisabled,
  })

  const projectQuery = useProject(projectId)
  const showToast = useToast()

  const openDeleteDialog = (todo: Todo) => {
    setTodoToDelete(todo)
    setDeleteOpen(true)
  }

  const exportedTodos = backlogQuery.data ?? []
  const projectKey = projectQuery.data?.key ?? projectId ?? 'project'

  const handleExportCSV = () => {
    const filename = `${projectKey}-backlog.csv`
    downloadBlob(todosToCSV(exportedTodos), filename, 'text/csv;charset=utf-8;')
    showToast({ message: `Exported ${filename}`, tone: 'success' })
  }

  const handleExportMarkdown = () => {
    const filename = `${projectKey}-backlog.md`
    downloadBlob(
      todosToMarkdown(exportedTodos, projectQuery.data?.name),
      filename,
      'text/markdown;charset=utf-8;',
    )
    showToast({ message: `Exported ${filename}`, tone: 'success' })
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
    <section className="mx-auto space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium text-primary">Project backlog</p>
          <h2 className="text-2xl font-semibold tracking-tight">Backlog</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setPlanSprintOpen(true)}>
            <Sparkles aria-hidden="true" className="size-4" />
            Plan sprint with AI
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                disabled={backlogQuery.isPending || exportedTodos.length === 0}
                title={
                  backlogQuery.isPending
                    ? 'Loading backlog…'
                    : exportedTodos.length === 0
                      ? 'Nothing to export'
                      : undefined
                }
              >
                <Download aria-hidden="true" className="size-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={handleExportCSV}>
                Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={handleExportMarkdown}>
                Export as Markdown
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
        </div>
      </header>

      <BacklogFilters
        filters={backlogFilters.filters}
        searchValue={backlogFilters.searchValue}
        onSearchChange={backlogFilters.setSearchValue}
        onFilterChange={backlogFilters.setFilter}
        onClear={backlogFilters.clearFilters}
      />

      {draggingDisabled ? (
        <p className="text-sm text-muted-foreground" role="status">
          Reordering is unavailable while search or filters are active.
        </p>
      ) : null}

      <DndContext
        sensors={backlogDnd.sensors}
        collisionDetection={backlogDnd.collisionDetection}
        onDragStart={backlogDnd.onDragStart}
        onDragEnd={backlogDnd.onDragEnd}
        onDragCancel={backlogDnd.onDragCancel}
        accessibility={{
          announcements: backlogDnd.announcements,
          screenReaderInstructions: {
            draggable:
              'To move a todo, focus its drag handle, press Space, use the arrow keys to choose a destination, then press Space to drop or Escape to cancel.',
          },
        }}
      >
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
            sprints={sprintsQuery.data ?? []}
            hasActiveSprint={
              sprintsQuery.data?.some((item) => item.status === 'active') ?? false
            }
            sprintsReady={sprintsQuery.isSuccess}
            dragDisabled={draggingDisabled}
            filters={backlogFilters.filters}
            hasFilters={backlogFilters.hasFilters}
            onClearFilters={backlogFilters.clearFilters}
            onTodoSelect={setSelectedTodo}
            onTodoDelete={openDeleteDialog}
            onMoveTodo={backlogDnd.onMoveTodo}
          />
        ))}

        <BacklogTodoList
          query={backlogQuery}
          sprints={sprintsQuery.data ?? []}
          hasFilters={backlogFilters.hasFilters}
          onClearFilters={backlogFilters.clearFilters}
          onCreateTodo={() => inputRef.current?.focus()}
          onGenerateTodos={() => setGenerateTodosOpen(true)}
          onTodoSelect={setSelectedTodo}
          onTodoDelete={openDeleteDialog}
          onMoveTodo={backlogDnd.onMoveTodo}
          dragDisabled={draggingDisabled}
        />
        <DragOverlay dropAnimation={null}>
          {backlogDnd.activeTodo ? (
            <TodoDragPreview todo={backlogDnd.activeTodo} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <QuickCreateTodo projectId={projectId} inputRef={inputRef} />

      <GenerateTodosDialog
        key={projectId}
        projectId={projectId}
        open={generateTodosOpen}
        onOpenChange={setGenerateTodosOpen}
      />

      <PlanSprintDialog
        key={`plan-${projectId}`}
        projectId={projectId}
        open={planSprintOpen}
        onOpenChange={setPlanSprintOpen}
      />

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
