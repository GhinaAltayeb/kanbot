import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError, fieldErrors } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/Spinner'
import { KanbotLogo } from '@/components/KanbotLogo'
import { loginSchema, type LoginValues } from '@/schemas/auth'
import { useAuthStore } from '../auth-store'
import { resolveRedirectTarget } from '../auth-utils'
import { ThemeToggle } from '@/features/theme/ThemeToggle'

export function LoginPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const login = useAuthStore((state) => state.login)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await login(values)
      queryClient.clear()
      navigate(resolveRedirectTarget(searchParams.get('redirect')), { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        const messages = fieldErrors(error)
        for (const field of ['email', 'password'] as const) {
          if (messages[field]) {
            setError(field, { type: 'server', message: messages[field] })
          }
        }
        setFormError(error.message)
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
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in to continue to your sprint workspace.
            </p>
          </header>

          {searchParams.get('expired') === '1' ? (
            <p
              role="status"
              className="rounded-lg border border-warning/40 bg-muted px-3 py-2 text-sm text-foreground"
            >
              Your session has expired. Please log in again.
            </p>
          ) : null}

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
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                {...register('password')}
              />
              {errors.password ? (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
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
                <Spinner label="Signing in" className="text-primary-foreground" />
              ) : (
                'Log in'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            No account?{' '}
            <Link
              to={`/register${window.location.search}`}
              className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Create one
            </Link>
          </p>
        </section>
      </div>
    </main>
    </>
  )
}
