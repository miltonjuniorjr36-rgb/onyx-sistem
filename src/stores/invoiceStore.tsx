import React, { createContext, useContext, useState, useEffect } from 'react'
import { Invoice, InvoiceItem } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { invoiceService } from '@/services/invoiceService'
import { toast } from 'sonner'
import { calculateDiff } from '@/lib/utils'

interface InvoiceContextType {
  invoices: Invoice[]
  isLoading: boolean
  error: Error | null
  addInvoice: (data: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => Promise<Invoice | undefined>
  updateInvoice: (id: string, data: Partial<Invoice>) => Promise<void>
  deleteInvoice: (id: string) => Promise<void>
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined)

function computeTotals(
  items: InvoiceItem[],
  commissionPct: number,
  inlandRmb: number,
  inlandUsd: number,
) {
  const baseRmb = items.reduce((sum, i) => sum + i.qty * i.unit_price_rmb, 0)
  const baseUsd = items.reduce((sum, i) => sum + i.qty * i.unit_price_usd, 0)
  const c = commissionPct / 100
  return {
    total_rmb: Math.round((baseRmb * (1 + c) + inlandRmb) * 100) / 100,
    total_usd: Math.round((baseUsd * (1 + c) + inlandUsd) * 100) / 100,
  }
}

export const InvoiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    const fetchInvoices = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await invoiceService.fetchInvoices()
        setInvoices(data)
      } catch (err: any) {
        console.error('Failed to load invoices', err)
        setError(err)
        toast.error('Failed to load invoices: ' + err.message)
      } finally {
        setIsLoading(false)
      }
    }
    fetchInvoices()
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
        module: 'Invoices',
        targetId,
        targetName,
        summary,
        changes,
      })
    }
  }

  const addInvoice = async (data: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const totals = computeTotals(
        data.items,
        data.commission_pct,
        data.inland_cost_rmb,
        data.inland_cost_usd,
      )
      const newInvoice = await invoiceService.createInvoice({ ...data, ...totals })
      setInvoices((prev) => [newInvoice, ...prev])
      logActivity(
        'Create',
        newInvoice.invoice_no,
        newInvoice.id,
        `Created invoice: ${newInvoice.invoice_no}`,
      )
      toast.success('Invoice created successfully')
      return newInvoice
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to create invoice: ' + err.message)
    }
  }

  const updateInvoice = async (id: string, data: Partial<Invoice>) => {
    const oldInvoice = invoices.find((i) => i.id === id)
    try {
      const updatesWithTotals =
        data.items !== undefined
          ? {
              ...data,
              ...computeTotals(
                data.items,
                data.commission_pct ?? oldInvoice?.commission_pct ?? 0,
                data.inland_cost_rmb ?? oldInvoice?.inland_cost_rmb ?? 0,
                data.inland_cost_usd ?? oldInvoice?.inland_cost_usd ?? 0,
              ),
            }
          : data
      const updated = await invoiceService.updateInvoice(id, updatesWithTotals)
      setInvoices((prev) => prev.map((i) => (i.id === id ? updated : i)))
      if (oldInvoice) {
        const changes = calculateDiff(oldInvoice, updated)
        logActivity(
          'Edit',
          oldInvoice.invoice_no,
          id,
          `Updated invoice: ${oldInvoice.invoice_no}`,
          changes,
        )
      }
      toast.success('Invoice updated successfully')
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to update invoice: ' + err.message)
    }
  }

  const deleteInvoice = async (id: string) => {
    const invoice = invoices.find((i) => i.id === id)
    try {
      await invoiceService.deleteInvoice(id)
      setInvoices((prev) => prev.filter((i) => i.id !== id))
      if (invoice) {
        logActivity('Delete', invoice.invoice_no, id, `Deleted invoice: ${invoice.invoice_no}`)
      }
      toast.success('Invoice deleted successfully')
    } catch (err: any) {
      console.error(err)
      toast.error('Failed to delete invoice: ' + err.message)
    }
  }

  return (
    <InvoiceContext.Provider value={{ invoices, isLoading, error, addInvoice, updateInvoice, deleteInvoice }}>
      {children}
    </InvoiceContext.Provider>
  )
}

export const useInvoiceStore = () => {
  const context = useContext(InvoiceContext)
  if (!context) throw new Error('useInvoiceStore must be used within an InvoiceProvider')
  return context
}

export default useInvoiceStore
