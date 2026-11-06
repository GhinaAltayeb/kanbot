import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import type { TodoDetailsFormValues, TodoDetailsValues } from '@/schemas/todo'
import {
  STORY_POINTS,
  TODO_PRIORITIES,
  TODO_STATUSES,
  TODO_TYPES,
  type Sprint,
  type Todo,
} from '@/types/api'

const statusLabels: Record<Todo['status'], string> = {
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
}

interface TodoDetailsFormFieldsProps {
  control: Control<TodoDetailsFormValues, unknown, TodoDetailsValues>
  register: UseFormRegister<TodoDetailsFormValues>
  errors: FieldErrors<TodoDetailsFormValues>
  title?: string
  editableSprints: Sprint[]
  sprintsPending: boolean
  sprintsError: boolean
  formError: string | null
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-xs text-destructive">
      {message}
    </p>
  ) : null
}

export function TodoDetailsFormFields({
  control,
  register,
  errors,
  title,
  editableSprints,
  sprintsPending,
  sprintsError,
  formError,
}: TodoDetailsFormFieldsProps) {
  return (
    <div className="grid gap-6 px-6 py-5 md:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.8fr)]">
      <div className="space-y-4">
        <label className="block space-y-1.5 text-sm font-medium">
          Title
          <Input
            autoFocus
            maxLength={200}
            aria-invalid={Boolean(errors.title)}
            {...register('title')}
          />
          <FieldError message={errors.title?.message} />
          <p className="text-xs text-muted-foreground ms-1">
            {title?.length ?? 0}/200 characters
          </p>
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          Description
          <textarea
            rows={10}
            maxLength={5000}
            className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 motion-reduce:transition-none"
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
          <FieldError message={errors.description?.message} />
        </label>
        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Status</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Status">{statusLabels[field.value]}</SelectTrigger>
                <SelectContent>
                  {TODO_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {statusLabels[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.status?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Priority</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Priority">
                  {field.value.charAt(0).toUpperCase() + field.value.slice(1)}
                </SelectTrigger>
                <SelectContent>
                  {TODO_PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.priority?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Type</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Type">
                  {field.value.charAt(0).toUpperCase() + field.value.slice(1)}
                </SelectTrigger>
                <SelectContent>
                  {TODO_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.type?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="storyPoints"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Story points</span>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger aria-label="Story points">
                  {field.value === 'none' ? 'None' : field.value}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {STORY_POINTS.map((points) => (
                    <SelectItem key={points} value={String(points)}>
                      {points}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.storyPoints?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name="sprintId"
          render={({ field }) => (
            <div className="space-y-1.5 text-sm font-medium">
              <span className="block">Sprint</span>
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={sprintsPending || sprintsError}
              >
                <SelectTrigger aria-label="Sprint">
                  {field.value === 'backlog'
                    ? 'Backlog'
                    : (editableSprints.find((sprint) => sprint.id === field.value)?.name ??
                      'Select sprint')}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="backlog">Backlog</SelectItem>
                  {editableSprints.map((sprint) => (
                    <SelectItem key={sprint.id} value={sprint.id}>
                      {sprint.name} ({sprint.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.sprintId?.message} />
              {sprintsError ? (
                <span role="alert" className="text-xs text-destructive">
                  Unable to load project sprints.
                </span>
              ) : null}
            </div>
          )}
        />

        <label className="block space-y-1.5 text-sm font-medium">
          Labels
          <Input
            placeholder="frontend, api"
            aria-invalid={Boolean(errors.labels)}
            {...register('labels')}
          />
          <span className="block text-xs font-normal text-muted-foreground">
            Separate labels with commas.
          </span>
          <FieldError message={errors.labels?.message} />
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          Due date
          <Input
            type="date"
            aria-invalid={Boolean(errors.dueDate)}
            {...register('dueDate')}
          />
          <FieldError message={errors.dueDate?.message} />
        </label>
      </div>
    </div>
  )
}
