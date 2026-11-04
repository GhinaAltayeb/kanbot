import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import type { Todo, TodoStatus } from '@/types/api'
import { BoardTodoCard } from '@/features/board/components/BoardTodoCard'

const columnLabels: Record<TodoStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

interface BoardColumnProps {
  status: TodoStatus
  todos: Todo[]
  onTodoSelect: (todo: Todo) => void
  onMoveTodo: (todo: Todo, status: TodoStatus) => void
  dragDisabled: boolean
}

export function BoardColumn({
  status,
  todos,
  onTodoSelect,
  onMoveTodo,
  dragDisabled,
}: BoardColumnProps) {
  
  const { setNodeRef } = useDroppable({
    id: `column:${status}`,
    disabled: dragDisabled || todos.length > 0,
    data: { type: 'column', status },
  })

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`board-column-${status}`}
      className="min-h-72 min-w-0 rounded-xl bg-background-subtle p-3"
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <h3
          id={`board-column-${status}`}
          className="text-sm font-semibold text-foreground"
        >
          {columnLabels[status]}
        </h3>
        <span
          aria-label={`${todos.length} ${todos.length === 1 ? 'todo' : 'todos'}`}
          className="inline-flex min-w-6 justify-center rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground"
        >
          {todos.length}
        </span>
      </header>
      <SortableContext
        items={todos.map((todo) => todo.id)}
        strategy={verticalListSortingStrategy}
      >
        {todos.length ? (
          <ul className="space-y-2">
            {todos.map((todo) => (
              <BoardTodoCard
                key={todo.id}
                todo={todo}
                onSelect={onTodoSelect}
                onMoveToStatus={onMoveTodo}
                dragDisabled={dragDisabled}
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
            Drop todos here
          </p>
        )}
      </SortableContext>
    </section>
  )
}
