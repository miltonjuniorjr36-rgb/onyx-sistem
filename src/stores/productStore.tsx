import React, { createContext, useContext, useState } from 'react'
import { ProductCategory, ProductFile } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'
import { calculateDiff } from '@/lib/utils'

const MOCK_CATEGORIES: ProductCategory[] = [
  { id: '1', name: 'Home' },
  { id: '2', name: 'Appliances' },
  { id: '3', name: 'Toys' },
  { id: '4', name: 'Tools' },
]

const MOCK_FILES: ProductFile[] = [
  {
    id: 'f1',
    categoryId: '1',
    name: 'Sofa Catalog 2024',
    description: 'Winter collection with new fabrics',
    date: '2024-01-10',
    url: '#',
    type: 'application/pdf',
    size: 2500000,
  },
  {
    id: 'f2',
    categoryId: '2',
    name: 'Turbo Blender Manual',
    description: 'Updated technical manual',
    date: '2024-02-15',
    url: '#',
    type: 'application/pdf',
    size: 1200000,
  },
  {
    id: 'f3',
    categoryId: '3',
    name: 'Price List - Dolls',
    date: '2024-03-01',
    url: '#',
    type: 'image/jpeg',
    size: 500000,
  },
]

interface ProductContextType {
  categories: ProductCategory[]
  files: ProductFile[]
  isLoading: boolean
  error: Error | null
  addCategory: (name: string) => void
  updateCategory: (id: string, name: string) => void
  deleteCategory: (id: string) => void
  addFile: (file: Omit<ProductFile, 'id'>) => void
  updateFile: (id: string, data: Partial<ProductFile>) => void
  deleteFile: (id: string) => void
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [categories, setCategories] =
    useState<ProductCategory[]>(MOCK_CATEGORIES)
  const [files, setFiles] = useState<ProductFile[]>(MOCK_FILES)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  // Simulate loading even for mocks to test UI
  // Real implementation would fetch from API

  const logActivity = (
    action: string,
    targetName: string,
    targetId: string,
    summary: string,
    changes?: any[],
  ) => {
    if (currentUser) {
      addLog({
        user: currentUser,
        action,
        module: 'Products',
        targetId,
        targetName,
        summary,
        changes,
      })
    }
  }

  const addCategory = (name: string) => {
    const newCategory: ProductCategory = {
      id: Math.random().toString(36).substring(7),
      name,
    }
    setCategories((prev) => [...prev, newCategory])
    logActivity('Create', name, newCategory.id, `Created category ${name}`)
  }

  const updateCategory = (id: string, name: string) => {
    const oldCat = categories.find((c) => c.id === id)
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)))
    if (oldCat) {
      logActivity('Edit', oldCat.name, id, `Updated category ${oldCat.name}`, [
        { field: 'name', oldValue: oldCat.name, newValue: name },
      ])
    }
  }

  const deleteCategory = (id: string) => {
    const cat = categories.find((c) => c.id === id)
    setCategories((prev) => prev.filter((c) => c.id !== id))
    setFiles((prev) => prev.filter((f) => f.categoryId !== id))
    if (cat) {
      logActivity('Delete', cat.name, id, `Deleted category ${cat.name}`)
    }
  }

  const addFile = (file: Omit<ProductFile, 'id'>) => {
    const newFile: ProductFile = {
      ...file,
      id: Math.random().toString(36).substring(7),
    }
    setFiles((prev) => [newFile, ...prev])
    logActivity(
      'Create',
      newFile.name,
      newFile.id,
      `Uploaded file ${newFile.name}`,
    )
  }

  const updateFile = (id: string, data: Partial<ProductFile>) => {
    const oldFile = files.find((f) => f.id === id)
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...data } : f)))
    if (oldFile) {
      const changes = calculateDiff(oldFile, { ...oldFile, ...data })
      logActivity(
        'Edit',
        oldFile.name,
        id,
        `Updated file ${oldFile.name}`,
        changes,
      )
    }
  }

  const deleteFile = (id: string) => {
    const file = files.find((f) => f.id === id)
    setFiles((prev) => prev.filter((f) => f.id !== id))
    if (file) {
      logActivity('Delete', file.name, id, `Deleted file ${file.name}`)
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
