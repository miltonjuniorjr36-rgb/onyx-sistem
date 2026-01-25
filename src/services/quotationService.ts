import { supabase } from '@/lib/supabase/client'
import { Quotation } from '@/types'

export const quotationService = {
  async fetchQuotations() {
    const { data, error } = await supabase
      .from('quotations')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data.map((q: any) => ({
      id: q.id,
      title: q.title,
      customerId: q.customer_id,
      customerName: q.customer_name,
      date: q.date,
      notes: q.notes,
      attachmentUrl: q.attachment_url,
      attachmentName: q.attachment_name,
      attachmentType: q.attachment_type,
    })) as Quotation[]
  },

  async createQuotation(quotation: Omit<Quotation, 'id'>) {
    const { data, error } = await supabase
      .from('quotations')
      .insert({
        title: quotation.title,
        customer_id: quotation.customerId || null,
        customer_name: quotation.customerName,
        date: quotation.date,
        notes: quotation.notes,
        attachment_url: quotation.attachmentUrl,
        attachment_name: quotation.attachmentName,
        attachment_type: quotation.attachmentType,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      title: data.title,
      customerId: data.customer_id,
      customerName: data.customer_name,
      date: data.date,
      notes: data.notes,
      attachmentUrl: data.attachment_url,
      attachmentName: data.attachment_name,
      attachmentType: data.attachment_type,
    } as Quotation
  },

  async deleteQuotation(id: string) {
    const { error } = await supabase.from('quotations').delete().eq('id', id)
    if (error) throw error
  },
}
