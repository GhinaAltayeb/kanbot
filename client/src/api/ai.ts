import { request } from '@/api/client'
import type {
  AiStatusResponse,
  ChatRequest,
  ChatResponse,
  GenerateTodosRequest,
  GenerateTodosResponse,
  PlanSprintRequest,
  PlanSprintResponse,
  SprintSummaryResponse,
} from '@/types/api'

export async function getAiStatus(): Promise<AiStatusResponse> {
  return request<AiStatusResponse>('GET', '/ai/status')
}

export async function sendChatMessage(
  projectId: string,
  data: ChatRequest,
): Promise<ChatResponse> {
  return request<ChatResponse>(
    'POST',
    `/projects/${encodeURIComponent(projectId)}/ai/chat`,
    data,
  )
}

export async function generateTodos(
  projectId: string,
  data: GenerateTodosRequest,
): Promise<GenerateTodosResponse> {
  return request<GenerateTodosResponse>(
    'POST',
    `/projects/${encodeURIComponent(projectId)}/ai/generate-todos`,
    data,
  )
}

export async function planSprint(
  projectId: string,
  data: PlanSprintRequest,
): Promise<PlanSprintResponse> {
  return request<PlanSprintResponse>(
    'POST',
    `/projects/${encodeURIComponent(projectId)}/ai/plan-sprint`,
    data,
  )
}

export async function generateSprintSummary(
  sprintId: string,
): Promise<SprintSummaryResponse> {
  return request<SprintSummaryResponse>(
    'POST',
    `/sprints/${encodeURIComponent(sprintId)}/ai/summary`,
  )
}
