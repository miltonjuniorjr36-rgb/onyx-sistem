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

  // Local state to handle visual delay for smooth transitions if loading is super fast
  const [showLoading, setShowLoading] = useState(true)

  useEffect(() => {
    if (!isLoading) {
      // Small buffer to prevent flicker if loading is almost instant
      const timer = setTimeout(() => setShowLoading(false), 200)
      return () => clearTimeout(timer)
    } else {
      setShowLoading(true)
    }
  }, [isLoading])

  // Failsafe timeout to prevent infinite loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      if (showLoading && isLoading) {
        console.warn('[ProtectedRoute] Loading timeout reached.')
        // We don't force false here because if Auth is truly stuck, we might want to stay loading or show error.
        // But for UX, we might want to allow render to fail gracefully or show retry.
      }
    }, 10000)
    return () => clearTimeout(timer)
  }, [showLoading, isLoading])

  // 1. Loading State
  if (isLoading || showLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-background space-y-4 animate-in fade-in duration-300">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse text-sm font-medium">
          Loading your workspace...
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
        <Card className="w-full max-w-md shadow-lg border-destructive/20 animate-in zoom-in-95 duration-300">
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
            <p>
              This may be due to a network connection issue or session expiry.
            </p>
            <p className="mt-2 text-xs text-destructive">{error.message}</p>
          </CardContent>
          <CardFooter className="flex justify-center gap-4">
            <Button onClick={() => window.location.reload()} variant="outline">
              Reload Page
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
      <div className="h-full w-full flex items-center justify-center p-8 animate-in fade-in zoom-in-95 duration-300 min-h-[60vh]">
        <Card className="w-full max-w-lg shadow-md border-orange-200 dark:border-orange-900">
          <CardHeader className="text-center">
            <div className="mx-auto rounded-full bg-orange-100 dark:bg-orange-900/20 p-3 w-fit mb-2">
              <ShieldAlert className="h-8 w-8 text-orange-600 dark:text-orange-500" />
            </div>
            <CardTitle className="text-2xl">Access Denied</CardTitle>
            <CardDescription className="text-base mt-2">
              You do not have the required permissions to view this resource.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="bg-muted p-3 rounded-md text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Required Permission:
                </span>
                <code className="bg-background px-1.5 py-0.5 rounded text-xs font-mono border">
                  {requiredPermission}
                </code>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Your Role:</span>
                <span className="font-medium text-foreground">
                  {user.user_metadata?.role || 'User'}
                </span>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              If you believe this is an error, please contact your system
              administrator.
            </p>
          </CardContent>
          <CardFooter className="flex justify-center gap-4">
            <Button onClick={() => window.history.back()} variant="outline">
              Go Back
            </Button>
            <Button asChild variant="default">
              <a href="/">Dashboard</a>
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // 5. Render Component
  return <Outlet />
}
