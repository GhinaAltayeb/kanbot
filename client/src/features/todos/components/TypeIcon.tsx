import { BookOpen, Bug, CheckSquare } from 'lucide-react'
import type { TodoType } from '@/types/api'

const typeDetails: Record<
  TodoType,
  { label: string; Icon: typeof BookOpen; className: string }
> = {
  story: {
    label: 'Story',
    Icon: BookOpen,
    className: 'border-type-story/30 bg-type-story-surface text-type-story-foreground',
  },
  task: {
    label: 'Task',
    Icon: CheckSquare,
    className: 'border-type-task/30 bg-type-task-surface text-type-task-foreground',
  },
  bug: {
    label: 'Bug',
    Icon: Bug,
    className: 'border-type-bug/30 bg-type-bug-surface text-type-bug-foreground',
  },
}

export function TypeIcon({ type }: { type: TodoType }) {
  const { label, Icon, className } = typeDetails[type]

  return (
    <span
      aria-label={`Type: ${label}`}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  )
}
