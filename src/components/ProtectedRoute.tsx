import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Loader2 } from 'lucide-react'

interface ProtectedRouteProps {
  requiredPermission?: string
}

export default function ProtectedRoute({
  requiredPermission,
}: ProtectedRouteProps) {
  const { user, isLoading, can } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiredPermission && !can(requiredPermission)) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="text-muted-foreground">
          You do not have permission to view this page.
        </p>
        <a href="/" className="text-primary hover:underline">
          Return Home
        </a>
      </div>
    )
  }

  return <Outlet />
}
