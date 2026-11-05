import type { TodoListQuery } from '@/types/api'

export type TodoQueryFilters = Pick<TodoListQuery, 'search' | 'priority' | 'type'>

export const queryKeys = {
  todos: {
    project: (projectId: string) => ['todos', projectId] as const,
    backlogPrefix: (projectId: string) =>
      ['todos', projectId, 'backlog'] as const,
    backlog: (projectId: string, filters: TodoQueryFilters = {}) =>
      ['todos', projectId, 'backlog', filters] as const,
    sprint: (
      projectId: string,
      sprintId: string,
      filters?: TodoQueryFilters,
    ) =>
      filters
        ? (['todos', projectId, 'sprint', sprintId, filters] as const)
        : (['todos', projectId, 'sprint', sprintId] as const),
  },
  board: {
    sprint: (sprintId: string) => ['board', sprintId] as const,
  },
  ai: {
    status: ['ai', 'status'] as const,
  },
}
