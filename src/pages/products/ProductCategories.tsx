import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Folder, MoreHorizontal, Edit, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useProductStore } from '@/stores/productStore'
import { useUserStore } from '@/stores/userStore'
import { toast } from 'sonner'

export default function ProductCategories() {
  const { categories, addCategory, updateCategory, deleteCategory, files } =
    useProductStore()
  const { currentUser } = useUserStore()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<{
    id: string
    name: string
  } | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  const handleOpenDialog = (category?: { id: string; name: string }) => {
    if (category) {
      setEditingCategory(category)
      setCategoryName(category.name)
    } else {
      setEditingCategory(null)
      setCategoryName('')
    }
    setIsDialogOpen(true)
  }

  const handleSave = () => {
    if (!categoryName.trim()) {
      toast.error('Category name is required')
      return
    }

    if (editingCategory) {
      updateCategory(editingCategory.id, categoryName)
      toast.success('Category updated successfully')
    } else {
      addCategory(categoryName)
      toast.success('Category created successfully')
    }
    setIsDialogOpen(false)
  }

  const handleDelete = () => {
    if (deletingId) {
      deleteCategory(deletingId)
      setDeletingId(null)
      toast.success('Category deleted successfully')
    }
  }

  const getFileCount = (categoryId: string) => {
    return files.filter((f) => f.categoryId === categoryId).length
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
          <p className="text-muted-foreground mt-1">
            Manage product categories and files.
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => handleOpenDialog()} className="gap-2">
            <Plus className="h-4 w-4" /> New Category
          </Button>
        )}
      </div>

      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((category) => (
          <Card
            key={category.id}
            className="group hover:shadow-md transition-shadow"
          >
            <Link to={`/products/${category.id}`}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4 mx-auto group-hover:scale-110 transition-transform">
                  <Folder className="h-8 w-8" />
                </div>
                <div className="text-center">
                  <h3 className="font-semibold text-lg truncate px-2">
                    {category.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {getFileCount(category.id)} files
                  </p>
                </div>
              </CardContent>
            </Link>
            {canEdit && (
              <CardFooter className="flex justify-end border-t p-2 bg-muted/20">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <span className="sr-only">Open menu</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => handleOpenDialog(category)}
                    >
                      <Edit className="mr-2 h-4 w-4" /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => setDeletingId(category.id)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardFooter>
            )}
          </Card>
        ))}

        {categories.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg bg-muted/10 text-center">
            <div className="bg-muted p-4 rounded-full mb-4">
              <Folder className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg">No categories found</h3>
            <p className="text-muted-foreground mb-4 max-w-sm">
              Start by creating a category to organize your product files.
            </p>
            {canEdit && (
              <Button onClick={() => handleOpenDialog()} variant="outline">
                Create First Category
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? 'Rename Category' : 'New Category'}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? 'Change the category name below.'
                : 'Create a new category to organize files.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Ex: Appliances"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              category and all associated files.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
