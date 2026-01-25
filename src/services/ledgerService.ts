import { supabase } from '@/lib/supabase/client'
import { CustomerLedgerEntry } from '@/types'

export const ledgerService = {
  async fetchLedger(customerId: string) {
    const { data, error } = await supabase
      .from('customer_ledger')
      .select('*')
      .eq('customer_id', customerId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as CustomerLedgerEntry[]
  },

  async createEntry(entry: Omit<CustomerLedgerEntry, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('customer_ledger')
      .insert(entry)
      .select()
      .single()

    if (error) throw error
    return data as CustomerLedgerEntry
  },

  async createEntries(
    entries: Omit<CustomerLedgerEntry, 'id' | 'created_at'>[],
  ) {
    const { data, error } = await supabase
      .from('customer_ledger')
      .insert(entries)
      .select()

    if (error) throw error
    return data as CustomerLedgerEntry[]
  },
}
