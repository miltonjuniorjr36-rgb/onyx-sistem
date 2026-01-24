import React, { createContext, useContext, useState } from 'react'
import { User, Role } from '@/types'

const MOCK_USERS: User[] = [
  {
    id: '1',
    name: 'Admin User',
    email: 'admin@onyx.com',
    role: 'Admin',
    active: true,
    avatar: 'https://img.usecurling.com/ppl/thumbnail?gender=male&seed=1',
  },
  {
    id: '2',
    name: 'Manager Bob',
    email: 'manager@onyx.com',
    role: 'Manager',
    active: true,
    avatar: 'https://img.usecurling.com/ppl/thumbnail?gender=male&seed=2',
  },
  {
    id: '3',
    name: 'Staff Alice',
    email: 'staff@onyx.com',
    role: 'Staff',
    active: true,
    avatar: 'https://img.usecurling.com/ppl/thumbnail?gender=female&seed=3',
  },
  {
    id: '4',
    name: 'Product Guy',
    email: 'products@onyx.com',
    role: 'Products Only',
    active: true,
    avatar: 'https://img.usecurling.com/ppl/thumbnail?gender=male&seed=4',
  },
]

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
  const [users, setUsers] = useState<User[]>(MOCK_USERS)
  const [currentUser, setCurrentUser] = useState<User | null>(MOCK_USERS[0])

  const addUser = (userData: Omit<User, 'id'>) => {
    const newUser = { ...userData, id: Math.random().toString(36).substring(7) }
    setUsers((prev) => [...prev, newUser])
  }

  const updateUser = (id: string, data: Partial<User>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...data } : u)))
    if (currentUser?.id === id) {
      setCurrentUser((prev) => (prev ? { ...prev, ...data } : null))
    }
  }

  const toggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)),
    )
  }

  const switchUser = (id: string) => {
    const user = users.find((u) => u.id === id)
    if (user && user.active) {
      setCurrentUser(user)
    }
  }

  return (
    <UserContext.Provider
      value={{
        users,
        currentUser,
        setCurrentUser,
        addUser,
        updateUser,
        toggleUserStatus,
        switchUser,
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
