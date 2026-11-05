import { useState } from 'react'
import type { Todo } from '@/types/api'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useDeleteTodo } from '@/features/todos/hooks/useTodoMutations'

interface TodoDeleteDialogProps {
  todo: Todo | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

export function TodoDeleteDialog({
  todo,
  open,
  onOpenChange,
  onDeleted,
}: TodoDeleteDialogProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const deleteTodo = useDeleteTodo()

  const handleDelete = async () => {
    if (!todo || deleteTodo.isPending) return

    setErrorMessage(null)
    try {
      await deleteTodo.mutateAsync({ todoId: todo.id, projectId: todo.projectId })
      onOpenChange(false)
      onDeleted()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to delete the todo.',
      )
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && deleteTodo.isPending) return
        if (nextOpen) setErrorMessage(null)
        onOpenChange(nextOpen)
      }}
      title={`Delete ${todo?.key ?? ''}?`}
      description={`This will permanently delete “${todo?.title ?? ''}”. This action cannot be undone.`}
      confirmLabel="Delete todo"
      pendingLabel="Deleting…"
      isPending={deleteTodo.isPending}
      confirmDisabled={!todo}
      errorMessage={errorMessage}
      onConfirm={() => void handleDelete()}
    />
  )
}
