import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { TODO_PRIORITIES, TODO_TYPES } from '@/types/api'
import type { BacklogFilters } from '@/features/backlog/hooks/useBacklog'

export function useBacklogFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSearch = searchParams.get('search') ?? ''
  const priorityParam = searchParams.get('priority')
  const typeParam = searchParams.get('type')

  const priority = TODO_PRIORITIES.find((v) => v === priorityParam)
  const type = TODO_TYPES.find((v) => v === typeParam)

  // Local input value — what the user sees in the text box.
  // Initialized from the URL (handles hard reload / direct link with ?search=).
  const [inputValue, setInputValue] = useState(urlSearch)

  // Track whether the user is actively typing so we can suppress
  // the URL → input sync that would discard in-progress typed text.
  const isTypingRef = useRef(false)

  // Sync input ← URL only when the URL changes from outside
  // (browser back/forward, a link) — never while the user is typing.
  const prevUrlSearch = useRef(urlSearch)
  useEffect(() => {
    if (prevUrlSearch.current !== urlSearch && !isTypingRef.current) {
      setInputValue(urlSearch)
    }
    prevUrlSearch.current = urlSearch
  }, [urlSearch])

  // Debounced URL update: write inputValue → URL after 300 ms of no typing.
  useEffect(() => {
    const trimmed = inputValue.trim()
    // If the input already matches the URL, nothing to do.
    if (trimmed === urlSearch) {
      isTypingRef.current = false
      return
    }

    const id = window.setTimeout(() => {
      isTypingRef.current = false
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (trimmed) next.set('search', trimmed)
          else next.delete('search')
          return next
        },
        { replace: true },
      )
    }, 300)

    return () => window.clearTimeout(id)
  }, [inputValue, urlSearch, setSearchParams])

  const setSearchValue = useCallback((value: string) => {
    isTypingRef.current = true
    setInputValue(value)
  }, [])

  const setFilter = useCallback(
    (key: 'priority' | 'type', value: string) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (value === 'all') next.delete(key)
          else next.set(key, value)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const clearFilters = useCallback(() => {
    isTypingRef.current = false
    setInputValue('')
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('search')
        next.delete('priority')
        next.delete('type')
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  // The filters object uses urlSearch (the settled, debounced value) so the
  // query only re-runs after the debounce — never on every keystroke.
  const filters: BacklogFilters = {
    search: urlSearch || undefined,
    priority,
    type,
  }

  return {
    filters,
    searchValue: inputValue,
    hasFilters: Boolean(urlSearch || priority || type),
    setSearchValue,
    setFilter,
    clearFilters,
  }
}
