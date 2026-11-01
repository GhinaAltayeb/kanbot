import { Link } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/auth-store'

export function ProjectsPage() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <main className="min-h-svh bg-background px-6 py-10 text-foreground">
      <header className="mx-auto flex max-w-5xl items-center justify-between border-b border-border pb-5">
        <Link to="/projects" className="font-semibold tracking-wide text-primary">
          KANBOT
        </Link>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{user?.name}</span>
          <Button type="button" variant="outline" onClick={handleLogout}>
            Log out
          </Button>
        </div>
      </header>
      <section className="mx-auto mt-12 max-w-5xl space-y-3">
        <p className="text-sm font-medium text-primary">Your workspace</p>
        <h1 className="text-3xl font-semibold tracking-tight">Welcome to Kanbot</h1>
        <p className="max-w-xl text-muted-foreground">
          Your account is ready. Project planning is the next step.
        </p>
      </section>
    </main>
  )
}
