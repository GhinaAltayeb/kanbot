import { differenceInCalendarDays, format, parseISO, startOfToday } from 'date-fns'
import { useState } from 'react'
import { DndContext, DragOverlay } from '@dnd-kit/core'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { TodoDetailsDialog } from '@/features/todos/components/TodoDetailsDialog'
import { BoardColumn } from '@/features/board/components/BoardColumn'
import { BoardTodoDragPreview } from '@/features/board/components/BoardTodoCard'
import { boardQueryKeys } from '@/features/board/hooks/useSprintBoard'
import { useSprintBoardDnd } from '@/features/board/hooks/useSprintBoardDnd'
import { SprintSummarySection } from '@/features/ai/components/SprintSummarySection'
import { CompleteSprintDialog } from '@/features/sprints/components/CompleteSprintDialog'
import type { Sprint, SprintBoardResponse, Todo, TodoStatus } from '@/types/api'

const boardStatuses: TodoStatus[] = ['todo', 'in_progress', 'in_review', 'done']

interface ActiveSprintBoardProps {
  projectId: string
  sprint: Sprint
  plannedSprints: Sprint[]
  board: SprintBoardResponse
}

function formatSprintDates(startDate: string | null, endDate: string | null) {
  if (!startDate && !endDate) return 'Dates not set'
  const formatDate = (date: string) => format(parseISO(date), 'MMM d')
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`
  if (startDate) return `Starts ${formatDate(startDate)}`
  if (endDate) return `Ends ${formatDate(endDate)}`
  return 'Dates not set'
}

function getDaysRemaining(endDate: string | null) {
  if (!endDate) return 'No end date'
  const days = differenceInCalendarDays(parseISO(endDate), startOfToday())
  if (days < 0)
    return `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} overdue`
  if (days === 0) return 'Ends today'
  return `${days} ${days === 1 ? 'day' : 'days'} left`
}

export function ActiveSprintBoard({
  projectId,
  sprint,
  plannedSprints,
  board,
}: ActiveSprintBoardProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [completeSprintOpen, setCompleteSprintOpen] = useState(false)
  const columns = board.columns
  const boardSprint = board.sprint
  const boardDnd = useSprintBoardDnd({
    projectId,
    sprintId: sprint.id,
    columns,
  })

  const totalPoints = boardSprint.stats.totalPoints
  const donePoints = boardSprint.stats.donePoints
  const progress = totalPoints > 0 ? Math.min((donePoints / totalPoints) * 100, 100) : 0

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium text-primary">Project board</p>
          <h1 className="text-2xl font-semibold tracking-tight">Active Sprint</h1>
        </div>
        <Button type="button" onClick={() => setCompleteSprintOpen(true)}>
          Complete sprint
        </Button>
      </header>

      <section
        aria-label={`${boardSprint.name} progress`}
        className="space-y-4 rounded-xl border border-border bg-card p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg font-semibold text-foreground">
                {boardSprint.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {formatSprintDates(boardSprint.startDate, boardSprint.endDate)}
                {' · '}
                {getDaysRemaining(boardSprint.endDate)}
              </p>
            </div>
            <p className="text-sm text-secondary-foreground">
              Goal: {boardSprint.goal || 'No sprint goal set'}
            </p>
          </div>
          <p className="text-sm font-medium text-secondary-foreground">
            {donePoints} / {totalPoints} pts done
            <span className="mx-2 text-border" aria-hidden="true">
              ·
            </span>
            {boardSprint.stats.doneTodos} / {boardSprint.stats.totalTodos} todos done
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Sprint points completed"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="h-2.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      <SprintSummarySection sprint={boardSprint} />

      <DndContext
        sensors={boardDnd.sensors}
        collisionDetection={boardDnd.collisionDetection}
        onDragStart={boardDnd.onDragStart}
        onDragEnd={boardDnd.onDragEnd}
        onDragCancel={boardDnd.onDragCancel}
        accessibility={{
          announcements: boardDnd.announcements,
          screenReaderInstructions: {
            draggable:
              'To move a todo, focus its drag handle, press Space, use the arrow keys to choose a status and position, then press Space to drop or Escape to cancel.',
          },
        }}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {boardStatuses.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              todos={columns[status]}
              onTodoSelect={setSelectedTodo}
              onMoveTodo={boardDnd.moveToStatus}
              dragDisabled={boardDnd.isMoving}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {boardDnd.activeTodo ? (
            <BoardTodoDragPreview todo={boardDnd.activeTodo} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <TodoDetailsDialog
        todo={selectedTodo}
        open={selectedTodo !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTodo(null)
        }}
        onSaved={() => setSelectedTodo(null)}
        onDeleted={() => {
          setSelectedTodo(null)
          void queryClient.invalidateQueries({
            queryKey: boardQueryKeys.sprint(sprint.id),
          })
        }}
      />

      <CompleteSprintDialog
        projectId={projectId}
        sprint={boardSprint}
        plannedSprints={plannedSprints}
        doneTodos={columns.done.length}
        notDoneTodos={boardSprint.stats.totalTodos - columns.done.length}
        open={completeSprintOpen}
        onOpenChange={setCompleteSprintOpen}
        onCompleted={(completedSprint) => {
          void navigate(
            `/projects/${encodeURIComponent(projectId)}/sprints/${encodeURIComponent(completedSprint.id)}`,
          )
        }}
      />
    </section>
  )
}
