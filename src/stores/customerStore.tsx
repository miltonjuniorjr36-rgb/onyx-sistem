import React, { createContext, useContext, useState } from 'react'
import { Customer } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'

// Mock Data
const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    name: 'TechGiant Solutions',
    contact_name: 'John Doe',
    email: 'john@techgiant.com',
    created_at: '2023-11-15',
    company_name: 'TechGiant Inc.',
    notes: 'Key account for electronics.',
  },
  {
    id: 'c2',
    name: 'Global Trade Ltd',
    contact_name: 'Jane Smith',
    email: 'jane@globaltrade.com',
    created_at: '2024-01-10',
    company_name: 'Global Trade Limited',
    notes: 'Focus on home appliances.',
  },
  {
    id: 'c3',
    name: 'Client A',
    contact_name: 'Alice',
    created_at: '2024-02-01',
  },
]

interface CustomerContextType {
  customers: Customer[]
  addCustomer: (customer: Omit<Customer, 'id' | 'created_at'>) => void
  updateCustomer: (id: string, data: Partial<Customer>) => void
  deleteCustomer: (id: string) => void
}

const CustomerContext = createContext<CustomerContextType | undefined>(
  undefined,
)

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS)
  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  const logAction = (action: string, target: string) => {
    if (currentUser) {
      addLog(currentUser.name, currentUser.id, action, target)
    }
  }

  const addCustomer = (data: Omit<Customer, 'id' | 'created_at'>) => {
    const newCustomer: Customer = {
      ...data,
      id: Math.random().toString(36).substring(7),
      created_at: new Date().toISOString().split('T')[0],
    }
    setCustomers((prev) => [newCustomer, ...prev])
    logAction('Customer Created', newCustomer.name)
  }

  const updateCustomer = (id: string, data: Partial<Customer>) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data } : c)),
    )
    logAction('Customer Updated', data.name || id)
  }

  const deleteCustomer = (id: string) => {
    const customer = customers.find((c) => c.id === id)
    setCustomers((prev) => prev.filter((c) => c.id !== id))
    logAction('Customer Deleted', customer?.name || id)
  }

  return (
    <CustomerContext.Provider
      value={{
        customers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
      }}
    >
      {children}
    </CustomerContext.Provider>
  )
}

export const useCustomerStore = () => {
  const context = useContext(CustomerContext)
  if (!context) {
    throw new Error('useCustomerStore must be used within a CustomerProvider')
  }
  return context
}
