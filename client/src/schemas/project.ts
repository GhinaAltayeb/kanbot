import { z } from 'zod'

export const projectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Project name is required')
    .max(80, 'Use 80 characters or fewer.'),
  key: z
    .string()
    .trim()
    .max(6, 'Use 2 to 6 letters.')
    .refine((value) => value === '' || /^[A-Z]{2,6}$/.test(value), 'Use 2 to 6 letters.'),
  description: z.string().trim().max(500, 'Use 500 characters or fewer.'),
})

export type ProjectFormValues = z.infer<typeof projectFormSchema>
