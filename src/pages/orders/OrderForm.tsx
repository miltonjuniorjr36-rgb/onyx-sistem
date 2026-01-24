import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate, useParams } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { ArrowLeft, Paperclip, X } from 'lucide-react'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'

export default function OrderForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { addOrder, updateOrder, orders } = useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()

  const isEdit = !!id
  const existingOrder = orders.find((o) => o.id === id)

  // Memoize schema to react to language changes
  const orderSchema = useMemo(
    () =>
      z.object({
        internal_id: z.string().min(1, t('validation.required')),
        customer_name: z.string().min(1, t('validation.required')),
        invoice_no: z.string().min(1, t('validation.required')),
        order_date: z.string().min(1, t('validation.required')),
        total_value: z.coerce.number().min(0, t('validation.positive')),
        currency: z.enum(['USD', 'RMB']),
        status: z.enum([
          'Awaiting Payment',
          'In Production',
          'Shipped',
          'Finished',
          'Paid Total',
          'Paid Partial',
        ] as const),
        invoice_attachment: z
          .object({
            name: z.string(),
            url: z.string(),
            type: z.string(),
          })
          .optional(),
      }),
    [t],
  )

  const form = useForm<z.infer<typeof orderSchema>>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      internal_id: '',
      customer_name: '',
      invoice_no: '',
      order_date: new Date().toISOString().split('T')[0],
      total_value: 0,
      currency: 'USD',
      status: 'Awaiting Payment',
      invoice_attachment: undefined,
    },
  })

  useEffect(() => {
    if (isEdit && existingOrder) {
      form.reset({
        internal_id: existingOrder.internal_id,
        customer_name: existingOrder.customer_name,
        invoice_no: existingOrder.invoice_no,
        order_date: existingOrder.order_date,
        total_value: existingOrder.total_value,
        currency: existingOrder.currency,
        status: existingOrder.status,
        invoice_attachment: existingOrder.invoice_attachment,
      })
    }
  }, [isEdit, existingOrder, form])

  // Security Check moved after all hooks
  if (currentUser?.role === 'Staff') {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <h2 className="text-2xl font-bold">{t('order_form.access_denied')}</h2>
        <p className="text-muted-foreground">
          {t('order_form.access_denied_msg')}
        </p>
        <Button onClick={() => navigate('/orders-amount')}>
          {t('common.back')}
        </Button>
      </div>
    )
  }

  const onSubmit = (data: z.infer<typeof orderSchema>) => {
    if (isEdit && id) {
      updateOrder(id, data)
      toast.success(t('order_form.success_update'))
    } else {
      addOrder({
        ...data,
        customer_payments: [],
        suppliers: [],
      })
      toast.success(t('order_form.success_create'))
    }
    navigate('/orders-amount')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">
            {isEdit ? t('order_form.title_edit') : t('order_form.title_new')}
          </h1>
          <p className="text-muted-foreground">{t('order_form.subtitle')}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('order_form.general_data')}</CardTitle>
              <CardDescription>
                {t('order_form.identification')}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="internal_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('order_form.internal_id')}</FormLabel>
                      <FormControl>
                        <Input placeholder="ORD-000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="order_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('order_form.order_date')}</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="customer_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('order_form.customer_name')}</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Client A" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="invoice_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('order_form.invoice_no')}</FormLabel>
                      <FormControl>
                        <Input placeholder="INV-2024-..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="invoice_attachment"
                  render={({ field: { value, onChange, ...fieldProps } }) => (
                    <FormItem>
                      <FormLabel>
                        {t('order_form.invoice_attachment')}
                      </FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          {!value ? (
                            <Input
                              {...fieldProps}
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg"
                              className="cursor-pointer file:text-foreground"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                  const reader = new FileReader()
                                  reader.onloadend = () => {
                                    onChange({
                                      name: file.name,
                                      url: reader.result as string,
                                      type: file.type,
                                    })
                                  }
                                  reader.readAsDataURL(file)
                                }
                              }}
                            />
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
              </div>

              <div className="grid grid-cols-2 gap-4 items-end">
                <FormField
                  control={form.control}
                  name="total_value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('order_form.order_value')}</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input type="number" step="0.01" {...field} />
                        </div>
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
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="RMB">RMB (¥)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('order_form.initial_status')}</FormLabel>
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
                        <SelectItem value="Awaiting Payment">
                          {t('status.awaiting_payment')}
                        </SelectItem>
                        <SelectItem value="In Production">
                          {t('status.in_production')}
                        </SelectItem>
                        <SelectItem value="Shipped">
                          {t('status.shipped')}
                        </SelectItem>
                        <SelectItem value="Finished">
                          {t('status.finished')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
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
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" className="min-w-[150px]">
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
