import { supabase } from '@/lib/supabase/client'
import { CompanyExpense } from '@/types'

export const expenseService = {
  async fetchExpenses() {
    const { data, error } = await supabase
      .from('company_expenses')
      .select('*')
      .order('date', { ascending: false })

    if (error) throw error
    return data as CompanyExpense[]
  },

  async createExpense(
    expense: Omit<CompanyExpense, 'id' | 'created_at' | 'updated_at'>,
  ) {
    const { data, error } = await supabase
      .from('company_expenses')
      .insert(expense)
      .select()
      .single()

    if (error) throw error
    return data as CompanyExpense
  },

  async updateExpense(id: string, updates: Partial<CompanyExpense>) {
    const { data, error } = await supabase
      .from('company_expenses')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as CompanyExpense
  },

  async deleteExpense(id: string) {
    const { error } = await supabase
      .from('company_expenses')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}
