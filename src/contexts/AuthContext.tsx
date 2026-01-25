import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useRef,
  useCallback,
} from 'react'
import { User as SupabaseUser, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase/client'
import { Profile } from '@/types'
import { authService } from '@/services/authService'
import { toast } from 'sonner'

interface AuthContextType {
  user: SupabaseUser | null
  profile: Profile | null
  session: Session | null
  isLoading: boolean
  error: Error | null
  permissions: string[]
  can: (permission: string) => boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [permissions, setPermissions] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const mountedRef = useRef(true)

  const fetchProfileAndPermissions = useCallback(
    async (currentUser: SupabaseUser) => {
      try {
        if (!mountedRef.current) return
        // Don't clear error immediately to avoid UI flickering if we have a stale error
        // but generally we want to try fresh.
        setError(null)

        console.log('[Auth Provider] Fetching profile for:', currentUser.id)
        const userProfile = await authService.ensureProfile(currentUser)

        if (!mountedRef.current) return

        if (userProfile) {
          if (userProfile.status === 'disabled') {
            console.warn('[Auth Provider] User is disabled, signing out.')
            await supabase.auth.signOut()
            toast.error('Your account has been disabled.')
            return
          }
          setProfile(userProfile)

          if (userProfile.role) {
            const perms = await authService.getPermissions(userProfile.role)
            if (mountedRef.current) {
              setPermissions(perms || [])
            }
          }
        } else {
          console.error('[Auth Provider] Profile not found after ensureProfile')
          setError(new Error('Profile could not be loaded'))
        }
      } catch (err: any) {
        console.error('[Auth Provider Error] Error fetching profile:', err)
        if (mountedRef.current) {
          setError(err)
          toast.error(
            'Failed to load user profile. Some features may be unavailable.',
          )
        }
      }
    },
    [],
  )

  useEffect(() => {
    mountedRef.current = true

    const initializeAuth = async () => {
      try {
        const {
          data: { session: initialSession },
          error: sessionError,
        } = await supabase.auth.getSession()

        if (sessionError) {
          console.error('[Auth Provider] Session error:', sessionError)
          throw sessionError
        }

        if (mountedRef.current) {
          setSession(initialSession)
          setUser(initialSession?.user ?? null)

          if (initialSession?.user) {
            // Keep loading true while fetching profile
            await fetchProfileAndPermissions(initialSession.user)
          } else {
            // No user, stop loading immediately
            setIsLoading(false)
          }
        }
      } catch (err: any) {
        console.error('[Auth Provider] Initialization error:', err)
        if (mountedRef.current) {
          setError(err)
          // Even on error, we must stop loading to show fallback UI or login
          setIsLoading(false)
        }
      } finally {
        if (mountedRef.current) {
          // Ensure loading is false if it wasn't set false yet (e.g. successful fetch)
          // But wait, if user exists, fetchProfileAndPermissions runs.
          // We should set loading false AFTER fetchProfileAndPermissions.
          // initializeAuth awaits it, so we are good here.
          setIsLoading(false)
        }
      }
    }

    // Start initialization
    initializeAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      console.log('[Auth Provider] Auth state change:', event)
      if (!mountedRef.current) return

      // Update basic session state immediately
      setSession(currentSession)
      setUser(currentSession?.user ?? null)

      if (event === 'SIGNED_IN' && currentSession?.user) {
        setIsLoading(true)
        await fetchProfileAndPermissions(currentSession.user)
        if (mountedRef.current) setIsLoading(false)
      } else if (event === 'SIGNED_OUT') {
        setProfile(null)
        setPermissions([])
        setIsLoading(false)
        setError(null)
      } else if (event === 'TOKEN_REFRESHED' && currentSession?.user) {
        // Token refresh shouldn't necessarily block UI with loading, just background refresh if needed
        // But ensure we have a profile
        if (!profile) {
          await fetchProfileAndPermissions(currentSession.user)
        }
      }
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
  }, [fetchProfileAndPermissions]) // Intentionally removed 'profile' from deps to avoid loop

  const can = useCallback(
    (permission: string) => {
      // Loading or Error state -> deny
      if (isLoading || error) return false

      // Admin Bypass - Admins have all permissions
      if (profile?.role === 'Admin') return true

      // Safe check for permissions array
      return Array.isArray(permissions) && permissions.includes(permission)
    },
    [profile, permissions, isLoading, error],
  )

  const signOut = useCallback(async () => {
    try {
      setIsLoading(true)
      await supabase.auth.signOut()
    } catch (err) {
      console.error('[Auth Provider] Error signing out:', err)
    } finally {
      if (mountedRef.current) {
        setProfile(null)
        setPermissions([])
        setUser(null)
        setSession(null)
        setIsLoading(false)
        setError(null)
        // Force reload/redirect to ensure clean state
        window.location.href = '/login'
      }
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user) {
      setIsLoading(true)
      await fetchProfileAndPermissions(user)
      if (mountedRef.current) setIsLoading(false)
    }
  }, [user, fetchProfileAndPermissions])

  const value = {
    user,
    session,
    profile,
    isLoading,
    error,
    permissions,
    can,
    signOut,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
