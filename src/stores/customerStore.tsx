import React, { createContext, useContext, useState, useEffect } from 'react'
import { Customer, CustomerCredit, CustomerLedgerEntry } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { calculateDiff } from '@/lib/utils'
import { customerService } from '@/services/customerService'
import { ledgerService } from '@/services/ledgerService'
import { toast } from 'sonner'

interface CustomerContextType {
  customers: Customer[]
  credits: CustomerCredit[]
  ledger: CustomerLedgerEntry[]
  isLoading: boolean
  error: Error | null
  addCustomer: (customer: Omit<Customer, 'id' | 'created_at'>) => Promise<void>
  updateCustomer: (id: string, data: Partial<Customer>) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
  addCredit: (credit: Omit<CustomerCredit, 'id'>) => Promise<void>
  updateCredit: (id: string, data: Partial<CustomerCredit>) => Promise<void>
  deleteCredit: (id: string) => Promise<void>
  fetchCustomerLedger: (customerId: string) => Promise<void>
  convertCredit: (
    customerId: string,
    amountUSD: number,
    exchangeRate: number,
    date: string,
    notes?: string,
  ) => Promise<void>
}

const CustomerContext = createContext<CustomerContextType | undefined>(
  undefined,
)

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [credits, setCredits] = useState<CustomerCredit[]>([])
  const [ledger, setLedger] = useState<CustomerLedgerEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const [customersData, creditsData] = await Promise.all([
          customerService.fetchCustomers(),
          customerService.fetchCredits(),
        ])
        setCustomers(customersData)
        setCredits(creditsData)
      } catch (err: any) {
        console.error('Error fetching customer data:', err)
        setError(err)
        toast.error('Failed to load customer data. Please try refreshing.')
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
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to create customer: ' + err.message)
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
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to update customer: ' + err.message)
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
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to delete customer: ' + err.message)
    }
  }

  const addCredit = async (data: Omit<CustomerCredit, 'id'>) => {
    try {
      const newCredit = await customerService.createCredit(data)
      setCredits((prev) => [newCredit, ...prev])

      await ledgerService.createEntry({
        customer_id: data.customer_id,
        type: 'Deposit',
        amount: data.amount,
        currency: data.currency,
        date: data.date,
        description: `Credit Added: ${data.notes || data.payment_method}`,
        reference_id: newCredit.id,
        created_by: currentUser?.id,
      })

      const customer = customers.find((c) => c.id === data.customer_id)
      logActivity(
        'Create',
        customer?.name || 'Unknown',
        newCredit.id,
        `Added credit/payment of ${data.amount} ${data.currency}`,
      )
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to add credit: ' + err.message)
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
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to update credit: ' + err.message)
    }
  }

  const deleteCredit = async (id: string) => {
    const credit = credits.find((c) => c.id === id)
    try {
      await customerService.deleteCredit(id)
      setCredits((prev) => prev.filter((c) => c.id !== id))

      if (credit) {
        await ledgerService.createEntry({
          customer_id: credit.customer_id,
          type: 'Adjustment',
          amount: -credit.amount,
          currency: credit.currency,
          date: new Date().toISOString(),
          description: `Credit Deleted/Removed`,
          reference_id: id,
          created_by: currentUser?.id,
        })

        const customer = customers.find((c) => c.id === credit.customer_id)
        logActivity(
          'Delete',
          customer?.name || 'Unknown',
          id,
          `Deleted credit of ${credit.amount} ${credit.currency}`,
        )
      }
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to delete credit: ' + err.message)
    }
  }

  const fetchCustomerLedger = async (customerId: string) => {
    try {
      const data = await ledgerService.fetchLedger(customerId)
      setLedger(data)
    } catch (err: any) {
      console.error('Failed to fetch ledger', err)
      toast.error('Failed to load ledger history')
    }
  }

  const convertCredit = async (
    customerId: string,
    amountUSD: number,
    exchangeRate: number,
    date: string,
    notes?: string,
  ) => {
    const customerCreditsUSD = credits.filter(
      (c) => c.customer_id === customerId && c.currency === 'USD',
    )
    const totalUSD = customerCreditsUSD.reduce((sum, c) => sum + c.amount, 0)

    if (totalUSD < amountUSD) {
      toast.error('Insufficient USD balance for conversion')
      return
    }

    try {
      let remainingToConsume = amountUSD
      const creditsToUpdate: {
        id: string
        newAmount: number
        oldAmount: number
      }[] = []

      const sortedCredits = [...customerCreditsUSD].sort((a, b) =>
        a.date.localeCompare(b.date),
      )

      for (const credit of sortedCredits) {
        if (remainingToConsume <= 0) break
        const consume = Math.min(credit.amount, remainingToConsume)
        creditsToUpdate.push({
          id: credit.id,
          newAmount: credit.amount - consume,
          oldAmount: credit.amount,
        })
        remainingToConsume -= consume
      }

      for (const item of creditsToUpdate) {
        if (item.newAmount <= 0.001) {
          await customerService.deleteCredit(item.id)
        } else {
          await customerService.updateCredit(item.id, {
            amount: item.newAmount,
          })
        }
      }

      setCredits((prev) => {
        let newCredits = [...prev]
        for (const item of creditsToUpdate) {
          if (item.newAmount <= 0.001) {
            newCredits = newCredits.filter((c) => c.id !== item.id)
          } else {
            newCredits = newCredits.map((c) =>
              c.id === item.id ? { ...c, amount: item.newAmount } : c,
            )
          }
        }
        return newCredits
      })

      const amountRMB = amountUSD * exchangeRate
      const newCreditRMB = await customerService.createCredit({
        customer_id: customerId,
        amount: amountRMB,
        currency: 'RMB',
        date: date,
        payment_method: 'Conversion from USD',
        notes: `Converted ${amountUSD} USD at rate ${exchangeRate}. ${notes || ''}`,
      })

      setCredits((prev) => [newCreditRMB, ...prev])

      await ledgerService.createEntries([
        {
          customer_id: customerId,
          type: 'Conversion',
          amount: -amountUSD,
          currency: 'USD',
          date: date,
          description: `Converted to RMB (Rate: ${exchangeRate})`,
          exchange_rate: exchangeRate,
          created_by: currentUser?.id,
        },
        {
          customer_id: customerId,
          type: 'Conversion',
          amount: amountRMB,
          currency: 'RMB',
          date: date,
          description: `Converted from USD (Amount: ${amountUSD})`,
          exchange_rate: exchangeRate,
          created_by: currentUser?.id,
        },
      ])

      fetchCustomerLedger(customerId)

      logActivity(
        'Convert',
        'Customer Balance',
        customerId,
        `Converted ${amountUSD} USD to ${amountRMB} RMB`,
      )
      toast.success('Conversion successful')
    } catch (err: any) {
      console.error('Conversion failed', err)
      toast.error('Failed to convert credits: ' + err.message)
    }
  }

  return (
    <CustomerContext.Provider
      value={{
        customers,
        credits,
        ledger,
        isLoading,
        error,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addCredit,
        updateCredit,
        deleteCredit,
        fetchCustomerLedger,
        convertCredit,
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
