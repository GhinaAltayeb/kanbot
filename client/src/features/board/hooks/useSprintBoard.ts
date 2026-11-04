import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/toast-context'
import * as sprintsApi from '@/api/sprints'
import * as todosApi from '@/api/todos'
import { useProjectSprints } from '@/features/sprints/hooks/useSprints'
import type { SprintBoardResponse, Todo, TodoStatus } from '@/types/api'

export const boardQueryKeys = {
  sprint: (sprintId: string) => ['board', sprintId] as const,
}

export function useActiveSprintBoard(projectId: string | undefined) {
  const sprintsQuery = useProjectSprints(projectId)
  const activeSprint = sprintsQuery.data?.find((sprint) => sprint.status === 'active')
  const boardQuery = useQuery({
    queryKey: boardQueryKeys.sprint(activeSprint?.id ?? ''),
    queryFn: () => {
      if (!activeSprint) {
        throw new Error('An active sprint is required to load the board.')
      }
      return sprintsApi.getSprintBoard(activeSprint.id)
    },
    enabled: Boolean(activeSprint),
  })

  return { sprintsQuery, activeSprint, boardQuery }
}

interface MoveBoardTodoVariables {
  todo: Todo
  status: TodoStatus
  position: number
}

export function useMoveBoardTodo(projectId: string, sprintId: string) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const queryKey = boardQueryKeys.sprint(sprintId)

  return useMutation({
    mutationFn: ({ todo, status, position }: MoveBoardTodoVariables) =>
      todosApi.moveTodo(todo.id, { status, position }),
    onMutate: async ({ todo, status, position }) => {
      await queryClient.cancelQueries({ queryKey })
      const previousBoard = queryClient.getQueryData<SprintBoardResponse>(queryKey)

      if (!previousBoard || todo.status === status) return { previousBoard }

      const nextColumns = { ...previousBoard.columns }
      for (const columnStatus of Object.keys(nextColumns) as TodoStatus[]) {
        nextColumns[columnStatus] = nextColumns[columnStatus].filter(
          (item) => item.id !== todo.id,
        )
      }
      const movedTodo = { ...todo, status }
      const targetTodos = [...nextColumns[status]]
      targetTodos.splice(Math.min(position, targetTodos.length), 0, movedTodo)
      nextColumns[status] = targetTodos

      const points = todo.storyPoints ?? 0
      const stats = previousBoard.sprint.stats
      const doneDelta = Number(status === 'done') - Number(todo.status === 'done')
      queryClient.setQueryData<SprintBoardResponse>(queryKey, {
        ...previousBoard,
        columns: nextColumns,
        sprint: {
          ...previousBoard.sprint,
          stats: {
            ...stats,
            doneTodos: stats.doneTodos + doneDelta,
            donePoints: stats.donePoints + points * doneDelta,
            byStatus: {
              ...stats.byStatus,
              [todo.status]: stats.byStatus[todo.status] - 1,
              [status]: stats.byStatus[status] + 1,
            },
          },
        },
      })

      return { previousBoard }
    },
    onError: (error, _variables, context) => {
      if (context?.previousBoard) {
        queryClient.setQueryData(queryKey, context.previousBoard)
      }
      showToast({
        message: error instanceof Error ? error.message : 'Unable to move the todo.',
        tone: 'error',
      })
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ['sprints', projectId] }),
      ])
    },
  })
}
