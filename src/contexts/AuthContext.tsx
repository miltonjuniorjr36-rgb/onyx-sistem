import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useRef,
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

  // Use a ref to track if component is mounted to prevent state updates on unmount
  const mountedRef = useRef(true)

  const fetchProfileAndPermissions = async (currentUser: SupabaseUser) => {
    try {
      // Use ensureProfile to automatically fix missing profile records
      const userProfile = await authService.ensureProfile(currentUser)

      if (mountedRef.current) {
        if (userProfile) {
          if (userProfile.status === 'disabled') {
            await supabase.auth.signOut()
            toast.error('Your account has been disabled.')
            return
          }
          setProfile(userProfile)

          // Fetch permissions based on role
          if (userProfile.role) {
            const perms = await authService.getPermissions(userProfile.role)
            if (mountedRef.current) {
              setPermissions(perms)
            }
          }
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
      toast.error('Failed to load user profile. Please try logging in again.')
    }
  }

  useEffect(() => {
    mountedRef.current = true

    const initializeAuth = async () => {
      try {
        // 1. Check current session first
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
      } catch (error) {
        console.error('Auth initialization error:', error)
      } finally {
        if (mountedRef.current) {
          setIsLoading(false)
        }
      }
    }

    initializeAuth()

    // 2. Setup Listener for Auth Changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!mountedRef.current) return

      // Update basic auth state
      setSession(currentSession)
      setUser(currentSession?.user ?? null)

      if (event === 'SIGNED_IN' && currentSession?.user) {
        // Force loading state when signing in to fetch profile
        setIsLoading(true)
        await fetchProfileAndPermissions(currentSession.user)
        if (mountedRef.current) setIsLoading(false)
      } else if (event === 'SIGNED_OUT') {
        // Clear all state on sign out
        setProfile(null)
        setPermissions([])
        setIsLoading(false)
      } else if (event === 'TOKEN_REFRESHED' && currentSession?.user) {
        // Just ensure profile is loaded if missing
        if (!profile) {
          await fetchProfileAndPermissions(currentSession.user)
        }
      }
    })

    return () => {
      mountedRef.current = false
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const can = (permission: string) => {
    if (profile?.role === 'Admin') return true
    return permissions.includes(permission)
  }

  const signOut = async () => {
    try {
      setIsLoading(true)
      await supabase.auth.signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    } finally {
      if (mountedRef.current) {
        setProfile(null)
        setPermissions([])
        setUser(null)
        setSession(null)
        setIsLoading(false)
      }
    }
  }

  const refreshProfile = async () => {
    if (user) {
      setIsLoading(true)
      await fetchProfileAndPermissions(user)
      if (mountedRef.current) setIsLoading(false)
    }
  }

  const value = {
    user,
    session,
    profile,
    isLoading,
    permissions,
    can,
    signOut,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
