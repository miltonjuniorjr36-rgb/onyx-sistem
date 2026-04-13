import { type ClassValue } from 'clsx'

export type Currency = 'USD' | 'RMB'

export type OrderStatus =
  | 'Awaiting Payment'
  | 'In Production'
  | 'Shipped'
  | 'Finished'
  | 'Paid Total'
  | 'Paid Partial'
  | 'Cancelled'
  | 'Pending Customer Payment'
  | 'Partially Paid by Customer'
  | 'Customer Paid / Waiting Supplier Payment'
  | 'Completed / Fully Settled'

export interface Payment {
  id: string
  date: string
  amount: number
  currency: Currency
  exchange_rate?: number
  note?: string
  applied_amount?: number
  excess_amount?: number
  credit_id?: string
  payment_method?: string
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
  customer_id?: string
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
  created_at?: string
  updated_at?: string
}

export interface Customer {
  id: string
  name: string
  contact_name?: string
  phone?: string
  email?: string
  company_name?: string
  notes?: string
  created_at: string
  consignee?: string
  notify_party?: string
}

export interface CustomerCredit {
  id: string
  customer_id: string
  amount: number
  currency: Currency
  date: string
  payment_method: string
  notes?: string
  attachment_name?: string
  attachment_url?: string
  attachment_type?: string
  source_order_id?: string
}

export type LedgerEntryType =
  | 'Deposit'
  | 'Withdrawal'
  | 'Allocation'
  | 'Conversion'
  | 'Adjustment'

export interface CustomerLedgerEntry {
  id: string
  customer_id: string
  type: LedgerEntryType
  amount: number
  currency: Currency
  date: string
  reference_id?: string
  description?: string
  exchange_rate?: number
  created_by?: string
  created_at: string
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

export interface Quotation {
  id: string
  title: string
  customerId?: string
  customerName?: string
  date: string
  notes?: string
  attachmentUrl: string
  attachmentName: string
  attachmentType: string
}

export type Role =
  | 'Admin'
  | 'Manager'
  | 'Finance'
  | 'Products Only'
  | 'Viewer'
  | 'Staff'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: Role
  status: 'active' | 'disabled'
  avatar_url?: string
  permissions?: string[]
}

// Keeping User interface for backward compatibility but mapping to Profile
export type User = Profile & { name: string; active: boolean }

export interface LogChange {
  field: string
  oldValue: any
  newValue: any
}

export interface LogEntry {
  id: string
  timestamp: string
  userId: string
  userName: string
  userRole?: string
  action: string
  module: string
  targetId: string
  targetName: string
  summary: string
  changes?: LogChange[]
}

export interface CompanyExpense {
  id: string
  date: string
  category: string
  description?: string
  amount: number
  currency: Currency
  exchange_rate?: number
  attachment_url?: string
  attachment_name?: string
  created_at: string
  updated_at: string
}

// ---- Invoice Module ----
export interface InvoiceItem {
  id: string
  description: string
  qty: number
  unit_price_usd: number
  unit_price_rmb: number
}

export interface Invoice {
  id: string
  invoice_no: string
  order_id?: string
  customer_id?: string
  customer_name?: string
  date: string
  items: InvoiceItem[]
  commission_pct: number
  inland_cost_rmb: number
  inland_cost_usd: number
  total_rmb: number
  total_usd: number
  notes?: string
  attachment?: InvoiceAttachment
  created_at?: string
  updated_at?: string
}

// ---- Wallet Module ----
export type SupportedCurrency = 'USD' | 'RMB' | 'EUR' | 'GBP'

export interface WalletDeposit {
  id: string
  customer_id: string
  date: string
  original_amount: number
  original_currency: SupportedCurrency
  exchange_rate: number
  final_amount: number
  final_currency: Currency
  payment_method?: string
  reference?: string
  notes?: string
  attachment?: InvoiceAttachment
  created_at?: string
}
