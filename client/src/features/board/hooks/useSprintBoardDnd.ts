import { useCallback, useMemo, useState } from 'react'
import {
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
} from '@dnd-kit/core'
import type {
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useMoveBoardTodo } from '@/features/board/hooks/useSprintBoard'
import type { Todo, TodoStatus } from '@/types/api'

interface BoardDndData {
  type: 'todo' | 'column'
  status: TodoStatus
}

function getBoardDndData(value: unknown): BoardDndData | null {
  if (!value || typeof value !== 'object') return null
  const data = value as Record<string, unknown>
  if (
    (data.type !== 'todo' && data.type !== 'column') ||
    !['todo', 'in_progress', 'in_review', 'done'].includes(String(data.status))
  ) {
    return null
  }
  return { type: data.type, status: data.status as TodoStatus }
}

const statusLabels: Record<TodoStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

interface UseSprintBoardDndOptions {
  projectId: string
  sprintId: string
  columns: Record<TodoStatus, Todo[]>
  disabled?: boolean
}

export function useSprintBoardDnd({
  projectId,
  sprintId,
  columns,
  disabled = false,
}: UseSprintBoardDndOptions) {
  const moveBoardTodo = useMoveBoardTodo(projectId, sprintId)
  const [activeTodo, setActiveTodo] = useState<Todo | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      if (disabled) return
      const data = getBoardDndData(active.data.current)
      const todo = data?.type === 'todo'
        ? columns[data.status].find((item) => item.id === active.id)
        : undefined
      if (todo) setActiveTodo(todo)
    },
    [columns, disabled],
  )

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveTodo(null)
      if (disabled || !over) return

      const activeData = getBoardDndData(active.data.current)
      const overData = getBoardDndData(over.data.current)
      if (!activeData || activeData.type !== 'todo' || !overData) return
      const todo = columns[activeData.status].find((item) => item.id === active.id)
      if (!todo) return

      const targetStatus = overData.status
      const remainingTodos = columns[targetStatus].filter(
        (item) => item.id !== todo.id,
      )
      let position = remainingTodos.length

      if (overData.type === 'todo') {
        const overIndex = remainingTodos.findIndex((item) => item.id === over.id)
        if (overIndex < 0) return
        const activeRect = active.rect.current.translated
        const insertAfter =
          activeRect !== null &&
          activeRect.top + activeRect.height / 2 > over.rect.top + over.rect.height / 2
        position = overIndex + (insertAfter ? 1 : 0)
      }

      if (
        targetStatus === todo.status &&
        columns[targetStatus].findIndex((item) => item.id === todo.id) === position
      ) {
        return
      }

      moveBoardTodo.mutate({ todo, status: targetStatus, position })
    },
    [columns, disabled, moveBoardTodo],
  )

  const onDragCancel = useCallback(() => {
    setActiveTodo(null)
  }, [])

  const announcements = useMemo(
    () => ({
      onDragStart({ active }: DragStartEvent) {
        const data = getBoardDndData(active.data.current)
        if (data?.type !== 'todo') return 'Picked up a todo.'
        const todo = columns[data.status].find((item) => item.id === active.id)
        return todo
          ? `Picked up ${todo.key}, ${todo.title}, from ${statusLabels[data.status]}.`
          : 'Picked up a todo.'
      },
      onDragOver({ active, over }: DragOverEvent) {
        const activeData = getBoardDndData(active.data.current)
        const overData = over ? getBoardDndData(over.data.current) : null
        if (!activeData || !overData) return
        return `Moving to ${statusLabels[overData.status]}.`
      },
      onDragEnd({ active, over }: DragEndEvent) {
        const activeData = getBoardDndData(active.data.current)
        const overData = over ? getBoardDndData(over.data.current) : null
        if (!activeData || !overData) return
        return `Dropped in ${statusLabels[overData.status]}.`
      },
      onDragCancel() {
        return 'Movement cancelled.'
      },
    }),
    [columns],
  )

  const collisionDetection = useMemo<CollisionDetection>(
    () => (args) => {
      const pointerCollisions = pointerWithin(args)
      return pointerCollisions.length > 0 ? pointerCollisions : closestCorners(args)
    },
    [],
  )

  const moveToStatus = useCallback(
    (todo: Todo, status: TodoStatus) => {
      const targetTodos = columns[status].filter((item) => item.id !== todo.id)
      moveBoardTodo.mutate({ todo, status, position: targetTodos.length })
    },
    [columns, moveBoardTodo],
  )

  return {
    activeTodo,
    announcements,
    collisionDetection,
    isMoving: moveBoardTodo.isPending,
    moveToStatus,
    onDragCancel,
    onDragEnd,
    onDragStart,
    sensors,
  }
}
