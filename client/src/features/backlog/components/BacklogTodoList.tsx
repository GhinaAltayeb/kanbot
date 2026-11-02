import { ListTodo, Search, Sparkles } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { TodoRow } from '@/features/todos/components/TodoRow'
import type { Todo } from '@/types/api'
import type { useBacklog } from '@/features/backlog/hooks/useBacklog'

type BacklogQuery = ReturnType<typeof useBacklog>

interface BacklogTodoListProps {
  query: BacklogQuery
  hasFilters: boolean
  onClearFilters: () => void
  onCreateTodo: () => void
  onTodoSelect: (todo: Todo) => void
  onTodoDelete: (todo: Todo) => void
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

function EmptyBacklog({
  hasFilters,
  onClearFilters,
  onCreateTodo,
}: Pick<BacklogTodoListProps, 'hasFilters' | 'onClearFilters' | 'onCreateTodo'>) {
  if (hasFilters) {
    return (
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
    )
  }

  return (
    <EmptyState
      icon={<ListTodo className="size-8" />}
      title="Your backlog is empty"
      description="Add a todo to start shaping the work you might take on next."
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={onCreateTodo}>
            Create todo
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled
            title="AI generation is coming soon."
          >
            <Sparkles aria-hidden="true" className="size-4" />
            Generate todos with AI
          </Button>
        </div>
      }
    />
  )
}

export function BacklogTodoList({
  query,
  hasFilters,
  onClearFilters,
  onCreateTodo,
  onTodoSelect,
  onTodoDelete,
}: BacklogTodoListProps) {
  if (query.isPending) return <BacklogLoadingSkeleton />
  if (query.isError) return <BacklogError query={query} />

  const todos = query.data ?? []
  if (todos.length === 0) {
    return (
      <EmptyBacklog
        hasFilters={hasFilters}
        onClearFilters={onClearFilters}
        onCreateTodo={onCreateTodo}
      />
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <ul aria-label="Backlog todos" className="divide-y divide-border">
        {todos.map((todo) => (
          <TodoRow
            key={todo.id}
            todo={todo}
            onSelect={onTodoSelect}
            onDelete={onTodoDelete}
          />
        ))}
      </ul>
    </div>
  )
}
