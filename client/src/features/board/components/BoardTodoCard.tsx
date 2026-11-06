import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, MoreHorizontal } from 'lucide-react'
import type { Todo, TodoStatus } from '@/types/api'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { PointsBadge } from '@/features/todos/components/PointsBadge'
import { PriorityBadge } from '@/features/todos/components/PriorityBadge'
import { TypeIcon } from '@/features/todos/components/TypeIcon'

const typeEdgeColors: Record<Todo['type'], string> = {
  story: 'border-l-type-story',
  task: 'border-l-type-task',
  bug: 'border-l-type-bug',
}

const statusLabels: Record<TodoStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

interface BoardTodoCardProps {
  todo: Todo
  onSelect: (todo: Todo) => void
  onMoveToStatus: (todo: Todo, status: TodoStatus) => void
  dragDisabled: boolean
}

export function BoardTodoCard({
  todo,
  onSelect,
  onMoveToStatus,
  dragDisabled,
}: BoardTodoCardProps) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: todo.id,
    disabled: dragDisabled,
    data: { type: 'todo', status: todo.status },
  })

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : undefined,
      }}
      className={`rounded-xl border border-border border-l-4 bg-card p-3 shadow-sm transition-[background-color,border-color,box-shadow] duration-150 hover:border-primary/40 hover:bg-primary-faint/40 hover:shadow-md motion-reduce:transition-none ${typeEdgeColors[todo.type]}`}
    >
      <div className="flex items-start gap-1">
        <button
          ref={setActivatorNodeRef}
          type="button"
          disabled={dragDisabled}
          aria-label={`Move ${todo.key}`}
          className="flex size-7 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelect(todo)}
          aria-label={`Open ${todo.key}: ${todo.title}`}
          className="min-w-0 flex-1 space-y-1 text-left outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="block font-mono text-xs font-medium text-muted-foreground">
            {todo.key}
          </span>
          <span className="line-clamp-2 block text-sm font-medium text-foreground">
            {todo.title}
          </span>
        </button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Change status for ${todo.key}`}
              disabled={dragDisabled}
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {(Object.keys(statusLabels) as TodoStatus[])
              .filter((status) => status !== todo.status)
              .map((status) => (
                <DropdownMenuItem
                  key={status}
                  onSelect={() => onMoveToStatus(todo, status)}
                >
                  Move to {statusLabels[status]}
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <TypeIcon type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <span className="ml-auto">
          <PointsBadge points={todo.storyPoints} />
        </span>
      </div>
    </li>
  )
}

export function BoardTodoDragPreview({ todo }: { todo: Todo }) {
  return (
    <div
      aria-hidden="true"
      className={`w-72 space-y-3 rounded-xl border border-primary/40 border-l-4 bg-card p-3 shadow-lg ${typeEdgeColors[todo.type]}`}
    >
      <div>
        <span className="block font-mono text-xs font-medium text-muted-foreground">
          {todo.key}
        </span>
        <span className="line-clamp-2 block text-sm font-medium text-foreground">
          {todo.title}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <TypeIcon type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <span className="ml-auto">
          <PointsBadge points={todo.storyPoints} />
        </span>
      </div>
    </div>
  )
}
