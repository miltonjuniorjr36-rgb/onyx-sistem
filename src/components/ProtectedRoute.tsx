import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Loader2, AlertTriangle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

interface ProtectedRouteProps {
  requiredPermission?: string
}

export default function ProtectedRoute({
  requiredPermission,
}: ProtectedRouteProps) {
  const { user, isLoading, can, error, refreshProfile } = useAuth()
  const location = useLocation()
  const [showLoading, setShowLoading] = useState(true)

  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false)
    }
  }, [isLoading])

  // Safety timeout to prevent infinite loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLoading(false)
    }, 8000)
    return () => clearTimeout(timer)
  }, [])

  if (isLoading || showLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">
          Loading Application Data...
        </p>
      </div>
    )
  }

  // Handle Auth Error (e.g. Profile fetch failed)
  if (error && !user) {
    // If we have an error and no user, likely session issue or network, redirect to login might be best,
    // but if we have a session token but profile fetch failed:
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (error && user) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center gap-4 bg-background p-4 text-center">
        <div className="rounded-full bg-destructive/10 p-4">
          <AlertTriangle className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          Failed to load profile
        </h1>
        <p className="text-muted-foreground max-w-md">
          We encountered an issue loading your user profile and permissions.
        </p>
        <Button onClick={() => window.location.reload()} variant="outline">
          Reload Page
        </Button>
        <Button onClick={refreshProfile} variant="default">
          Try Again
        </Button>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiredPermission && !can(requiredPermission)) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center gap-4 bg-background p-4 text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="rounded-full bg-destructive/10 p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-8 w-8 text-destructive"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
        <p className="text-muted-foreground max-w-md">
          You do not have permission to view this page. Please contact your
          administrator if you believe this is an error.
        </p>
        <Button asChild variant="link">
          <a href="/">Return to Dashboard</a>
        </Button>
      </div>
    )
  }

  return <Outlet />
}
