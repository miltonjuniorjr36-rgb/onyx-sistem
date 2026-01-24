import React, { createContext, useContext, useState } from 'react'
import { Order, Supplier, Payment, ExtraCost } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { calculateDiff } from '@/lib/utils'

const MOCK_ORDERS: Order[] = [
  {
    id: '1',
    internal_id: 'ORD-001',
    customer_id: 'c1',
    customer_name: 'TechGiant Solutions',
    invoice_no: 'INV-2024-001',
    order_date: '2024-01-15',
    total_value: 50000,
    currency: 'USD',
    status: 'Paid Partial',
    fob_cost: 32000,
    fob_currency: 'RMB',
    customer_payments: [
      {
        id: 'p1',
        date: '2024-01-16',
        amount: 20000,
        currency: 'USD',
        exchange_rate: 7.22,
        note: 'Deposit 40%',
      },
    ],
    suppliers: [
      {
        id: 's1',
        name: 'Shenzhen Tech Factory',
        invoice_no: 'SUP-992',
        total_payable: 200000,
        currency: 'RMB',
        status: 'Partial',
        payments: [
          {
            id: 'sp1',
            date: '2024-01-20',
            amount: 100000,
            currency: 'RMB',
            note: 'Material cost',
          },
        ],
        extra_costs: [
          {
            id: 'ec1',
            label: 'Packaging',
            date: '2024-01-20',
            amount: 500,
            currency: 'RMB',
          },
        ],
      },
    ],
  },
  {
    id: '2',
    internal_id: 'ORD-002',
    customer_id: 'c2',
    customer_name: 'Global Trade Ltd',
    invoice_no: 'INV-2024-002',
    order_date: '2024-02-10',
    total_value: 12000,
    currency: 'USD',
    status: 'Awaiting Payment',
    customer_payments: [],
    suppliers: [
      {
        id: 's2',
        name: 'Beijing Parts Co',
        invoice_no: 'BP-101',
        total_payable: 60000,
        currency: 'RMB',
        status: 'Unpaid',
        payments: [],
        extra_costs: [],
      },
    ],
  },
]

interface OrderContextType {
  orders: Order[]
  recentOrders: Order[]
  addOrder: (order: Omit<Order, 'id'>) => void
  updateOrder: (id: string, order: Partial<Order>) => void
  deleteOrder: (id: string) => void
  addCustomerPayment: (orderId: string, payment: Omit<Payment, 'id'>) => void
  updateCustomerPayment: (
    orderId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => void
  deleteCustomerPayment: (orderId: string, paymentId: string) => void
  addSupplier: (orderId: string, supplier: Omit<Supplier, 'id'>) => void
  updateSupplier: (
    orderId: string,
    supplierId: string,
    data: Partial<Supplier>,
  ) => void
  deleteSupplier: (orderId: string, supplierId: string) => void
  addSupplierPayment: (
    orderId: string,
    supplierId: string,
    payment: Omit<Payment, 'id'>,
  ) => void
  updateSupplierPayment: (
    orderId: string,
    supplierId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => void
  deleteSupplierPayment: (
    orderId: string,
    supplierId: string,
    paymentId: string,
  ) => void
  addExtraCost: (
    orderId: string,
    supplierId: string,
    cost: Omit<ExtraCost, 'id'>,
  ) => void
  deleteExtraCost: (orderId: string, supplierId: string, costId: string) => void
  addToRecent: (id: string) => void
}

const OrderContext = createContext<OrderContextType | undefined>(undefined)

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS)
  const [recentIds, setRecentIds] = useState<string[]>([])

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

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

  const refreshOrderStatus = (order: Order): Order => {
    if (order.status === 'Cancelled') return order

    const totalReceived = order.customer_payments.reduce((acc, p) => {
      if (p.currency === order.currency) {
        return acc + p.amount
      }
      const rate = p.exchange_rate || 7.2
      if (order.currency === 'USD' && p.currency === 'RMB')
        return acc + p.amount / rate
      if (order.currency === 'RMB' && p.currency === 'USD')
        return acc + p.amount * rate
      return acc + p.amount
    }, 0)

    let newStatus = order.status
    if (totalReceived >= order.total_value - 0.01 && order.total_value > 0) {
      newStatus = 'Paid Total'
    } else if (totalReceived > 0) {
      newStatus = 'Paid Partial'
    } else {
      if (order.status === 'Paid Total' || order.status === 'Paid Partial') {
        newStatus = 'Awaiting Payment'
      }
    }
    return { ...order, status: newStatus }
  }

