import React, { createContext, useContext, useState, useEffect } from 'react'
import { CompanyExpense } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { expenseService } from '@/services/expenseService'
import { toast } from 'sonner'
import { calculateDiff } from '@/lib/utils'

interface ExpenseContextType {
  expenses: CompanyExpense[]
  isLoading: boolean
  error: Error | null
  addExpense: (
    expense: Omit<CompanyExpense, 'id' | 'created_at' | 'updated_at'>,
  ) => Promise<void>
  updateExpense: (id: string, data: Partial<CompanyExpense>) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined)

export const ExpenseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [expenses, setExpenses] = useState<CompanyExpense[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    const fetchExpenses = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await expenseService.fetchExpenses()
        setExpenses(data)
      } catch (err: any) {
        console.error('Failed to load expenses', err)
        setError(err)
        toast.error('Failed to load expenses: ' + err.message)
      } finally {
        setIsLoading(false)
      }
    }
    fetchExpenses()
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
        module: 'Expenses',
        targetId,
        targetName,
        summary,
        changes,
      })
    }
  }

  const addExpense = async (
    data: Omit<CompanyExpense, 'id' | 'created_at' | 'updated_at'>,
  ) => {
    try {
      const newExpense = await expenseService.createExpense(data)
      setExpenses((prev) => [newExpense, ...prev])
      logActivity(
        'Create',
        newExpense.category,
        newExpense.id,
        `Created expense: ${newExpense.description || newExpense.category} (${newExpense.amount} ${newExpense.currency})`,
      )
      toast.success('Expense created successfully')
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to create expense: ' + err.message)
    }
  }

  const updateExpense = async (id: string, data: Partial<CompanyExpense>) => {
    const oldExpense = expenses.find((e) => e.id === id)
    try {
      const updatedExpense = await expenseService.updateExpense(id, data)
      setExpenses((prev) => prev.map((e) => (e.id === id ? updatedExpense : e)))
      if (oldExpense) {
        const changes = calculateDiff(oldExpense, updatedExpense)
        logActivity(
          'Edit',
          oldExpense.category,
          id,
          `Updated expense: ${oldExpense.description || oldExpense.category}`,
          changes,
        )
      }
      toast.success('Expense updated successfully')
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to update expense: ' + err.message)
    }
  }

  const deleteExpense = async (id: string) => {
    const expense = expenses.find((e) => e.id === id)
    try {
      await expenseService.deleteExpense(id)
      setExpenses((prev) => prev.filter((e) => e.id !== id))
      if (expense) {
        logActivity(
          'Delete',
          expense.category,
          id,
          `Deleted expense: ${expense.description || expense.category}`,
        )
      }
      toast.success('Expense deleted successfully')
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to delete expense: ' + err.message)
    }
  }

  return (
    <ExpenseContext.Provider
      value={{
        expenses,
        isLoading,
        error,
        addExpense,
        updateExpense,
        deleteExpense,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  )
}

export const useExpenseStore = () => {
  const context = useContext(ExpenseContext)
  if (!context) {
    throw new Error('useExpenseStore must be used within an ExpenseProvider')
  }
  return context
}

export default useExpenseStore
