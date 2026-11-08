/**
 * Client-side export utilities.
 * Pure functions — no React, no side effects except downloadBlob.
 */

import type { Sprint, SprintBoardResponse, Todo, TodoStatus } from '@/types/api'

// ─── CSV helpers ────────────────────────────────────────────────────────────

/** Neutralise spreadsheet formula injection (Excel / Google Sheets). */
function sanitizeCell(raw: string): string {
  return /^[=+\-@]/.test(raw) ? `'${raw}` : raw
}

/** Wrap a cell value in quotes, doubling any internal quotes. */
function csvCell(value: string | number | null | undefined): string {
  const str = sanitizeCell(String(value ?? ''))
  // Quote if the value contains a comma, quote, newline, or leading/trailing space.
  if (/[",\n\r]/.test(str) || str !== str.trim()) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function csvRow(cells: (string | number | null | undefined)[]): string {
  return cells.map(csvCell).join(',')
}

const TODO_STATUS_LABELS: Record<TodoStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

// ─── Public format functions ─────────────────────────────────────────────────

/**
 * Build a UTF-8 BOM CSV string from a list of todos.
 * Columns: Key, Title, Type, Priority, Story Points, Status, Labels, Due Date.
 */
export function todosToCSV(todos: Todo[]): string {
  const header = csvRow(['Key', 'Title', 'Type', 'Priority', 'Story Points', 'Status', 'Labels', 'Due Date'])
  const rows = todos.map((t) =>
    csvRow([
      t.key,
      t.title,
      t.type,
      t.priority,
      t.storyPoints ?? '',
      TODO_STATUS_LABELS[t.status],
      t.labels.join('; '),
      t.dueDate ?? '',
    ]),
  )
  // UTF-8 BOM so Excel opens it correctly
  return '\uFEFF' + [header, ...rows].join('\r\n')
}

/**
 * Build a Markdown string from a list of todos.
 * Columns: Key, Title, Type, Priority, Points, Status, Labels, Due Date.
 */
export function todosToMarkdown(todos: Todo[], projectName?: string): string {
  const lines: string[] = []

  if (projectName) {
    lines.push(`# ${projectName} — Backlog`, '')
  } else {
    lines.push('# Backlog', '')
  }

  lines.push(
    '| Key | Title | Type | Priority | Points | Status | Labels | Due Date |',
    '|-----|-------|------|----------|--------|--------|--------|----------|',
  )

  for (const t of todos) {
    const mdCell = (v: string) => v.replace(/\|/g, '\\|')
    lines.push(
      `| ${t.key} | ${mdCell(t.title)} | ${t.type} | ${t.priority} | ${t.storyPoints ?? '—'} | ${TODO_STATUS_LABELS[t.status]} | ${mdCell(t.labels.join(', '))} | ${t.dueDate ?? '—'} |`,
    )
  }

  return lines.join('\n')
}

/**
 * Build a Markdown export for a sprint details page.
 * Includes: name, goal, dates, stats, todos grouped by status, and AI summary.
 */
export function sprintToMarkdown(
  sprint: Sprint,
  board: SprintBoardResponse,
): string {
  const lines: string[] = []

  // Header
  lines.push(`# ${sprint.name}`, '')

  if (sprint.goal) {
    lines.push(`**Goal:** ${sprint.goal}`, '')
  }

  // Dates
  const dateParts: string[] = []
  if (sprint.startDate) dateParts.push(`Start: ${sprint.startDate}`)
  if (sprint.endDate) dateParts.push(`End: ${sprint.endDate}`)
  if (dateParts.length) lines.push(dateParts.join('  ·  '), '')

  // Status
  lines.push(`**Status:** ${sprint.status}`, '')

  // Stats
  const stats =
    sprint.status === 'completed' && sprint.completedStats
      ? sprint.completedStats
      : sprint.stats
  const completionPct =
    stats.totalTodos > 0 ? Math.round((stats.doneTodos / stats.totalTodos) * 100) : 0

  lines.push('## Stats', '')
  lines.push(`| Metric | Value |`)
  lines.push(`|--------|-------|`)
  lines.push(`| Completed todos | ${stats.doneTodos} / ${stats.totalTodos} |`)
  lines.push(`| Points done | ${stats.donePoints} / ${stats.totalPoints} |`)
  if (sprint.completedStats) {
    lines.push(`| Carried over | ${sprint.completedStats.carriedOver} |`)
  }
  lines.push(`| Completion | ${completionPct}% |`)
  lines.push('')

  // Todos grouped by status
  const statusOrder: TodoStatus[] = ['todo', 'in_progress', 'in_review', 'done']
  lines.push('## Todos', '')

  for (const status of statusOrder) {
    const todos = board.columns[status]
    if (todos.length === 0) continue

    lines.push(`### ${TODO_STATUS_LABELS[status]}`, '')
    lines.push(
      '| Key | Title | Type | Priority | Points | Due Date |',
      '|-----|-------|------|----------|--------|----------|',
    )
    for (const t of todos) {
      const mdCell = (v: string) => v.replace(/\|/g, '\\|')
      lines.push(
        `| ${t.key} | ${mdCell(t.title)} | ${t.type} | ${t.priority} | ${t.storyPoints ?? '—'} | ${t.dueDate ?? '—'} |`,
      )
    }
    lines.push('')
  }

  // AI summary
  const summary = sprint.summary
  if (summary) {
    lines.push('## AI Summary', '')
    lines.push(summary.content, '')
    lines.push(`*Generated at: ${summary.generatedAt}*`, '')
  }

  return lines.join('\n')
}

// ─── Download helper ─────────────────────────────────────────────────────────

/**
 * Trigger a browser file download from a string.
 * Uses a temporary `<a>` element and object URL — no server round-trip.
 */
export function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Revoke after the browser has had a chance to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
