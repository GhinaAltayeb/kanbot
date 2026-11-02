import { BookOpen, Bug, CheckSquare } from 'lucide-react'
import type { TodoType } from '@/types/api'

const typeDetails: Record<TodoType, { label: string; Icon: typeof BookOpen }> = {
  story: { label: 'Story', Icon: BookOpen },
  task: { label: 'Task', Icon: CheckSquare },
  bug: { label: 'Bug', Icon: Bug },
}

export function TypeIcon({ type }: { type: TodoType }) {
  const { label, Icon } = typeDetails[type]

  return (
    <span
      aria-label={`Type: ${label}`}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-secondary-foreground"
    >
      <Icon aria-hidden="true" className="size-3.5 text-muted-foreground" />
      {label}
    </span>
  )
}
