import { useState } from 'react'
import type { Todo } from '@/types/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && deleteTodo.isPending) return
        if (nextOpen) setErrorMessage(null)
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {todo?.key}?</DialogTitle>
          <DialogDescription>
            This will permanently delete “{todo?.title}”. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {errorMessage ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={deleteTodo.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteTodo.isPending || !todo}
            onClick={() => void handleDelete()}
          >
            {deleteTodo.isPending ? 'Deleting…' : 'Delete todo'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
