import { AlertTriangle, ArrowDown, ChevronUp, Minus } from 'lucide-react'
import type { TodoPriority } from '@/types/api'

const priorityDetails: Record<
  TodoPriority,
  { label: string; className: string; Icon: typeof AlertTriangle }
> = {
  urgent: {
    label: 'Urgent',
    className: 'border-destructive/30 bg-danger-soft text-destructive',
    Icon: AlertTriangle,
  },
  high: {
    label: 'High',
    className: 'border-high-priority/30 bg-background-subtle text-high-priority',
    Icon: ChevronUp,
  },
  medium: {
    label: 'Medium',
    className: 'border-border bg-secondary text-secondary-foreground',
    Icon: Minus,
  },
  low: {
    label: 'Low',
    className: 'border-border bg-background-subtle text-muted-foreground',
    Icon: ArrowDown,
  },
}

export function PriorityBadge({ priority }: { priority: TodoPriority }) {
  const { label, className, Icon } = priorityDetails[priority]

  return (
    <span
      aria-label={`Priority: ${label}`}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  )
}
