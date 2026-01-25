import React, { createContext, useContext, useState, useEffect } from 'react'
import { Customer, CustomerCredit } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { calculateDiff } from '@/lib/utils'
import { customerService } from '@/services/customerService'
import { toast } from 'sonner'

interface CustomerContextType {
  customers: Customer[]
  credits: CustomerCredit[]
  isLoading: boolean
  addCustomer: (customer: Omit<Customer, 'id' | 'created_at'>) => Promise<void>
  updateCustomer: (id: string, data: Partial<Customer>) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
  addCredit: (credit: Omit<CustomerCredit, 'id'>) => Promise<void>
  updateCredit: (id: string, data: Partial<CustomerCredit>) => Promise<void>
  deleteCredit: (id: string) => Promise<void>
}

const CustomerContext = createContext<CustomerContextType | undefined>(
  undefined,
)

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [credits, setCredits] = useState<CustomerCredit[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      try {
        const [customersData, creditsData] = await Promise.all([
          customerService.fetchCustomers(),
          customerService.fetchCredits(),
        ])
        setCustomers(customersData)
        setCredits(creditsData)
      } catch (error) {
        console.error('Error fetching customer data:', error)
        toast.error('Failed to load customer data')
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [])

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

  const addCustomer = async (data: Omit<Customer, 'id' | 'created_at'>) => {
    try {
      const newCustomer = await customerService.createCustomer(data)
      setCustomers((prev) => [newCustomer, ...prev])
      logActivity(
        'Create',
        newCustomer.name,
        newCustomer.id,
        `Created customer ${newCustomer.name}`,
      )
    } catch (error) {
      console.error(error)
      toast.error('Failed to create customer')
    }
  }

  const updateCustomer = async (id: string, data: Partial<Customer>) => {
    const oldCustomer = customers.find((c) => c.id === id)
    try {
      const updatedCustomer = await customerService.updateCustomer(id, data)
      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? updatedCustomer : c)),
      )
      if (oldCustomer) {
        const changes = calculateDiff(oldCustomer, updatedCustomer)
        logActivity(
          'Edit',
          oldCustomer.name,
          id,
          `Updated customer ${oldCustomer.name}`,
          changes,
        )
      }
    } catch (error) {
      console.error(error)
      toast.error('Failed to update customer')
    }
  }

  const deleteCustomer = async (id: string) => {
    const customer = customers.find((c) => c.id === id)
    try {
      await customerService.deleteCustomer(id)
      setCustomers((prev) => prev.filter((c) => c.id !== id))
      if (customer) {
        logActivity(
          'Delete',
          customer.name,
          id,
          `Deleted customer ${customer.name}`,
        )
      }
    } catch (error) {
      console.error(error)
      toast.error('Failed to delete customer')
    }
  }

  // --- Credits / Unlinked Payments ---

  const addCredit = async (data: Omit<CustomerCredit, 'id'>) => {
    try {
      const newCredit = await customerService.createCredit(data)
      setCredits((prev) => [newCredit, ...prev])

      const customer = customers.find((c) => c.id === data.customer_id)
      logActivity(
        'Create',
        customer?.name || 'Unknown',
        newCredit.id,
        `Added credit/payment of ${data.amount} ${data.currency}`,
      )
    } catch (error) {
      console.error(error)
      toast.error('Failed to add credit')
    }
  }

  const updateCredit = async (id: string, data: Partial<CustomerCredit>) => {
    const oldCredit = credits.find((c) => c.id === id)
    try {
      const updatedCredit = await customerService.updateCredit(id, data)
      setCredits((prev) => prev.map((c) => (c.id === id ? updatedCredit : c)))
      if (oldCredit) {
        const customer = customers.find((c) => c.id === oldCredit.customer_id)
        const changes = calculateDiff(oldCredit, updatedCredit)
        logActivity(
          'Edit',
          customer?.name || 'Unknown',
          id,
          `Updated credit/payment`,
          changes,
        )
      }
    } catch (error) {
      console.error(error)
      toast.error('Failed to update credit')
    }
  }

  const deleteCredit = async (id: string) => {
    const credit = credits.find((c) => c.id === id)
    try {
      await customerService.deleteCredit(id)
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
    } catch (error) {
      console.error(error)
      toast.error('Failed to delete credit')
    }
  }

  return (
    <CustomerContext.Provider
      value={{
        customers,
        credits,
        isLoading,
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
