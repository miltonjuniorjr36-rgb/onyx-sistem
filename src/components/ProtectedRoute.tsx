import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Loader2, AlertTriangle, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface ProtectedRouteProps {
  requiredPermission?: string
}

export default function ProtectedRoute({
  requiredPermission,
}: ProtectedRouteProps) {
  const { user, isLoading, can, error, refreshProfile } = useAuth()
  const location = useLocation()
  const [showLoading, setShowLoading] = useState(true)

  // Sync internal loading state with AuthContext
  useEffect(() => {
    if (!isLoading) {
      setShowLoading(false)
    }
  }, [isLoading])

  // Failsafe timeout to prevent infinite loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showLoading) {
        console.warn(
          '[ProtectedRoute] Loading timeout reached, forcing render.',
        )
        setShowLoading(false)
      }
    }, 8000)
    return () => clearTimeout(timer)
  }, [showLoading])

  // 1. Loading State
  if (isLoading || showLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background space-y-4 animate-in fade-in duration-300">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse text-sm">
          Verifying access privileges...
        </p>
      </div>
    )
  }

  // 2. Unauthenticated -> Redirect to Login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // 3. Auth Error State (Authenticated but profile fetch failed)
  if (error) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md shadow-lg border-destructive/20">
          <CardHeader className="text-center">
            <div className="mx-auto rounded-full bg-destructive/10 p-3 w-fit mb-2">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <CardTitle>Profile Load Error</CardTitle>
            <CardDescription>
              We couldn't load your user profile and permissions.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-sm text-muted-foreground">
            <p>Please check your internet connection and try again.</p>
          </CardContent>
          <CardFooter className="flex justify-center gap-4">
            <Button onClick={() => window.location.reload()} variant="outline">
              Reload
            </Button>
            <Button onClick={refreshProfile}>Try Again</Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // 4. Authorized Check -> Access Denied if missing permission
  if (requiredPermission && !can(requiredPermission)) {
    return (
      <div className="h-full w-full flex items-center justify-center p-8 animate-in fade-in zoom-in-95 duration-300">
        <Card className="w-full max-w-lg shadow-md">
          <CardHeader className="text-center">
            <div className="mx-auto rounded-full bg-orange-100 dark:bg-orange-900/20 p-3 w-fit mb-2">
              <ShieldAlert className="h-8 w-8 text-orange-600 dark:text-orange-500" />
            </div>
            <CardTitle className="text-2xl">Access Denied</CardTitle>
            <CardDescription className="text-base mt-2">
              You do not have the required permissions to view this resource.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Required Permission:{' '}
              <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">
                {requiredPermission}
              </code>
            </p>
            <p className="text-sm text-muted-foreground">
              Your Role:{' '}
              <span className="font-medium text-foreground">
                {user.user_metadata?.role || 'User'}
              </span>
            </p>
          </CardContent>
          <CardFooter className="flex justify-center">
            <Button asChild variant="default">
              <a href="/">Return to Dashboard</a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // 5. Render Component
  return <Outlet />
}
