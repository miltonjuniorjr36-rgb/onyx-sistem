import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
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

  const fetchProfileAndPermissions = async (currentUser: SupabaseUser) => {
    try {
      // Use ensureProfile to automatically fix missing profile records
      const userProfile = await authService.ensureProfile(currentUser)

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
          setPermissions(perms)
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
      toast.error('Failed to load user profile. Please try logging in again.')
    }
  }

  useEffect(() => {
    let mounted = true

    // 1. Setup Listener for Auth Changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (mounted) {
        setSession(session)
        setUser(session?.user ?? null)

        // If no session, we can stop loading immediately
        if (!session) {
          setProfile(null)
          setPermissions([])
          setIsLoading(false)
        }
      }
    })

    // 2. Check Initial Session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setSession(session)
        setUser(session?.user ?? null)
        if (!session) {
          setIsLoading(false)
        }
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // 3. Effect to fetch profile when user changes
  useEffect(() => {
    let mounted = true

    async function loadProfile() {
      if (user) {
        await fetchProfileAndPermissions(user)
      }
      if (mounted) setIsLoading(false)
    }

    loadProfile()

    return () => {
      mounted = false
    }
  }, [user])

  const can = (permission: string) => {
    if (profile?.role === 'Admin') return true
    return permissions.includes(permission)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setPermissions([])
    setUser(null)
    setSession(null)
    setIsLoading(false)
  }

  const refreshProfile = async () => {
    if (user) {
      await fetchProfileAndPermissions(user)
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
