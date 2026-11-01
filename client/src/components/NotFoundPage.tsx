import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <main className="grid min-h-svh place-items-center bg-background px-6 text-center text-foreground">
      <section className="space-y-4">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="text-muted-foreground">
          This page does not exist or may have moved.
        </p>
        <Button asChild>
          <Link to="/">Go to Kanbot</Link>
        </Button>
      </section>
    </main>
  )
}
