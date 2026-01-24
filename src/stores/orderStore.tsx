import React, { createContext, useContext, useState, useEffect } from 'react'
import { OrderEntry } from '@/types'

// Initial Mock Data
const MOCK_DATA: OrderEntry[] = [
  {
    id: '1',
    no: '1001',
    customer_name: 'TechGiant Solutions',
    customer_invoice: 'INV-2024-001',
    received_date: '2024-01-15',
    received_usd: 5000,
    exchange_rate: 7.1,
    received_rmb: 35500,
    supplier_name: 'Shenzhen Tech Factory',
    supplier_invoice: 'SUP-992',
    paid_to_suppliers_date: '2024-01-20',
    pay_1_amount: 20000,
    pay_2_date: '2024-02-01',
    pay_2_amount: 15500,
    remark: 'First batch of electronics',
    balance: 0,
  },
  {
    id: '2',
    no: '1001',
    customer_name: 'TechGiant Solutions',
    customer_invoice: 'INV-2024-001',
    received_date: '2024-01-18',
    received_usd: 2000,
    exchange_rate: 7.15,
    received_rmb: 14300,
    supplier_name: 'Shenzhen Tech Factory',
    supplier_invoice: 'SUP-995',
    paid_to_suppliers_date: '2024-01-22',
    pay_1_amount: 14300,
    pay_2_date: '',
    pay_2_amount: 0,
    remark: 'Additional cables',
    balance: 0,
  },
  {
    id: '3',
    no: '1002',
    customer_name: 'Global Trade Ltd',
    customer_invoice: 'INV-2024-002',
    received_date: '2024-02-10',
    received_usd: 10000,
    exchange_rate: 7.2,
    received_rmb: 72000,
    supplier_name: 'Beijing Parts Co',
    supplier_invoice: 'BP-101',
    paid_to_suppliers_date: '2024-02-12',
    pay_1_amount: 30000,
    pay_2_date: '',
    pay_2_amount: 0,
    remark: 'Pending final payment',
    balance: 42000,
  },
  {
    id: '4',
    no: '1003',
    customer_name: 'Brazil Imports SA',
    customer_invoice: 'INV-2024-003',
    received_date: '2024-02-15',
    received_usd: 1500,
    exchange_rate: 7.25,
    received_rmb: 10875,
    supplier_name: 'Shanghai Logistics',
    supplier_invoice: 'SH-882',
    paid_to_suppliers_date: '2024-02-16',
    pay_1_amount: 10875,
    pay_2_date: '',
    pay_2_amount: 0,
    remark: 'Logistics fee',
    balance: 0,
  },
]

interface OrderContextType {
  orders: OrderEntry[]
  recentOrders: OrderEntry[]
  addOrder: (order: Omit<OrderEntry, 'id'>) => void
  updateOrder: (id: string, order: Partial<OrderEntry>) => void
  deleteOrder: (id: string) => void
  getOrdersByInvoice: (invoice: string) => OrderEntry[]
  addToRecent: (id: string) => void
}

const OrderContext = createContext<OrderContextType | undefined>(undefined)

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [orders, setOrders] = useState<OrderEntry[]>(MOCK_DATA)
  const [recentIds, setRecentIds] = useState<string[]>([])

  const addOrder = (order: Omit<OrderEntry, 'id'>) => {
    const newOrder = { ...order, id: Math.random().toString(36).substring(7) }
    setOrders((prev) => [...prev, newOrder])
    addToRecent(newOrder.id)
  }

  const updateOrder = (id: string, updatedOrder: Partial<OrderEntry>) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, ...updatedOrder } : o)),
    )
  }

  const deleteOrder = (id: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== id))
  }

  const getOrdersByInvoice = (invoice: string) => {
    return orders.filter((o) => o.customer_invoice === invoice)
  }

  const addToRecent = (id: string) => {
    setRecentIds((prev) => {
      const newRecents = [id, ...prev.filter((rid) => rid !== id)].slice(0, 5)
      return newRecents
    })
  }

  const recentOrders = recentIds
    .map((id) => orders.find((o) => o.id === id))
    .filter((o): o is OrderEntry => !!o)

  return (
    <OrderContext.Provider
      value={{
        orders,
        recentOrders,
        addOrder,
        updateOrder,
        deleteOrder,
        getOrdersByInvoice,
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
