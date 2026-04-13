import { supabase } from '@/lib/supabase/client'
import type { WalletDeposit } from '@/types'

export const walletService = {
  async fetchDeposits(customerId: string): Promise<WalletDeposit[]> {
    const { data, error } = await supabase
      .from('wallet_deposits')
      .select('*')
      .eq('customer_id', customerId)
      .order('date', { ascending: false })
    if (error) throw error
    return data as WalletDeposit[]
  },

  async createDeposit(deposit: Omit<WalletDeposit, 'id' | 'created_at'>): Promise<WalletDeposit> {
    const { data, error } = await supabase
      .from('wallet_deposits')
      .insert(deposit)
      .select()
      .single()
    if (error) throw error
    return data as WalletDeposit
  },

  async updateDeposit(id: string, updates: Partial<WalletDeposit>): Promise<WalletDeposit> {
    const { data, error } = await supabase
      .from('wallet_deposits')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as WalletDeposit
  },

  async deleteDeposit(id: string): Promise<void> {
    const { error } = await supabase.from('wallet_deposits').delete().eq('id', id)
    if (error) throw error
  },
}
