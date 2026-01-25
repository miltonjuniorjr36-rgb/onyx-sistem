import { Component, ErrorInfo, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { AlertTriangle, RefreshCcw, Home, LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase/client'

interface Props {
  children?: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Global Error Boundary] Uncaught error:', error, errorInfo)
  }

  private handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      window.location.href = '/login'
    } catch (error) {
      console.error('Error signing out from boundary:', error)
      // Force redirect even if API call fails
      window.location.href = '/login'
    }
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="min-h-[100vh] flex flex-col items-center justify-center p-6 text-center bg-background animate-in fade-in zoom-in-95 duration-300">
          <div className="bg-destructive/10 p-6 rounded-full mb-6">
            <AlertTriangle className="h-12 w-12 text-destructive" />
          </div>
          <h2 className="text-3xl font-bold mb-3 text-foreground tracking-tight">
            Something went wrong
          </h2>
          <p className="text-muted-foreground mb-8 max-w-md text-lg">
            {this.state.error?.message ||
              'An unexpected error occurred while displaying this content.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
            <Button
              onClick={() => window.location.reload()}
              className="gap-2 w-full"
            >
              <RefreshCcw className="h-4 w-4" />
              Reload Page
            </Button>
            <Button
              onClick={() => (window.location.href = '/')}
              variant="outline"
              className="gap-2 w-full"
            >
              <Home className="h-4 w-4" />
              Return Home
            </Button>
            <Button
              onClick={this.handleSignOut}
              variant="destructive"
              className="gap-2 w-full"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
