import { CalendarDays, CircleCheck, Play } from 'lucide-react'
import type { SprintStatus } from '@/types/api'

const statusDetails: Record<
  SprintStatus,
  { label: string; className: string; Icon: typeof CalendarDays }
> = {
  planned: {
    label: 'Planned',
    className: 'border-border bg-muted text-muted-foreground',
    Icon: CalendarDays,
  },
  active: {
    label: 'Active',
    className: 'border-primary/30 bg-primary-faint text-primary',
    Icon: Play,
  },
  completed: {
    label: 'Completed',
    className: 'border-status-done/30 bg-status-done-surface text-status-done-foreground',
    Icon: CircleCheck,
  },
}

export function SprintStatusBadge({ status }: { status: SprintStatus }) {
  const { label, className, Icon } = statusDetails[status]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  )
}
