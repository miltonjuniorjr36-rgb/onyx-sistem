import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Order } from '@/types'
import { useLanguage } from '@/contexts/LanguageContext'
import { Wallet } from 'lucide-react'
import { OrderPaymentModal } from './OrderPaymentModal'

interface OrdersTableProps {
  orders: Order[]
}

export function OrdersTable({ orders }: OrdersTableProps) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)

  const handleOpenPayment = (e: React.MouseEvent, order: Order) => {
    e.stopPropagation()
    setSelectedOrder(order)
    setIsPaymentModalOpen(true)
  }

  const translateStatus = (status: string) => {
    // Exact mapping for new statuses
    if (status === 'Pending Customer Payment') return 'Pending Customer Payment'
    if (status === 'Partially Paid by Customer')
      return 'Partially Paid by Customer'
    if (status === 'Customer Paid / Waiting Supplier Payment')
      return 'Paid / Waiting Supplier'
    if (status === 'Completed / Fully Settled') return 'Completed'

    // Legacy support
    if (status === 'Paid Total') return t('status.paid') || 'Paid'
    if (status === 'Paid Partial')
      return t('status.partially_paid') || 'Partially Paid'
    if (status === 'Awaiting Payment')
      return t('status.pending_payment') || 'Pending Payment'

    const key = `status.${status.toLowerCase().replace(/ /g, '_')}`
    return t(key)
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Completed / Fully Settled':
      case 'Paid Total':
      case 'Finished':
        return 'default' // Green-ish usually if styled via class
      case 'Partially Paid by Customer':
      case 'Paid Partial':
        return 'secondary'
      case 'Customer Paid / Waiting Supplier Payment':
        return 'secondary'
      case 'Pending Customer Payment':
      case 'Awaiting Payment':
        return 'outline'
      case 'Cancelled':
        return 'destructive'
      default:
        return 'secondary'
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Completed / Fully Settled':
      case 'Paid Total':
        return 'bg-green-500 hover:bg-green-600 text-white'
      case 'Customer Paid / Waiting Supplier Payment':
        return 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200'
      case 'Partially Paid by Customer':
      case 'Paid Partial':
        return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200'
      case 'Pending Customer Payment':
      case 'Awaiting Payment':
        return 'text-muted-foreground border-dashed'
      default:
        return ''
    }
  }

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">
                {t('dashboard.ref_date')}
              </TableHead>
              <TableHead>{t('dashboard.customer')}</TableHead>
              <TableHead>{t('dashboard.invoice')}</TableHead>
              <TableHead>{t('dashboard.total_value')}</TableHead>
              <TableHead>{t('common.status')}</TableHead>
              <TableHead>{t('dashboard.progress')}</TableHead>
              <TableHead className="text-right">
                {t('common.actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center h-24 text-muted-foreground"
                >
                  {t('dashboard.no_orders')}
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => {
                const totalReceived = order.customer_payments.reduce(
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

                const percent =
                  order.total_value > 0
                    ? Math.min((totalReceived / order.total_value) * 100, 100)
                    : 0
                const currencySymbol = order.currency === 'USD' ? '$' : '¥'

                return (
                  <TableRow
                    key={order.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/orders-amount/${order.id}`)}
                  >
                    <TableCell>
                      <div className="font-semibold text-foreground">
                        {order.internal_id}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {order.order_date}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {order.customer_id ? (
                        <span
                          className="hover:underline text-primary"
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/customers/${order.customer_id}`)
                          }}
                        >
                          {order.customer_name}
                        </span>
                      ) : (
                        order.customer_name
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {order.invoice_no}
                    </TableCell>
                    <TableCell className="font-mono font-medium">
                      {currencySymbol} {order.total_value.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={getStatusVariant(order.status)}
                        className={getStatusClass(order.status)}
                      >
                        {translateStatus(order.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="w-full max-w-[120px] space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">
                            {t('status.paid')}
                          </span>
                          <span className="font-medium">
                            {Math.round(percent)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500 transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1"
                          onClick={(e) => handleOpenPayment(e, order)}
                        >
                          <Wallet className="h-3.5 w-3.5" /> Pay
                        </Button>
                        <Button size="sm" variant="ghost">
                          {t('common.details')}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {selectedOrder && (
        <OrderPaymentModal
          order={selectedOrder}
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
        />
      )}
    </>
  )
}
