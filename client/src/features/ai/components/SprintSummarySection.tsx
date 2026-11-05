import { isValid, format } from 'date-fns'
import ReactMarkdown from 'react-markdown'
import { Button } from '@/components/ui/button'
import { AiErrorState } from '@/features/ai/components/AiErrorState'
import { AiLoadingState } from '@/features/ai/components/AiLoadingState'
import { useGenerateSprintSummary } from '@/features/ai/hooks/useAi'
import type { Sprint } from '@/types/api'

interface SprintSummarySectionProps {
  sprint: Sprint
}

function formatGeneratedAt(value: string) {
  const date = new Date(value)
  return isValid(date) ? format(date, 'MMM d, yyyy · h:mm a') : value
}

export function SprintSummarySection({ sprint }: SprintSummarySectionProps) {
  const summaryMutation = useGenerateSprintSummary(sprint.id)

  if (sprint.status === 'planned') return null

  const summary = summaryMutation.data?.summary ?? sprint.summary
  const generateSummary = () => summaryMutation.mutate()

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">AI Summary</h2>
        <Button
          type="button"
          variant={summary ? 'outline' : 'default'}
          onClick={generateSummary}
          disabled={summaryMutation.isPending}
        >
          {summaryMutation.isPending
            ? 'Summarizing…'
            : summary
              ? 'Regenerate'
              : 'Summarize'}
        </Button>
      </div>

      {summaryMutation.isPending ? (
        <AiLoadingState label="Generating sprint summary…" />
      ) : null}
      {summaryMutation.isError ? (
        <AiErrorState
          error={summaryMutation.error}
          onRetry={generateSummary}
          retryDisabled={summaryMutation.isPending}
        />
      ) : null}

      {summary ? (
        <div className="space-y-3 text-sm text-secondary-foreground [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-6 [&_ul]:space-y-1">
          <ReactMarkdown>{summary.content}</ReactMarkdown>
          <p className="text-xs text-muted-foreground">
            Generated {formatGeneratedAt(summary.generatedAt)}
          </p>
        </div>
      ) : !summaryMutation.isPending && !summaryMutation.isError ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
          No AI summary is available for this sprint yet.
        </p>
      ) : null}

      <p className="text-center text-xs text-muted-foreground">
        AI can make mistakes. Review before saving.
      </p>
    </section>
  )
}
