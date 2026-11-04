import { request } from '@/api/client'
import type {
  CreateSprintRequest,
  Sprint,
  SprintListResponse,
  StartSprintRequest,
  Todo,
  UpdateSprintRequest,
} from '@/types/api'

export async function listProjectSprints(projectId: string): Promise<Sprint[]> {
  const response = await request<SprintListResponse>(
    'GET',
    `/projects/${encodeURIComponent(projectId)}/sprints`,
  )
  return response.sprints
}

export async function listSprintTodos(projectId: string, sprintId: string) {
  const response = await request<{ todos: Todo[] }>(
    'GET',
    `/projects/${encodeURIComponent(projectId)}/todos?sprintId=${encodeURIComponent(sprintId)}`,
  )
  return response.todos
}

export async function createSprint(
  projectId: string,
  data: CreateSprintRequest,
): Promise<Sprint> {
  const response = await request<{ sprint: Sprint }>(
    'POST',
    `/projects/${encodeURIComponent(projectId)}/sprints`,
    data,
  )
  return response.sprint
}

export async function updateSprint(
  sprintId: string,
  data: UpdateSprintRequest,
): Promise<Sprint> {
  const response = await request<{ sprint: Sprint }>(
    'PATCH',
    `/sprints/${encodeURIComponent(sprintId)}`,
    data,
  )
  return response.sprint
}

export async function deleteSprint(sprintId: string): Promise<void> {
  await request<void>('DELETE', `/sprints/${encodeURIComponent(sprintId)}`)
}

export async function startSprint(
  sprintId: string,
  data: StartSprintRequest,
): Promise<Sprint> {
  const response = await request<{ sprint: Sprint }>(
    'POST',
    `/sprints/${encodeURIComponent(sprintId)}/start`,
    data,
  )
  return response.sprint
}
