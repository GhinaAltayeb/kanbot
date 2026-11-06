import type { Dispatch, SetStateAction } from 'react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ConfirmDialog'

interface TodoDetailsFooterProps {
  isPending: boolean
  discardOpen: boolean
  setDiscardOpen: Dispatch<SetStateAction<boolean>>
  onDelete: () => void
  onCancel: () => void
  onDiscard: () => void
}

export function TodoDetailsFooter({
  isPending,
  discardOpen,
  setDiscardOpen,
  onDelete,
  onCancel,
  onDiscard,
}: TodoDetailsFooterProps) {
  return (
    <>
      <footer className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-input bg-popover px-6 py-4 shadow-[0_-4px_12px_var(--shadow)] sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="destructive"
          onClick={onDelete}
          disabled={isPending}
        >
          Delete
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </footer>

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard changes?"
        description="Your unsaved changes will be lost."
        cancelLabel="Keep editing"
        confirmLabel="Discard changes"
        onConfirm={onDiscard}
      />
    </>
  )
}
