import type { SprintStatus } from '@/types/api'

const statusDetails: Record<SprintStatus, { label: string; className: string }> = {
  planned: {
    label: 'Planned',
    className: 'border-border bg-background-subtle text-secondary-foreground',
  },
  active: {
    label: 'Active',
    className: 'border-primary/30 bg-primary-soft text-primary',
  },
  completed: {
    label: 'Completed',
    className: 'border-success/30 bg-background-subtle text-success',
  },
}

export function SprintStatusBadge({ status }: { status: SprintStatus }) {
  const { label, className } = statusDetails[status]

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  )
}
