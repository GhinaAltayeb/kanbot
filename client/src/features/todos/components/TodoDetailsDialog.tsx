import { useState } from 'react'
import type { Todo } from '@/types/api'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TodoDeleteDialog } from '@/features/todos/components/TodoDeleteDialog'
import { TodoDetailsFooter } from '@/features/todos/components/TodoDetailsFooter'
import { TodoDetailsFormFields } from '@/features/todos/components/TodoDetailsFormFields'
import { useTodoDetailsForm } from '@/features/todos/hooks/useTodoDetailsForm'

interface TodoDetailsDialogProps {
  todo: Todo | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (todo: Todo) => void
  onDeleted: () => void
}

export function TodoDetailsDialog({
  todo,
  open,
  onOpenChange,
  onSaved,
  onDeleted,
}: TodoDetailsDialogProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const detailsForm = useTodoDetailsForm({ todo, open, onOpenChange, onSaved })

  return (
    <>
      <Dialog open={open} onOpenChange={detailsForm.requestClose}>
        <DialogContent
          onPointerDownOutside={(event) => {
            event.preventDefault()
            detailsForm.requestClose(false)
          }}
          className="h-[min(90dvh,52rem)] max-w-4xl grid-rows-[auto_minmax(0,1fr)] overflow-hidden p-0"
        >
          <DialogHeader className="border-b border-border bg-background-subtle px-6 py-5 pr-14">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-primary/20 bg-primary-faint px-2 py-1 font-mono text-xs font-medium text-primary">
                {todo?.key}
              </span>
              <span className="text-xs text-muted-foreground">
                {todo?.type} · created{' '}
                {todo ? new Date(todo.createdAt).toLocaleDateString() : ''}
              </span>
            </div>
            <DialogTitle className="sr-only">Todo details</DialogTitle>
            <DialogDescription className="sr-only">
              Edit todo details and save your changes.
            </DialogDescription>
          </DialogHeader>

          {todo ? (
            <form
              onSubmit={detailsForm.handleSubmit}
              className="flex min-h-0 flex-col overflow-y-auto overscroll-contain"
            >
              <TodoDetailsFormFields
                todo={todo}
                control={detailsForm.control}
                register={detailsForm.register}
                errors={detailsForm.errors}
                title={detailsForm.title}
                editableSprints={detailsForm.editableSprints}
                sprintsPending={detailsForm.sprintsPending}
                sprintsError={detailsForm.sprintsError}
                formError={detailsForm.formError}
              />
              <TodoDetailsFooter
                isPending={detailsForm.isPending}
                discardOpen={detailsForm.discardOpen}
                setDiscardOpen={detailsForm.setDiscardOpen}
                onDelete={() => setDeleteOpen(true)}
                onCancel={() => detailsForm.requestClose(false)}
                onDiscard={detailsForm.discardChanges}
              />
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <TodoDeleteDialog
        todo={todo}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => {
          setDeleteOpen(false)
          onDeleted()
          onOpenChange(false)
        }}
      />
    </>
  )
}
