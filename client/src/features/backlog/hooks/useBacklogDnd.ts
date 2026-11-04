import { useCallback, useMemo, useState } from 'react'
import {
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
} from '@dnd-kit/core'
import type {
  CollisionDetection,
  DragCancelEvent,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useQueryClient } from '@tanstack/react-query'
import {
  backlogQueryKeys,
  type BacklogFilters,
} from '@/features/backlog/hooks/useBacklog'
import { sprintQueryKeys } from '@/features/sprints/hooks/useSprints'
import { useMoveTodo } from '@/features/todos/hooks/useTodoMutations'
import type { Sprint, Todo } from '@/types/api'

type TodoDndData = { type: 'todo'; todo: Todo; sprintId: string | null }
type ListDndData = { type: 'list'; sprintId: string | null }
type MovePlacement = 'up' | 'down' | 'top' | 'bottom'

function isTodo(value: unknown): value is Todo {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.projectId === 'string' &&
    (typeof record.sprintId === 'string' || record.sprintId === null)
  )
}

function getTodoDndData(value: unknown): TodoDndData | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (record.type !== 'todo' || !isTodo(record.todo)) return null
  return { type: 'todo', todo: record.todo, sprintId: record.todo.sprintId }
}

function getListDndData(value: unknown): ListDndData | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (
    record.type !== 'list' ||
    (typeof record.sprintId !== 'string' && record.sprintId !== null)
  ) {
    return null
  }
  return { type: 'list', sprintId: record.sprintId }
}

interface UseBacklogDndOptions {
  projectId: string | undefined
  filters: BacklogFilters
  sprints: Sprint[]
  disabled: boolean
}

export function useBacklogDnd({
  projectId,
  filters,
  sprints,
  disabled,
}: UseBacklogDndOptions) {
  const queryClient = useQueryClient()
  const { moveTodo, moveTodoToPosition } = useMoveTodo(projectId ?? '')
  const [activeTodo, setActiveTodo] = useState<Todo | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onMoveTodo = useCallback(
    (todo: Todo, targetSprintId: string | null, placement: MovePlacement) => {
      void moveTodo({ todo, targetSprintId, placement })
    },
    [moveTodo],
  )

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      if (disabled) return
      const data = getTodoDndData(active.data.current)
      if (data) setActiveTodo(data.todo)
    },
    [disabled],
  )

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveTodo(null)
      if (disabled || !over || !projectId) return

      const activeData = getTodoDndData(active.data.current)
      const targetData =
        getTodoDndData(over.data.current) ?? getListDndData(over.data.current)
      if (!activeData || !targetData) return

      const targetSprintId = targetData.sprintId
      const targetQueryKey =
        targetSprintId === null
          ? backlogQueryKeys.list(projectId, filters)
          : sprintQueryKeys.todos(projectId, targetSprintId, filters)
      const targetTodos = queryClient.getQueryData<Todo[]>(targetQueryKey) ?? []
      const remainingTodos = targetTodos.filter((todo) => todo.id !== activeData.todo.id)
      let position = remainingTodos.length

      const overTodoData = getTodoDndData(over.data.current)
      if (overTodoData) {
        const overIndex = remainingTodos.findIndex(
          (todo) => todo.id === overTodoData.todo.id,
        )
        if (overIndex < 0) return
        const activeRect = active.rect.current.translated
        const insertAfter =
          activeRect !== null &&
          activeRect.top + activeRect.height / 2 > over.rect.top + over.rect.height / 2
        position = overIndex + (insertAfter ? 1 : 0)
      }

      if (
        activeData.sprintId === targetSprintId &&
        targetTodos.findIndex((todo) => todo.id === activeData.todo.id) === position
      ) {
        return
      }

      void moveTodoToPosition(activeData.todo, targetSprintId, position)
    },
    [disabled, filters, moveTodoToPosition, projectId, queryClient],
  )

  const onDragCancel = useCallback(() => {
    setActiveTodo(null)
  }, [])

  const announcements = useMemo(
    () => ({
      onDragStart({ active }: DragStartEvent) {
        const data = getTodoDndData(active.data.current)
        return data
          ? `Picked up ${data.todo.key}, ${data.todo.title}.`
          : 'Picked up todo.'
      },
      onDragOver({ active, over }: DragOverEvent) {
        const data = getTodoDndData(active.data.current)
        const target = over
          ? (getTodoDndData(over.data.current) ?? getListDndData(over.data.current))
          : null
        if (!data || !target) return 'Not over a destination.'
        const targetName =
          target.sprintId === null
            ? 'the backlog'
            : (sprints.find((sprint) => sprint.id === target.sprintId)?.name ??
              'the sprint')
        return `Moving ${data.todo.key} to ${targetName}.`
      },
      onDragEnd({ active, over }: DragEndEvent) {
        const data = getTodoDndData(active.data.current)
        if (!data) return 'Todo was not moved.'
        if (!over) return `Cancelled moving ${data.todo.key}.`
        const target =
          getTodoDndData(over.data.current) ?? getListDndData(over.data.current)
        if (!target) return `Todo ${data.todo.key} was not moved.`
        const targetName =
          target.sprintId === null
            ? 'the backlog'
            : (sprints.find((sprint) => sprint.id === target.sprintId)?.name ??
              'the sprint')
        return `Moved ${data.todo.key} to ${targetName}.`
      },
      onDragCancel({ active }: DragCancelEvent) {
        const data = getTodoDndData(active.data.current)
        return data ? `Cancelled moving ${data.todo.key}.` : 'Movement cancelled.'
      },
    }),
    [sprints],
  )

  const collisionDetection = useCallback<CollisionDetection>((args) => {
    const pointerCollisions = pointerWithin(args)
    const todoCollisions = pointerCollisions.filter(
      (collision) =>
        args.droppableContainers.find((container) => container.id === collision.id)?.data
          .current?.type === 'todo',
    )
    if (todoCollisions.length > 0) return todoCollisions
    return pointerCollisions.length > 0 ? pointerCollisions : closestCenter(args)
  }, [])

  return {
    activeTodo,
    announcements,
    collisionDetection,
    onDragCancel,
    onDragEnd,
    onDragStart,
    onMoveTodo,
    sensors,
  }
}
