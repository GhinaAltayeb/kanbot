import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'

const STORAGE_KEY = 'kanbot-shortcuts'

function readShortcutsEnabled() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch (error) {
    console.error('Unable to read the keyboard shortcuts setting.', error)
    return true
  }
}

export function useKeyboardShortcuts() {
  const [shortcutsEnabled, setShortcutsEnabled] = useState(readShortcutsEnabled)
  const [helpOpen, setHelpOpen] = useState(false)
  const { projectId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const sequenceActive = useRef(false)
  const sequenceTimeout = useRef<number | null>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, shortcutsEnabled ? 'on' : 'off')
    } catch (error) {
      console.error('Unable to save the keyboard shortcuts setting.', error)
    }
  }, [shortcutsEnabled])

  useEffect(() => {
    const clearSequence = () => {
      sequenceActive.current = false
      if (sequenceTimeout.current !== null) {
        window.clearTimeout(sequenceTimeout.current)
        sequenceTimeout.current = null
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.matches(
            'input, textarea, select, [contenteditable="true"], [role="combobox"]',
          ))
      const hasOpenDialog = document.querySelector(
        '[role="dialog"], [role="alertdialog"]',
      )

      if (
        !shortcutsEnabled ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.repeat ||
        event.isComposing ||
        isTyping ||
        hasOpenDialog
      ) {
        clearSequence()
        return
      }

      const key = event.key.toLowerCase()

      if (sequenceActive.current) {
        clearSequence()
        const destination = {
          b: 'board',
          l: 'backlog',
          s: 'sprints',
        }[key]

        if (destination && projectId) {
          event.preventDefault()
          navigate(`/projects/${encodeURIComponent(projectId)}/${destination}`)
          return
        }
      }

      if (key === 'g') {
        sequenceActive.current = true
        sequenceTimeout.current = window.setTimeout(clearSequence, 1000)
        return
      }

      if (key === 'c' && projectId) {
        event.preventDefault()
        if (location.pathname.endsWith('/backlog')) {
          document.getElementById('quick-create-todo')?.focus()
        } else {
          navigate(`/projects/${encodeURIComponent(projectId)}/backlog`, {
            state: { keyboardShortcut: 'createTodo' },
          })
        }
        return
      }

      if (key === '/' && location.pathname.endsWith('/backlog')) {
        event.preventDefault()
        document.getElementById('backlog-search')?.focus()
        return
      }

      if (event.key === '?') {
        event.preventDefault()
        setHelpOpen(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (sequenceTimeout.current !== null) {
        window.clearTimeout(sequenceTimeout.current)
      }
    }
  }, [location.pathname, navigate, projectId, shortcutsEnabled])

  return {
    shortcutsEnabled,
    setShortcutsEnabled,
    helpOpen,
    setHelpOpen,
  }
}
