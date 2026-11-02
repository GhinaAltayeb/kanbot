import { request } from '@/api/client'
import type { SprintListResponse } from '@/types/api'

export async function listProjectSprints(projectId: string) {
  const response = await request<SprintListResponse>(
    'GET',
    `/projects/${encodeURIComponent(projectId)}/sprints`,
  )
  return response.sprints
}
