import { useState, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  ArrowLeft,
  Search,
  Upload,
  FileText,
  Calendar,
  Download,
  Eye,
  Trash2,
  MoreHorizontal,
  ArrowUpDown,
  Edit2,
} from 'lucide-react'
import { format } from 'date-fns'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { useProductStore } from '@/stores/productStore'
import { useUserStore } from '@/stores/userStore'
import { toast } from 'sonner'
import { useLanguage } from '@/contexts/LanguageContext'

export default function CategoryDetail() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const navigate = useNavigate()
  const { categories, files, addFile, updateFile, deleteFile } =
    useProductStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()

  const category = categories.find((c) => c.id === categoryId)

  // Local state for UI
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'name' | 'date'>('date')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingFileId, setEditingFileId] = useState<string | null>(null)
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null)

  const canEdit =
    currentUser?.role === 'Admin' ||
    currentUser?.role === 'Manager' ||
    currentUser?.role === 'Products Only'

  // Memoize schema
  const fileSchema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t('validation.required')),
        description: z.string().optional(),
        date: z.string().optional(),
        attachment: z.any().optional(), // Optional for edit
      }),
    [t],
  )

  // Form setup
  const form = useForm<z.infer<typeof fileSchema>>({
    resolver: zodResolver(fileSchema),
    defaultValues: {
      name: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      attachment: undefined,
    },
  })

  // Derived state
  const filteredFiles = useMemo(() => {
    let result = files.filter((f) => f.categoryId === categoryId)

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (f) =>
          f.name.toLowerCase().includes(query) ||
          (f.description && f.description.toLowerCase().includes(query)),
      )
    }

    result.sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name)
      } else {
        // Sort by date descending
        const dateA = a.date || ''
        const dateB = b.date || ''
        return dateB.localeCompare(dateA)
      }
    })

    return result
  }, [files, categoryId, searchQuery, sortBy])

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <h2 className="text-2xl font-bold mb-2">
          {t('products.no_categories')}
        </h2>
        <Button onClick={() => navigate('/products')}>
          {t('common.back')}
        </Button>
      </div>
    )
  }

  const handleOpenDialog = (fileId?: string) => {
    if (fileId) {
      const file = files.find((f) => f.id === fileId)
      if (file) {
        setEditingFileId(fileId)
        form.reset({
          name: file.name,
          description: file.description || '',
          date: file.date || new Date().toISOString().split('T')[0],
        })
      }
    } else {
      setEditingFileId(null)
      form.reset({
        name: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        attachment: undefined,
      })
    }
    setIsAddDialogOpen(true)
  }

  const onSubmit = (data: z.infer<typeof fileSchema>) => {
    if (editingFileId) {
      updateFile(editingFileId, {
        name: data.name,
        description: data.description,
        date: data.date,
      })
      toast.success(t('common.save'))
    } else {
      const fileObj = data.attachment as File
      if (!fileObj) {
        toast.error(t('validation.file_required'))
        return
      }

      const mockUrl = URL.createObjectURL(fileObj)

      addFile({
        categoryId: categoryId!,
        name: data.name,
        description: data.description,
        date: data.date,
        url: mockUrl,
        type: fileObj.type,
        size: fileObj.size,
      })
      toast.success(t('common.add'))
    }

    setIsAddDialogOpen(false)
    form.reset()
  }

  const handleDeleteFile = () => {
    if (deletingFileId) {
      deleteFile(deletingFileId)
      setDeletingFileId(null)
      toast.success(t('common.delete'))
    }
  }

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '-'
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-6">
        <div className="flex items-center gap-4">
          <Link to="/products">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {category.name}
            </h1>
            <p className="text-muted-foreground text-sm">
              {filteredFiles.length} {t('products.files_found')}
            </p>
          </div>
        </div>
        {canEdit && (
          <Button onClick={() => handleOpenDialog()} className="gap-2">
            <Upload className="h-4 w-4" /> {t('products.add_file')}
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('products.search_files')}
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 w-full sm:w-auto"
              >
                <ArrowUpDown className="h-4 w-4" />
                {t('common.sort_by')}: {sortBy === 'name' ? 'Name' : 'Date'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t('common.sort_by')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={sortBy}
                onValueChange={(val) => setSortBy(val as 'name' | 'date')}
              >
                <DropdownMenuRadioItem value="name">
                  Name (A-Z)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="date">
                  Date (Newest)
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* File List */}
      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]"></TableHead>
              <TableHead>{t('products.file_name')}</TableHead>
              <TableHead className="hidden md:table-cell">
                {t('common.description')}
              </TableHead>
              <TableHead>{t('common.date')}</TableHead>
              <TableHead className="hidden sm:table-cell text-right">
                Size
              </TableHead>
              <TableHead className="text-right">
                {t('common.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredFiles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center h-32 text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <FileText className="h-8 w-8 opacity-20" />
                    <p>{t('products.no_files')}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredFiles.map((file) => (
                <TableRow key={file.id} className="group">
                  <TableCell>
                    <div className="flex items-center justify-center h-8 w-8 rounded bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <span className="block">{file.name}</span>
                    <span className="md:hidden text-xs text-muted-foreground">
                      {file.description}
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground max-w-[200px] truncate">
                    {file.description || '-'}
                  </TableCell>
                  <TableCell>
                    {file.date ? (
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Calendar className="mr-2 h-3.5 w-3.5" />
                        {format(new Date(file.date), 'dd/MM/yyyy')}
                      </div>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-right font-mono text-sm text-muted-foreground">
                    {formatFileSize(file.size)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        asChild
                        title={t('common.download')}
                      >
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          download={file.name}
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <a href={file.url} target="_blank" rel="noreferrer">
                              <Eye className="mr-2 h-4 w-4" />{' '}
                              {t('common.view')}
                            </a>
                          </DropdownMenuItem>
                          {canEdit && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleOpenDialog(file.id)}
                              >
                                <Edit2 className="mr-2 h-4 w-4" />{' '}
                                {t('common.edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeletingFileId(file.id)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />{' '}
                                {t('common.delete')}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add/Edit File Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingFileId ? t('products.edit_file') : t('products.add_file')}
            </DialogTitle>
            <DialogDescription>{t('order_form.subtitle')}</DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 py-4"
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('products.file_name')}</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Summer Catalog 2024" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.description')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Additional details..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('products.reference_date')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!editingFileId && (
                <FormField
                  control={form.control}
                  name="attachment"
                  render={({ field: { value, onChange, ...fieldProps } }) => (
                    <FormItem>
                      <FormLabel>{t('products.attachment')}</FormLabel>
                      <FormControl>
                        <Input
                          {...fieldProps}
                          type="file"
                          className="cursor-pointer file:text-primary"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            onChange(file)
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  {t('common.cancel')}
                </Button>
                <Button type="submit">
                  {editingFileId ? t('common.save') : t('common.add')}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deletingFileId}
        onOpenChange={(open) => !open && setDeletingFileId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('common.warning')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('products.delete_file_confirm')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteFile}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
