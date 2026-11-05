import { Button } from '@/components/ui/button'
import { ApiError } from '@/api/client'

interface AiErrorStateProps {
  error: unknown
  onRetry: () => void
  retryDisabled?: boolean
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 502 && error.code === 'AI_ERROR') return error.message
    if (error.status === 429 && error.code === 'RATE_LIMITED') return error.message
    return error.message
  }

  if (error instanceof Error) return error.message
  return 'The AI request failed. Please try again.'
}

export function AiErrorState({
  error,
  onRetry,
  retryDisabled = false,
}: AiErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-danger-soft p-3 text-sm text-destructive"
    >
      <p>{getErrorMessage(error)}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
        disabled={retryDisabled}
      >
        Try again
      </Button>
    </div>
  )
}
