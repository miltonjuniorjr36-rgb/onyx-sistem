import { supabase } from '@/lib/supabase/client'
import type { Invoice } from '@/types'

export const invoiceService = {
  async fetchInvoices(): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*, customers(name)')
      .order('date', { ascending: false })
    if (error) throw error
    return (data as any[]).map((d) => ({
      ...d,
      customer_name: d.customers?.name ?? d.customer_name,
    })) as Invoice[]
  },

  async fetchByCustomer(customerId: string): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('customer_id', customerId)
      .order('date', { ascending: false })
    if (error) throw error
    return data as Invoice[]
  },

  async fetchByOrder(orderId: string): Promise<Invoice[]> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('order_id', orderId)
    if (error) throw error
    return data as Invoice[]
  },

  async fetchById(id: string): Promise<Invoice> {
    const { data, error } = await supabase
      .from('invoices')
      .select('*, customers(name)')
      .eq('id', id)
      .single()
    if (error) throw error
    return {
      ...(data as any),
      customer_name: (data as any).customers?.name,
    } as Invoice
  },

  async createInvoice(invoice: Omit<Invoice, 'id' | 'created_at' | 'updated_at'>): Promise<Invoice> {
    const { data, error } = await supabase
      .from('invoices')
      .insert(invoice)
      .select()
      .single()
    if (error) throw error
    return data as Invoice
  },

  async updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice> {
    const { data, error } = await supabase
      .from('invoices')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as Invoice
  },

  async deleteInvoice(id: string): Promise<void> {
    const { error } = await supabase.from('invoices').delete().eq('id', id)
    if (error) throw error
  },
}
