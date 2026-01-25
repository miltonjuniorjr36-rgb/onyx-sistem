import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate, useParams } from 'react-router-dom'
import { useExpenseStore } from '@/stores/expenseStore'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { ArrowLeft, Loader2, Paperclip, X } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { uploadAttachment } from '@/services/storageService'

export default function ExpenseForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { addExpense, updateExpense, expenses } = useExpenseStore()
  const { t } = useLanguage()
  const [uploading, setUploading] = useState(false)

  const isEdit = !!id
  const existingExpense = expenses.find((e) => e.id === id)

  const formSchema = z.object({
    date: z.string().min(1, t('validation.required')),
    category: z.string().min(1, t('validation.required')),
    description: z.string().optional(),
    amount: z.coerce.number().min(0, t('validation.positive')),
    currency: z.enum(['USD', 'RMB']),
    exchange_rate: z.coerce.number().optional(),
    attachment: z.any().optional(),
  })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      category: '',
      description: '',
      amount: 0,
      currency: 'RMB',
      exchange_rate: 7.2,
      attachment: undefined,
    },
  })

  useEffect(() => {
    if (isEdit && existingExpense) {
      form.reset({
        date: formatDateTime(existingExpense.date),
        category: existingExpense.category,
        description: existingExpense.description || '',
        amount: existingExpense.amount,
        currency: existingExpense.currency,
        exchange_rate: existingExpense.exchange_rate || 7.2,
        attachment: existingExpense.attachment_url
          ? {
              name: existingExpense.attachment_name,
              url: existingExpense.attachment_url,
            }
          : undefined,
      })
    }
  }, [isEdit, existingExpense, form])

  const formatDateTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toISOString().split('T')[0]
    } catch (e) {
      return dateStr
    }
  }

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    let attachmentData = data.attachment

    if (data.attachment instanceof File) {
      setUploading(true)
      try {
        attachmentData = await uploadAttachment(data.attachment)
      } catch (error) {
        toast.error('Failed to upload file')
        setUploading(false)
        return
      }
      setUploading(false)
    }

    const payload = {
      date: new Date(data.date).toISOString(),
      category: data.category,
      description: data.description,
      amount: data.amount,
      currency: data.currency,
      exchange_rate: data.currency === 'USD' ? data.exchange_rate : undefined,
      attachment_url: attachmentData?.url,
      attachment_name: attachmentData?.name,
    }

    if (isEdit && id) {
      await updateExpense(id, payload)
    } else {
      await addExpense(payload)
    }
    navigate('/expenses')
  }

  const categories = [
    'Rent',
    'Salary',
    'Marketing',
    'Transport',
    'Taxes',
    'Utilities',
    'Other',
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEdit ? t('expenses.edit_expense') : t('expenses.new_expense')}
          </h1>
          <p className="text-muted-foreground">{t('expenses.subtitle')}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('order_form.general_data')}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('common.date')}</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('expenses.category')}</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c} value={c}>
                              {t(`expenses.categories.${c.toLowerCase()}`) || c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-start">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('common.amount')}</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('common.currency')}</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="RMB">RMB (¥)</SelectItem>
                          <SelectItem value="USD">USD ($)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {form.watch('currency') === 'USD' && (
                <FormField
                  control={form.control}
                  name="exchange_rate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('common.exchange_rate')}</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Used to convert to RMB for reporting
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.description')}</FormLabel>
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
                    <FormLabel>{t('expenses.attachment')}</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        {!value || value instanceof File ? (
                          <div className="flex items-center gap-2">
                            <Input
                              {...fieldProps}
                              type="file"
                              className="cursor-pointer file:text-primary"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                onChange(file)
                              }}
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md border border-dashed border-primary/20">
                            <Paperclip className="h-4 w-4 text-primary" />
                            <span className="flex-1 truncate text-sm font-medium">
                              {value.name}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => onChange(undefined)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              disabled={uploading}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              className="min-w-[150px]"
              disabled={uploading}
            >
              {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
