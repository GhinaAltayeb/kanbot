import { z } from 'zod'

export const sprintFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Sprint name is required.').max(80),
    goal: z.string().trim().max(300, 'Use 300 characters or fewer.'),
    startDate: z.union([z.literal(''), z.iso.date()]),
    endDate: z.union([z.literal(''), z.iso.date()]),
  })
  .superRefine((values, context) => {
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be on or after the start date.',
      })
    }
  })

export type SprintFormValues = z.infer<typeof sprintFormSchema>

export const startSprintSchema = z
  .object({
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  })
  .superRefine((values, context) => {
    if (values.endDate < values.startDate) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date must be on or after the start date.',
      })
    }
  })

export type StartSprintFormValues = z.infer<typeof startSprintSchema>
