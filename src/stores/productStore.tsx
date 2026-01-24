import React, { createContext, useContext, useState } from 'react'
import { ProductCategory, ProductFile } from '@/types'
import { useLogStore } from './logStore'
import { useUserStore } from './userStore'

// Mock Data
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
  addCategory: (name: string) => void
  updateCategory: (id: string, name: string) => void
  deleteCategory: (id: string) => void
  addFile: (file: Omit<ProductFile, 'id'>) => void
  deleteFile: (id: string) => void
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

export const ProductProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [categories, setCategories] =
    useState<ProductCategory[]>(MOCK_CATEGORIES)
  const [files, setFiles] = useState<ProductFile[]>(MOCK_FILES)

  const { addLog } = useLogStore()
  const { currentUser } = useUserStore()

  const logAction = (action: string, target: string) => {
    if (currentUser) {
      addLog(currentUser.name, currentUser.id, action, target)
    }
  }

  const addCategory = (name: string) => {
    const newCategory: ProductCategory = {
      id: Math.random().toString(36).substring(7),
      name,
    }
    setCategories((prev) => [...prev, newCategory])
    logAction('Category Created', name)
  }

  const updateCategory = (id: string, name: string) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)))
    logAction('Category Updated', name)
  }

  const deleteCategory = (id: string) => {
    const cat = categories.find((c) => c.id === id)
    setCategories((prev) => prev.filter((c) => c.id !== id))
    setFiles((prev) => prev.filter((f) => f.categoryId !== id))
    logAction('Category Deleted', cat?.name || id)
  }

  const addFile = (file: Omit<ProductFile, 'id'>) => {
    const newFile: ProductFile = {
      ...file,
      id: Math.random().toString(36).substring(7),
    }
    setFiles((prev) => [newFile, ...prev])
    logAction('File Uploaded', newFile.name)
  }

  const deleteFile = (id: string) => {
    const file = files.find((f) => f.id === id)
    setFiles((prev) => prev.filter((f) => f.id !== id))
    logAction('File Deleted', file?.name || id)
  }

  return (
    <ProductContext.Provider
      value={{
        categories,
        files,
        addCategory,
        updateCategory,
        deleteCategory,
        addFile,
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
