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
import { Plus, Trash2, Calendar } from 'lucide-react'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'

interface CustomerPaymentSectionProps {
  order: Order
}

export function CustomerPaymentSection({ order }: CustomerPaymentSectionProps) {
  const { addCustomerPayment, deleteCustomerPayment } = useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  // State for new payment
  const [newPayment, setNewPayment] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    currency: 'USD' as Currency,
    exchange_rate: '',
    note: '',
  })

  // Calculate live RMB preview
  const previewRMB = (
    parseFloat(newPayment.amount || '0') *
    parseFloat(newPayment.exchange_rate || '0')
  ).toFixed(2)

  const handleAdd = () => {
    if (!newPayment.amount || !newPayment.exchange_rate) return

    addCustomerPayment(order.id, {
      date: newPayment.date,
      amount: parseFloat(newPayment.amount),
      currency: newPayment.currency,
      exchange_rate: parseFloat(newPayment.exchange_rate),
      note: newPayment.note,
    })
    setIsOpen(false)
    setNewPayment({
      date: new Date().toISOString().split('T')[0],
      amount: '',
      currency: 'USD',
      exchange_rate: newPayment.exchange_rate, // Keep last used rate for convenience
      note: '',
    })
  }

  const currencySymbol = order.currency === 'USD' ? '$' : '¥'

  // Calculate total received in Order Currency
  const totalReceivedInOrderCurrency = order.customer_payments.reduce(
    (acc, p) => {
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
              <Button size="sm" className="gap-1 shadow-sm">
                <Plus className="h-4 w-4" /> {t('common.add')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {t('common.add')} {t('common.amount')}
                </DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('common.date')}</Label>
                    <Input
                      type="date"
                      value={newPayment.date}
                      onChange={(e) =>
                        setNewPayment({ ...newPayment, date: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('common.currency')}</Label>
                    <Select
                      value={newPayment.currency}
                      onValueChange={(v) =>
                        setNewPayment({
                          ...newPayment,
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
                        {newPayment.currency === 'USD' ? '$' : '¥'}
                      </span>
                      <Input
                        type="number"
                        placeholder="0.00"
                        className="pl-6"
                        value={newPayment.amount}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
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
                      value={newPayment.exchange_rate}
                      onChange={(e) =>
                        setNewPayment({
                          ...newPayment,
                          exchange_rate: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                {newPayment.amount && newPayment.exchange_rate && (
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
                    value={newPayment.note}
                    onChange={(e) =>
                      setNewPayment({ ...newPayment, note: e.target.value })
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleAdd}
                  disabled={!newPayment.amount || !newPayment.exchange_rate}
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
            {t('profit.received_client')} (RMB)
          </span>
          <span className="font-bold text-lg text-blue-600">
            ¥{' '}
            {totalReceivedRMB.toLocaleString(undefined, {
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
              <TableHead className="w-[120px]">{t('common.date')}</TableHead>
              <TableHead>{t('common.amount')}</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Value (RMB)</TableHead>
              <TableHead>{t('common.note')}</TableHead>
              {canEdit && <TableHead className="w-[50px]"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.customer_payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canEdit ? 6 : 5}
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
                const rmbValue =
                  payment.currency === 'RMB'
                    ? payment.amount
                    : payment.amount * rate
                return (
                  <TableRow key={payment.id} className="hover:bg-muted/10">
                    <TableCell className="font-medium text-muted-foreground">
                      {payment.date}
                    </TableCell>
                    <TableCell className="font-mono font-semibold">
                      {payment.currency === 'USD' ? '$' : '¥'}{' '}
                      {payment.amount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {payment.currency === 'USD'
                        ? `x ${rate.toFixed(4)}`
                        : '-'}
                    </TableCell>
                    <TableCell className="font-mono text-blue-600 font-medium">
                      ¥{' '}
                      {rmbValue.toLocaleString(undefined, {
                        maximumFractionDigits: 0,
                      })}
                    </TableCell>
                    <TableCell
                      className="text-muted-foreground text-sm max-w-[200px] truncate"
                      title={payment.note}
                    >
                      {payment.note || '-'}
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors"
                          onClick={() =>
                            deleteCustomerPayment(order.id, payment.id)
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
