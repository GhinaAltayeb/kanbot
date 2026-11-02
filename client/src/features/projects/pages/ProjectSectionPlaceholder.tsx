import { useLocation } from 'react-router'
import { EmptyState } from '@/components/EmptyState'

const sectionTitles: Record<string, string> = {
  backlog: 'Backlog',
  board: 'Board',
  sprints: 'Sprints',
}

export function ProjectSectionPlaceholder() {
  const { pathname } = useLocation()
  const section = pathname.split('/').filter(Boolean).at(-1) ?? ''
  const title = sectionTitles[section] ?? 'Project'

  return (
    <div className="mx-auto max-w-5xl">
      <EmptyState title={`${title} is coming soon`} />
    </div>
  )
}
