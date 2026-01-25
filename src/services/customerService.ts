import { supabase } from '@/lib/supabase/client'
import { Customer, CustomerCredit } from '@/types'

export const customerService = {
  // --- Customers ---
  async fetchCustomers() {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as Customer[]
  },

  async createCustomer(customer: Omit<Customer, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('customers')
      .insert(customer)
      .select()
      .single()

    if (error) throw error
    return data as Customer
  },

  async updateCustomer(id: string, updates: Partial<Customer>) {
    const { data, error } = await supabase
      .from('customers')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Customer
  },

  async deleteCustomer(id: string) {
    const { error } = await supabase.from('customers').delete().eq('id', id)

    if (error) throw error
  },

  // --- Credits ---
  async fetchCredits() {
    const { data, error } = await supabase
      .from('customer_credits')
      .select('*')
      .order('date', { ascending: false })

    if (error) throw error
    return data as CustomerCredit[]
  },

  async createCredit(credit: Omit<CustomerCredit, 'id'>) {
    // Cast to any to bypass strict type check against generated Database types which we cannot update
    const { data, error } = await supabase
      .from('customer_credits')
      .insert(credit as any)
      .select()
      .single()

    if (error) throw error
    return data as CustomerCredit
  },

  async updateCredit(id: string, updates: Partial<CustomerCredit>) {
    const { data, error } = await supabase
      .from('customer_credits')
      .update(updates as any)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as CustomerCredit
  },

  async deleteCredit(id: string) {
    const { error } = await supabase
      .from('customer_credits')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}
