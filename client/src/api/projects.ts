import { request } from '@/api/client'
import type {
  CreateProjectRequest,
  Project,
  ProjectWithStats,
  UpdateProjectRequest,
} from '@/types/api'

export async function listProjects(): Promise<ProjectWithStats[]> {
  const response = await request<{ projects: ProjectWithStats[] }>('GET', '/projects')
  return response.projects
}

export async function getProject(projectId: string): Promise<ProjectWithStats> {
  const response = await request<{ project: ProjectWithStats }>(
    'GET',
    `/projects/${encodeURIComponent(projectId)}`,
  )
  return response.project
}

export async function createProject(data: CreateProjectRequest): Promise<Project> {
  const response = await request<{ project: Project }>('POST', '/projects', data)
  return response.project
}

export async function updateProject(
  projectId: string,
  data: UpdateProjectRequest,
): Promise<Project> {
  const response = await request<{ project: Project }>(
    'PATCH',
    `/projects/${encodeURIComponent(projectId)}`,
    data,
  )
  return response.project
}

export async function deleteProject(projectId: string): Promise<void> {
  await request<void>('DELETE', `/projects/${encodeURIComponent(projectId)}`)
}
