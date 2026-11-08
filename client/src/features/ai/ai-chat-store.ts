import { create } from 'zustand'
import type { ChatMessage } from '@/types/api'

interface AiChatState {
  messages: ChatMessage[]
  pending: boolean
  projectId: string | null
  generation: number
  /** Whether the AI assistant drawer is open.
   *  Kept here so components deep in the tree (e.g. TodoDetailsFormFields)
   *  can open it without prop-drilling through the Outlet hierarchy. */
  assistantOpen: boolean
  setAssistantOpen: (open: boolean) => void
  setProjectId: (projectId: string | null) => void
  clearChat: () => void
  addMessage: (projectId: string, message: ChatMessage) => void
  setPendingForChat: (projectId: string, generation: number, pending: boolean) => void
  addAssistantReply: (projectId: string, generation: number, message: ChatMessage) => void
}

export const useAiChatStore = create<AiChatState>((set) => ({
  messages: [],
  pending: false,
  projectId: null,
  generation: 0,
  assistantOpen: false,
  setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
  setProjectId: (projectId) =>
    set((state) =>
      state.projectId === projectId
        ? state
        : {
            projectId,
            messages: [],
            pending: false,
            generation: state.generation + 1,
          },
    ),
  clearChat: () =>
    set((state) => ({
      messages: [],
      pending: false,
      generation: state.generation + 1,
    })),
  addMessage: (projectId, message) =>
    set((state) =>
      state.projectId === projectId ? { messages: [...state.messages, message] } : state,
    ),
  setPendingForChat: (projectId, generation, pending) =>
    set((state) =>
      state.projectId === projectId && state.generation === generation
        ? { pending }
        : state,
    ),
  addAssistantReply: (projectId, generation, message) =>
    set((state) =>
      state.projectId === projectId && state.generation === generation
        ? { messages: [...state.messages, message] }
        : state,
    ),
}))
