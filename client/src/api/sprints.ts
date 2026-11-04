import { request } from '@/api/client'
import type {
  CreateSprintRequest,
  CompleteSprintRequest,
  Sprint,
  SprintBoardResponse,
  SprintListResponse,
  StartSprintRequest,
  UpdateSprintRequest,
} from '@/types/api'

export async function listProjectSprints(projectId: string): Promise<Sprint[]> {
  const response = await request<SprintListResponse>(
    'GET',
    `/projects/${encodeURIComponent(projectId)}/sprints`,
  )
  return response.sprints
}

export async function getSprintBoard(sprintId: string): Promise<SprintBoardResponse> {
  return request<SprintBoardResponse>(
    'GET',
    `/sprints/${encodeURIComponent(sprintId)}/todos`,
  )
}

export async function getSprint(sprintId: string): Promise<Sprint> {
  const response = await request<{ sprint: Sprint }>(
    'GET',
    `/sprints/${encodeURIComponent(sprintId)}`,
  )
  return response.sprint
}

export async function completeSprint(
  sprintId: string,
  data: CompleteSprintRequest,
): Promise<Sprint> {
  const response = await request<{ sprint: Sprint }>(
    'POST',
    `/sprints/${encodeURIComponent(sprintId)}/complete`,
    data,
  )
  return response.sprint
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
