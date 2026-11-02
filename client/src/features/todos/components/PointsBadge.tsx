export function PointsBadge({ points }: { points: number | null }) {
  return (
    <span
      aria-label={points === null ? 'No story points' : `${points} story points`}
      className="inline-flex min-w-14 justify-center rounded-full bg-background-subtle px-2 py-1 text-xs font-medium text-secondary-foreground"
    >
      {points === null ? 'No points' : `${points} pts`}
    </span>
  )
}
