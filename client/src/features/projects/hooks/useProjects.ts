import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as projectsApi from '@/api/projects'
import type {
  CreateProjectRequest,
  ProjectWithStats,
  UpdateProjectRequest,
} from '@/types/api'

export const projectQueryKeys = {
  all: ['projects'] as const,
  detail: (projectId: string) => ['project', projectId] as const,
}

export function useProjects() {
  return useQuery({
    queryKey: projectQueryKeys.all,
    queryFn: projectsApi.listProjects,
  })
}

export function useProject(projectId: string | undefined) {
  return useQuery({
    queryKey: projectQueryKeys.detail(projectId ?? ''),
    queryFn: () => {
      if (!projectId) {
        throw new Error('A project id is required to load a project.')
      }
      return projectsApi.getProject(projectId)
    },
    enabled: Boolean(projectId),
  })
}

export function useCreateProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateProjectRequest) => projectsApi.createProject(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectQueryKeys.all }),
  })
}

export function useUpdateProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      projectId,
      data,
    }: {
      projectId: string
      data: UpdateProjectRequest
    }) => projectsApi.updateProject(projectId, data),
    onSuccess: (project) => {
      queryClient.setQueryData<ProjectWithStats[]>(projectQueryKeys.all, (projects) =>
        projects?.map((cachedProject) =>
          cachedProject.id === project.id ? { ...cachedProject, ...project } : cachedProject,
        ),
      )
      queryClient.setQueryData<ProjectWithStats>(
        projectQueryKeys.detail(project.id),
        (cachedProject) =>
          cachedProject ? { ...cachedProject, ...project } : cachedProject,
      )
    },
  })
}

export function useDeleteProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (projectId: string) => projectsApi.deleteProject(projectId),
    onSuccess: (_result, projectId) => {
      queryClient.removeQueries({ queryKey: projectQueryKeys.detail(projectId) })
      queryClient.setQueryData<ProjectWithStats[]>(projectQueryKeys.all, (projects) =>
        projects?.filter((project) => project.id !== projectId),
      )
    },
  })
}
