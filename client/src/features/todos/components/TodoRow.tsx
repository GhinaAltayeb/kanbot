import { MoreHorizontal } from 'lucide-react'
import type { Todo } from '@/types/api'
import { PointsBadge } from '@/features/todos/components/PointsBadge'
import { PriorityBadge } from '@/features/todos/components/PriorityBadge'
import { TypeIcon } from '@/features/todos/components/TypeIcon'

interface TodoRowProps {
  todo: Todo
  onSelect: (todo: Todo) => void
  onDelete?: (todo: Todo) => void
}

export function TodoRow({ todo, onSelect, onDelete }: TodoRowProps) {
  return (
    <li className="flex items-center gap-2 px-2 sm:px-4">
      <button
        type="button"
        onClick={() => onSelect(todo)}
        aria-label={`Edit ${todo.key}: ${todo.title}`}
        className="grid min-w-0 flex-1 gap-3 py-4 text-left outline-none focus-visible:rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring sm:grid-cols-[5.5rem_minmax(0,1fr)_auto_auto_auto] sm:items-center"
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
        </div>
        <TypeIcon type={todo.type} />
        <PriorityBadge priority={todo.priority} />
        <PointsBadge points={todo.storyPoints} />
      </button>
      {onDelete ? (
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
                onDelete(todo)
              }}
            >
              Delete todo
            </button>
          </div>
        </details>
      ) : null}
    </li>
  )
}
