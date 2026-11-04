import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { ApiError, fieldErrors } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import {
  todoDetailsSchema,
  type TodoDetailsFormValues,
  type TodoDetailsValues,
} from '@/schemas/todo'
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type Sprint,
  type Todo,
  type UpdateTodoRequest,
} from '@/types/api'
import {
  getEditableSprints,
  useProjectSprints,
} from '@/features/sprints/hooks/useSprints'
import { useMoveTodo, useUpdateTodo } from '@/features/todos/hooks/useTodoMutations'
import { TodoDeleteDialog } from '@/features/todos/components/TodoDeleteDialog'

const fieldLabels = {
  title: 'Title',
  description: 'Description',
  type: 'Type',
  status: 'Status',
  priority: 'Priority',
  storyPoints: 'Story points',
  labels: 'Labels',
  dueDate: 'Due date',
  sprintId: 'Sprint',
} as const

type TodoField = keyof typeof fieldLabels

function isTodoField(field: string): field is TodoField {
  return Object.hasOwn(fieldLabels, field)
}

const statusLabels: Record<Todo['status'], string> = {
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
}

function getDefaultValues(todo: Todo): TodoDetailsFormValues {
  return {
    title: todo.title,
    description: todo.description,
    type: todo.type,
    status: todo.status,
    priority: todo.priority,
    storyPoints: todo.storyPoints === null ? 'none' : String(todo.storyPoints),
    labels: todo.labels.join(', '),
    dueDate: todo.dueDate ?? '',
    sprintId: todo.sprintId ?? 'backlog',
  }
}

function getUpdateData(values: TodoDetailsValues): UpdateTodoRequest {
  const storyPoints =
    values.storyPoints === 'none'
      ? null
      : (STORY_POINTS.find((points) => String(points) === values.storyPoints) ?? null)

  return {
    title: values.title,
    description: values.description,
    type: values.type,
    status: values.status,
    priority: values.priority,
    storyPoints,
    labels: values.labels,
    dueDate: values.dueDate || null,
    sprintId: values.sprintId === 'backlog' ? null : values.sprintId,
  }
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-xs text-destructive">
      {message}
    </p>
  ) : null
}

interface TodoDetailsDialogProps {
  todo: Todo | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (todo: Todo) => void
  onDeleted: () => void
}

