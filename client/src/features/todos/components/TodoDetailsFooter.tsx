import type { Dispatch, SetStateAction } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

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
      <footer className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border bg-popover px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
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

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard changes?</DialogTitle>
            <DialogDescription>Your unsaved changes will be lost.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDiscardOpen(false)}
            >
              Keep editing
            </Button>
            <Button type="button" variant="destructive" onClick={onDiscard}>
              Discard changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
