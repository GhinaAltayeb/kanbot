import { LoaderCircle } from 'lucide-react'

interface AiLoadingStateProps {
  label?: string
}

export function AiLoadingState({ label = 'Thinking...' }: AiLoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 text-sm text-muted-foreground"
    >
      <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      <span>{label}</span>
    </div>
  )
}
