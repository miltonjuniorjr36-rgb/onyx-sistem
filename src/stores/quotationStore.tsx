import React, { createContext, useContext, useState } from 'react'
import { Quotation } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'

const MOCK_QUOTATIONS: Quotation[] = [
  {
    id: 'q1',
    title: 'Spring Collection Proposal',
    customerId: 'c1',
    customerName: 'TechGiant Solutions',
    date: '2024-03-01',
    notes: 'Initial proposal for the new lineup.',
    attachmentName: 'proposal_v1.pdf',
    attachmentUrl: '#',
    attachmentType: 'application/pdf',
  },
  {
    id: 'q2',
    title: 'General Price List 2024',
    customerName: 'General',
    date: '2024-01-15',
    notes: 'Standard price list for distribution.',
    attachmentName: 'pricelist_2024.xlsx',
    attachmentUrl: '#',
    attachmentType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
]

interface QuotationContextType {
  quotations: Quotation[]
  addQuotation: (quotation: Omit<Quotation, 'id'>) => void
  deleteQuotation: (id: string) => void
}

const QuotationContext = createContext<QuotationContextType | undefined>(
  undefined,
)

export const QuotationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [quotations, setQuotations] = useState<Quotation[]>(MOCK_QUOTATIONS)
  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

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
        module: 'Products', // Quotations part of products usually
        targetId,
        targetName,
        summary,
      })
    }
  }

  const addQuotation = (quotation: Omit<Quotation, 'id'>) => {
    const newQuotation: Quotation = {
      ...quotation,
      id: Math.random().toString(36).substring(7),
    }
    setQuotations((prev) => [newQuotation, ...prev])
    logActivity(
      'Create',
      newQuotation.title,
      newQuotation.id,
      `Created quotation ${newQuotation.title}`,
    )
  }

  const deleteQuotation = (id: string) => {
    const quotation = quotations.find((q) => q.id === id)
    setQuotations((prev) => prev.filter((q) => q.id !== id))
    if (quotation) {
      logActivity(
        'Delete',
        quotation.title,
        id,
        `Deleted quotation ${quotation.title}`,
      )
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
