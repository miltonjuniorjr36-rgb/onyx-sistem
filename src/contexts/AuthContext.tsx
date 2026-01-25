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
        setError(null)
        const userProfile = await authService.ensureProfile(currentUser)

        if (mountedRef.current) {
          if (userProfile) {
            if (userProfile.status === 'disabled') {
              await supabase.auth.signOut()
              toast.error('Your account has been disabled.')
              return
            }
            setProfile(userProfile)

            if (userProfile.role) {
              const perms = await authService.getPermissions(userProfile.role)
              if (mountedRef.current) {
                setPermissions(perms)
              }
            }
          }
        }
      } catch (err: any) {
        console.error('Error fetching profile:', err)
        if (mountedRef.current) {
          setError(err)
          // Don't show toast on initial load to avoid spam, user will see error state in UI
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
        } = await supabase.auth.getSession()

        if (mountedRef.current) {
          setSession(initialSession)
          setUser(initialSession?.user ?? null)

          if (initialSession?.user) {
            await fetchProfileAndPermissions(initialSession.user)
          }
        }
      } catch (err: any) {
        console.error('Auth initialization error:', err)
        if (mountedRef.current) {
          setError(err)
        }
      } finally {
        if (mountedRef.current) {
          setIsLoading(false)
        }
      }
    }

    initializeAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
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
        if (!profile) {
          await fetchProfileAndPermissions(currentSession.user)
        }
      }
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
  }, [fetchProfileAndPermissions, profile])

  const can = useCallback(
    (permission: string) => {
      if (profile?.role === 'Admin') return true
      return permissions.includes(permission)
    },
    [profile, permissions],
  )

  const signOut = useCallback(async () => {
    try {
      setIsLoading(true)
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Error signing out:', err)
    } finally {
      if (mountedRef.current) {
        setProfile(null)
        setPermissions([])
        setUser(null)
        setSession(null)
        setIsLoading(false)
        setError(null)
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
