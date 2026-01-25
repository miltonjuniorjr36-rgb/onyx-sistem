import { supabase } from '@/lib/supabase/client'
import { Order } from '@/types'

export const orderService = {
  async fetchOrders() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as Order[]
  },

  async createOrder(order: Omit<Order, 'id'>) {
    const { data, error } = await supabase
      .from('orders')
      .insert(order)
      .select()
      .single()

    if (error) throw error
    return data as Order
  },

  async updateOrder(id: string, updates: Partial<Order>) {
    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Order
  },

  async deleteOrder(id: string) {
    const { error } = await supabase.from('orders').delete().eq('id', id)

    if (error) throw error
  },
}
