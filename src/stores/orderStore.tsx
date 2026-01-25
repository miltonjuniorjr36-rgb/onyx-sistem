import React, { createContext, useContext, useState, useEffect } from 'react'
import { Order, Supplier, Payment, ExtraCost, Currency } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { calculateDiff } from '@/lib/utils'
import { orderService } from '@/services/orderService'
import { customerService } from '@/services/customerService'
import { ledgerService } from '@/services/ledgerService'
import { toast } from 'sonner'

interface OrderContextType {
  orders: Order[]
  recentOrders: Order[]
  isLoading: boolean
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
  deleteExtraCost: (
    orderId: string,
    supplierId: string,
    costId: string,
  ) => Promise<void>
  addToRecent: (id: string) => void
}

const OrderContext = createContext<OrderContextType | undefined>(undefined)

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [orders, setOrders] = useState<Order[]>([])
  const [recentIds, setRecentIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    const fetchOrders = async () => {
      setIsLoading(true)
      try {
        const data = await orderService.fetchOrders()
        setOrders(data)
      } catch (error) {
        console.error('Failed to load orders', error)
        toast.error('Failed to load orders')
      } finally {
        setIsLoading(false)
      }
    }
    fetchOrders()
  }, [])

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

  const convertToOrderCurrency = (
    amount: number,
    paymentCurrency: Currency,
    orderCurrency: Currency,
    rate: number,
  ) => {
    if (paymentCurrency === orderCurrency) return amount
    if (orderCurrency === 'USD' && paymentCurrency === 'RMB')
      return amount / (rate || 7.2)
    if (orderCurrency === 'RMB' && paymentCurrency === 'USD')
      return amount * (rate || 7.2)
    return amount
  }

  const reconcilePayments = async (order: Order, payments: Payment[]) => {
    // Sort payments by date to ensure consistent application
    const sortedPayments = [...payments].sort((a, b) =>
      a.date.localeCompare(b.date),
    )

    let runningAppliedTotalOrderCurrency = 0
    const reconciledPayments: Payment[] = []

    for (const p of sortedPayments) {
      const amountInOrderCurrency = convertToOrderCurrency(
        p.amount,
        p.currency,
        order.currency,
        p.exchange_rate || 7.2,
      )

      const spaceRemaining = Math.max(
        0,
        order.total_value - runningAppliedTotalOrderCurrency,
      )

      // Calculate split in Order Currency
      const appliedInOrderCurrency = Math.min(
        amountInOrderCurrency,
        spaceRemaining,
      )

      // Calculate ratio to apply back to original currency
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

      // Handle Customer Credit Side Effects (Excess)
      if (excess > 0) {
        if (p.credit_id) {
          // Update existing credit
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
          // Create new credit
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

            // Log Excess Deposit to Ledger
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
        // No excess
        if (p.credit_id) {
          // Delete existing credit if it exists (was used fully)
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

  const refreshOrderStatus = (order: Order): Order => {
    if (order.status === 'Cancelled') return order

    const totalReceived = order.customer_payments.reduce((acc, p) => {
      // Use applied amount for status check
      const val = p.applied_amount ?? p.amount
      const amountInOrderCurrency = convertToOrderCurrency(
        val,
        p.currency,
        order.currency,
        p.exchange_rate || 7.2,
      )
      return acc + amountInOrderCurrency
    }, 0)

    let newStatus = order.status
    const tolerance = 0.01

    if (order.total_value > 0) {
      if (totalReceived >= order.total_value - tolerance) {
        newStatus = 'Paid Total'
      } else if (totalReceived > tolerance) {
        newStatus = 'Paid Partial'
      } else {
        // Only revert to Awaiting Payment if it was previously a financial status
        // allowing 'In Production' etc to persist if set manually before payment
        if (order.status === 'Paid Total' || order.status === 'Paid Partial') {
          newStatus = 'Awaiting Payment'
        }
      }
    } else {
      // Special case for zero value orders, if not cancelled/shipped, consider Paid
      if (
        order.status !== 'Cancelled' &&
        order.status !== 'Shipped' &&
        order.status !== 'Finished'
      ) {
        newStatus = 'Paid Total'
      }
    }

    return { ...order, status: newStatus }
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
    } catch (error) {
      console.error(error)
      toast.error('Failed to update order')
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
    } catch (error) {
      console.error(error)
      toast.error('Failed to create order')
    }
  }

  const updateOrder = async (id: string, updatedOrder: Partial<Order>) => {
    const oldOrder = orders.find((o) => o.id === id)
    if (!oldOrder) return

    let fullUpdatedOrder = { ...oldOrder, ...updatedOrder }

    // If total_value changed, we might need to reconcile payments
    if (
      updatedOrder.total_value !== undefined &&
      updatedOrder.total_value !== oldOrder.total_value
    ) {
      fullUpdatedOrder.customer_payments = await reconcilePayments(
        fullUpdatedOrder,
        fullUpdatedOrder.customer_payments,
      )
    }

    // Always refresh status if financial fields are updated
    if (
      updatedOrder.total_value !== undefined ||
      updatedOrder.currency !== undefined ||
      updatedOrder.customer_payments
    ) {
      fullUpdatedOrder = refreshOrderStatus(fullUpdatedOrder)
    }

    const changes = calculateDiff(oldOrder, fullUpdatedOrder)

    await persistOrderUpdate(fullUpdatedOrder, {
      action: 'Edit',
      module: 'Orders',
      targetName: oldOrder.internal_id,
      targetId: id,
      summary: `Updated order ${oldOrder.internal_id}`,
      changes,
    })
  }

  const deleteOrder = async (id: string) => {
    const order = orders.find((o) => o.id === id)
    try {
      // Cleanup credits linked to this order's payments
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
    } catch (error) {
      console.error(error)
      toast.error('Failed to delete order')
    }
  }

  // --- Customer Payments ---

  const addCustomerPayment = async (
    orderId: string,
    payment: Omit<Payment, 'id'>,
  ) => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    const newPayment = {
      ...payment,
      id: Math.random().toString(36).substring(7),
    }

    const mergedPayments = [...order.customer_payments, newPayment]
    const reconciledPayments = await reconcilePayments(order, mergedPayments)

    const updatedOrder = refreshOrderStatus({
      ...order,
      customer_payments: reconciledPayments,
    })

    const finalPayment = updatedOrder.customer_payments.find(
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

    await persistOrderUpdate(updatedOrder, {
      action: 'Create',
      module: 'Payments',
      targetName: `${order.internal_id} - Payment`,
      targetId: newPayment.id,
      summary:
        `Added payment of ${payment.amount} ${payment.currency}` +
        (finalPayment?.excess_amount
          ? ` (${finalPayment.excess_amount} excess credited)`
          : ''),
    })
  }

  const updateCustomerPayment = async (
    orderId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    const oldPayment = order.customer_payments.find((p) => p.id === paymentId)
    const mergedPayments = order.customer_payments.map((p) =>
      p.id === paymentId ? { ...p, ...data } : p,
    )

    const reconciledPayments = await reconcilePayments(order, mergedPayments)

    const updatedOrder = refreshOrderStatus({
      ...order,
      customer_payments: reconciledPayments,
    })

    const newPayment = updatedOrder.customer_payments.find(
      (p) => p.id === paymentId,
    )
    const changes =
      oldPayment && newPayment
        ? calculateDiff(oldPayment, newPayment)
        : undefined

    await persistOrderUpdate(updatedOrder, {
      action: 'Edit',
      module: 'Payments',
      targetName: `${order.internal_id} - Payment`,
      targetId: paymentId,
      summary: `Updated payment for order ${order.internal_id}`,
      changes,
    })
  }

  const deleteCustomerPayment = async (orderId: string, paymentId: string) => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    const payment = order.customer_payments.find((p) => p.id === paymentId)

    if (payment?.credit_id) {
      await customerService.deleteCredit(payment.credit_id)
    }

    const remainingPayments = order.customer_payments.filter(
      (p) => p.id !== paymentId,
    )

    const reconciledPayments = await reconcilePayments(order, remainingPayments)

    const updatedOrder = refreshOrderStatus({
      ...order,
      customer_payments: reconciledPayments,
    })

    await persistOrderUpdate(updatedOrder, {
      action: 'Delete',
      module: 'Payments',
      targetName: `${order.internal_id} - Payment`,
      targetId: paymentId,
      summary: payment
        ? `Deleted payment of ${payment.amount} ${payment.currency}`
        : 'Deleted Payment',
    })
  }

  // --- Suppliers ---

  const addSupplier = async (
    orderId: string,
    supplier: Omit<Supplier, 'id'>,
  ) => {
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
  }

  const updateSupplier = async (
    orderId: string,
    supplierId: string,
    data: Partial<Supplier>,
  ) => {
    const order = orders.find((o) => o.id === orderId)
    if (!order) return

    const oldSupplier = order.suppliers.find((s) => s.id === supplierId)
    const updatedOrder = {
      ...order,
      suppliers: order.suppliers.map((s) =>
        s.id === supplierId ? { ...s, ...data } : s,
      ),
    }
    const newSupplier = updatedOrder.suppliers.find((s) => s.id === supplierId)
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
  }

  const deleteSupplier = async (orderId: string, supplierId: string) => {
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
  }

  const addSupplierPayment = async (
    orderId: string,
    supplierId: string,
    payment: Omit<Payment, 'id'>,
  ) => {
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
  }

  const updateSupplierPayment = async (
    orderId: string,
    supplierId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => {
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

    const newSupplier = updatedOrder.suppliers.find((s) => s.id === supplierId)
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
  }

  const deleteSupplierPayment = async (
    orderId: string,
    supplierId: string,
    paymentId: string,
  ) => {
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
  }

  const addExtraCost = async (
    orderId: string,
    supplierId: string,
    cost: Omit<ExtraCost, 'id'>,
  ) => {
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
  }

  const deleteExtraCost = async (
    orderId: string,
    supplierId: string,
    costId: string,
  ) => {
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
        deleteExtraCost,
        addToRecent,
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
