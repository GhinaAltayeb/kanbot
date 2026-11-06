import { LoaderCircle } from 'lucide-react'
import { cn } from 'cn'

export function Spinner({
  label = 'Loading',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <span
      role="status"
      className={cn('inline-flex items-center gap-2 text-sm text-primary', className)}
    >
      <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
