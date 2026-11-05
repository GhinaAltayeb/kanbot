import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as aiApi from '@/api/ai'
import { useAiChatStore } from '@/features/ai/ai-chat-store'
import { sprintQueryKeys } from '@/features/sprints/hooks/useSprints'
import { queryKeys } from '@/lib/query-keys'
import type {
  ChatMessage,
  ChatRequest,
  GenerateTodosRequest,
  PlanSprintRequest,
  Sprint,
  SprintBoardResponse,
} from '@/types/api'

export function useAiStatus() {
  return useQuery({
    queryKey: queryKeys.ai.status,
    queryFn: aiApi.getAiStatus,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  })
}

interface SendChatVariables {
  projectId: string
  generation: number
  messages: ChatMessage[]
}

export function useSendAiChat() {
  return useMutation({
    mutationFn: ({ projectId, messages }: SendChatVariables) => {
      const request: ChatRequest = { messages }
      return aiApi.sendChatMessage(projectId, request)
    },
    onSuccess: (response, variables) => {
      useAiChatStore
        .getState()
        .addAssistantReply(variables.projectId, variables.generation, response.message)
    },
    onSettled: (_data, _error, variables) => {
      useAiChatStore
        .getState()
        .setPendingForChat(variables.projectId, variables.generation, false)
    },
  })
}

export function useGenerateTodos(projectId: string) {
  return useMutation({
    mutationFn: (data: GenerateTodosRequest) => aiApi.generateTodos(projectId, data),
  })
}

export function usePlanSprint(projectId: string) {
  return useMutation({
    mutationFn: (data: PlanSprintRequest) => aiApi.planSprint(projectId, data),
  })
}

export function useGenerateSprintSummary(sprintId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => aiApi.generateSprintSummary(sprintId),
    onSuccess: (response) => {
      queryClient.setQueryData<Sprint>(sprintQueryKeys.detail(sprintId), response.sprint)
      queryClient.setQueryData<Sprint[]>(
        sprintQueryKeys.list(response.sprint.projectId),
        (sprints) =>
          sprints?.map((sprint) =>
            sprint.id === response.sprint.id ? response.sprint : sprint,
          ),
      )
      queryClient.setQueryData<SprintBoardResponse>(
        queryKeys.board.sprint(sprintId),
        (board) =>
          board ? { ...board, sprint: response.sprint } : board,
      )
    },
  })
}
