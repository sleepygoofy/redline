import { Component, type ReactNode } from 'react'
import { ErrorState } from '../ui/States'

interface Props {
  children: ReactNode
  resetKey?: string
  title?: string
}

export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }

  componentDidCatch(error: Error) {
    console.error('[REDLINE]', error)
  }

  render() {
    if (this.state.error) {
      const chunk = /Failed to fetch dynamically imported module|Importing a module script failed/i.test(this.state.error.message)
      return (
        <div className="p-3">
          <ErrorState
            title={this.props.title ?? 'Oops! Something went wrong.'}
            message={chunk ? 'Part of the site failed to download. Check your connection, then try again.' : this.state.error.message}
            onRetry={() => (chunk ? location.reload() : this.setState({ error: null }))}
          />
        </div>
      )
    }
    return this.props.children
  }
}
