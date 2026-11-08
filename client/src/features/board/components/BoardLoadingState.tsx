import type { TodoStatus } from '@/types/api'

const boardStatuses: TodoStatus[] = ['todo', 'in_progress', 'in_review', 'done']

export function BoardLoadingState() {
  return (
    <div aria-label="Loading active sprint board" aria-busy="true" className="space-y-6">
      <div className="animate-pulse space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="h-6 w-40 rounded bg-muted" />
        <div className="h-4 w-72 max-w-full rounded bg-muted" />
        <div className="h-2 w-full rounded-full bg-muted" />
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[42rem] gap-4 md:grid-cols-2 xl:grid-cols-4 xl:min-w-0">
          {boardStatuses.map((status) => (
            <div
              key={status}
              className="min-h-72 animate-pulse space-y-3 rounded-xl bg-background-subtle p-3"
            >
              <div className="h-5 w-28 rounded bg-muted" />
              <div className="h-24 rounded-lg bg-card" />
              <div className="h-24 rounded-lg bg-card" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