  const addOrder = (order: Omit<Order, 'id'>) => {
    const newOrder = { ...order, id: Math.random().toString(36).substring(7) }
    setOrders((prev) => [newOrder, ...prev])
    addToRecent(newOrder.id)
    logActivity(
      'Create',
      'Orders',
      newOrder.internal_id,
      newOrder.id,
      `Created order ${newOrder.internal_id}`,
    )
  }

  const updateOrder = (id: string, updatedOrder: Partial<Order>) => {
    const oldOrder = orders.find((o) => o.id === id)
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, ...updatedOrder } : o)),
    )
    if (oldOrder) {
      const changes = calculateDiff(oldOrder, { ...oldOrder, ...updatedOrder })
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

  const deleteOrder = (id: string) => {
    const order = orders.find((o) => o.id === id)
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
  }

  // --- Customer Payments ---

  const addCustomerPayment = (
    orderId: string,
    payment: Omit<Payment, 'id'>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const newPayment = {
          ...payment,
          id: Math.random().toString(36).substring(7),
        }
        const updatedOrder = {
          ...order,
          customer_payments: [...order.customer_payments, newPayment],
        }
        logActivity(
          'Create',
          'Payments',
          `${order.internal_id} - Payment`,
          newPayment.id,
          `Added payment of ${payment.amount} ${payment.currency} to ${order.internal_id}`,
        )
        return refreshOrderStatus(updatedOrder)
      }),
    )
  }

  const updateCustomerPayment = (
    orderId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order

        const oldPayment = order.customer_payments.find(
          (p) => p.id === paymentId,
        )
        if (oldPayment) {
          const changes = calculateDiff(oldPayment, { ...oldPayment, ...data })
          logActivity(
            'Edit',
            'Payments',
            `${order.internal_id} - Payment`,
            paymentId,
            `Updated payment for order ${order.internal_id}`,
            changes,
          )
        }

        const updatedOrder = {
          ...order,
          customer_payments: order.customer_payments.map((p) =>
            p.id === paymentId ? { ...p, ...data } : p,
          ),
        }
        return refreshOrderStatus(updatedOrder)
      }),
    )
  }

  const deleteCustomerPayment = (orderId: string, paymentId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const payment = order.customer_payments.find((p) => p.id === paymentId)
        if (payment) {
          logActivity(
            'Delete',
            'Payments',
            `${order.internal_id} - Payment`,
            paymentId,
            `Deleted payment of ${payment.amount} ${payment.currency}`,
          )
        }
        const updatedOrder = {
          ...order,
          customer_payments: order.customer_payments.filter(
            (p) => p.id !== paymentId,
          ),
        }
        return refreshOrderStatus(updatedOrder)
      }),
    )
  }

  // --- Suppliers ---

  const addSupplier = (orderId: string, supplier: Omit<Supplier, 'id'>) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const newSupplier = {
          ...supplier,
          id: Math.random().toString(36).substring(7),
        }
        logActivity(
          'Create',
          'Suppliers',
          `${supplier.name}`,
          newSupplier.id,
          `Added supplier ${supplier.name} to order ${order.internal_id}`,
        )
        return { ...order, suppliers: [...order.suppliers, newSupplier] }
      }),
    )
  }

  const updateSupplier = (
    orderId: string,
    supplierId: string,
    data: Partial<Supplier>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order

        const oldSupplier = order.suppliers.find((s) => s.id === supplierId)
        if (oldSupplier) {
          const changes = calculateDiff(oldSupplier, {
            ...oldSupplier,
            ...data,
          })
          logActivity(
            'Edit',
            'Suppliers',
            oldSupplier.name,
            supplierId,
            `Updated supplier ${oldSupplier.name}`,
            changes,
          )
        }

        return {
          ...order,
          suppliers: order.suppliers.map((s) =>
            s.id === supplierId ? { ...s, ...data } : s,
          ),
        }
      }),
    )
  }

  const deleteSupplier = (orderId: string, supplierId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const supplier = order.suppliers.find((s) => s.id === supplierId)
        if (supplier) {
          logActivity(
            'Delete',
            'Suppliers',
            supplier.name,
            supplierId,
            `Removed supplier ${supplier.name} from order`,
          )
        }
        return {
          ...order,
          suppliers: order.suppliers.filter((s) => s.id !== supplierId),
        }
      }),
    )
  }

  const addSupplierPayment = (
    orderId: string,
    supplierId: string,
    payment: Omit<Payment, 'id'>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const newPayment = {
          ...payment,
          id: Math.random().toString(36).substring(7),
        }

        const supplier = order.suppliers.find((s) => s.id === supplierId)
        if (supplier) {
          logActivity(
            'Create',
            'Supplier Payments',
            `${supplier.name}`,
            newPayment.id,
            `Added payment of ${payment.amount} ${payment.currency} to ${supplier.name}`,
          )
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
          if (totalPaid >= s.total_payable && s.total_payable > 0)
            status = 'Paid'
          else if (totalPaid > 0) status = 'Partial'
          return { ...updatedSupplier, status }
        })
        return { ...order, suppliers: updatedSuppliers }
      }),
    )
  }

  const updateSupplierPayment = (
    orderId: string,
    supplierId: string,
    paymentId: string,
    data: Partial<Payment>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order

        const supplier = order.suppliers.find((s) => s.id === supplierId)
        const oldPayment = supplier?.payments.find((p) => p.id === paymentId)

        if (supplier && oldPayment) {
          const changes = calculateDiff(oldPayment, { ...oldPayment, ...data })
          logActivity(
            'Edit',
            'Supplier Payments',
            supplier.name,
            paymentId,
            `Updated payment for supplier ${supplier.name}`,
            changes,
          )
        }

        const updatedSuppliers = order.suppliers.map((s) => {
          if (s.id !== supplierId) return s
          const updatedSupplier = {
            ...s,
            payments: s.payments.map((p) =>
              p.id === paymentId ? { ...p, ...data } : p,
            ),
          }
          // Recalculate status
          const totalPaid = updatedSupplier.payments.reduce(
            (acc, p) => acc + p.amount,
            0,
          )
          let status: Supplier['status'] = 'Unpaid'
          if (totalPaid >= s.total_payable && s.total_payable > 0)
            status = 'Paid'
          else if (totalPaid > 0) status = 'Partial'
          return { ...updatedSupplier, status }
        })
        return { ...order, suppliers: updatedSuppliers }
      }),
    )
  }

  const deleteSupplierPayment = (
    orderId: string,
    supplierId: string,
    paymentId: string,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order

        const supplier = order.suppliers.find((s) => s.id === supplierId)
        const payment = supplier?.payments.find((p) => p.id === paymentId)

        if (payment && supplier) {
          logActivity(
            'Delete',
            'Supplier Payments',
            supplier.name,
            paymentId,
            `Deleted payment of ${payment.amount} ${payment.currency}`,
          )
        }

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
          if (totalPaid >= s.total_payable && s.total_payable > 0)
            status = 'Paid'
          else if (totalPaid > 0) status = 'Partial'
          return { ...updatedSupplier, status }
        })
        return { ...order, suppliers: updatedSuppliers }
      }),
    )
  }

  const addExtraCost = (
    orderId: string,
    supplierId: string,
    cost: Omit<ExtraCost, 'id'>,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const newCost = { ...cost, id: Math.random().toString(36).substring(7) }

        const supplier = order.suppliers.find((s) => s.id === supplierId)
        if (supplier) {
          logActivity(
            'Create',
            'Extra Costs',
            supplier.name,
            newCost.id,
            `Added extra cost: ${cost.label}`,
          )
        }

        const updatedSuppliers = order.suppliers.map((s) => {
          if (s.id !== supplierId) return s
          return { ...s, extra_costs: [...s.extra_costs, newCost] }
        })
        return { ...order, suppliers: updatedSuppliers }
      }),
    )
  }

  const deleteExtraCost = (
    orderId: string,
    supplierId: string,
    costId: string,
  ) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        const supplier = order.suppliers.find((s) => s.id === supplierId)
        const cost = supplier?.extra_costs.find((c) => c.id === costId)

        if (cost && supplier) {
          logActivity(
            'Delete',
            'Extra Costs',
            supplier.name,
            costId,
            `Deleted extra cost: ${cost.label}`,
          )
        }

        const updatedSuppliers = order.suppliers.map((s) => {
          if (s.id !== supplierId) return s
          return {
            ...s,
            extra_costs: s.extra_costs.filter((c) => c.id !== costId),
          }
        })
        return { ...order, suppliers: updatedSuppliers }
      }),
    )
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
