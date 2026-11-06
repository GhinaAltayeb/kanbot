import { AlertTriangle, ArrowDown, ChevronUp, Minus } from 'lucide-react'
import type { TodoPriority } from '@/types/api'

const priorityDetails: Record<
  TodoPriority,
  { label: string; className: string; Icon: typeof AlertTriangle }
> = {
  urgent: {
    label: 'Urgent',
    className:
      'border-priority-urgent/30 bg-priority-urgent-surface text-priority-urgent-foreground',
    Icon: AlertTriangle,
  },
  high: {
    label: 'High',
    className: 'border-priority-high/30 bg-priority-high-surface text-priority-high-foreground',
    Icon: ChevronUp,
  },
  medium: {
    label: 'Medium',
    className: 'border-border bg-muted text-muted-foreground',
    Icon: Minus,
  },
  low: {
    label: 'Low',
    className: 'border-border bg-muted text-muted-foreground',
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
