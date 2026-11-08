import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { TODO_PRIORITIES, TODO_TYPES } from '@/types/api'
import type { BacklogFilters as BacklogFilterValues } from '@/features/backlog/hooks/useBacklog'

interface BacklogFiltersProps {
  filters: BacklogFilterValues
  searchValue: string
  onSearchChange: (value: string) => void
  onFilterChange: (key: 'priority' | 'type', value: string) => void
  onClear: () => void
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function BacklogFilters({
  filters,
  searchValue,
  onSearchChange,
  onFilterChange,
  onClear,
}: BacklogFiltersProps) {
  const hasFilters = Boolean(filters.search || filters.priority || filters.type)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-48 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="backlog-search"
          type="search"
          value={searchValue}
          maxLength={100}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search todos by key, title, or label"
          aria-label="Search todos"
          className="pl-9"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <Select
          value={filters.priority ?? 'all'}
          onValueChange={(value) => onFilterChange('priority', value)}
        >
          <SelectTrigger aria-label="Filter by priority" className="w-36">
            {filters.priority ? titleCase(filters.priority) : 'All priorities'}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {TODO_PRIORITIES.map((priority) => (
              <SelectItem key={priority} value={priority}>
                {titleCase(priority)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.type ?? 'all'}
          onValueChange={(value) => onFilterChange('type', value)}
        >
          <SelectTrigger aria-label="Filter by type" className="w-32">
            {filters.type ? titleCase(filters.type) : 'All types'}
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {TODO_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {titleCase(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  )
}
