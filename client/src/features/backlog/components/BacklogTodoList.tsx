import { useState } from 'react'
import { ChevronDown, ListTodo, Search, Sparkles } from 'lucide-react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { TodoRow } from '@/features/todos/components/TodoRow'
import type { Sprint, Todo } from '@/types/api'
import type { useBacklog } from '@/features/backlog/hooks/useBacklog'

type BacklogQuery = ReturnType<typeof useBacklog>

interface BacklogTodoListProps {
  query: BacklogQuery
  sprints: Sprint[]
  hasFilters: boolean
  onClearFilters: () => void
  onCreateTodo: () => void
  onGenerateTodos: () => void
  onTodoSelect: (todo: Todo) => void
  onTodoDelete: (todo: Todo) => void
  onMoveTodo: (
    todo: Todo,
    targetSprintId: string | null,
    placement: 'up' | 'down' | 'top' | 'bottom',
  ) => void
  dragDisabled: boolean
}

function BacklogLoadingSkeleton() {
  return (
    <div role="status" aria-label="Loading backlog" className="space-y-3">
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex h-16 animate-pulse items-center gap-4 rounded-xl border border-border bg-card px-4"
        >
          <span className="h-4 w-16 rounded bg-muted" />
          <span className="h-4 flex-1 rounded bg-muted" />
          <span className="h-6 w-16 rounded-full bg-muted" />
          <span className="h-6 w-20 rounded-full bg-muted" />
          <span className="h-6 w-14 rounded-full bg-muted" />
        </div>
      ))}
      <span className="sr-only">Loading backlog</span>
    </div>
  )
}

function BacklogError({ query }: { query: BacklogQuery }) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card px-6 py-10 text-center"
    >
      <p className="text-sm text-destructive">
        {query.error instanceof Error
          ? query.error.message
          : 'Unable to load the backlog.'}
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={() => void query.refetch()}
        disabled={query.isFetching}
      >
        {query.isFetching ? 'Retrying…' : 'Try again'}
      </Button>
    </section>
  )
}

export function BacklogTodoList({
  query,
  sprints,
  hasFilters,
  onClearFilters,
  onCreateTodo,
  onGenerateTodos,
  onTodoSelect,
  onTodoDelete,
  onMoveTodo,
  dragDisabled,
}: BacklogTodoListProps) {
  const [expanded, setExpanded] = useState(true)
  const { isOver, setNodeRef } = useDroppable({
    id: 'list:backlog',
    data: { type: 'list', sprintId: null },
    disabled: dragDisabled || query.isPending || query.isError,
  })

  // First load only: no cached data available yet.
  if (query.isPending && !query.data) {
    return <BacklogLoadingSkeleton />
  }

  // Hard error with no usable placeholder data.
  if (query.isError && !query.data) {
    return <BacklogError query={query} />
  }

  const todos = query.data ?? []
  const totalPoints = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0)
  // isFetching is true when placeholderData is showing and the new request is in flight.
  const isRefetching = query.isFetching && Boolean(query.data)

  return (
    <div
      ref={setNodeRef}
      className={`overflow-hidden rounded-xl border border-border bg-card ${
        isOver ? 'ring-2 ring-ring' : ''
      }`}
    >
      {/* Non-blocking thin progress bar — visible only while a filtered request is loading */}
      <div
        role="status"
        aria-live="polite"
        aria-label={isRefetching ? 'Updating backlog' : undefined}
        className={`h-0.5 w-full transition-opacity duration-200 motion-reduce:transition-none ${
          isRefetching ? 'bg-primary opacity-100' : 'bg-transparent opacity-0'
        }`}
      />

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="backlog-todos-content"
        onClick={() => setExpanded((current) => !current)}
        className="flex w-full items-center gap-3 bg-background-subtle px-4 py-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring"
      >
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${
            expanded ? '' : '-rotate-90'
          }`}
        />
        <span className="text-sm font-semibold text-foreground">Backlog</span>
        <span className="text-xs text-muted-foreground">
          {todos.length} {todos.length === 1 ? 'todo' : 'todos'} · {totalPoints}{' '}
          {totalPoints === 1 ? 'pt' : 'pts'}
        </span>
      </button>

      {expanded ? (
        <div
          id="backlog-todos-content"
          aria-busy={isRefetching}
          className={`min-h-24 border-t border-border transition-opacity duration-150 motion-reduce:transition-none ${
            isRefetching ? 'opacity-60' : 'opacity-100'
          } ${isOver ? 'bg-primary-soft' : ''}`}
        >
          <SortableContext
            items={todos.map((todo) => todo.id)}
            strategy={verticalListSortingStrategy}
          >
            {todos.length > 0 ? (
              <ul aria-label="Backlog todos" className="divide-y divide-border">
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
            ) : !isRefetching ? (
              // Only show empty states once the request has settled.
              hasFilters ? (
                <EmptyState
                  icon={<Search className="size-8" />}
                  title="No todos match your filters"
                  description="Try a different search or clear the selected filters."
                  action={
                    <Button type="button" variant="outline" onClick={onClearFilters}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<ListTodo className="size-8" />}
                  title="Your backlog is empty"
                  description="Add a todo to start shaping the work you might take on next."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button type="button" onClick={onCreateTodo}>
                        Create todo
                      </Button>
                      <Button type="button" variant="outline" onClick={onGenerateTodos}>
                        <Sparkles aria-hidden="true" className="size-4" />
                        Generate todos with AI
                      </Button>
                    </div>
                  }
                />
              )
            ) : null /* Keep min-h-24 space while still fetching */}
          </SortableContext>
        </div>
      ) : null}
    </div>
  )
}
