export interface OrderEntry {
  id: string
  no: string
  customer_name: string
  customer_invoice: string
  received_date: string // YYYY-MM-DD
  received_usd: number
  exchange_rate: number
  received_rmb: number
  supplier_name: string
  supplier_invoice: string
  paid_to_suppliers_date: string // YYYY-MM-DD
  pay_1_amount: number
  pay_2_date: string // YYYY-MM-DD
  pay_2_amount: number
  remark: string
  balance: number
}
