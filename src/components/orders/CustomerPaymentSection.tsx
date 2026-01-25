import { useState } from 'react'
import { Order, Currency } from '@/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Plus, Trash2, Calendar, Edit } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'
import { Badge } from '@/components/ui/badge'

interface CustomerPaymentSectionProps {
  order: Order
}

export function CustomerPaymentSection({ order }: CustomerPaymentSectionProps) {
  const { addCustomerPayment, deleteCustomerPayment, updateCustomerPayment } =
    useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  // State for payment form
  const [paymentForm, setPaymentForm] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'USD' as Currency,
    exchange_rate: '',
    note: '',
  })

  // Calculate live RMB preview
  const previewRMB = (
    parseFloat(paymentForm.amount || '0') *
    parseFloat(paymentForm.exchange_rate || '0')
  ).toFixed(2)

  const openAdd = () => {
    setEditingId(null)
    setPaymentForm({
      date: new Date().toISOString().split('T')[0],
      amount: '',
      currency: 'USD',
      exchange_rate: '',
      note: '',
    })
    setIsOpen(true)
  }

  const openEdit = (payment: any) => {
    setEditingId(payment.id)
    setPaymentForm({
      date: payment.date,
      amount: payment.amount.toString(),
      currency: payment.currency,
      exchange_rate: payment.exchange_rate?.toString() || '',
      note: payment.note || '',
    })
    setIsOpen(true)
  }

  const handleSubmit = () => {
    if (!paymentForm.amount || !paymentForm.exchange_rate) return

    const data = {
      date: paymentForm.date,
      amount: parseFloat(paymentForm.amount),
      currency: paymentForm.currency,
      exchange_rate: parseFloat(paymentForm.exchange_rate),
      note: paymentForm.note,
    }

    if (editingId) {
      updateCustomerPayment(order.id, editingId, data)
    } else {
      addCustomerPayment(order.id, data)
    }

    setIsOpen(false)
  }

  const currencySymbol = order.currency === 'USD' ? '$' : '¥'

  // Calculate total received in Order Currency
  const totalReceivedInOrderCurrency = order.customer_payments.reduce(
    (acc, p) => {
      // Use full paid amount for total received stat
      if (p.currency === order.currency) return acc + p.amount
      const rate = p.exchange_rate || 7.2
      if (order.currency === 'USD' && p.currency === 'RMB')
        return acc + p.amount / rate
      if (order.currency === 'RMB' && p.currency === 'USD')
        return acc + p.amount * rate
      return acc + p.amount
    },
    0,
  )

  // Total RMB is always calculated for reference (as RMB is usually the base for Profit)
  const totalReceivedRMB = order.customer_payments.reduce((acc, p) => {
    if (p.currency === 'RMB') return acc + p.amount
    const rate = p.exchange_rate || 7.2
    return acc + p.amount * rate
  }, 0)

  const totalAppliedRMB = order.customer_payments.reduce((acc, p) => {
    const applied = p.applied_amount ?? p.amount // Fallback
    if (p.currency === 'RMB') return acc + applied
    const rate = p.exchange_rate || 7.2
    return acc + applied * rate
  }, 0)

  const balance = order.total_value - totalReceivedInOrderCurrency

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-4 bg-muted/20">
        <div>
          <CardTitle className="text-lg">
            {t('order_detail.customer_payments')}
          </CardTitle>
          <CardDescription>{t('dashboard.subtitle')}</CardDescription>
        </div>
        {canEdit && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1 shadow-sm" onClick={openAdd}>
                <Plus className="h-4 w-4" /> {t('common.add')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingId ? t('common.edit') : t('common.add')}{' '}
                  {t('common.amount')}
                </DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('common.date')}</Label>
                    <Input
                      type="date"
                      value={paymentForm.date}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, date: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('common.currency')}</Label>
                    <Select
                      value={paymentForm.currency}
                      onValueChange={(v) =>
                        setPaymentForm({
                          ...paymentForm,
                          currency: v as Currency,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="RMB">RMB</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('common.amount')}</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">
                        {paymentForm.currency === 'USD' ? '$' : '¥'}
                      </span>
                      <Input
                        type="number"
                        placeholder="0.00"
                        className="pl-6"
                        value={paymentForm.amount}
                        onChange={(e) =>
                          setPaymentForm({
                            ...paymentForm,
                            amount: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Rate (USD &rarr; RMB)</Label>
                    <Input
                      type="number"
                      placeholder="Ex: 7.20"
                      value={paymentForm.exchange_rate}
                      onChange={(e) =>
                        setPaymentForm({
                          ...paymentForm,
                          exchange_rate: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                {paymentForm.amount && paymentForm.exchange_rate && (
                  <div className="bg-muted p-3 rounded-md text-sm text-center">
                    Auto Conversion:{' '}
                    <span className="font-bold text-blue-600">
                      ¥ {parseFloat(previewRMB).toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="space-y-2">
                  <Label>{t('common.note')}</Label>
                  <Input
                    placeholder="Ex: Deposit 30%"
                    value={paymentForm.note}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, note: e.target.value })
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleSubmit}
                  disabled={!paymentForm.amount || !paymentForm.exchange_rate}
                >
                  {t('common.confirm')}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 divide-x border-b bg-card">
        <div className="p-4 text-center">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            {t('dashboard.total_value')} ({order.currency})
          </span>
          <span className="font-bold text-lg text-foreground">
            {currencySymbol} {order.total_value.toLocaleString()}
          </span>
        </div>
        <div className="p-4 text-center">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            {t('profit.received_client')} ({order.currency})
          </span>
          <span className="font-bold text-lg text-green-600">
            {currencySymbol}{' '}
            {totalReceivedInOrderCurrency.toLocaleString(undefined, {
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
        <div className="p-4 text-center bg-blue-50/30">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            Applied Revenue (RMB)
          </span>
          <span className="font-bold text-lg text-blue-600">
            ¥{' '}
            {totalAppliedRMB.toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </span>
        </div>
        <div className="p-4 text-center">
          <span className="block text-xs text-muted-foreground uppercase tracking-wider">
            {t('order_detail.balance_due')} ({order.currency})
          </span>
          <span
            className={cn(
              'font-bold text-lg',
              balance > 0 ? 'text-red-600' : 'text-muted-foreground',
            )}
          >
            {currencySymbol}{' '}
            {balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/5">
              <TableHead className="w-[100px]">{t('common.date')}</TableHead>
              <TableHead>Amount Paid</TableHead>
              <TableHead className="text-blue-600">Applied</TableHead>
              <TableHead className="text-orange-600">Excess (Credit)</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>{t('common.note')}</TableHead>
              {canEdit && <TableHead className="w-[80px]"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.customer_payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canEdit ? 7 : 6}
                  className="text-center text-muted-foreground py-8 h-32"
                >
                  <div className="flex flex-col items-center gap-2">
                    <Calendar className="h-8 w-8 opacity-20" />
                    <p>No payments recorded.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              order.customer_payments.map((payment) => {
                const rate = payment.exchange_rate || 0
                const symbol = payment.currency === 'USD' ? '$' : '¥'
                const applied = payment.applied_amount ?? payment.amount
                const excess = payment.excess_amount ?? 0

                return (
                  <TableRow key={payment.id} className="hover:bg-muted/10">
                    <TableCell className="font-medium text-muted-foreground text-xs">
                      {payment.date}
                    </TableCell>
                    <TableCell className="font-mono font-semibold">
                      {symbol} {payment.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-blue-600">
                      {symbol} {applied.toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono">
                      {excess > 0 ? (
                        <Badge
                          variant="outline"
                          className="text-orange-600 border-orange-200 bg-orange-50"
                        >
                          {symbol} {excess.toLocaleString()}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground opacity-30">
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {rate.toFixed(4)}
                    </TableCell>
                    <TableCell
                      className="text-muted-foreground text-sm max-w-[200px] truncate"
                      title={payment.note}
                    >
                      {payment.note || '-'}
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-primary"
                            onClick={() => openEdit(payment)}
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              deleteCustomerPayment(order.id, payment.id)
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
