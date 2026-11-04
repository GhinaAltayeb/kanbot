import { useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/toast-context'
import * as todosApi from '@/api/todos'
import type { MoveTodoRequest, Todo, UpdateTodoRequest } from '@/types/api'
import {
  backlogQueryKeys,
  isBacklogFilters,
  matchesBacklogFilters,
} from '@/features/backlog/hooks/useBacklog'
import { sprintQueryKeys } from '@/features/sprints/hooks/useSprints'

export const todoQueryKeys = {
  sprints: (projectId: string) => sprintQueryKeys.list(projectId),
  backlog: (projectId: string) => backlogQueryKeys.list(projectId),
}

export function useUpdateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ todoId, data }: { todoId: string; data: UpdateTodoRequest }) =>
      todosApi.updateTodo(todoId, data),
    onSuccess: async (updatedTodo) => {
      const cachedBacklogs = queryClient.getQueriesData<Todo[]>({
        queryKey: todoQueryKeys.backlog(updatedTodo.projectId),
      })
      for (const [queryKey, todos] of cachedBacklogs) {
        const filters = queryKey[3]
        if (!todos || !isBacklogFilters(filters)) continue
        const remainingTodos = todos.filter((todo) => todo.id !== updatedTodo.id)
        const nextTodos =
          updatedTodo.sprintId === null && matchesBacklogFilters(updatedTodo, filters)
            ? [...remainingTodos, updatedTodo].sort(
                (left, right) => left.order - right.order,
              )
            : remainingTodos
        queryClient.setQueryData(queryKey, nextTodos)
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: todoQueryKeys.sprints(updatedTodo.projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: ['todos', updatedTodo.projectId],
        }),
        ...(updatedTodo.sprintId
          ? [queryClient.invalidateQueries({ queryKey: ['board', updatedTodo.sprintId] })]
          : []),
      ])
    },
  })
}

export function useDeleteTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ todoId }: { todoId: string; projectId: string }) =>
      todosApi.deleteTodo(todoId),
    onMutate: async ({ todoId, projectId }) => {
      const queryKey = todoQueryKeys.backlog(projectId)
      await queryClient.cancelQueries({ queryKey })
      const previousBacklogs = queryClient.getQueriesData<Todo[]>({ queryKey })
      for (const [cachedQueryKey, todos] of previousBacklogs) {
        if (todos) {
          queryClient.setQueryData(
            cachedQueryKey,
            todos.filter((todo) => todo.id !== todoId),
          )
        }
      }
      return { previousBacklogs }
    },
    onError: (_error, _variables, context) => {
      for (const [queryKey, todos] of context?.previousBacklogs ?? []) {
        queryClient.setQueryData(queryKey, todos)
      }
    },
    onSuccess: async (_result, { projectId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: todoQueryKeys.sprints(projectId) }),
        queryClient.invalidateQueries({ queryKey: ['todos', projectId] }),
      ])
    },
  })
}

interface MoveTodoVariables {
  todo: Todo
  targetSprintId: string | null
  position: number
}

interface MoveTodoInput {
  todo: Todo
  targetSprintId: string | null
  placement: 'up' | 'down' | 'top' | 'bottom'
}

export function useMoveTodo(projectId: string) {
  const queryClient = useQueryClient()
  const showToast = useToast()

  const mutation = useMutation({
    mutationFn: ({ todo, targetSprintId, position }: MoveTodoVariables) => {
      const request: MoveTodoRequest = { sprintId: targetSprintId, position }
      return todosApi.moveTodo(todo.id, request)
    },
    onMutate: async ({ todo, targetSprintId, position }) => {
      const queryKey = ['todos', projectId] as const
      await queryClient.cancelQueries({ queryKey })
      const previousQueries = queryClient.getQueriesData<Todo[]>({ queryKey })
      const movedTodo = { ...todo, sprintId: targetSprintId }

      for (const [cachedQueryKey, todos] of previousQueries) {
        if (!todos) continue

        const remainingTodos = todos.filter((item) => item.id !== todo.id)
        const isBacklogQuery = cachedQueryKey[2] === 'backlog'
        const isTargetList =
          targetSprintId === null
            ? isBacklogQuery &&
              isBacklogFilters(cachedQueryKey[3]) &&
              matchesBacklogFilters(movedTodo, cachedQueryKey[3])
            : cachedQueryKey[2] === 'sprint' && cachedQueryKey[3] === targetSprintId

        if (isTargetList) {
          remainingTodos.splice(Math.min(position, remainingTodos.length), 0, movedTodo)
        }
        queryClient.setQueryData(cachedQueryKey, remainingTodos)
      }

      return { previousQueries }
    },
    onError: (error, _variables, context) => {
      for (const [queryKey, todos] of context?.previousQueries ?? []) {
        queryClient.setQueryData(queryKey, todos)
      }
      showToast({
        message: error instanceof Error ? error.message : 'Unable to move the todo.',
        tone: 'error',
      })
    },
    onSettled: async (_result, _error, { todo, targetSprintId }) => {
      const affectedSprintIds = new Set(
        [todo.sprintId, targetSprintId].filter((sprintId): sprintId is string =>
          Boolean(sprintId),
        ),
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['todos', projectId] }),
        queryClient.invalidateQueries({ queryKey: sprintQueryKeys.list(projectId) }),
        ...[...affectedSprintIds].map((sprintId) =>
          queryClient.invalidateQueries({ queryKey: ['board', sprintId] }),
        ),
      ])
    },
  })
  const { mutateAsync } = mutation

  const moveTodoToPosition = useCallback(
    async (todo: Todo, targetSprintId: string | null, position: number) => {
      try {
        await mutateAsync({ todo, targetSprintId, position })
        return true
      } catch {
        return false
      }
    },
    [mutateAsync],
  )

  const moveTodo = useCallback(
    async ({ todo, targetSprintId, placement }: MoveTodoInput) => {
      let mutationStarted = false
      try {
        const targetQueryKey =
          targetSprintId === null
            ? backlogQueryKeys.list(projectId)
            : sprintQueryKeys.todos(projectId, targetSprintId)
        const targetTodos = await queryClient.fetchQuery({
          queryKey: targetQueryKey,
          queryFn: () =>
            targetSprintId === null
              ? todosApi.listBacklogTodos(projectId)
              : todosApi.listTodos(projectId, { sprintId: targetSprintId }),
        })
        const currentIndex = targetTodos.findIndex((item) => item.id === todo.id)
        const remainingLength = targetTodos.filter((item) => item.id !== todo.id).length
        const position =
          placement === 'top'
            ? 0
            : placement === 'bottom'
              ? remainingLength
              : placement === 'up'
                ? Math.max(0, currentIndex - 1)
                : Math.min(Math.max(currentIndex + 1, 0), remainingLength)
        mutationStarted = true
        return await moveTodoToPosition(todo, targetSprintId, position)
      } catch (error) {
        if (!mutationStarted) {
          showToast({
            message: error instanceof Error ? error.message : 'Unable to move the todo.',
            tone: 'error',
          })
        }
        return false
      }
    },
    [moveTodoToPosition, projectId, queryClient, showToast],
  )

  return { ...mutation, moveTodo, moveTodoToPosition }
}
