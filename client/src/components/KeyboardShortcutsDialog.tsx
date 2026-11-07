import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface KeyboardShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
}

const shortcuts = [
  ['c', 'Create a todo (or open the backlog first)'],
  ['/', 'Focus backlog search'],
  ['g, then b', 'Go to the board'],
  ['g, then l', 'Go to the backlog'],
  ['g, then s', 'Go to sprints'],
  ['?', 'Open keyboard shortcuts'],
]

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
  enabled,
  onEnabledChange,
}: KeyboardShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Use these shortcuts while you are on a project page.
          </DialogDescription>
        </DialogHeader>

        <dl className="space-y-3">
          {shortcuts.map(([keys, description]) => (
            <div key={keys} className="flex items-center justify-between gap-4">
              <dt className="shrink-0">
                <kbd className="rounded-md border border-border bg-muted px-2 py-1 font-mono text-xs text-foreground">
                  {keys}
                </kbd>
              </dt>
              <dd className="text-right text-sm text-muted-foreground">
                {description}
              </dd>
            </div>
          ))}
        </dl>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-border pt-4 text-sm font-medium">
          <span>Keyboard shortcuts on/off</span>
          <input
            type="checkbox"
            role="switch"
            checked={enabled}
            onChange={(event) => onEnabledChange(event.target.checked)}
            className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </label>
      </DialogContent>
    </Dialog>
  )
}
