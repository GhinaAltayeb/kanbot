import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { ApiError, fieldErrors } from '@/api/client'
import {
  todoDetailsSchema,
  type TodoDetailsFormValues,
  type TodoDetailsValues,
} from '@/schemas/todo'
import {
  STORY_POINTS,
  type Todo,
  type UpdateTodoRequest,
} from '@/types/api'
import { useMoveTodo, useUpdateTodo } from '@/features/todos/hooks/useTodoMutations'
import {
  getEditableSprints,
  useProjectSprints,
} from '@/features/sprints/hooks/useSprints'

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

interface UseTodoDetailsFormOptions {
  todo: Todo | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (todo: Todo) => void
}

export function useTodoDetailsForm({
  todo,
  open,
  onOpenChange,
  onSaved,
}: UseTodoDetailsFormOptions) {
  const [discardOpen, setDiscardOpen] = useState(false)
  const [formError, setFormError] = useState<{ todoId: string; message: string } | null>(
    null,
  )
  const updateTodo = useUpdateTodo()
  const moveTodo = useMoveTodo(todo?.projectId ?? '')
  const sprintsQuery = useProjectSprints(todo?.projectId ?? '')
  const editableSprints = getEditableSprints(sprintsQuery.data)
  const form = useForm<TodoDetailsFormValues, unknown, TodoDetailsValues>({
    resolver: zodResolver(todoDetailsSchema),
    defaultValues: todo ? getDefaultValues(todo) : undefined,
  })
  const {
    control,
    reset,
    setError,
    formState: { errors, isDirty },
  } = form
  const title = useWatch({ control, name: 'title' })
  const isPending = updateTodo.isPending || moveTodo.isPending

  useEffect(() => {
    if (open && todo) {
      reset(getDefaultValues(todo))
    }
  }, [open, todo, reset])

  const requestClose = (nextOpen: boolean) => {
    if (!nextOpen && isPending) return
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

  const discardChanges = () => {
    setDiscardOpen(false)
    setFormError(null)
    reset(todo ? getDefaultValues(todo) : undefined)
    onOpenChange(false)
  }

  return {
    control,
    register: form.register,
    errors,
    title,
    editableSprints,
    sprintsPending: sprintsQuery.isPending,
    sprintsError: sprintsQuery.isError,
    formError: formError && formError.todoId === todo?.id ? formError.message : null,
    isPending,
    handleSubmit: form.handleSubmit(handleSave),
    requestClose,
    discardOpen,
    setDiscardOpen,
    discardChanges,
  }
}
