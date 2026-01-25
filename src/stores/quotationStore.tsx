import React, { createContext, useContext, useState, useEffect } from 'react'
import { Quotation } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { quotationService } from '@/services/quotationService'
import { toast } from 'sonner'

interface QuotationContextType {
  quotations: Quotation[]
  addQuotation: (quotation: Omit<Quotation, 'id'>) => Promise<void>
  deleteQuotation: (id: string) => Promise<void>
}

const QuotationContext = createContext<QuotationContextType | undefined>(
  undefined,
)

export const QuotationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    const load = async () => {
      try {
        const data = await quotationService.fetchQuotations()
        setQuotations(data)
      } catch (err) {
        console.error(err)
        toast.error('Failed to load quotations')
      }
    }
    load()
  }, [])

  const logActivity = (
    action: string,
    targetName: string,
    targetId: string,
    summary: string,
  ) => {
    if (currentUser) {
      addLog({
        user: currentUser,
        action,
        module: 'Products',
        targetId,
        targetName,
        summary,
      })
    }
  }

  const addQuotation = async (quotation: Omit<Quotation, 'id'>) => {
    try {
      const newQuotation = await quotationService.createQuotation(quotation)
      setQuotations((prev) => [newQuotation, ...prev])
      logActivity(
        'Create',
        newQuotation.title,
        newQuotation.id,
        `Created quotation ${newQuotation.title}`,
      )
      toast.success('Quotation created')
    } catch (err: any) {
      toast.error('Failed to create quotation')
    }
  }

  const deleteQuotation = async (id: string) => {
    const quotation = quotations.find((q) => q.id === id)
    try {
      await quotationService.deleteQuotation(id)
      setQuotations((prev) => prev.filter((q) => q.id !== id))
      if (quotation) {
        logActivity(
          'Delete',
          quotation.title,
          id,
          `Deleted quotation ${quotation.title}`,
        )
      }
      toast.success('Quotation deleted')
    } catch (err: any) {
      toast.error('Failed to delete quotation')
    }
  }

  return (
    <QuotationContext.Provider
      value={{
        quotations,
        addQuotation,
        deleteQuotation,
      }}
    >
      {children}
    </QuotationContext.Provider>
  )
}

export const useQuotationStore = () => {
  const context = useContext(QuotationContext)
  if (!context) {
    throw new Error('useQuotationStore must be used within a QuotationProvider')
  }
  return context
}
