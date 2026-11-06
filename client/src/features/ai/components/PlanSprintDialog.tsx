import { useState, type FormEvent } from 'react'
import { AlertTriangle, Sparkles } from 'lucide-react'
import { useToast } from '@/components/toast-context'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { AiDisclaimer } from '@/features/ai/components/AiDisclaimer'
import { AiErrorState } from '@/features/ai/components/AiErrorState'
import { AiLoadingState } from '@/features/ai/components/AiLoadingState'
import { usePlanSprint } from '@/features/ai/hooks/useAi'
import { useBacklog } from '@/features/backlog/hooks/useBacklog'
import { useCreateSprint } from '@/features/sprints/hooks/useSprints'

interface PlanSprintDialogProps {
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PlanSprintDialog({
  projectId,
  open,
  onOpenChange,
}: PlanSprintDialogProps) {
  const [capacity, setCapacity] = useState('30')
  const [focus, setFocus] = useState('')
  const [plan, setPlan] = useState<{
    goal: string
    todoIds: string[]
    reasoning: string
    omittedTodoCount: number
  } | null>(null)
  const [selectedTodoIds, setSelectedTodoIds] = useState<string[]>([])
  const backlogQuery = useBacklog(open ? projectId : undefined)
  const planMutation = usePlanSprint(projectId)
  const createSprintMutation = useCreateSprint(projectId)
  const showToast = useToast()

  const parsedCapacity = capacity.trim() === '' ? undefined : Number(capacity)
  const capacityIsValid =
    parsedCapacity !== undefined &&
    Number.isInteger(parsedCapacity) &&
    parsedCapacity >= 1 &&
    parsedCapacity <= 200
  const isBusy = planMutation.isPending || createSprintMutation.isPending
  const backlogTodos = backlogQuery.data ?? []
  const backlogTodoById = new Map(backlogTodos.map((todo) => [todo.id, todo]))
  const suggestedTodos = (plan?.todoIds ?? [])
    .map((todoId) => backlogTodoById.get(todoId))
    .filter((todo) => todo !== undefined)
  const selectedTodos = suggestedTodos.filter((todo) => selectedTodoIds.includes(todo.id))
  const totalPoints = selectedTodos.reduce(
    (total, todo) => total + (todo.storyPoints ?? 0),
    0,
  )
  const isOverCapacity = capacityIsValid && totalPoints > (parsedCapacity ?? 0)
  const canSuggest =
    capacityIsValid &&
    !backlogQuery.isPending &&
    !backlogQuery.isError &&
    backlogTodos.length > 0 &&
    !isBusy

  const requestPlan = (requestCapacity: number) => {
    setPlan(null)
    setSelectedTodoIds([])
    createSprintMutation.reset()
    planMutation.mutate(
      {
        capacity: requestCapacity,
        ...(focus.trim() ? { focus: focus.trim() } : {}),
      },
      {
        onSuccess: (response) => {
          const todoIds = [...new Set(response.todoIds)].filter((todoId) =>
            backlogTodoById.has(todoId),
          )
          setPlan({
            goal: response.goal,
            todoIds,
            reasoning: response.reasoning,
            omittedTodoCount: response.todoIds.length - todoIds.length,
          })
          setSelectedTodoIds(todoIds)
        },
      },
    )
  }

  const handleSuggest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSuggest || parsedCapacity === undefined) return
    requestPlan(parsedCapacity)
  }

  const resetDialog = () => {
    setCapacity('30')
    setFocus('')
    setPlan(null)
    setSelectedTodoIds([])
    planMutation.reset()
    createSprintMutation.reset()
  }

  const closeDialog = () => {
    resetDialog()
    onOpenChange(false)
  }

  const handleCreateSprint = () => {
    if (!plan || isBusy) return
    createSprintMutation.mutate(
      {
        goal: plan.goal.trim(),
        todoIds: selectedTodoIds,
      },
      {
        onSuccess: (sprint) => {
          showToast({
            message: `${sprint.name} created with ${selectedTodoIds.length} ${selectedTodoIds.length === 1 ? 'todo' : 'todos'}.`,
            tone: 'success',
          })
          closeDialog()
        },
      },
    )
  }

  const retry = () => {
    if (createSprintMutation.isError) {
      handleCreateSprint()
      return
    }

    if (
      capacityIsValid &&
      parsedCapacity !== undefined &&
      backlogTodos.length > 0 &&
      !backlogQuery.isError
    ) {
      requestPlan(parsedCapacity)
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isBusy) return
    if (!nextOpen) resetDialog()
    onOpenChange(nextOpen)
  }

  const selectTodo = (todoId: string, selected: boolean) => {
    setSelectedTodoIds((current) =>
      selected
        ? current.includes(todoId)
          ? current
          : [...current, todoId]
        : current.filter((id) => id !== todoId),
    )
  }

  const selectAll = () => {
    if (selectedTodoIds.length === suggestedTodos.length) {
      setSelectedTodoIds([])
    } else {
      setSelectedTodoIds(suggestedTodos.map((todo) => todo.id))
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[min(100vw-2rem,60rem)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border bg-background-subtle px-6 py-5">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles aria-hidden="true" className="size-5 text-primary" />
            Plan sprint with AI
          </DialogTitle>
          <DialogDescription>
            Choose a capacity and review the suggested backlog todos before creating a
            sprint.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <form
            onSubmit={handleSuggest}
            className="grid gap-3 md:grid-cols-[10rem_minmax(0,1fr)_auto] md:items-end"
          >
            <div className="space-y-2">
              <label htmlFor="plan-sprint-capacity" className="text-sm font-medium">
                Capacity (story points)
              </label>
              <Input
                id="plan-sprint-capacity"
                type="number"
                min={1}
                max={200}
                step={1}
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                disabled={isBusy}
                aria-invalid={!capacityIsValid}
                aria-describedby={
                  !capacityIsValid ? 'plan-sprint-capacity-error' : undefined
                }
              />
              {!capacityIsValid ? (
                <p
                  id="plan-sprint-capacity-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  Enter a whole number from 1 to 200.
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <label htmlFor="plan-sprint-focus" className="text-sm font-medium">
                Focus / goal (optional)
              </label>
              <Input
                id="plan-sprint-focus"
                value={focus}
                maxLength={300}
                placeholder="e.g. finish user profile"
                onChange={(event) => setFocus(event.target.value)}
                disabled={isBusy}
              />
            </div>
            <Button type="submit" disabled={!canSuggest}>
              <Sparkles aria-hidden="true" />
              {planMutation.isPending ? 'Suggesting…' : 'Suggest plan'}
            </Button>
          </form>

          {!backlogQuery.isPending &&
          !backlogQuery.isError &&
          backlogTodos.length === 0 ? (
            <div
              role="status"
              className="rounded-lg border border-border bg-background-subtle p-4 text-sm text-muted-foreground"
            >
              Your backlog is empty. Add todos to the backlog before planning a sprint.
            </div>
          ) : null}
          {backlogQuery.isError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-danger-soft p-4"
            >
              <p className="text-sm text-destructive">
                {backlogQuery.error instanceof Error
                  ? backlogQuery.error.message
                  : 'Unable to load backlog todos.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void backlogQuery.refetch()}
                disabled={backlogQuery.isFetching || isBusy}
              >
                Try again
              </Button>
            </div>
          ) : null}
          {backlogQuery.isPending ? <AiLoadingState label="Loading backlog…" /> : null}
          {planMutation.isPending ? <AiLoadingState label="Planning sprint…" /> : null}
          {planMutation.isError && !plan ? (
            <AiErrorState
              error={planMutation.error}
              onRetry={retry}
              retryDisabled={!capacityIsValid || backlogTodos.length === 0 || isBusy}
            />
          ) : null}

          {plan ? (
            <section className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="suggested-sprint-goal" className="text-sm font-medium">
                  Suggested sprint goal
                </label>
                <Input
                  id="suggested-sprint-goal"
                  value={plan.goal}
                  maxLength={300}
                  onChange={(event) =>
                    setPlan((current) =>
                      current ? { ...current, goal: event.target.value } : current,
                    )
                  }
                  disabled={isBusy}
                />
              </div>

              {plan.omittedTodoCount > 0 ? (
                <p role="status" className="text-sm text-foreground">
                  {plan.omittedTodoCount}{' '}
                  {plan.omittedTodoCount === 1
                    ? 'suggested todo is'
                    : 'suggested todos are'}{' '}
                  no longer in the backlog and{' '}
                  {plan.omittedTodoCount === 1 ? 'was' : 'were'} omitted.
                </p>
              ) : null}

              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,1fr)]">
                <section aria-label="Suggested backlog todos" className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-medium">Suggested backlog todos</h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={selectAll}
                      disabled={isBusy || suggestedTodos.length === 0}
                    >
                      {selectedTodos.length === suggestedTodos.length
                        ? 'Select none'
                        : 'Select all'}
                    </Button>
                  </div>
                  {suggestedTodos.length > 0 ? (
                    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                      {suggestedTodos.map((todo) => (
                        <li key={todo.id} className="flex items-center gap-3 px-3 py-2.5 transition-colors duration-150 hover:bg-primary-faint/40 motion-reduce:transition-none">
                          <input
                            type="checkbox"
                            aria-label={`Include ${todo.key}: ${todo.title}`}
                            checked={selectedTodoIds.includes(todo.id)}
                            onChange={(event) =>
                              selectTodo(todo.id, event.target.checked)
                            }
                            disabled={isBusy}
                            className="size-4 shrink-0 accent-primary"
                          />
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {todo.key}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {todo.title}
                          </span>
                          <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                            {todo.storyPoints === null
                              ? 'No points'
                              : `${todo.storyPoints} pts`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-lg border border-border bg-background-subtle p-4 text-sm text-muted-foreground">
                      No backlog todos were suggested. You can create a sprint without
                      todos, or suggest another plan.
                    </p>
                  )}
                  <div
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${
                      isOverCapacity
                        ? 'border-input bg-muted text-foreground'
                        : 'border-border bg-background-subtle text-muted-foreground'
                    }`}
                    aria-live="polite"
                  >
                    <span className="flex items-center gap-2">
                      {isOverCapacity ? (
                        <AlertTriangle aria-hidden="true" className="size-4" />
                      ) : null}
                      Total
                    </span>
                    <span className="font-medium">
                      {totalPoints} / {parsedCapacity} pts
                    </span>
                  </div>
                  {isOverCapacity ? (
                    <p role="status" className="text-xs text-foreground">
                      Selected todos exceed the sprint capacity.
                    </p>
                  ) : null}
                </section>

                <section className="space-y-2">
                  <h3 className="text-sm font-medium">Why this plan?</h3>
                  <div className="min-h-40 whitespace-pre-wrap rounded-lg border border-border bg-muted p-4 text-sm leading-6 text-muted-foreground">
                    {plan.reasoning}
                  </div>
                </section>
              </div>
            </section>
          ) : null}

          {createSprintMutation.isPending ? (
            <AiLoadingState label="Creating sprint…" />
          ) : null}
          {createSprintMutation.isError ? (
            <AiErrorState
              error={createSprintMutation.error}
              onRetry={retry}
              retryDisabled={!plan || !plan.goal.trim() || isBusy}
            />
          ) : null}
          <AiDisclaimer />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-input bg-background-subtle px-6 py-4">
          <span className="text-sm text-muted-foreground">{totalPoints} pts total</span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateSprint}
              disabled={!plan || !plan.goal.trim() || isBusy}
            >
              {createSprintMutation.isPending
                ? 'Creating…'
                : `Create sprint with ${selectedTodoIds.length} ${selectedTodoIds.length === 1 ? 'todo' : 'todos'}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
