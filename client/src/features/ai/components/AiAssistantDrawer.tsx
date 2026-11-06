import { useState, type FormEvent, type KeyboardEvent } from 'react'
import ReactMarkdown from 'react-markdown'
import { Plus, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AiErrorState } from '@/features/ai/components/AiErrorState'
import { AiDisclaimer } from '@/features/ai/components/AiDisclaimer'
import { GenerateTodosDialog } from '@/features/ai/components/GenerateTodosDialog'
import { AiLoadingState } from '@/features/ai/components/AiLoadingState'
import { PlanSprintDialog } from '@/features/ai/components/PlanSprintDialog'
import { SprintSummarySection } from '@/features/ai/components/SprintSummarySection'
import { useAiChatStore } from '@/features/ai/ai-chat-store'
import { useSendAiChat } from '@/features/ai/hooks/useAi'
import { useProjectSprints } from '@/features/sprints/hooks/useSprints'
import type { ChatMessage, Sprint } from '@/types/api'

interface AiAssistantDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  isMock: boolean
}

const quickActions = ['Create todos', 'Plan sprint', 'Summarize sprint']

export function AiAssistantDrawer({
  open,
  onOpenChange,
  projectId,
  isMock,
}: AiAssistantDrawerProps) {
  const [draft, setDraft] = useState('')
  const [generateTodosOpen, setGenerateTodosOpen] = useState(false)
  const [planSprintOpen, setPlanSprintOpen] = useState(false)
  const [summarySprint, setSummarySprint] = useState<Sprint | null>(null)
  const [chatError, setChatError] = useState<{
    projectId: string
    generation: number
    error: unknown
  } | null>(null)
  const messages = useAiChatStore((state) => state.messages)
  const pending = useAiChatStore((state) => state.pending)
  const chatProjectId = useAiChatStore((state) => state.projectId)
  const generation = useAiChatStore((state) => state.generation)
  const addMessage = useAiChatStore((state) => state.addMessage)
  const setPendingForChat = useAiChatStore((state) => state.setPendingForChat)
  const clearChat = useAiChatStore((state) => state.clearChat)
  const mutation = useSendAiChat()
  const sprintsQuery = useProjectSprints(projectId)
  const activeSprint = sprintsQuery.data?.find((sprint) => sprint.status === 'active')
  const currentMessages = chatProjectId === projectId ? messages : []
  const isPending = chatProjectId === projectId && pending

  const sendMessages = (conversation: ChatMessage[]) => {
    const currentChat = useAiChatStore.getState()
    if (currentChat.projectId !== projectId || currentChat.pending) return

    const requestGeneration = currentChat.generation
    setChatError(null)
    setPendingForChat(projectId, requestGeneration, true)
    mutation.mutate(
      { projectId, generation: requestGeneration, messages: conversation },
      {
        onError: (error) => {
          const current = useAiChatStore.getState()
          if (
            current.projectId === projectId &&
            current.generation === requestGeneration
          ) {
            setChatError({
              projectId,
              generation: requestGeneration,
              error,
            })
          }
        },
      },
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const content = draft.trim()
    if (!content || pending || chatProjectId !== projectId) return

    const message: ChatMessage = { role: 'user', content }
    addMessage(projectId, message)
    setDraft('')
    sendMessages([...messages, message])
  }

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  const handleRetry = () => {
    if (chatProjectId !== projectId) return
    sendMessages(useAiChatStore.getState().messages)
  }

  const handleNewChat = () => {
    clearChat()
    setChatError(null)
    setDraft('')
  }

  const isCurrentError =
    chatError?.projectId === projectId && chatError.generation === generation
  const visibleError = isCurrentError ? chatError.error : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="inset-y-0 right-0 left-auto flex h-dvh w-[min(100vw,28rem)] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-y-0 border-r-0 bg-background p-0">
        <DialogHeader className="flex-row items-start justify-between border-b border-border bg-card px-5 py-4 pr-14">
          <div className="space-y-1">
            <DialogTitle className="flex items-center gap-2">
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              Kanbot Assistant
              {isMock ? (
                <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Mock AI
                </span>
              ) : null}
            </DialogTitle>
            <DialogDescription>
              Ask questions about your project and backlog.
            </DialogDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0"
            onClick={handleNewChat}
            disabled={currentMessages.length === 0 && !isPending}
          >
            <Plus aria-hidden="true" />
            New chat
          </Button>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 border-b border-border bg-background-subtle px-5 py-3">
          {quickActions.map((action) => (
            <Button
              key={action}
              type="button"
              size="sm"
              variant="outline"
              disabled={
                action === 'Summarize sprint' &&
                (!activeSprint || sprintsQuery.isPending || sprintsQuery.isError)
              }
              title={
                action !== 'Summarize sprint'
                  ? undefined
                  : sprintsQuery.isError
                    ? 'Unable to load the active sprint.'
                    : !activeSprint
                      ? 'There is no active sprint to summarize.'
                      : undefined
              }
              onClick={() => {
                if (action === 'Create todos') setGenerateTodosOpen(true)
                if (action === 'Plan sprint') setPlanSprintOpen(true)
                if (action === 'Summarize sprint' && activeSprint) {
                  setSummarySprint(activeSprint)
                }
              }}
            >
              {action}
            </Button>
          ))}
        </div>

        <div
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          role="log"
          aria-label="Conversation"
          aria-live="polite"
        >
          {currentMessages.length === 0 && !isPending ? (
            <p className="text-sm text-muted-foreground">
              Start a conversation about this project.
            </p>
          ) : null}
          {currentMessages.map((message, index) => (
            <div
              key={`${index}-${message.role}`}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm ${
                  message.role === 'user'
                    ? 'bg-primary-faint text-foreground'
                    : 'border border-border bg-card text-card-foreground'
                }`}
              >
                {message.role === 'assistant' ? (
                  <div className="prose prose-sm max-w-none break-words [&_a]:text-primary [&_blockquote]:border-l-border [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_table]:block [&_table]:overflow-x-auto">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                )}
              </div>
            </div>
          ))}
          {isPending ? <AiLoadingState label="Thinking..." /> : null}
          {visibleError ? (
            <AiErrorState
              error={visibleError}
              onRetry={handleRetry}
              retryDisabled={isPending}
            />
          ) : null}
        </div>

        <div className="border-t border-input bg-card px-5 py-4">
          <form className="flex items-end gap-2" onSubmit={handleSubmit}>
            <label htmlFor="ai-chat-input" className="sr-only">
              Ask Kanbot
            </label>
            <textarea
              id="ai-chat-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Ask Kanbot..."
              rows={2}
              disabled={isPending || chatProjectId !== projectId}
              className="min-h-10 flex-1 resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            />
            <Button
              type="submit"
              disabled={!draft.trim() || isPending || chatProjectId !== projectId}
            >
              Send
            </Button>
          </form>
          <div className="mt-3">
            <AiDisclaimer />
          </div>
        </div>
      </DialogContent>
      <GenerateTodosDialog
        projectId={projectId}
        open={generateTodosOpen}
        onOpenChange={setGenerateTodosOpen}
      />
      <PlanSprintDialog
        projectId={projectId}
        open={planSprintOpen}
        onOpenChange={setPlanSprintOpen}
      />
      <Dialog
        open={summarySprint !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSummarySprint(null)
        }}
      >
        <DialogContent className="max-h-[85dvh] w-[min(100vw-2rem,42rem)] max-w-none overflow-y-auto">
          {summarySprint ? (
            <>
              <DialogHeader>
                <DialogTitle>Summarize {summarySprint.name}</DialogTitle>
                <DialogDescription>
                  Generate or regenerate the saved summary for the active sprint.
                </DialogDescription>
              </DialogHeader>
              <SprintSummarySection sprint={summarySprint} />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
