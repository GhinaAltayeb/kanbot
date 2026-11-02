import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { TODO_PRIORITIES, TODO_TYPES } from '@/types/api'
import type { BacklogFilters } from '@/features/backlog/hooks/useBacklog'

export function useBacklogFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const [searchState, setSearchState] = useState({ source: urlSearch, value: urlSearch })
  const searchValue = searchState.source === urlSearch ? searchState.value : urlSearch
  
  const priorityParam = searchParams.get('priority')
  const priority = TODO_PRIORITIES.find((value) => value === priorityParam)
  
  const typeParam = searchParams.get('type')
  const type = TODO_TYPES.find((value) => value === typeParam)
  
  const filters = useMemo<BacklogFilters>(
    () => ({ search: urlSearch || undefined, priority, type }),
    [priority, type, urlSearch],
  )

  useEffect(() => {
    const search = searchValue.trim()
    if (search === urlSearch) return

    const timeoutId = window.setTimeout(() => {
      setSearchParams(
        (currentParams) => {
          const nextParams = new URLSearchParams(currentParams)
          if (search) nextParams.set('search', search)
          else nextParams.delete('search')
          return nextParams
        },
        { replace: true },
      )
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [searchValue, setSearchParams, urlSearch])

  const setSearchValue = (value: string) => {
    setSearchState({ source: urlSearch, value })
  }

  const setFilter = (key: 'priority' | 'type', value: string) => {
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams)
      if (value === 'all') nextParams.delete(key)
      else nextParams.set(key, value)
      return nextParams
    })
  }

  const clearFilters = () => {
    setSearchState({ source: urlSearch, value: '' })
    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams)
      nextParams.delete('search')
      nextParams.delete('priority')
      nextParams.delete('type')
      return nextParams
    })
  }

  return {
    filters,
    searchValue,
    hasFilters: Boolean(urlSearch || priority || type),
    setSearchValue,
    setFilter,
    clearFilters,
  }
}
