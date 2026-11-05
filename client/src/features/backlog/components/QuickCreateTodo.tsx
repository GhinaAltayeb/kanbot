import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCreateBacklogTodo } from '@/features/backlog/hooks/useBacklog'

interface QuickCreateTodoProps {
  projectId: string
  inputRef: RefObject<HTMLInputElement | null>
}

export function QuickCreateTodo({ projectId, inputRef }: QuickCreateTodoProps) {
  const [title, setTitle] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const createTodo = useCreateBacklogTodo(projectId)
  const refocusAfterSubmit = useRef(false)

  useEffect(() => {
    if (!createTodo.isPending && refocusAfterSubmit.current) {
      refocusAfterSubmit.current = false
      inputRef.current?.focus()
    }
  }, [createTodo.isPending, inputRef])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle || createTodo.isPending) return

    setSubmitError(null)
    refocusAfterSubmit.current = true
    try {
      await createTodo.mutateAsync({
        title: trimmedTitle,
        type: 'task',
        priority: 'medium',
        storyPoints: null,
        sprintId: null,
      })
      setTitle('')
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to create the todo.',
      )
    }
  }

  return (
    <div>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-2 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30"
      >
        <Plus aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <label
          className="shrink-0 text-sm font-medium text-foreground"
          htmlFor="quick-create-todo"
        >
          Create todo
        </label>
        <input
          ref={inputRef}
          id="quick-create-todo"
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setTitle('')
              setSubmitError(null)
              inputRef.current?.blur()
            }
          }}
          disabled={createTodo.isPending}
          aria-label="New todo title"
          aria-describedby={submitError ? 'quick-create-error' : 'quick-create-hint'}
          placeholder="Type a title and press Enter"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
        />
        <span
          id="quick-create-hint"
          className="hidden text-xs text-muted-foreground sm:inline"
        >
          Enter to add · Esc to clear
        </span>
        <Button
          type="submit"
          variant="ghost"
          size="sm"
          disabled={!title.trim() || createTodo.isPending}
        >
          {createTodo.isPending ? 'Adding…' : 'Add'}
        </Button>
      </form>
      {submitError ? (
        <p id="quick-create-error" role="alert" className="mt-2 text-sm text-destructive">
          {submitError}
        </p>
      ) : null}
    </div>
  )
}
