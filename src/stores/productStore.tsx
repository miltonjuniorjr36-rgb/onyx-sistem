import React, { createContext, useContext, useState, useEffect } from 'react'
import { ProductCategory, ProductFile } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { productService } from '@/services/productService'
import { toast } from 'sonner'

interface ProductContextType {
  categories: ProductCategory[]
  files: ProductFile[]
  isLoading: boolean
  error: Error | null
  addCategory: (name: string) => Promise<void>
  updateCategory: (id: string, name: string) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  addFile: (file: Omit<ProductFile, 'id'>) => Promise<void>
  updateFile: (id: string, data: Partial<ProductFile>) => Promise<void>
  deleteFile: (id: string) => Promise<void>
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [files, setFiles] = useState<ProductFile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [cats, fileData] = await Promise.all([
        productService.fetchCategories(),
        productService.fetchFiles(),
      ])
      setCategories(cats)
      setFiles(fileData)
    } catch (err: any) {
      console.error(err)
      setError(err)
      toast.error('Failed to load products')
    } finally {
      setIsLoading(false)
    }
  }

  const logActivity = (
    action: string,
    targetName: string,
    targetId: string,
    summary: string,
  ) => {
    if (currentUser) {
      addLog({
        user: currentUser,
        action,
        module: 'Products',
        targetId,
        targetName,
        summary,
      })
    }
  }

  const addCategory = async (name: string) => {
    try {
      const newCat = await productService.createCategory(name)
      setCategories((prev) => [...prev, newCat])
      logActivity('Create', name, newCat.id, `Created category ${name}`)
      toast.success('Category created')
    } catch (err: any) {
      toast.error('Failed to create category')
    }
  }

  const updateCategory = async (id: string, name: string) => {
    try {
      const updated = await productService.updateCategory(id, name)
      setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)))
      logActivity('Edit', name, id, `Updated category to ${name}`)
      toast.success('Category updated')
    } catch (err: any) {
      toast.error('Failed to update category')
    }
  }

  const deleteCategory = async (id: string) => {
    const cat = categories.find((c) => c.id === id)
    try {
      await productService.deleteCategory(id)
      setCategories((prev) => prev.filter((c) => c.id !== id))
      setFiles((prev) => prev.filter((f) => f.categoryId !== id))
      if (cat) {
        logActivity('Delete', cat.name, id, `Deleted category ${cat.name}`)
      }
      toast.success('Category deleted')
    } catch (err: any) {
      toast.error('Failed to delete category')
    }
  }

  const addFile = async (file: Omit<ProductFile, 'id'>) => {
    try {
      const newFile = await productService.createFile(file)
      setFiles((prev) => [newFile, ...prev])
      logActivity(
        'Create',
        newFile.name,
        newFile.id,
        `Uploaded file ${newFile.name}`,
      )
      toast.success('File uploaded')
    } catch (err: any) {
      toast.error('Failed to upload file')
    }
  }

  const updateFile = async (id: string, data: Partial<ProductFile>) => {
    const oldFile = files.find((f) => f.id === id)
    try {
      const updated = await productService.updateFile(id, data)
      setFiles((prev) => prev.map((f) => (f.id === id ? updated : f)))
      if (oldFile) {
        logActivity('Edit', oldFile.name, id, `Updated file ${oldFile.name}`)
      }
      toast.success('File updated')
    } catch (err: any) {
      toast.error('Failed to update file')
    }
  }

  const deleteFile = async (id: string) => {
    const file = files.find((f) => f.id === id)
    try {
      await productService.deleteFile(id)
      setFiles((prev) => prev.filter((f) => f.id !== id))
      if (file) {
        logActivity('Delete', file.name, id, `Deleted file ${file.name}`)
      }
      toast.success('File deleted')
    } catch (err: any) {
      toast.error('Failed to delete file')
    }
  }

  return (
    <ProductContext.Provider
      value={{
        categories,
        files,
        isLoading,
        error,
        addCategory,
        updateCategory,
        deleteCategory,
        addFile,
        updateFile,
        deleteFile,
      }}
    >
      {children}
    </ProductContext.Provider>
  )
}

export const useProductStore = () => {
  const context = useContext(ProductContext)
  if (!context) {
    throw new Error('useProductStore must be used within a ProductProvider')
  }
  return context
}
