import { Button } from '@/components/ui/button'

interface RetryErrorStateProps {
  message: string
  onRetry: () => void
  retrying?: boolean
}

export function RetryErrorState({
  message,
  onRetry,
  retrying = false,
}: RetryErrorStateProps) {
  return (
    <section
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
    >
      <p className="text-sm text-destructive">{message}</p>
      <Button type="button" variant="outline" onClick={onRetry} disabled={retrying}>
        {retrying ? 'Retrying…' : 'Try again'}
      </Button>
    </section>
  )
}
