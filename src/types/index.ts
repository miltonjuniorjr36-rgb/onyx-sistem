import { type ClassValue } from 'clsx'

export type Currency = 'USD' | 'RMB'

export type OrderStatus =
  | 'Awaiting Payment'
  | 'In Production'
  | 'Shipped'
  | 'Finished'
  | 'Paid Total'
  | 'Paid Partial'

export interface Payment {
  id: string
  date: string
  amount: number
  currency: Currency
  exchange_rate?: number
  note?: string
}

export interface ExtraCost {
  id: string
  label: string
  date: string
  amount: number
  currency: Currency
}

export interface Supplier {
  id: string
  name: string
  invoice_no: string
  total_payable: number
  currency: Currency
  payments: Payment[]
  extra_costs: ExtraCost[]
  status: 'Unpaid' | 'Partial' | 'Paid'
}

export interface InvoiceAttachment {
  name: string
  url: string
  type: string
}

export interface Order {
  id: string
  internal_id: string
  customer_name: string
  invoice_no: string
  order_date: string
  total_value: number
  currency: Currency
  status: OrderStatus
  customer_payments: Payment[]
  suppliers: Supplier[]
  invoice_attachment?: InvoiceAttachment
  fob_cost?: number
  fob_currency?: Currency
}

export interface ProductCategory {
  id: string
  name: string
}

export interface ProductFile {
  id: string
  categoryId: string
  name: string
  description?: string
  date?: string
  url: string
  type: string
  size?: number
}

export type Role = 'Admin' | 'Manager' | 'Staff' | 'Products Only'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  active: boolean
  avatar?: string
  password?: string // Mock password
}

export interface LogEntry {
  id: string
  userId: string
  userName: string
  action: string
  target: string
  timestamp: string
}
