import { z } from 'zod'
import { STORY_POINTS, TODO_PRIORITIES, TODO_STATUSES, TODO_TYPES } from '@/types/api'

const storyPointOptions = ['none', ...STORY_POINTS.map(String)] as const

export const todoDetailsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Use 200 characters or fewer.'),
  description: z.string().max(5000, 'Use 5000 characters or fewer.'),
  type: z.enum(TODO_TYPES),
  status: z.enum(TODO_STATUSES),
  priority: z.enum(TODO_PRIORITIES),
  storyPoints: z.enum(storyPointOptions),
  labels: z
    .string()
    .transform((value) =>
      value
        .split(',')
        .map((label) => label.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().min(1).max(30, 'Labels must be 30 characters or fewer.'))
        .max(10, 'Use 10 labels or fewer.'),
    ),
  dueDate: z.union([z.literal(''), z.iso.date()]),
  sprintId: z.string(),
})

export type TodoDetailsFormValues = z.input<typeof todoDetailsSchema>
export type TodoDetailsValues = z.output<typeof todoDetailsSchema>
