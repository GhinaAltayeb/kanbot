import { Suspense } from 'react'
import { useRoutes } from 'react-router'
import { Spinner } from '@/components/Spinner'
import { routes } from './router'

function RouteRenderer() {
  return useRoutes(routes)
}

function App() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-svh place-items-center bg-background text-foreground">
          <Spinner label="Loading page" />
        </main>
      }
    >
      <RouteRenderer />
    </Suspense>
  )
}

export default App
