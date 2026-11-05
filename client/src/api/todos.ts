import { request } from '@/api/client'
import type {
  CreateTodoRequest,
  BulkCreateTodosRequest,
  BulkCreateTodosResponse,
  MoveTodoRequest,
  Todo,
  TodoListQuery,
  TodoListResponse,
  UpdateTodoRequest,
} from '@/types/api'

export async function createTodosInBulk(
  projectId: string,
  data: BulkCreateTodosRequest,
): Promise<BulkCreateTodosResponse> {
  return request<BulkCreateTodosResponse>(
    'POST',
    `/projects/${encodeURIComponent(projectId)}/todos/bulk`,
    data,
  )
}

export async function listBacklogTodos(
  projectId: string,
  filters: Omit<TodoListQuery, 'sprintId'> = {},
): Promise<Todo[]> {
  return listTodos(projectId, { ...filters, sprintId: 'backlog' })
}

export async function listTodos(
  projectId: string,
  filters: TodoListQuery,
): Promise<Todo[]> {
  const searchParams = new URLSearchParams()
  if (filters.sprintId) searchParams.set('sprintId', filters.sprintId)
  if (filters.search) searchParams.set('search', filters.search)
  if (filters.priority) searchParams.set('priority', filters.priority)
  if (filters.type) searchParams.set('type', filters.type)

  const response = await request<TodoListResponse>(
    'GET',
    `/projects/${encodeURIComponent(projectId)}/todos?${searchParams.toString()}`,
  )
  return response.todos
}

export async function createTodo(
  projectId: string,
  data: CreateTodoRequest,
): Promise<Todo> {
  const response = await request<{ todo: Todo }>(
    'POST',
    `/projects/${encodeURIComponent(projectId)}/todos`,
    data,
  )
  return response.todo
}

export async function updateTodo(todoId: string, data: UpdateTodoRequest): Promise<Todo> {
  const response = await request<{ todo: Todo }>(
    'PATCH',
    `/todos/${encodeURIComponent(todoId)}`,
    data,
  )
  return response.todo
}

export async function moveTodo(todoId: string, data: MoveTodoRequest): Promise<Todo> {
  const response = await request<{ todo: Todo }>(
    'POST',
    `/todos/${encodeURIComponent(todoId)}/move`,
    data,
  )
  return response.todo
}

export async function deleteTodo(todoId: string): Promise<void> {
  await request<void>('DELETE', `/todos/${encodeURIComponent(todoId)}`)
}
