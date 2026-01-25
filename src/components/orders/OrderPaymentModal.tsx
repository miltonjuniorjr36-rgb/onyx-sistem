import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { toast } from 'sonner'
import { useLanguage } from '@/contexts/LanguageContext'

interface OrderPaymentModalProps {
  order: Order
  isOpen: boolean
  onClose: () => void
}

export function OrderPaymentModal({
  order,
  isOpen,
  onClose,
}: OrderPaymentModalProps) {
  const { addCustomerPayment } = useOrderStore()
  const { t } = useLanguage()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const paymentSchema = z.object({
    date: z.string().min(1, t('validation.required')),
    amount: z.coerce.number().min(0.01, t('validation.positive')),
    currency: z.enum(['USD', 'RMB']),
    exchange_rate: z.coerce.number().optional(),
    payment_method: z.string().optional(),
    note: z.string().optional(),
  })

  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      currency: 'USD',
      exchange_rate: 7.2,
      payment_method: 'T/T',
      note: '',
    },
  })

  const currency = form.watch('currency')

  const onSubmit = async (data: z.infer<typeof paymentSchema>) => {
    setIsSubmitting(true)
    try {
      await addCustomerPayment(order.id, {
        date: data.date,
        amount: data.amount,
        currency: data.currency,
        exchange_rate:
          data.currency === 'USD'
            ? undefined
            : order.currency === 'USD'
              ? data.exchange_rate
              : undefined,
        // Logic for exchange rate: usually needed if payment currency != order currency.
        // We'll store it if provided. The store logic handles conversion.
        payment_method: data.payment_method,
        note: data.note,
      })
      toast.success('Payment added successfully')
      form.reset()
      onClose()
    } catch (error) {
      console.error(error)
      toast.error('Failed to add payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Customer Payment</DialogTitle>
          <DialogDescription>
            Record a new payment received from {order.customer_name}.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                name="payment_method"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Method</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="T/T">T/T (Wire)</SelectItem>
                        <SelectItem value="Cash">Cash</SelectItem>
                        <SelectItem value="WeChat">WeChat</SelectItem>
                        <SelectItem value="Alipay">Alipay</SelectItem>
                        <SelectItem value="Credit">Credit Balance</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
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

            {((order.currency === 'USD' && currency === 'RMB') ||
              (order.currency === 'RMB' && currency === 'USD')) && (
              <FormField
                control={form.control}
                name="exchange_rate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('common.exchange_rate')}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.0001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('common.note')}</FormLabel>
                  <FormControl>
                    <Input placeholder="Optional reference..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('common.loading') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
