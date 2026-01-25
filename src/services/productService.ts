import { supabase } from '@/lib/supabase/client'
import { ProductCategory, ProductFile } from '@/types'

export const productService = {
  // Categories
  async fetchCategories() {
    const { data, error } = await supabase
      .from('product_categories')
      .select('*')
      .order('name', { ascending: true })

    if (error) throw error
    return data as ProductCategory[]
  },

  async createCategory(name: string) {
    const { data, error } = await supabase
      .from('product_categories')
      .insert({ name })
      .select()
      .single()

    if (error) throw error
    return data as ProductCategory
  },

  async updateCategory(id: string, name: string) {
    const { data, error } = await supabase
      .from('product_categories')
      .update({ name })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as ProductCategory
  },

  async deleteCategory(id: string) {
    const { error } = await supabase
      .from('product_categories')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Files
  async fetchFiles() {
    const { data, error } = await supabase
      .from('product_files')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    // Map DB fields to camelCase
    return data.map((f: any) => ({
      id: f.id,
      categoryId: f.category_id,
      name: f.name,
      description: f.description,
      url: f.url,
      type: f.type,
      size: f.size,
      date: f.date,
    })) as ProductFile[]
  },

  async createFile(file: Omit<ProductFile, 'id'>) {
    const { data, error } = await supabase
      .from('product_files')
      .insert({
        category_id: file.categoryId,
        name: file.name,
        description: file.description,
        url: file.url,
        type: file.type,
        size: file.size,
        date: file.date,
      })
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      categoryId: data.category_id,
      name: data.name,
      description: data.description,
      url: data.url,
      type: data.type,
      size: data.size,
      date: data.date,
    } as ProductFile
  },

  async updateFile(id: string, updates: Partial<ProductFile>) {
    const payload: any = {}
    if (updates.name) payload.name = updates.name
    if (updates.description) payload.description = updates.description
    if (updates.date) payload.date = updates.date
    if (updates.url) payload.url = updates.url

    const { data, error } = await supabase
      .from('product_files')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return {
      id: data.id,
      categoryId: data.category_id,
      name: data.name,
      description: data.description,
      url: data.url,
      type: data.type,
      size: data.size,
      date: data.date,
    } as ProductFile
  },

  async deleteFile(id: string) {
    const { error } = await supabase.from('product_files').delete().eq('id', id)
    if (error) throw error
  },
}
