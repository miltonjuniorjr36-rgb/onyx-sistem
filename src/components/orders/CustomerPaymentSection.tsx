import { useState } from 'react'
import { Order } from '@/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Wallet, Calendar } from 'lucide-react'
import { useUserStore } from '@/stores/userStore'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/contexts/LanguageContext'
import { Badge } from '@/components/ui/badge'
import { OrderPaymentModal } from './OrderPaymentModal'

interface CustomerPaymentSectionProps {
  order: Order
}

export function CustomerPaymentSection({ order }: CustomerPaymentSectionProps) {
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [isModalOpen, setIsModalOpen] = useState(false)

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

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

  const totalAppliedRMB = order.customer_payments.reduce((acc, p) => {
    const applied = p.applied_amount ?? p.amount // Fallback
    if (p.currency === 'RMB') return acc + applied
    const rate = p.exchange_rate || 7.2
    return acc + applied * rate
  }, 0)

  const balance = order.total_value - totalReceivedInOrderCurrency

  return (
    <>
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between pb-4 bg-muted/20">
          <div>
            <CardTitle className="text-lg">
              {t('order_detail.customer_payments')}
            </CardTitle>
            <CardDescription>{t('dashboard.subtitle')}</CardDescription>
          </div>
          {canEdit && (
            <Button
              size="sm"
              className="gap-2 shadow-sm"
              onClick={() => setIsModalOpen(true)}
            >
              <Wallet className="h-4 w-4" /> Manage Payments
            </Button>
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
                balance > 0.01 ? 'text-red-600' : 'text-green-600',
              )}
            >
              {currencySymbol}{' '}
              {Math.max(0, balance).toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/5">
                <TableHead className="w-[100px]">{t('common.date')}</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Amount Paid</TableHead>
                <TableHead className="text-blue-600">Applied</TableHead>
                <TableHead className="text-orange-600">
                  Excess (Credit)
                </TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>{t('common.note')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.customer_payments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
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
                      <TableCell className="text-xs">
                        {payment.payment_method || 'Transfer'}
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
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <OrderPaymentModal
        order={order}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultTab="customer"
      />
    </>
  )
}
