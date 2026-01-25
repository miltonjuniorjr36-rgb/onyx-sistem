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
            await fetchProfileAndPermissions(initialSession.user)
          } else {
            // No user, stop loading
            setIsLoading(false)
          }
        }
      } catch (err: any) {
        console.error('[Auth Provider] Initialization error:', err)
        if (mountedRef.current) {
          setError(err)
          setIsLoading(false)
        }
      } finally {
        if (mountedRef.current && !session) {
          // Ensure loading is false if no session was found to prevent infinite loading
          setIsLoading((prev) => (prev ? false : prev))
        }
      }
    }

    initializeAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      console.log('[Auth Provider] Auth state change:', event)
      if (!mountedRef.current) return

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
        // Just ensure profile matches if needed, usually not strictly necessary to refetch
        if (!profile) {
          await fetchProfileAndPermissions(currentSession.user)
        }
      } else if (event === 'INITIAL_SESSION') {
        // handled by getSession logic but good fallback
        if (!currentSession) setIsLoading(false)
      }
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
  }, [fetchProfileAndPermissions, profile])

  const can = useCallback(
    (permission: string) => {
      // Admin Bypass - Admins have all permissions
      if (profile?.role === 'Admin') return true

      // Safe check for permissions array
      return Array.isArray(permissions) && permissions.includes(permission)
    },
    [profile, permissions],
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
    isLoading: isLoading && !error, // Stop "loading" if we have an error to show fallback
    error,
    permissions,
    can,
    signOut,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
