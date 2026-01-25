import React, { createContext, useContext, useState, useEffect } from 'react'
import { Order, Supplier, Payment, ExtraCost } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from '@/stores/userStore'
import { calculateDiff, convertAmount } from '@/lib/utils'
import { orderService } from '@/services/orderService'
import { customerService } from '@/services/customerService'
import { ledgerService } from '@/services/ledgerService'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase/client'

interface OrderContextType {
  orders: Order[]
  recentOrders: Order[]
  isLoading: boolean
  error: Error | null
  addOrder: (order: Omit<Order, 'id'>) => Promise<void>
  updateOrder: (id: string, order: Partial<Order>) => Promise<void>
  deleteOrder: (id: string) => Promise<void>
  addCustomerPayment: (
    orderId: string,
    payment: Omit<Payment, 'id'>,
  ) => Promise<void>
  updateCustomerPayment: (
    orderId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => Promise<void>
  deleteCustomerPayment: (orderId: string, paymentId: string) => Promise<void>
  addSupplier: (
    orderId: string,
    supplier: Omit<Supplier, 'id'>,
  ) => Promise<void>
  updateSupplier: (
    orderId: string,
    supplierId: string,
    data: Partial<Supplier>,
  ) => Promise<void>
  deleteSupplier: (orderId: string, supplierId: string) => Promise<void>
  addSupplierPayment: (
    orderId: string,
    supplierId: string,
    payment: Omit<Payment, 'id'>,
  ) => Promise<void>
  updateSupplierPayment: (
    orderId: string,
    supplierId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => Promise<void>
  deleteSupplierPayment: (
    orderId: string,
    supplierId: string,
    paymentId: string,
  ) => Promise<void>
  addExtraCost: (
    orderId: string,
    supplierId: string,
    cost: Omit<ExtraCost, 'id'>,
  ) => Promise<void>
  updateExtraCost: (
    orderId: string,
    supplierId: string,
    costId: string,
    data: Partial<ExtraCost>,
  ) => Promise<void>
  deleteExtraCost: (
    orderId: string,
    supplierId: string,
    costId: string,
  ) => Promise<void>
  addToRecent: (id: string) => void
  refreshOrders: () => Promise<void>
}

const OrderContext = createContext<OrderContextType | undefined>(undefined)

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [orders, setOrders] = useState<Order[]>([])
  const [recentIds, setRecentIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  const fetchOrders = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await orderService.fetchOrders()
      setOrders(data)
    } catch (err: any) {
      console.error('Failed to load orders', err)
      setError(err)
      toast.error('Failed to load orders. Please check your connection.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()

    const channel = supabase
      .channel('orders_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setOrders((prev) => [payload.new as Order, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === payload.new.id ? (payload.new as Order) : o,
              ),
            )
          } else if (payload.eventType === 'DELETE') {
            setOrders((prev) => prev.filter((o) => o.id !== payload.old.id))
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const refreshOrders = async () => {
    await fetchOrders()
  }

  const logActivity = (
    action: string,
    module: string,
    targetName: string,
    targetId: string,
    summary: string,
    changes?: any[],
  ) => {
    if (currentUser) {
      addLog({
        user: currentUser,
        action,
        module,
        targetId,
        targetName,
        summary,
        changes,
      })
    }
  }

  // ... (Keep existing reconcilePayments and persistOrderUpdate)
  const reconcilePayments = async (order: Order, payments: Payment[]) => {
    // Sort payments by date to ensure consistent application
    const sortedPayments = [...payments].sort((a, b) =>
      a.date.localeCompare(b.date),
    )

    let runningAppliedTotalOrderCurrency = 0
    const reconciledPayments: Payment[] = []

    for (const p of sortedPayments) {
      const amountInOrderCurrency = convertAmount(
        p.amount,
        p.currency,
        order.currency,
        p.exchange_rate,
      )

      const spaceRemaining = Math.max(
        0,
        order.total_value - runningAppliedTotalOrderCurrency,
      )

      const appliedInOrderCurrency = Math.min(
        amountInOrderCurrency,
        spaceRemaining,
      )

      const ratio =
        amountInOrderCurrency > 0
          ? appliedInOrderCurrency / amountInOrderCurrency
          : 0

      const applied = Number((p.amount * ratio).toFixed(2))
      const excess = Number((p.amount - applied).toFixed(2))

      runningAppliedTotalOrderCurrency += appliedInOrderCurrency

      const newPayment = {
        ...p,
        applied_amount: applied,
        excess_amount: excess,
      }

      if (excess > 0) {
        if (p.credit_id) {
          try {
            await customerService.updateCredit(p.credit_id, {
              amount: excess,
              currency: p.currency,
              date: p.date,
              notes: `Excess from order ${order.internal_id} (Invoice: ${order.invoice_no})`,
              source_order_id: order.id,
            })
          } catch (e) {
            console.error('Failed to update credit', e)
          }
        } else if (order.customer_id) {
          try {
            const credit = await customerService.createCredit({
              customer_id: order.customer_id,
              amount: excess,
              currency: p.currency,
              date: p.date,
              payment_method: 'Order Overpayment',
              notes: `Excess from order ${order.internal_id} (Invoice: ${order.invoice_no})`,
              source_order_id: order.id,
            })
            newPayment.credit_id = credit.id

            await ledgerService.createEntry({
              customer_id: order.customer_id,
              type: 'Deposit',
              amount: excess,
              currency: p.currency,
              date: p.date,
              description: `Generated from Order: ${order.internal_id}`,
              reference_id: order.id,
              created_by: currentUser?.id,
            })

            logActivity(
              'Create',
              'Credits',
              order.internal_id,
              credit.id,
              `Created credit of ${excess} ${p.currency} from order overpayment`,
            )
          } catch (e) {
            console.error('Failed to create credit', e)
          }
        }
      } else {
        if (p.credit_id) {
          try {
            await customerService.deleteCredit(p.credit_id)
            newPayment.credit_id = undefined
          } catch (e) {
            console.error('Failed to delete credit', e)
          }
        }
      }

      reconciledPayments.push(newPayment)
    }

    return reconciledPayments
  }

  const persistOrderUpdate = async (updatedOrder: Order, actionInfo?: any) => {
    try {
      const persistedOrder = await orderService.updateOrder(
        updatedOrder.id,
        updatedOrder,
      )
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? persistedOrder : o)),
      )

      if (actionInfo) {
        logActivity(
          actionInfo.action,
          actionInfo.module,
          actionInfo.targetName,
          actionInfo.targetId,
          actionInfo.summary,
          actionInfo.changes,
        )
      }

      return persistedOrder
    } catch (error: any) {
      console.error(error)
      toast.error(
        'Failed to update order: ' + (error.message || 'Unknown error'),
      )
      throw error
    }
  }

  const addOrder = async (order: Omit<Order, 'id'>) => {
    try {
      const newOrder = await orderService.createOrder(order)
      setOrders((prev) => [newOrder, ...prev])
      addToRecent(newOrder.id)
      logActivity(
        'Create',
        'Orders',
        newOrder.internal_id,
        newOrder.id,
        `Created order ${newOrder.internal_id}`,
      )
    } catch (error: any) {
      console.error(error)
      toast.error(
        'Failed to create order: ' + (error.message || 'Unknown error'),
      )
    }
  }

  // (Include all other methods, updating catch blocks to use toast.error with message)
  // To save space, I'm providing the pattern but need to implement all methods for full file correctness.

  const updateOrder = async (id: string, updatedOrder: Partial<Order>) => {
    const oldOrder = orders.find((o) => o.id === id)
    if (!oldOrder) return

    let fullUpdatedOrder = { ...oldOrder, ...updatedOrder }

    if (
      updatedOrder.total_value !== undefined &&
      updatedOrder.total_value !== oldOrder.total_value
    ) {
      fullUpdatedOrder.customer_payments = await reconcilePayments(
        fullUpdatedOrder,
        fullUpdatedOrder.customer_payments,
      )
    }

    const persistedOrder = await persistOrderUpdate(fullUpdatedOrder)

    if (persistedOrder) {
      const changes = calculateDiff(oldOrder, persistedOrder)
      logActivity(
        'Edit',
        'Orders',
        oldOrder.internal_id,
        id,
        `Updated order ${oldOrder.internal_id}`,
        changes,
      )
    }
  }

  const deleteOrder = async (id: string) => {
    const order = orders.find((o) => o.id === id)
    try {
      if (order?.customer_payments) {
        for (const p of order.customer_payments) {
          if (p.credit_id) {
            await customerService.deleteCredit(p.credit_id)
          }
        }
      }

      await orderService.deleteOrder(id)
      setOrders((prev) => prev.filter((o) => o.id !== id))
      if (order) {
        logActivity(
          'Delete',
          'Orders',
          order.internal_id,
          id,
          `Deleted order ${order.internal_id}`,
        )
      }
    } catch (error: any) {
      console.error(error)
      toast.error(
        'Failed to delete order: ' + (error.message || 'Unknown error'),
      )
    }
  }

  // Payment Methods
  const addCustomerPayment = async (
    orderId: string,
    payment: Omit<Payment, 'id'>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const newPayment = {
        ...payment,
        id: Math.random().toString(36).substring(7),
      }

      const mergedPayments = [...order.customer_payments, newPayment]
      const reconciledPayments = await reconcilePayments(order, mergedPayments)

      const updatedOrder = {
        ...order,
        customer_payments: reconciledPayments,
      }

      const persistedOrder = await persistOrderUpdate(updatedOrder)

      const finalPayment = persistedOrder.customer_payments.find(
        (p) => p.id === newPayment.id,
      )

      if (order.customer_id) {
        await ledgerService.createEntry({
          customer_id: order.customer_id,
          type: 'Allocation',
          amount: finalPayment?.applied_amount || payment.amount,
          currency: payment.currency,
          date: payment.date,
          description: `Payment Applied to Order ${order.internal_id}`,
          reference_id: order.id,
          created_by: currentUser?.id,
        })
      }

      logActivity(
        'Create',
        'Payments',
        `${order.internal_id} - Payment`,
        newPayment.id,
        `Added payment of ${payment.amount} ${payment.currency}` +
          (finalPayment?.excess_amount
            ? ` (${finalPayment.excess_amount} excess credited)`
            : ''),
      )
    } catch (e: any) {
      toast.error('Error adding payment: ' + e.message)
    }
  }

  const updateCustomerPayment = async (
    orderId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const oldPayment = order.customer_payments.find((p) => p.id === paymentId)
      const mergedPayments = order.customer_payments.map((p) =>
        p.id === paymentId ? { ...p, ...data } : p,
      )

      const reconciledPayments = await reconcilePayments(order, mergedPayments)

      const updatedOrder = {
        ...order,
        customer_payments: reconciledPayments,
      }

      const persistedOrder = await persistOrderUpdate(updatedOrder)

      const newPayment = persistedOrder.customer_payments.find(
        (p) => p.id === paymentId,
      )
      const changes =
        oldPayment && newPayment
          ? calculateDiff(oldPayment, newPayment)
          : undefined

      logActivity(
        'Edit',
        'Payments',
        `${order.internal_id} - Payment`,
        paymentId,
        `Updated payment for order ${order.internal_id}`,
        changes,
      )
    } catch (e: any) {
      toast.error('Error updating payment: ' + e.message)
    }
  }

  const deleteCustomerPayment = async (orderId: string, paymentId: string) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const payment = order.customer_payments.find((p) => p.id === paymentId)

      if (payment?.credit_id) {
        await customerService.deleteCredit(payment.credit_id)
      }

      const remainingPayments = order.customer_payments.filter(
        (p) => p.id !== paymentId,
      )

      const reconciledPayments = await reconcilePayments(
        order,
        remainingPayments,
      )

      const updatedOrder = {
        ...order,
        customer_payments: reconciledPayments,
      }

      await persistOrderUpdate(updatedOrder, {
        action: 'Delete',
        module: 'Payments',
        targetName: `${order.internal_id} - Payment`,
        targetId: paymentId,
        summary: payment
          ? `Deleted payment of ${payment.amount} ${payment.currency}`
          : 'Deleted Payment',
      })
    } catch (e: any) {
      toast.error('Error deleting payment: ' + e.message)
    }
  }

  // Supplier Methods
  const addSupplier = async (
    orderId: string,
    supplier: Omit<Supplier, 'id'>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const newSupplier = {
        ...supplier,
        id: Math.random().toString(36).substring(7),
      }
      const updatedOrder = {
        ...order,
        suppliers: [...order.suppliers, newSupplier],
      }

      await persistOrderUpdate(updatedOrder, {
        action: 'Create',
        module: 'Suppliers',
        targetName: supplier.name,
        targetId: newSupplier.id,
        summary: `Added supplier ${supplier.name} to order ${order.internal_id}`,
      })
    } catch (e: any) {
      toast.error('Error adding supplier: ' + e.message)
    }
  }

  const updateSupplier = async (
    orderId: string,
    supplierId: string,
    data: Partial<Supplier>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const oldSupplier = order.suppliers.find((s) => s.id === supplierId)
      const updatedOrder = {
        ...order,
        suppliers: order.suppliers.map((s) =>
          s.id === supplierId ? { ...s, ...data } : s,
        ),
      }
      const newSupplier = updatedOrder.suppliers.find(
        (s) => s.id === supplierId,
      )
      const changes =
        oldSupplier && newSupplier
          ? calculateDiff(oldSupplier, newSupplier)
          : undefined

      await persistOrderUpdate(updatedOrder, {
        action: 'Edit',
        module: 'Suppliers',
        targetName: oldSupplier?.name || 'Supplier',
        targetId: supplierId,
        summary: `Updated supplier ${oldSupplier?.name}`,
        changes,
      })
    } catch (e: any) {
      toast.error('Error updating supplier: ' + e.message)
    }
  }

  const deleteSupplier = async (orderId: string, supplierId: string) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const supplier = order.suppliers.find((s) => s.id === supplierId)
      const updatedOrder = {
        ...order,
        suppliers: order.suppliers.filter((s) => s.id !== supplierId),
      }

      await persistOrderUpdate(updatedOrder, {
        action: 'Delete',
        module: 'Suppliers',
        targetName: supplier?.name || 'Supplier',
        targetId: supplierId,
        summary: `Removed supplier ${supplier?.name} from order`,
      })
    } catch (e: any) {
      toast.error('Error deleting supplier: ' + e.message)
    }
  }

  const addSupplierPayment = async (
    orderId: string,
    supplierId: string,
    payment: Omit<Payment, 'id'>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const newPayment = {
        ...payment,
        id: Math.random().toString(36).substring(7),
      }
      const updatedSuppliers = order.suppliers.map((s) => {
        if (s.id !== supplierId) return s
        const updatedSupplier = {
          ...s,
          payments: [...s.payments, newPayment],
        }
        const totalPaid = updatedSupplier.payments.reduce(
          (acc, p) => acc + p.amount,
          0,
        )
        let status: Supplier['status'] = 'Unpaid'
        if (totalPaid >= s.total_payable && s.total_payable > 0) status = 'Paid'
        else if (totalPaid > 0) status = 'Partial'
        return { ...updatedSupplier, status }
      })
      const updatedOrder = { ...order, suppliers: updatedSuppliers }
      const supplier = order.suppliers.find((s) => s.id === supplierId)

      await persistOrderUpdate(updatedOrder, {
        action: 'Create',
        module: 'Supplier Payments',
        targetName: supplier?.name || 'Supplier',
        targetId: newPayment.id,
        summary: `Added payment of ${payment.amount} ${payment.currency} to ${supplier?.name}`,
      })
    } catch (e: any) {
      toast.error('Error adding supplier payment: ' + e.message)
    }
  }

  const updateSupplierPayment = async (
    orderId: string,
    supplierId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const supplier = order.suppliers.find((s) => s.id === supplierId)
      const oldPayment = supplier?.payments.find((p) => p.id === paymentId)

      const updatedSuppliers = order.suppliers.map((s) => {
        if (s.id !== supplierId) return s
        const updatedSupplier = {
          ...s,
          payments: s.payments.map((p) =>
            p.id === paymentId ? { ...p, ...data } : p,
          ),
        }
        const totalPaid = updatedSupplier.payments.reduce(
          (acc, p) => acc + p.amount,
          0,
        )
        let status: Supplier['status'] = 'Unpaid'
        if (totalPaid >= s.total_payable && s.total_payable > 0) status = 'Paid'
        else if (totalPaid > 0) status = 'Partial'
        return { ...updatedSupplier, status }
      })
      const updatedOrder = { ...order, suppliers: updatedSuppliers }

      const newSupplier = updatedOrder.suppliers.find(
        (s) => s.id === supplierId,
      )
      const newPayment = newSupplier?.payments.find((p) => p.id === paymentId)
      const changes =
        oldPayment && newPayment
          ? calculateDiff(oldPayment, newPayment)
          : undefined

      await persistOrderUpdate(updatedOrder, {
        action: 'Edit',
        module: 'Supplier Payments',
        targetName: supplier?.name || 'Supplier',
        targetId: paymentId,
        summary: `Updated payment for supplier ${supplier?.name}`,
        changes,
      })
    } catch (e: any) {
      toast.error('Error updating supplier payment: ' + e.message)
    }
  }

  const deleteSupplierPayment = async (
    orderId: string,
    supplierId: string,
    paymentId: string,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const supplier = order.suppliers.find((s) => s.id === supplierId)
      const payment = supplier?.payments.find((p) => p.id === paymentId)

      const updatedSuppliers = order.suppliers.map((s) => {
        if (s.id !== supplierId) return s
        const updatedSupplier = {
          ...s,
          payments: s.payments.filter((p) => p.id !== paymentId),
        }
        const totalPaid = updatedSupplier.payments.reduce(
          (acc, p) => acc + p.amount,
          0,
        )
        let status: Supplier['status'] = 'Unpaid'
        if (totalPaid >= s.total_payable && s.total_payable > 0) status = 'Paid'
        else if (totalPaid > 0) status = 'Partial'
        return { ...updatedSupplier, status }
      })
      const updatedOrder = { ...order, suppliers: updatedSuppliers }

      await persistOrderUpdate(updatedOrder, {
        action: 'Delete',
        module: 'Supplier Payments',
        targetName: supplier?.name || 'Supplier',
        targetId: paymentId,
        summary: `Deleted payment of ${payment?.amount} ${payment?.currency}`,
      })
    } catch (e: any) {
      toast.error('Error deleting supplier payment: ' + e.message)
    }
  }

  const addExtraCost = async (
    orderId: string,
    supplierId: string,
    cost: Omit<ExtraCost, 'id'>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const newCost = { ...cost, id: Math.random().toString(36).substring(7) }
      const updatedSuppliers = order.suppliers.map((s) => {
        if (s.id !== supplierId) return s
        return { ...s, extra_costs: [...s.extra_costs, newCost] }
      })
      const updatedOrder = { ...order, suppliers: updatedSuppliers }
      const supplier = order.suppliers.find((s) => s.id === supplierId)

      await persistOrderUpdate(updatedOrder, {
        action: 'Create',
        module: 'Extra Costs',
        targetName: supplier?.name || 'Supplier',
        targetId: newCost.id,
        summary: `Added extra cost: ${cost.label}`,
      })
    } catch (e: any) {
      toast.error('Error adding extra cost: ' + e.message)
    }
  }

  const updateExtraCost = async (
    orderId: string,
    supplierId: string,
    costId: string,
    data: Partial<ExtraCost>,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const supplier = order.suppliers.find((s) => s.id === supplierId)
      const oldCost = supplier?.extra_costs.find((c) => c.id === costId)

      const updatedSuppliers = order.suppliers.map((s) => {
        if (s.id !== supplierId) return s
        return {
          ...s,
          extra_costs: s.extra_costs.map((c) =>
            c.id === costId ? { ...c, ...data } : c,
          ),
        }
      })
      const updatedOrder = { ...order, suppliers: updatedSuppliers }

      const newSupplier = updatedOrder.suppliers.find(
        (s) => s.id === supplierId,
      )
      const newCost = newSupplier?.extra_costs.find((c) => c.id === costId)

      const changes =
        oldCost && newCost ? calculateDiff(oldCost, newCost) : undefined

      await persistOrderUpdate(updatedOrder, {
        action: 'Edit',
        module: 'Extra Costs',
        targetName: supplier?.name || 'Supplier',
        targetId: costId,
        summary: `Updated extra cost: ${oldCost?.label}`,
        changes,
      })
    } catch (e: any) {
      toast.error('Error updating extra cost: ' + e.message)
    }
  }

  const deleteExtraCost = async (
    orderId: string,
    supplierId: string,
    costId: string,
  ) => {
    try {
      const order = orders.find((o) => o.id === orderId)
      if (!order) return

      const supplier = order.suppliers.find((s) => s.id === supplierId)
      const cost = supplier?.extra_costs.find((c) => c.id === costId)

      const updatedSuppliers = order.suppliers.map((s) => {
        if (s.id !== supplierId) return s
        return {
          ...s,
          extra_costs: s.extra_costs.filter((c) => c.id !== costId),
        }
      })
      const updatedOrder = { ...order, suppliers: updatedSuppliers }

      await persistOrderUpdate(updatedOrder, {
        action: 'Delete',
        module: 'Extra Costs',
        targetName: supplier?.name || 'Supplier',
        targetId: costId,
        summary: `Deleted extra cost: ${cost?.label}`,
      })
    } catch (e: any) {
      toast.error('Error deleting extra cost: ' + e.message)
    }
  }

  const addToRecent = (id: string) => {
    setRecentIds((prev) => {
      const newRecents = [id, ...prev.filter((rid) => rid !== id)].slice(0, 5)
      return newRecents
    })
  }

  const recentOrders = recentIds
    .map((id) => orders.find((o) => o.id === id))
    .filter((o): o is Order => !!o)

  return (
    <OrderContext.Provider
      value={{
        orders,
        recentOrders,
        isLoading,
        error,
        addOrder,
        updateOrder,
        deleteOrder,
        addCustomerPayment,
        updateCustomerPayment,
        deleteCustomerPayment,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        addSupplierPayment,
        updateSupplierPayment,
        deleteSupplierPayment,
        addExtraCost,
        updateExtraCost,
        deleteExtraCost,
        addToRecent,
        refreshOrders,
      }}
    >
      {children}
    </OrderContext.Provider>
  )
}

export const useOrderStore = () => {
  const context = useContext(OrderContext)
  if (!context) {
    throw new Error('useOrderStore must be used within an OrderProvider')
  }
  return context
}

export default useOrderStore
