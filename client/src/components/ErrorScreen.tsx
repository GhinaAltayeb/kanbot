import { useEffect, useRef } from 'react'
import { CircleAlert, RefreshCw } from 'lucide-react'
import { Link, useRouteError } from 'react-router'
import { Button } from '@/components/ui/button'
import { getSafeTechnicalMessage } from '@/lib/error-message'

export function ErrorScreen({
  technicalMessage,
}: {
  technicalMessage?: string | null
}) {

  useEffect(() => {
    console.error('Application error')
  }, [])

  return (
    <main
      role="alert"
      className="grid min-h-svh place-items-center bg-background px-6 py-12 text-foreground"
    >
      <section className="w-full max-w-lg space-y-5 rounded-xl border border-border bg-card p-8 text-center">
        <CircleAlert
          aria-hidden="true"
          className="mx-auto size-9 text-muted-foreground"
        />
        <h1
          tabIndex={-1}
          className="text-[32px] font-semibold tracking-tight"
        >
          Something went wrong
        </h1>
        <p className="text-sm text-muted-foreground">
          This page couldn&apos;t be displayed.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => window.location.reload()}>
            <RefreshCw aria-hidden="true" />
            Reload page
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/projects">Go to projects</Link>
          </Button>
        </div>
        {import.meta.env.DEV && technicalMessage && (
          <pre className="overflow-auto rounded-lg border border-border bg-background-subtle p-3 text-left text-xs text-muted-foreground">
            {technicalMessage}
          </pre>
        )}
      </section>
    </main>
  )
}

export function RouteErrorScreen() {
  const error = useRouteError()
  return <ErrorScreen technicalMessage={getSafeTechnicalMessage(error)} />
}
