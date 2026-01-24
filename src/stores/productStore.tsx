import React, { createContext, useContext, useState } from 'react'
import { ProductCategory, ProductFile } from '@/types'

// Mock Data
const MOCK_CATEGORIES: ProductCategory[] = [
  { id: '1', name: 'Casa' },
  { id: '2', name: 'Eletrodomésticos' },
  { id: '3', name: 'Brinquedos' },
  { id: '4', name: 'Ferramentas' },
]

const MOCK_FILES: ProductFile[] = [
  {
    id: 'f1',
    categoryId: '1',
    name: 'Catálogo de Sofás 2024',
    description: 'Coleção de inverno com novos tecidos',
    date: '2024-01-10',
    url: '#',
    type: 'application/pdf',
    size: 2500000,
  },
  {
    id: 'f2',
    categoryId: '2',
    name: 'Manual Liquidificador Turbo',
    description: 'Versão atualizada do manual técnico',
    date: '2024-02-15',
    url: '#',
    type: 'application/pdf',
    size: 1200000,
  },
  {
    id: 'f3',
    categoryId: '3',
    name: 'Lista de Preços - Bonecos',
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

  const addCategory = (name: string) => {
    const newCategory: ProductCategory = {
      id: Math.random().toString(36).substring(7),
      name,
    }
    setCategories((prev) => [...prev, newCategory])
  }

  const updateCategory = (id: string, name: string) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)))
  }

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id))
    // Also cleanup files for this category
    setFiles((prev) => prev.filter((f) => f.categoryId !== id))
  }

  const addFile = (file: Omit<ProductFile, 'id'>) => {
    const newFile: ProductFile = {
      ...file,
      id: Math.random().toString(36).substring(7),
    }
    setFiles((prev) => [newFile, ...prev])
  }

  const deleteFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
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
