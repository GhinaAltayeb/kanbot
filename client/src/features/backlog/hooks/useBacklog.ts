import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as todosApi from '@/api/todos'
import {
  TODO_PRIORITIES,
  TODO_TYPES,
  type CreateTodoRequest,
  type Todo,
  type TodoListQuery,
} from '@/types/api'

export type BacklogFilters = Pick<TodoListQuery, 'search' | 'priority' | 'type'>

export function isBacklogFilters(value: unknown): value is BacklogFilters {
  if (!value || typeof value !== 'object') return false
  const filters = value as Record<string, unknown>
  return (
    (filters.search === undefined || typeof filters.search === 'string') &&
    (filters.priority === undefined ||
      TODO_PRIORITIES.some((priority) => priority === filters.priority)) &&
    (filters.type === undefined || TODO_TYPES.some((type) => type === filters.type))
  )
}

export function matchesBacklogFilters(todo: Todo, filters: BacklogFilters): boolean {
  const normalizedSearch = filters.search?.trim().toLowerCase()
  return (
    (!filters.priority || todo.priority === filters.priority) &&
    (!filters.type || todo.type === filters.type) &&
    (!normalizedSearch ||
      [todo.key, todo.title, todo.description, ...todo.labels].some((value) =>
        value.toLowerCase().includes(normalizedSearch),
      ))
  )
}

export const backlogQueryKeys = {
  list: (projectId: string, filters: BacklogFilters = {}) =>
    ['projects', projectId, 'todos', 'backlog', filters] as const,
}

export function useBacklog(projectId: string | undefined, filters: BacklogFilters = {}) {
  return useQuery({
    queryKey: backlogQueryKeys.list(projectId ?? '', filters),
    queryFn: () => {
      if (!projectId) {
        throw new Error('A project id is required to load the backlog.')
      }
      return todosApi.listBacklogTodos(projectId, filters)
    },
    enabled: Boolean(projectId),
    placeholderData: (previousTodos) => previousTodos,
  })
}

export function useCreateBacklogTodo(projectId: string) {
  const queryClient = useQueryClient()
  const queryKey = backlogQueryKeys.list(projectId)

  return useMutation({
    mutationFn: (data: CreateTodoRequest) => todosApi.createTodo(projectId, data),
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: async (todo) => {
      const cachedBacklogs = queryClient.getQueriesData<Todo[]>({ queryKey })
      let hasUnloadedBacklog = false
      for (const [cachedQueryKey, todos] of cachedBacklogs) {
        const filters = cachedQueryKey[4]
        if (!todos) {
          hasUnloadedBacklog = true
          continue
        }
        if (!isBacklogFilters(filters) || !matchesBacklogFilters(todo, filters)) {
          continue
        }
        queryClient.setQueryData(
          cachedQueryKey,
          [...todos, todo].sort((left, right) => left.order - right.order),
        )
      }
      if (hasUnloadedBacklog) await queryClient.invalidateQueries({ queryKey })
    },
  })
}
