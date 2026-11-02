import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as sprintsApi from '@/api/sprints'
import * as todosApi from '@/api/todos'
import type { Sprint, Todo, UpdateTodoRequest } from '@/types/api'
import {
  backlogQueryKeys,
  isBacklogFilters,
  matchesBacklogFilters,
} from '@/features/backlog/hooks/useBacklog'

export const todoQueryKeys = {
  sprints: (projectId: string) => ['projects', projectId, 'sprints'] as const,
  backlog: (projectId: string) => backlogQueryKeys.list(projectId),
}

export function useProjectSprints(projectId: string) {
  return useQuery({
    queryKey: todoQueryKeys.sprints(projectId),
    queryFn: () => sprintsApi.listProjectSprints(projectId),
    enabled: Boolean(projectId),
  })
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
        const filters = queryKey[4]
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
      await queryClient.invalidateQueries({
        queryKey: todoQueryKeys.sprints(updatedTodo.projectId),
      })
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
      await queryClient.invalidateQueries({ queryKey: todoQueryKeys.sprints(projectId) })
    },
  })
}

export function getEditableSprints(sprints: Sprint[] | undefined) {
  return (
    sprints?.filter(
      (sprint) => sprint.status === 'planned' || sprint.status === 'active',
    ) ?? []
  )
}
