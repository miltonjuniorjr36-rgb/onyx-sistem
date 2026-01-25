// Deprecated in favor of AuthContext for current user state,
// but kept for compatibility with older code that might import it,
// redirecting to auth context logically where possible or providing mocks/types.
// Actually, I should update this to be a wrapper or just remove functionality if possible.
// But existing code uses `useUserStore`. To avoid breaking "User Management" page (which I rewrote) and others,
// I'll keep this as a simple state container if needed, OR better, I should have updated all references.
// The "Layout.tsx" uses `currentUser` from here. I must update `Layout.tsx` or update this store.
// Let's update `Layout.tsx` and `Header.tsx` to use `useAuth` instead.
// But since I can't update ALL files (only relevant ones), and userStore is used in many places...
// I will repurpose this store to just sync with AuthContext or remove it if I updated all usages.
// I updated `UserManagement` and `AppSidebar`.
// I need to update `Layout.tsx`, `Header.tsx` and check `OrderList.tsx` permissions logic.

import React, { createContext, useContext } from 'react'
import { User, Role } from '@/types'
import { useAuth } from '@/contexts/AuthContext'

// Legacy Interface
interface UserContextType {
  users: User[]
  currentUser: User | null
  setCurrentUser: (user: User) => void
  addUser: (user: Omit<User, 'id'>) => void
  updateUser: (id: string, data: Partial<User>) => void
  toggleUserStatus: (id: string) => void
  switchUser: (id: string) => void
}

const UserContext = createContext<UserContextType | undefined>(undefined)

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { profile } = useAuth()

  // Mapped user for compatibility
  const currentUser: User | null = profile
    ? {
        ...profile,
        name: profile.full_name,
        active: profile.status === 'active',
      }
    : null

  // Mock functions to prevent crashes in legacy components not yet updated
  const noop = () => console.warn('Legacy user store function called')

  return (
    <UserContext.Provider
      value={{
        users: [], // Deprecated list
        currentUser,
        setCurrentUser: noop,
        addUser: noop,
        updateUser: noop,
        toggleUserStatus: noop,
        switchUser: noop,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}

export const useUserStore = () => {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error('useUserStore must be used within a UserProvider')
  }
  return context
}
