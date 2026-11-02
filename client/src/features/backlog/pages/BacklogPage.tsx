import { useEffect, useMemo, useRef, useState } from 'react'
import { ListTodo, MoreHorizontal, Search, Sparkles } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { QuickCreateTodo } from '@/features/backlog/components/QuickCreateTodo'
import { useBacklog } from '@/features/backlog/hooks/useBacklog'
import { TodoDeleteDialog } from '@/features/todos/components/TodoDeleteDialog'
import { TodoDetailsDialog } from '@/features/todos/components/TodoDetailsDialog'
import { PointsBadge } from '@/features/todos/components/PointsBadge'
import { PriorityBadge } from '@/features/todos/components/PriorityBadge'
import { TypeIcon } from '@/features/todos/components/TypeIcon'
import { TODO_PRIORITIES, TODO_TYPES, type Todo } from '@/types/api'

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

export function BacklogPage() {
  const { projectId } = useParams()
  const inputRef = useRef<HTMLInputElement>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const [searchState, setSearchState] = useState({ source: urlSearch, value: urlSearch })
  const searchValue = searchState.source === urlSearch ? searchState.value : urlSearch
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [todoToDelete, setTodoToDelete] = useState<Todo | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const priorityParam = searchParams.get('priority')
  const typeParam = searchParams.get('type')
  const priority = TODO_PRIORITIES.find((value) => value === priorityParam)
  const type = TODO_TYPES.find((value) => value === typeParam)
  const filters = useMemo(
    () => ({ search: urlSearch || undefined, priority, type }),
    [priority, type, urlSearch],
  )
  const backlogQuery = useBacklog(projectId, filters)

  useEffect(() => {
    const search = searchValue.trim()
    if (search === urlSearch) return

    const timeoutId = window.setTimeout(() => {
      setSearchParams(
        (currentParams) => {
          const nextParams = new URLSearchParams(currentParams)
          if (search) nextParams.set('search', search)
          else nextParams.delete('search')
          return nextParams
        },
        { replace: true },
      )
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [searchValue, setSearchParams, urlSearch])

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

  const todos = backlogQuery.data ?? []
  const totalPoints = todos.reduce((total, todo) => total + (todo.storyPoints ?? 0), 0)
  const hasFilters = Boolean(urlSearch || priority || type)

  const setFilter = (key: 'priority' | 'type', value: string) => {
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams)
      if (value === 'all') nextParams.delete(key)
      else nextParams.set(key, value)
      return nextParams
    })
  }

  const clearFilters = () => {
    setSearchState({ source: urlSearch, value: '' })
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams)
      nextParams.delete('search')
      nextParams.delete('priority')
      nextParams.delete('type')
      return nextParams
    })
  }

  const openDeleteDialog = (todo: Todo) => {
    setTodoToDelete(todo)
    setDeleteOpen(true)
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
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={searchValue}
            maxLength={100}
            onChange={(event) =>
              setSearchState({ source: urlSearch, value: event.target.value })
            }
            placeholder="Search key, title, description, labels"
            aria-label="Search backlog"
            className="pl-9"
          />
        </label>

        <Select
          value={priority ?? 'all'}
          onValueChange={(value) => setFilter('priority', value)}
        >
          <SelectTrigger aria-label="Filter by priority" className="w-36">
            {priority
              ? `${priority.charAt(0).toUpperCase()}${priority.slice(1)}`
              : 'All priorities'}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {TODO_PRIORITIES.map((option) => (
              <SelectItem key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={type ?? 'all'} onValueChange={(value) => setFilter('type', value)}>
          <SelectTrigger aria-label="Filter by type" className="w-32">
            {type ? `${type.charAt(0).toUpperCase()}${type.slice(1)}` : 'All types'}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {TODO_TYPES.map((option) => (
              <SelectItem key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {backlogQuery.isPending ? (
        <BacklogLoadingSkeleton />
      ) : backlogQuery.isError ? (
        <section
          role="alert"
          className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card px-6 py-10 text-center"
        >
          <p className="text-sm text-destructive">
            {backlogQuery.error instanceof Error
              ? backlogQuery.error.message
              : 'Unable to load the backlog.'}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void backlogQuery.refetch()}
            disabled={backlogQuery.isFetching}
          >
            {backlogQuery.isFetching ? 'Retrying…' : 'Try again'}
          </Button>
        </section>
      ) : todos.length === 0 && hasFilters ? (
        <EmptyState
          icon={<Search className="size-8" />}
          title="No todos match your filters"
          description="Try a different search or clear the selected filters."
          action={
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : todos.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="size-8" />}
          title="Your backlog is empty"
          description="Add a todo to start shaping the work you might take on next."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" onClick={() => inputRef.current?.focus()}>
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
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ul aria-label="Backlog todos" className="divide-y divide-border">
            {todos.map((todo) => (
              <li key={todo.id} className="flex items-center gap-2 px-2 sm:px-4">
                <button
                  type="button"
                  onClick={() => setSelectedTodo(todo)}
                  aria-label={`Edit ${todo.key}: ${todo.title}`}
                  className="grid min-w-0 flex-1 gap-3 py-4 text-left outline-none focus-visible:rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring sm:grid-cols-[5.5rem_minmax(0,1fr)_auto_auto_auto] sm:items-center"
                >
                  <span className="font-mono text-xs font-medium text-muted-foreground">
                    {todo.key}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {todo.title}
                    </p>
                    {todo.labels.length > 0 ? (
                      <ul aria-label="Labels" className="mt-2 flex flex-wrap gap-1.5">
                        {todo.labels.map((label, index) => (
                          <li
                            key={`${label}-${index}`}
                            className="rounded-full border border-border bg-background-subtle px-2 py-0.5 text-xs text-muted-foreground"
                          >
                            {label}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <TypeIcon type={todo.type} />
                  <PriorityBadge priority={todo.priority} />
                  <PointsBadge points={todo.storyPoints} />
                </button>
                <details className="relative shrink-0">
                  <summary
                    aria-label={`Actions for ${todo.key}`}
                    className="flex size-8 cursor-pointer list-none items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
                  >
                    <MoreHorizontal aria-hidden="true" className="size-4" />
                  </summary>
                  <div className="absolute right-0 top-full z-10 mt-1 min-w-36 rounded-lg border border-border bg-popover p-1 shadow-lg">
                    <button
                      type="button"
                      className="w-full rounded-md px-3 py-2 text-left text-sm text-destructive outline-none hover:bg-danger-soft focus-visible:bg-danger-soft"
                      onClick={(event) => {
                        event.currentTarget.closest('details')?.removeAttribute('open')
                        openDeleteDialog(todo)
                      }}
                    >
                      Delete todo
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      )}

      <QuickCreateTodo projectId={projectId} inputRef={inputRef} />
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
