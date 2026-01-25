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

  const fetchProfileAndPermissions = async (userId: string) => {
    try {
      const userProfile = await authService.getProfile(userId)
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
    }
  }

  useEffect(() => {
    let mounted = true

    const initAuth = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()

        if (mounted) {
          setSession(session)
          setUser(session?.user ?? null)

          if (session?.user) {
            await fetchProfileAndPermissions(session.user.id)
          }
        }
      } catch (error) {
        console.error('Auth init error', error)
      } finally {
        if (mounted) setIsLoading(false)
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return

      setSession(session)
      setUser(session?.user ?? null)

      if (session?.user) {
        await fetchProfileAndPermissions(session.user.id)
      } else {
        setProfile(null)
        setPermissions([])
      }

      setIsLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const can = (permission: string) => {
    if (profile?.role === 'Admin') return true
    return permissions.includes(permission)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const refreshProfile = async () => {
    if (user) {
      await fetchProfileAndPermissions(user.id)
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
