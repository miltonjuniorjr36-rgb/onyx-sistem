import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useNavigate, useParams } from 'react-router-dom'
import useOrderStore from '@/stores/orderStore'
import { useCustomerStore } from '@/stores/customerStore'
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
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Paperclip,
  X,
  Check,
  ChevronsUpDown,
  Info,
} from 'lucide-react'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export default function OrderForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { addOrder, updateOrder, orders } = useOrderStore()
  const { customers, credits } = useCustomerStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()

  const isEdit = !!id
  const existingOrder = orders.find((o) => o.id === id)

  // Memoize schema to react to language changes
  const orderSchema = useMemo(
    () =>
      z.object({
        internal_id: z.string().min(1, t('validation.required')),
        customer_id: z
          .string()
          .min(1, t('order_form.select_customer_required')),
        invoice_no: z.string().min(1, t('validation.required')),
        order_date: z.string().min(1, t('validation.required')),
        total_value: z.coerce.number().min(0, t('validation.positive')),
        currency: z.enum(['USD', 'RMB']),
        // Updated to include all statuses to prevent validation blocks on edit
        status: z.enum([
          'Awaiting Payment',
          'In Production',
          'Shipped',
          'Finished',
          'Paid Total',
          'Paid Partial',
          'Cancelled',
        ] as const),
        // Made optional to relax validation, especially on Edit
        invoice_attachment: z
          .object({
            name: z.string(),
            url: z.string(),
            type: z.string(),
          })
          .optional()
          .nullable(),
      }),
    [t],
  )

  const form = useForm<z.infer<typeof orderSchema>>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      internal_id: '',
      customer_id: '',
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
        customer_id: existingOrder.customer_id || '', // Fallback if no ID yet (should migrate)
        invoice_no: existingOrder.invoice_no,
        order_date: existingOrder.order_date,
        total_value: existingOrder.total_value,
        currency: existingOrder.currency,
        status: existingOrder.status,
        invoice_attachment: existingOrder.invoice_attachment,
      })
    }
  }, [isEdit, existingOrder, form])

  const selectedCustomerId = form.watch('customer_id')

  // Calculate Credit Balance for selected customer
  const customerFinancialStatus = useMemo(() => {
    if (!selectedCustomerId) return null

    const customerOrders = orders.filter(
      (o) => o.customer_id === selectedCustomerId,
    )
    const customerCredits = credits.filter(
      (c) => c.customer_id === selectedCustomerId,
    )

    let totalValueUSD = 0
    let totalReceivedUSD = 0

    // 1. Process Orders
    customerOrders.forEach((order) => {
      // Order Value in USD
      if (order.currency === 'USD') {
        totalValueUSD += order.total_value
      } else {
        totalValueUSD += order.total_value / 7.2
      }

      // Received Value from Orders in USD
      const orderReceivedUSD = order.customer_payments.reduce((sum, p) => {
        if (p.currency === 'USD') return sum + p.amount
        return sum + p.amount / (p.exchange_rate || 7.2)
      }, 0)

      totalReceivedUSD += orderReceivedUSD
    })

    // 2. Process Credits
    customerCredits.forEach((credit) => {
      if (credit.currency === 'USD') {
        totalReceivedUSD += credit.amount
      } else {
        totalReceivedUSD += credit.amount / 7.2
      }
    })

    const balanceUSD = totalReceivedUSD - totalValueUSD

    return {
      balanceUSD,
      hasCredit: balanceUSD > 0,
    }
  }, [selectedCustomerId, orders, credits])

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
    // Find customer name for caching
    const customer = customers.find((c) => c.id === data.customer_id)
    const customerName = customer ? customer.name : 'Unknown'

    // Prepare data, ensuring optional fields are handled correctly (null to clear)
    const submissionData = {
      ...data,
      customer_name: customerName,
      invoice_attachment: data.invoice_attachment ?? null,
    }

    if (isEdit && id) {
      updateOrder(id, submissionData)
      toast.success(t('order_form.success_update'))
    } else {
      addOrder({
        ...submissionData,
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
              {/* Credit Balance Alert */}
              {customerFinancialStatus && customerFinancialStatus.hasCredit && (
                <Alert className="bg-emerald-50 border-emerald-200">
                  <Info className="h-4 w-4 text-emerald-600" />
                  <AlertTitle className="text-emerald-800">
                    Credit Available
                  </AlertTitle>
                  <AlertDescription className="text-emerald-700">
                    This customer has a positive credit balance of approx.{' '}
                    <span className="font-bold">
                      $
                      {customerFinancialStatus.balanceUSD.toLocaleString(
                        undefined,
                        { maximumFractionDigits: 0 },
                      )}{' '}
                      USD
                    </span>
                    .
                  </AlertDescription>
                </Alert>
              )}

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
                name="customer_id"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>{t('order_form.customer_name')}</FormLabel>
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
                                    form.setValue('customer_id', customer.id)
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
                        <span className="text-xs font-normal text-muted-foreground ml-2">
                          ({t('common.optional')})
                        </span>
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
                    <FormLabel>
                      {isEdit
                        ? t('common.status')
                        : t('order_form.initial_status')}
                    </FormLabel>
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
                        {/* Include system statuses to ensure they can be displayed/preserved on edit */}
                        <SelectItem value="Paid Total">
                          {t('status.paid_total') || 'Paid Total'}
                        </SelectItem>
                        <SelectItem value="Paid Partial">
                          {t('status.paid_partial') || 'Paid Partial'}
                        </SelectItem>
                        <SelectItem value="Cancelled">
                          {t('status.cancelled') || 'Cancelled'}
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
