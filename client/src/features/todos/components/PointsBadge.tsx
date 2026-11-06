import { Hash } from 'lucide-react'

export function PointsBadge({ points }: { points: number | null }) {
  return (
    <span
      aria-label={points === null ? 'No story points' : `${points} story points`}
      className="inline-flex min-w-14 items-center justify-center gap-1 rounded-full border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
    >
      <Hash aria-hidden="true" className="size-3.5" />
      {points === null ? 'No points' : `${points} pts`}
    </span>
  )
}
