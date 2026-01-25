import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'

interface ProtectedRouteProps {
  requiredPermission?: string
}

export default function ProtectedRoute({
  requiredPermission,
}: ProtectedRouteProps) {
  const { user, isLoading, can } = useAuth()
  const location = useLocation()
  const [showLoading, setShowLoading] = useState(true)

  // Use a small delay/effect to prevent flash of content or immediate redirect if loading is super fast
  // or to ensure we don't get stuck in loading state forever if something weird happens
  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false)
    }
  }, [isLoading])

  // Safety timeout to prevent infinite loading screen
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLoading(false)
    }, 10000) // 10 seconds timeout
    return () => clearTimeout(timer)
  }, [])

  if (isLoading || showLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground animate-pulse">
          Loading application...
        </p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiredPermission && !can(requiredPermission)) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center gap-4 bg-background p-4 text-center">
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
        <a href="/" className="text-primary hover:underline font-medium">
          Return to Dashboard
        </a>
      </div>
    )
  }

  return <Outlet />
}
