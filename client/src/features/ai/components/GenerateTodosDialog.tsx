import { useState, type FormEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { AiErrorState } from '@/features/ai/components/AiErrorState'
import { AiDisclaimer } from '@/features/ai/components/AiDisclaimer'
import { AiLoadingState } from '@/features/ai/components/AiLoadingState'
import { useGenerateTodos } from '@/features/ai/hooks/useAi'
import * as todosApi from '@/api/todos'
import type { CreateTodoRequest, DraftTodo, StoryPoints } from '@/types/api'
import { STORY_POINTS, TODO_PRIORITIES, TODO_TYPES } from '@/types/api'
import { queryKeys } from '@/lib/query-keys'

interface GenerateTodosDialogProps {
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface SelectedDraft extends DraftTodo {
  selected: boolean
}

function getStoryPoints(value: string): StoryPoints | null {
  return STORY_POINTS.find((points) => String(points) === value) ?? null
}

export function GenerateTodosDialog({
  projectId,
  open,
  onOpenChange,
}: GenerateTodosDialogProps) {
  const [prompt, setPrompt] = useState('')
  const [count, setCount] = useState('5')
  const [drafts, setDrafts] = useState<SelectedDraft[]>([])
  const queryClient = useQueryClient()
  const showToast = useToast()
  const generateMutation = useGenerateTodos(projectId)

  const saveMutation = useMutation({
    mutationFn: (todos: CreateTodoRequest[]) =>
      todosApi.createTodosInBulk(projectId, { todos }),
    onSuccess: async (_response, todos) => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.todos.backlogPrefix(projectId),
      })
      showToast({
        message: `Added ${todos.length} ${todos.length === 1 ? 'todo' : 'todos'} to the backlog.`,
        tone: 'success',
      })
    },
  })

  const parsedCount = count.trim() === '' ? undefined : Number(count)
  const isCountValid =
    parsedCount === undefined ||
    (Number.isInteger(parsedCount) && parsedCount >= 1 && parsedCount <= 10)
  const selectedDrafts = drafts.filter((draft) => draft.selected)
  const canSave =
    selectedDrafts.length > 0 &&
    selectedDrafts.every((draft) => draft.title.trim().length > 0)
  const isBusy = generateMutation.isPending || saveMutation.isPending

  const handleGenerate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!prompt.trim() || !isCountValid || isBusy) return

    setDrafts([])
    saveMutation.reset()
    generateMutation.mutate(
      {
        prompt: prompt.trim(),
        ...(parsedCount === undefined ? {} : { count: parsedCount }),
      },
      {
        onSuccess: (response) => {
          setDrafts(response.todos.map((todo) => ({ ...todo, selected: true })))
          saveMutation.reset()
        },
      },
    )
  }

  const handleSave = () => {
    if (!canSave || isBusy) return

    const todos: CreateTodoRequest[] = selectedDrafts.map((draft) => ({
      title: draft.title.trim(),
      description: draft.description,
      type: draft.type,
      priority: draft.priority,
      storyPoints: draft.storyPoints,
      status: 'todo',
      sprintId: null,
    }))

    saveMutation.mutate(todos, {
      onSuccess: () => {
        onOpenChange(false)
        setPrompt('')
        setCount('5')
        setDrafts([])
        generateMutation.reset()
        saveMutation.reset()
      },
    })
  }

  const updateDraft = (index: number, patch: Partial<SelectedDraft>) => {
    setDrafts((currentDrafts) =>
      currentDrafts.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, ...patch } : draft,
      ),
    )
  }

  const retry = () => {
    if (saveMutation.isError) {
      handleSave()
      return
    }

    if (prompt.trim() && isCountValid) {
      generateMutation.mutate({
        prompt: prompt.trim(),
        ...(parsedCount === undefined ? {} : { count: parsedCount }),
      })
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isBusy) return
    onOpenChange(nextOpen)
  }

  const hasGenerationError = generateMutation.isError && drafts.length === 0
  const hasSaveError = saveMutation.isError

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[min(100vw-2rem,58rem)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border bg-background-subtle px-6 py-5">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles aria-hidden="true" className="size-5 text-primary" />
            Generate todos with AI
          </DialogTitle>
          <DialogDescription>
            Describe a feature and review the draft todos before adding them.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <form onSubmit={handleGenerate} className="space-y-3">
            <div className="space-y-2">
              <label htmlFor="generate-todos-prompt" className="text-sm font-medium">
                Describe the feature
              </label>
              <textarea
                id="generate-todos-prompt"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Describe the feature… e.g. 'User profile page with avatar upload'"
                maxLength={2000}
                rows={4}
                disabled={isBusy}
                className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              />
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="w-32 space-y-2">
                <label htmlFor="generate-todos-count" className="text-sm font-medium">
                  Count (optional)
                </label>
                <Input
                  id="generate-todos-count"
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  value={count}
                  onChange={(event) => setCount(event.target.value)}
                  disabled={isBusy}
                  aria-invalid={!isCountValid}
                />
                {!isCountValid ? (
                  <p role="alert" className="text-xs text-destructive">
                    Enter a whole number from 1 to 10.
                  </p>
                ) : null}
              </div>
              <Button
                type="submit"
                disabled={prompt.trim().length < 3 || !isCountValid || isBusy}
              >
                <Sparkles aria-hidden="true" />
                {generateMutation.isPending ? 'Generating…' : 'Generate'}
              </Button>
            </div>
          </form>

          <p className="text-xs text-muted-foreground">
            Drafts are not saved until you add them.
          </p>

          {generateMutation.isPending ? (
            <AiLoadingState label="Generating draft todos…" />
          ) : null}
          {hasGenerationError ? (
            <AiErrorState
              error={generateMutation.error}
              onRetry={retry}
              retryDisabled={isBusy || prompt.trim().length < 3 || !isCountValid}
            />
          ) : null}

          {drafts.length > 0 ? (
            <section aria-label="Suggested todos" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <h3 className="text-base font-semibold">
                  Suggested todos ({drafts.length})
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => {
                    const selectAll = drafts.some((draft) => !draft.selected)
                    setDrafts((currentDrafts) =>
                      currentDrafts.map((draft) => ({
                        ...draft,
                        selected: selectAll,
                      })),
                    )
                  }}
                >
                  {drafts.every((draft) => draft.selected) ? 'Select none' : 'Select all'}
                </Button>
              </div>

              <div className="hidden grid-cols-[2rem_minmax(10rem,1fr)_8rem_8rem_6rem] gap-3 px-3 text-xs text-muted-foreground md:grid">
                <span aria-hidden="true" />
                <span>Title</span>
                <span>Type</span>
                <span>Priority</span>
                <span>Points</span>
              </div>
              <ul className="space-y-2">
                {drafts.map((draft, index) => (
                  <li
                    key={`${draft.title}-${index}`}
                    className="grid gap-3 rounded-xl border border-border bg-card p-3 transition-colors duration-150 hover:border-primary/30 hover:bg-primary-faint/40 motion-reduce:transition-none md:grid-cols-[2rem_minmax(10rem,1fr)_8rem_8rem_6rem] md:items-center"
                  >
                    <input
                      type="checkbox"
                      aria-label={`Add ${draft.title || `suggested todo ${index + 1}`}`}
                      checked={draft.selected}
                      disabled={isBusy}
                      onChange={(event) =>
                        updateDraft(index, { selected: event.target.checked })
                      }
                      className="size-4 accent-primary"
                    />
                    <Input
                      aria-label={`Todo ${index + 1} title`}
                      value={draft.title}
                      maxLength={200}
                      disabled={isBusy}
                      onChange={(event) =>
                        updateDraft(index, { title: event.target.value })
                      }
                      className="bg-card"
                    />
                    <Select
                      value={draft.type}
                      disabled={isBusy}
                      onValueChange={(value) => {
                        const type = TODO_TYPES.find((item) => item === value)
                        if (type) updateDraft(index, { type })
                      }}
                    >
                      <SelectTrigger aria-label={`Todo ${index + 1} type`}>
                        <span className="capitalize">{draft.type}</span>
                      </SelectTrigger>
                      <SelectContent>
                        {TODO_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            <span className="capitalize">{type}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={draft.priority}
                      disabled={isBusy}
                      onValueChange={(value) => {
                        const priority = TODO_PRIORITIES.find((item) => item === value)
                        if (priority) {
                          updateDraft(index, { priority })
                        }
                      }}
                    >
                      <SelectTrigger aria-label={`Todo ${index + 1} priority`}>
                        <span className="capitalize">{draft.priority}</span>
                      </SelectTrigger>
                      <SelectContent>
                        {TODO_PRIORITIES.map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            <span className="capitalize">{priority}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={
                        draft.storyPoints === null ? 'none' : String(draft.storyPoints)
                      }
                      disabled={isBusy}
                      onValueChange={(value) =>
                        updateDraft(index, { storyPoints: getStoryPoints(value) })
                      }
                    >
                      <SelectTrigger aria-label={`Todo ${index + 1} points`}>
                        <span>
                          {draft.storyPoints === null
                            ? 'None'
                            : `${draft.storyPoints} pts`}
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {STORY_POINTS.map((points) => (
                          <SelectItem key={points} value={String(points)}>
                            {points}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                {drafts
                  .filter((draft) => draft.selected)
                  .reduce((total, draft) => total + (draft.storyPoints ?? 0), 0)}{' '}
                points selected
              </p>
            </section>
          ) : null}

          {saveMutation.isPending ? (
            <AiLoadingState label="Adding todos to the backlog…" />
          ) : null}
          {hasSaveError ? (
            <AiErrorState
              error={saveMutation.error}
              onRetry={retry}
              retryDisabled={isBusy || !canSave}
            />
          ) : null}

          <AiDisclaimer />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-input bg-background-subtle px-6 py-4">
          <span className="text-sm text-muted-foreground">
            {drafts
              .filter((draft) => draft.selected)
              .reduce((total, draft) => total + (draft.storyPoints ?? 0), 0)}{' '}
            pts total
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} disabled={!canSave || isBusy}>
              {saveMutation.isPending
                ? 'Adding…'
                : `Add ${selectedDrafts.length} selected to backlog`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