export function TodoDetailsDialog({
  todo,
  open,
  onOpenChange,
  onSaved,
  onDeleted,
}: TodoDetailsDialogProps) {
  const [discardOpen, setDiscardOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [formError, setFormError] = useState<{ todoId: string; message: string } | null>(
    null,
  )
  const updateTodo = useUpdateTodo()
  const moveTodo = useMoveTodo(todo?.projectId ?? '')
  const sprintsQuery = useProjectSprints(todo?.projectId ?? '')
  const editableSprints = getEditableSprints(sprintsQuery.data)
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<TodoDetailsFormValues, unknown, TodoDetailsValues>({
    resolver: zodResolver(todoDetailsSchema),
    defaultValues: todo ? getDefaultValues(todo) : undefined,
  })

  useEffect(() => {
    if (open && todo) {
      reset(getDefaultValues(todo))
    }
  }, [open, todo, reset])

  const requestClose = (nextOpen: boolean) => {
    if (!nextOpen && (updateTodo.isPending || moveTodo.isPending)) return
    if (!nextOpen && isDirty) {
      setDiscardOpen(true)
      return
    }
    if (!nextOpen) setFormError(null)
    onOpenChange(nextOpen)
  }

  const handleSave = async (values: TodoDetailsValues) => {
    if (!todo) return
    setFormError(null)

    try {
      const selectedSprintId = values.sprintId === 'backlog' ? null : values.sprintId
      const sprintChanged = selectedSprintId !== todo.sprintId
      const updateData = getUpdateData(values)
      if (sprintChanged) delete updateData.sprintId

      const savedTodo = await updateTodo.mutateAsync({
        todoId: todo.id,
        data: updateData,
      })

      if (
        sprintChanged &&
        !(await moveTodo.moveTodo({
          todo: savedTodo,
          targetSprintId: selectedSprintId,
          placement: 'bottom',
        }))
      ) {
        setFormError({
          todoId: todo.id,
          message: 'Todo details were saved, but moving it failed. Please try again.',
        })
        return
      }

      const finalTodo = sprintChanged
        ? { ...savedTodo, sprintId: selectedSprintId }
        : savedTodo
      reset(getDefaultValues(finalTodo))
      onSaved?.(finalTodo)
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError) {
        const messages = fieldErrors(error)
        let hasFieldErrors = false
        for (const [field, message] of Object.entries(messages)) {
          const fieldName = field.split('.')[0]
          if (isTodoField(fieldName)) {
            setError(fieldName, { type: 'server', message })
            hasFieldErrors = true
          } else {
            setFormError({ todoId: todo.id, message: error.message })
          }
        }
        if (!hasFieldErrors) setFormError({ todoId: todo.id, message: error.message })
      } else {
        setFormError({
          todoId: todo.id,
          message: error instanceof Error ? error.message : 'Unable to save the todo.',
        })
      }
    }
  }

  const title = useWatch({ control, name: 'title' })

  return (
    <>
      <Dialog open={open} onOpenChange={requestClose}>
        <DialogContent
          onPointerDownOutside={(event) => {
            event.preventDefault()
            requestClose(false)
          }}
          className="h-[min(90dvh,52rem)] max-w-4xl grid-rows-[auto_minmax(0,1fr)] overflow-hidden p-0"
        >
          <DialogHeader className="border-b border-border px-6 py-5 pr-14">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-foreground px-2 py-1 font-mono text-xs font-medium text-background">
                {todo?.key}
              </span>
              <span className="text-sm text-muted-foreground">
                {todo?.type} · created{' '}
                {todo ? new Date(todo.createdAt).toLocaleDateString() : ''}
              </span>
            </div>
            <DialogTitle className="sr-only">Todo details</DialogTitle>
            <DialogDescription className="sr-only">
              Edit todo details and save your changes.
            </DialogDescription>
          </DialogHeader>

          {todo ? (
            <form
              onSubmit={handleSubmit(handleSave)}
              className="flex min-h-0 flex-col overflow-y-auto overscroll-contain"
            >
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
                      className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive"
                      aria-invalid={Boolean(errors.description)}
                      {...register('description')}
                    />
                    <FieldError message={errors.description?.message} />
                  </label>
                  {formError?.todoId === todo.id ? (
                    <p role="alert" className="text-sm text-destructive">
                      {formError.message}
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
                          <SelectTrigger aria-label="Status">
                            {statusLabels[field.value]}
                          </SelectTrigger>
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
                          disabled={sprintsQuery.isPending || sprintsQuery.isError}
                        >
                          <SelectTrigger aria-label="Sprint">
                            {field.value === 'backlog'
                              ? 'Backlog'
                              : (editableSprints.find(
                                (sprint) => sprint.id === field.value,
                              )?.name ?? 'Select sprint')}
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="backlog">Backlog</SelectItem>
                            {editableSprints.map((sprint: Sprint) => (
                              <SelectItem key={sprint.id} value={sprint.id}>
                                {sprint.name} ({sprint.status})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FieldError message={errors.sprintId?.message} />
                        {sprintsQuery.isError ? (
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

              <footer className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border bg-popover px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setDeleteOpen(true)}
                  disabled={updateTodo.isPending || moveTodo.isPending}
                >
                  Delete
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => requestClose(false)}
                    disabled={updateTodo.isPending || moveTodo.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateTodo.isPending || moveTodo.isPending}
                  >
                    {updateTodo.isPending || moveTodo.isPending ? 'Saving…' : 'Save'}
                  </Button>
                </div>
              </footer>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard changes?</DialogTitle>
            <DialogDescription>Your unsaved changes will be lost.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setDiscardOpen(false)}>
              Keep editing
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setDiscardOpen(false)
                setFormError(null)
                reset(todo ? getDefaultValues(todo) : undefined)
                onOpenChange(false)
              }}
            >
              Discard changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <TodoDeleteDialog
        todo={todo}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => {
          setDeleteOpen(false)
          onDeleted()
          onOpenChange(false)
        }}
      />
    </>
  )
}
