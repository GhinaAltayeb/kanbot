import { GripVertical, MoreHorizontal } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Sprint, Todo } from '@/types/api'
import { PointsBadge } from '@/features/todos/components/PointsBadge'
import { PriorityBadge } from '@/features/todos/components/PriorityBadge'
import { TypeIcon } from '@/features/todos/components/TypeIcon'

interface TodoRowProps {
  todo: Todo
  sprints: Sprint[]
  onSelect: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onMoveTodo: (
    todo: Todo,
    targetSprintId: string | null,
    placement: 'up' | 'down' | 'top' | 'bottom',
  ) => void
  dragDisabled?: boolean
}

export function TodoRow({
  todo,
  sprints,
  onSelect,
  onDelete,
  onMoveTodo,
  dragDisabled = false,
}: TodoRowProps) {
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
    data: { type: 'todo', todo, sprintId: todo.sprintId },
  })
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : undefined,
      }}
      className="flex items-center gap-2 px-2 md:px-4"
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        disabled={dragDisabled}
        aria-label={`Move ${todo.key}`}
        className="flex size-8 shrink-0 touch-none items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => onSelect(todo)}
        aria-label={`Edit ${todo.key}: ${todo.title}`}
        className="grid min-w-0 flex-1 gap-2 py-4 text-left outline-none focus-visible:rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring md:grid-cols-[5rem_minmax(0,1fr)_auto_auto_auto] md:items-center"
      >
        <span className="font-mono text-xs font-medium text-muted-foreground">
          {todo.key}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{todo.title}</p>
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
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 md:hidden">
            <TypeIcon type={todo.type} />
            <PriorityBadge priority={todo.priority} />
            <PointsBadge points={todo.storyPoints} />
          </div>
        </div>
        <div className="hidden md:contents">
          <TypeIcon type={todo.type} />
          <PriorityBadge priority={todo.priority} />
          <PointsBadge points={todo.storyPoints} />
        </div>
      </button>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${todo.key}`}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <MoreHorizontal aria-hidden="true" className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => onMoveTodo(todo, todo.sprintId, 'up')}>
            Move up
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onMoveTodo(todo, todo.sprintId, 'down')}>
            Move down
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {sprints
            .filter((sprint) => sprint.status === 'planned' || sprint.status === 'active')
            .map((sprint) => (
              <DropdownMenuItem
                key={sprint.id}
                disabled={todo.sprintId === sprint.id}
                onSelect={() => onMoveTodo(todo, sprint.id, 'bottom')}
              >
                Move to {sprint.name}
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem
            disabled={todo.sprintId === null}
            onSelect={() => onMoveTodo(todo, null, 'bottom')}
          >
            Move to backlog
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive data-[highlighted]:bg-danger-soft data-[highlighted]:text-destructive"
            onSelect={() => onDelete(todo)}
          >
            Delete todo
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}

export function TodoDragPreview({ todo }: { todo: Todo }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-lg">
      <GripVertical aria-hidden="true" className="size-4 text-muted-foreground" />
      <span className="font-mono text-xs font-medium text-muted-foreground">
        {todo.key}
      </span>
      <span className="max-w-80 truncate text-sm font-medium text-foreground">
        {todo.title}
      </span>
      <TypeIcon type={todo.type} />
      <PriorityBadge priority={todo.priority} />
      <PointsBadge points={todo.storyPoints} />
    </div>
  )
}
