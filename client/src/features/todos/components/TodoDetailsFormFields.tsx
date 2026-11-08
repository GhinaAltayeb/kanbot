import { useState } from 'react'
import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { LoaderCircle, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { useAiChatStore } from '@/features/ai/ai-chat-store'
import { AiDisclaimer } from '@/features/ai/components/AiDisclaimer'
import { AiErrorState } from '@/features/ai/components/AiErrorState'
import { useSendAiChat } from '@/features/ai/hooks/useAi'
import type { TodoDetailsFormValues, TodoDetailsValues } from '@/schemas/todo'
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type ChatMessage,
  type Sprint,
  type Todo,
} from '@/types/api'

const statusLabels: Record<Todo['status'], string> = {
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
}

interface TodoDetailsFormFieldsProps {
  todo: Todo
  control: Control<TodoDetailsFormValues, unknown, TodoDetailsValues>
  register: UseFormRegister<TodoDetailsFormValues>
  errors: FieldErrors<TodoDetailsFormValues>
  title?: string
  editableSprints: Sprint[]
  sprintsPending: boolean
  sprintsError: boolean
  formError: string | null
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-xs text-destructive">
      {message}
    </p>
  ) : null
}

export function TodoDetailsFormFields({
  todo,
  control,
  register,
  errors,
  title,
  editableSprints,
  sprintsPending,
  sprintsError,
  formError,
}: TodoDetailsFormFieldsProps) {
  // Watch current form values for use in AI prompts so the AI sees
  // what the user has typed, not just the original saved values.
  const watchedTitle = useWatch({ control, name: 'title' })
  const watchedDescription = useWatch({ control, name: 'description' })
  const watchedType = useWatch({ control, name: 'type' })
  const watchedPriority = useWatch({ control, name: 'priority' })
  const watchedStoryPoints = useWatch({ control, name: 'storyPoints' })

  const projectId = useAiChatStore((state) => state.projectId)
  const messages = useAiChatStore((state) => state.messages)
  const pending = useAiChatStore((state) => state.pending)
  const generation = useAiChatStore((state) => state.generation)
  const addMessage = useAiChatStore((state) => state.addMessage)
  const setPendingForChat = useAiChatStore((state) => state.setPendingForChat)
  const setAssistantOpen = useAiChatStore((state) => state.setAssistantOpen)
  const chatMutation = useSendAiChat()
  const [aiActionError, setAiActionError] = useState<unknown>(null)

  const canSendAi = Boolean(projectId) && !pending

  function dispatchAiMessage(content: string) {
    if (!projectId || pending) return
    const message: ChatMessage = { role: 'user', content }
    const currentGeneration = generation
    setAiActionError(null)
    addMessage(projectId, message)
    setPendingForChat(projectId, currentGeneration, true)
    setAssistantOpen(true)
    chatMutation.mutate(
      { projectId, generation: currentGeneration, messages: [...messages, message] },
      {
        onError: (error) => {
          const s = useAiChatStore.getState()
          if (s.projectId === projectId && s.generation === currentGeneration) {
            setAiActionError(error)
          }
        },
      },
    )
  }

  function handleImprove() {
    const desc = watchedDescription.trim()
    dispatchAiMessage(
      `Please improve the following todo (${todo.key}):\n\n` +
        `Type: ${watchedType} | Priority: ${watchedPriority}` +
        (watchedStoryPoints !== 'none' ? ` | Story points: ${watchedStoryPoints}` : '') +
        `\nTitle: ${watchedTitle}` +
        (desc ? `\n\nCurrent description:\n${desc}` : '\n\n(no description yet)') +
        `\n\nPlease suggest:\n1. A clearer, more actionable title.\n2. A concise description.\n3. Acceptance criteria (3–5 bullet points).`,
    )
  }

  function handleEstimate() {
    const desc = watchedDescription.trim()
    dispatchAiMessage(
      `Please estimate story points for this todo (${todo.key}) using the Fibonacci scale: 1, 2, 3, 5, 8, 13.\n\n` +
        `Type: ${watchedType} | Priority: ${watchedPriority}\n` +
        `Title: ${watchedTitle}\n` +
        (desc ? `Description: ${desc}\n` : '') +
        `\nProvide a single suggested value and a short reason (2–3 sentences).`,
    )
  }

  function handleRetry() {
    if (!projectId || pending) return
    setAiActionError(null)
    const s = useAiChatStore.getState()
    setPendingForChat(projectId, s.generation, true)
    chatMutation.mutate(
      { projectId, generation: s.generation, messages: s.messages },
      { onError: (error) => setAiActionError(error) },
    )
  }

  return (
    <div className="grid gap-6 px-6 py-5 md:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.8fr)]">
      <div className="space-y-4">
        <label className="block space-y-1.5 text-sm font-medium">
          Title
          <Input
            autoFocus
            maxLength={200}
            aria-invalid={Boolean(errors.title)}
            {...register('title')}
          />
          <FieldError message={errors.title?.message} />
          <p className="text-xs text-muted-foreground ms-1">
            {title?.length ?? 0}/200 characters
          </p>
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          Description
          <textarea
            rows={10}
            maxLength={5000}
            className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 motion-reduce:transition-none"
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
          <FieldError message={errors.description?.message} />
        </label>

        {/* AI action buttons — below description, above form error */}
        <div className="space-y-2 rounded-lg border border-border bg-background-subtle p-3">
          <p className="text-xs font-medium text-muted-foreground">AI actions</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canSendAi}
              onClick={handleImprove}
              aria-busy={pending}
              title={
                !projectId
                  ? 'Open a project to use AI actions'
                  : pending
                    ? 'AI is thinking…'
                    : undefined
              }
            >
              {pending ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Sparkles aria-hidden="true" className="size-3.5" />
              )}
              Improve this todo
            </Button>
            {watchedStoryPoints === 'none' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canSendAi}
                onClick={handleEstimate}
                aria-busy={pending}
                title={
                  !projectId
                    ? 'Open a project to use AI actions'
                    : pending
                      ? 'AI is thinking…'
                      : undefined
                }
              >
                {pending ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <Sparkles aria-hidden="true" className="size-3.5" />
                )}
                Estimate
              </Button>
            ) : null}
          </div>
          {aiActionError ? (
            <AiErrorState
              error={aiActionError}
              onRetry={handleRetry}
              retryDisabled={pending}
            />
          ) : null}
          <AiDisclaimer />
        </div>

        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Status</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Status">{statusLabels[field.value]}</SelectTrigger>
                <SelectContent>
                  {TODO_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {statusLabels[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.status?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Priority</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Priority">
                  {field.value.charAt(0).toUpperCase() + field.value.slice(1)}
                </SelectTrigger>
                <SelectContent>
                  {TODO_PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.priority?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Type</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Type">
                  {field.value.charAt(0).toUpperCase() + field.value.slice(1)}
                </SelectTrigger>
                <SelectContent>
                  {TODO_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.type?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="storyPoints"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Story points</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Story points">
                  {field.value === 'none' ? 'None' : field.value}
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
              <FieldError message={errors.storyPoints?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="sprintId"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Sprint</span>
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={sprintsPending || sprintsError}
              >
                <SelectTrigger aria-label="Sprint">
                  {field.value === 'backlog'
                    ? 'Backlog'
                    : (editableSprints.find((sprint) => sprint.id === field.value)?.name ??
                      'Select sprint')}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="backlog">Backlog</SelectItem>
                  {editableSprints.map((sprint) => (
                    <SelectItem key={sprint.id} value={sprint.id}>
                      {sprint.name} ({sprint.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.sprintId?.message} />
              {sprintsError ? (
                <span role="alert" className="text-xs text-destructive">
                  Unable to load project sprints.
                </span>
              ) : null}
            </div>
          )}
        />

        <label className="block space-y-1.5 text-sm font-medium">
          Labels
          <Input
            placeholder="frontend, api"
            aria-invalid={Boolean(errors.labels)}
            {...register('labels')}
          />
          <span className="block text-xs font-normal text-muted-foreground">
            Separate labels with commas.
          </span>
          <FieldError message={errors.labels?.message} />
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          Due date
          <Input
            type="date"
            aria-invalid={Boolean(errors.dueDate)}
            {...register('dueDate')}
          />
          <FieldError message={errors.dueDate?.message} />
        </label>
      </div>
    </div>
  )
}
