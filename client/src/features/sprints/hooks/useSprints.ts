import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import * as sprintsApi from '@/api/sprints'
import type {
  CreateSprintRequest,
  Sprint,
  StartSprintRequest,
  UpdateSprintRequest,
} from '@/types/api'

export const sprintQueryKeys = {
  list: (projectId: string) => ['sprints', projectId] as const,
  todos: (projectId: string, sprintId: string) =>
    ['todos', projectId, 'sprint', sprintId] as const,
}

export function useProjectSprints(projectId: string | undefined) {
  return useQuery({
    queryKey: sprintQueryKeys.list(projectId ?? ''),
    queryFn: () => {
      if (!projectId) throw new Error('A project id is required to load sprints.')
      return sprintsApi.listProjectSprints(projectId)
    },
    enabled: Boolean(projectId),
  })
}

export function useSprintTodos(projectId: string, sprintId: string) {
  return useQuery({
    queryKey: sprintQueryKeys.todos(projectId, sprintId),
    queryFn: () => sprintsApi.listSprintTodos(projectId, sprintId),
    enabled: Boolean(projectId && sprintId),
  })
}

function invalidateProjectSprints(queryClient: QueryClient, projectId: string) {
  return queryClient.invalidateQueries({
    queryKey: sprintQueryKeys.list(projectId),
  })
}

function invalidateProjectTodos(queryClient: QueryClient, projectId: string) {
  return queryClient.invalidateQueries({ queryKey: ['todos', projectId] })
}

function invalidateProjectSprintAndTodoData(queryClient: QueryClient, projectId: string) {
  return Promise.all([
    invalidateProjectSprints(queryClient, projectId),
    invalidateProjectTodos(queryClient, projectId),
  ])
}

export function useCreateSprint(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateSprintRequest) => sprintsApi.createSprint(projectId, data),
    onSuccess: () => invalidateProjectSprintAndTodoData(queryClient, projectId),
  })
}

export function useUpdateSprint(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sprintId, data }: { sprintId: string; data: UpdateSprintRequest }) =>
      sprintsApi.updateSprint(sprintId, data),
    onSuccess: (updatedSprint) => {
      queryClient.setQueryData<Sprint[]>(sprintQueryKeys.list(projectId), (sprints) =>
        sprints?.map((sprint) =>
          sprint.id === updatedSprint.id ? updatedSprint : sprint,
        ),
      )
      return invalidateProjectSprints(queryClient, projectId)
    },
  })
}

export function useDeleteSprint(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sprintId: string) => sprintsApi.deleteSprint(sprintId),
    onSuccess: (_result, sprintId) => {
      queryClient.setQueryData<Sprint[]>(sprintQueryKeys.list(projectId), (sprints) =>
        sprints?.filter((sprint) => sprint.id !== sprintId),
      )
      queryClient.removeQueries({
        queryKey: sprintQueryKeys.todos(projectId, sprintId),
      })
      return invalidateProjectSprintAndTodoData(queryClient, projectId)
    },
  })
}

export function useStartSprint(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sprintId, data }: { sprintId: string; data: StartSprintRequest }) =>
      sprintsApi.startSprint(sprintId, data),
    onSuccess: (startedSprint) => {
      queryClient.setQueryData<Sprint[]>(sprintQueryKeys.list(projectId), (sprints) =>
        sprints?.map((sprint) =>
          sprint.id === startedSprint.id ? startedSprint : sprint,
        ),
      )
    },
    onSettled: () => invalidateProjectSprints(queryClient, projectId),
  })
}

export function getEditableSprints(sprints: Sprint[] | undefined) {
  return (
    sprints?.filter(
      (sprint) => sprint.status === 'planned' || sprint.status === 'active',
    ) ?? []
  )
}
