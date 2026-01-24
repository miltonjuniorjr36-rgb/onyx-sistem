import { useState, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { format } from 'date-fns'
import {
  Plus,
  Search,
  Download,
  Trash2,
  FileText,
  Check,
  ChevronsUpDown,
} from 'lucide-react'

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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'

import { useQuotationStore } from '@/stores/quotationStore'
import { useCustomerStore } from '@/stores/customerStore'
import { useUserStore } from '@/stores/userStore'
import { toast } from 'sonner'
import { useLanguage } from '@/contexts/LanguageContext'
import { cn } from '@/lib/utils'

export function QuotationsTab() {
  const { quotations, addQuotation, deleteQuotation } = useQuotationStore()
  const { customers } = useCustomerStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()

  const [searchQuery, setSearchQuery] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const canEdit =
    currentUser?.role === 'Admin' ||
    currentUser?.role === 'Manager' ||
    currentUser?.role === 'Products Only'

  const quotationSchema = useMemo(
    () =>
      z.object({
        title: z.string().min(1, t('validation.required')),
        customerId: z.string().optional(),
        date: z.string().min(1, t('validation.required')),
        notes: z.string().optional(),
        attachment: z
          .any()
          .refine((file) => !!file, t('validation.file_required')),
      }),
    [t],
  )

  const form = useForm<z.infer<typeof quotationSchema>>({
    resolver: zodResolver(quotationSchema),
    defaultValues: {
      title: '',
      customerId: '',
      date: new Date().toISOString().split('T')[0],
      notes: '',
      attachment: undefined,
    },
  })

  const filteredQuotations = useMemo(() => {
    const query = searchQuery.toLowerCase()
    return quotations.filter(
      (q) =>
        q.title.toLowerCase().includes(query) ||
        (q.customerName && q.customerName.toLowerCase().includes(query)),
    )
  }, [quotations, searchQuery])

  const onSubmit = (data: z.infer<typeof quotationSchema>) => {
    const fileObj = data.attachment as File
    const mockUrl = URL.createObjectURL(fileObj)
    const customer = customers.find((c) => c.id === data.customerId)
    const customerName = customer ? customer.name : 'General'

    addQuotation({
      title: data.title,
      customerId: data.customerId,
      customerName: customerName,
      date: data.date,
      notes: data.notes,
      attachmentUrl: mockUrl,
      attachmentName: fileObj.name,
      attachmentType: fileObj.type,
    })

    toast.success(t('common.save'))
    setIsAddDialogOpen(false)
    form.reset()
  }

  const handleDelete = () => {
    if (deletingId) {
      deleteQuotation(deletingId)
      setDeletingId(null)
      toast.success(t('common.delete'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('common.search')}
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {canEdit && (
          <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> {t('quotations.new_quotation')}
          </Button>
        )}
      </div>

      <div className="border rounded-lg bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]"></TableHead>
              <TableHead>{t('quotations.quotation_title')}</TableHead>
              <TableHead>{t('quotations.related_customer')}</TableHead>
              <TableHead>{t('quotations.sent_date')}</TableHead>
              <TableHead>{t('common.note')}</TableHead>
              <TableHead className="text-right">
                {t('common.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredQuotations.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center h-32 text-muted-foreground"
                >
                  {t('quotations.no_quotations')}
                </TableCell>
              </TableRow>
            ) : (
              filteredQuotations.map((q) => (
                <TableRow key={q.id}>
                  <TableCell>
                    <div className="flex items-center justify-center h-8 w-8 rounded bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{q.title}</TableCell>
                  <TableCell>
                    {q.customerName || t('quotations.no_customer')}
                  </TableCell>
                  <TableCell>
                    {format(new Date(q.date), 'dd/MM/yyyy')}
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[200px] truncate">
                    {q.notes || '-'}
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
                          href={q.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={q.attachmentName}
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeletingId(q.id)}
                          title={t('common.delete')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t('quotations.new_quotation')}</DialogTitle>
            <DialogDescription>{t('order_form.subtitle')}</DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4 py-4"
            >
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('quotations.quotation_title')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Summer Sales Proposal"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customerId"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>{t('quotations.related_customer')}</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              'w-full justify-between',
                              !field.value && 'text-muted-foreground',
                            )}
                          >
                            {field.value
                              ? customers.find(
                                  (customer) => customer.id === field.value,
                                )?.name
                              : t('customers.select_customer')}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput placeholder={t('common.search')} />
                          <CommandList>
                            <CommandEmpty>
                              {t('customers.no_customers')}
                            </CommandEmpty>
                            <CommandGroup>
                              {customers.map((customer) => (
                                <CommandItem
                                  value={customer.name}
                                  key={customer.id}
                                  onSelect={() => {
                                    form.setValue('customerId', customer.id)
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      'mr-2 h-4 w-4',
                                      customer.id === field.value
                                        ? 'opacity-100'
                                        : 'opacity-0',
                                    )}
                                  />
                                  {customer.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('quotations.sent_date')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.note')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder="..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  {t('common.cancel')}
                </Button>
                <Button type="submit">{t('common.save')}</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('common.warning')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('quotations.delete_confirm')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
