import { format, parseISO } from 'date-fns'

export function formatSprintDates(
  startDate: string | null,
  endDate: string | null,
  dateFormat = 'MMM d, yyyy',
) {
  const formatDate = (date: string) => format(parseISO(date), dateFormat)
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`
  if (startDate) return `Starts ${formatDate(startDate)}`
  if (endDate) return `Ends ${formatDate(endDate)}`
  return 'Dates not set'
}
