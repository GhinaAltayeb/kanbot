import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { ApiError, fieldErrors } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'
import { KanbotLogo } from '@/components/KanbotLogo'
import { registerSchema, type RegisterValues } from '@/schemas/auth'
import { useAuthStore } from '../auth-store'
import { ThemeToggle } from '@/features/theme/ThemeToggle'

export function RegisterPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const createAccount = useAuthStore((state) => state.register)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = handleSubmit(async (formValues) => {
    setFormError(null)
    try {
      await createAccount({
        name: formValues.name,
        email: formValues.email,
        password: formValues.password,
      })
      queryClient.clear()
      navigate('/projects', { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        const messages = fieldErrors(error)
        let mappedError = false
        for (const field of ['name', 'email', 'password'] as const) {
          if (messages[field]) {
            setError(field, { type: 'server', message: messages[field] })
            mappedError = true
          }
        }
        if (error.status === 409 && !messages.email) {
          setError('email', {
            type: 'server',
            message: 'An account with this email already exists',
          })
          mappedError = true
        }
        if (!mappedError) {
          setFormError(error.message)
        }
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    }
  })

  return (
    <>
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle />
      </div>
      <main className="grid min-h-svh place-items-center bg-background px-4 py-10 text-foreground">
        <div className="flex w-full flex-col items-center gap-2">
          <Link to="/register" aria-label="Kanbot home" className="inline-flex">
            <KanbotLogo className="h-auto w-40" aria-hidden={true} />
          </Link>
          <section className="w-full max-w-md space-y-6 rounded-xl border dark:border-input bg-card p-6 shadow-md sm:p-8">
            <header className="space-y-2 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
              <p className="text-sm text-muted-foreground">
                Start planning your work with Kanbot.
              </p>
            </header>

            {formError ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive bg-danger-soft px-3 py-2 text-sm text-destructive"
              >
                {formError}
              </p>
            ) : null}

            <form className="space-y-4" onSubmit={onSubmit} noValidate>
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-sm font-medium">
                  Name
                </label>
                <Input
                  id="name"
                  autoComplete="name"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                  {...register('name')}
                />
                {errors.name ? (
                  <p id="name-error" className="text-sm text-destructive">
                    {errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
                {errors.email ? (
                  <p id="email-error" className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={`password-hint${errors.password ? ' password-error' : ''}`}
                  {...register('password')}
                />
                <p id="password-hint" className="text-xs text-muted-foreground">
                  At least 8 characters
                </p>
                {errors.password ? (
                  <p id="password-error" className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="text-sm font-medium">
                  Confirm password
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? 'confirm-password-error' : undefined
                  }
                  {...register('confirmPassword')}
                />
                {errors.confirmPassword ? (
                  <p id="confirm-password-error" className="text-sm text-destructive">
                    {errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? (
                  <Spinner label="Creating account" className="text-primary-foreground" />
                ) : (
                  'Create account'
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Log in
              </Link>
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
