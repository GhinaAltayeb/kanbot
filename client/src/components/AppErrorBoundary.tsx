import { Component, type ReactNode } from 'react'
import { ErrorScreen } from '@/components/ErrorScreen'
import { getSafeTechnicalMessage } from '@/lib/error-message'

type AppErrorBoundaryProps = {
  children: ReactNode
}

type AppErrorBoundaryState = {
  hasError: boolean
  technicalMessage: string | null
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    technicalMessage: null,
  }

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      technicalMessage: getSafeTechnicalMessage(error),
    }
  }

  render() {
    if (this.state.hasError) {
      return <ErrorScreen technicalMessage={this.state.technicalMessage} />
    }

    return this.props.children
  }
}
