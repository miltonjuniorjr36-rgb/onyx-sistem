import React, { createContext, useContext, useState } from 'react'
import { Customer, CustomerCredit } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { calculateDiff } from '@/lib/utils'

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

const MOCK_CREDITS: CustomerCredit[] = [
  {
    id: 'cr1',
    customer_id: 'c1',
    amount: 5000,
    currency: 'USD',
    date: '2023-12-01',
    payment_method: 'Bank Transfer',
    notes: 'Advance deposit for future orders',
  },
]

interface CustomerContextType {
  customers: Customer[]
  credits: CustomerCredit[]
  addCustomer: (customer: Omit<Customer, 'id' | 'created_at'>) => void
  updateCustomer: (id: string, data: Partial<Customer>) => void
  deleteCustomer: (id: string) => void
  addCredit: (credit: Omit<CustomerCredit, 'id'>) => void
  updateCredit: (id: string, data: Partial<CustomerCredit>) => void
  deleteCredit: (id: string) => void
}

const CustomerContext = createContext<CustomerContextType | undefined>(
  undefined,
)

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS)
  const [credits, setCredits] = useState<CustomerCredit[]>(MOCK_CREDITS)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  const logActivity = (
    action: string,
    targetName: string,
    targetId: string,
    summary: string,
    changes?: any[],
  ) => {
    if (currentUser) {
      addLog({
        user: currentUser,
        action,
        module: 'Customers',
        targetId,
        targetName,
        summary,
        changes,
      })
    }
  }

  // --- Customers ---

  const addCustomer = (data: Omit<Customer, 'id' | 'created_at'>) => {
    const newCustomer: Customer = {
      ...data,
      id: Math.random().toString(36).substring(7),
      created_at: new Date().toISOString().split('T')[0],
    }
    setCustomers((prev) => [newCustomer, ...prev])
    logActivity(
      'Create',
      newCustomer.name,
      newCustomer.id,
      `Created customer ${newCustomer.name}`,
    )
  }

  const updateCustomer = (id: string, data: Partial<Customer>) => {
    const oldCustomer = customers.find((c) => c.id === id)
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data } : c)),
    )
    if (oldCustomer) {
      const changes = calculateDiff(oldCustomer, { ...oldCustomer, ...data })
      logActivity(
        'Edit',
        oldCustomer.name,
        id,
        `Updated customer ${oldCustomer.name}`,
        changes,
      )
    }
  }

  const deleteCustomer = (id: string) => {
    const customer = customers.find((c) => c.id === id)
    setCustomers((prev) => prev.filter((c) => c.id !== id))
    if (customer) {
      logActivity(
        'Delete',
        customer.name,
        id,
        `Deleted customer ${customer.name}`,
      )
    }
  }

  // --- Credits / Unlinked Payments ---

  const addCredit = (data: Omit<CustomerCredit, 'id'>) => {
    const newCredit: CustomerCredit = {
      ...data,
      id: Math.random().toString(36).substring(7),
    }
    setCredits((prev) => [newCredit, ...prev])

    const customer = customers.find((c) => c.id === data.customer_id)
    logActivity(
      'Create',
      customer?.name || 'Unknown',
      newCredit.id,
      `Added credit/payment of ${data.amount} ${data.currency}`,
    )
  }

  const updateCredit = (id: string, data: Partial<CustomerCredit>) => {
    const oldCredit = credits.find((c) => c.id === id)
    setCredits((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)))
    if (oldCredit) {
      const customer = customers.find((c) => c.id === oldCredit.customer_id)
      const changes = calculateDiff(oldCredit, { ...oldCredit, ...data })
      logActivity(
        'Edit',
        customer?.name || 'Unknown',
        id,
        `Updated credit/payment`,
        changes,
      )
    }
  }

  const deleteCredit = (id: string) => {
    const credit = credits.find((c) => c.id === id)
    setCredits((prev) => prev.filter((c) => c.id !== id))
    if (credit) {
      const customer = customers.find((c) => c.id === credit.customer_id)
      logActivity(
        'Delete',
        customer?.name || 'Unknown',
        id,
        `Deleted credit of ${credit.amount} ${credit.currency}`,
      )
    }
  }

  return (
    <CustomerContext.Provider
      value={{
        customers,
        credits,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addCredit,
        updateCredit,
        deleteCredit,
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
