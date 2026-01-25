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

interface OrdersTableProps {
  orders: Order[]
}

export function OrdersTable({ orders }: OrdersTableProps) {
  const { t } = useLanguage()
  const navigate = useNavigate()

  const translateStatus = (status: string) => {
    // Override specific status labels if needed to match User Story requirements
    // if the translation file hasn't been updated yet
    if (status === 'Paid Total') return t('status.paid') || 'Paid'
    if (status === 'Paid Partial')
      return t('status.partially_paid') || 'Partially Paid'
    if (status === 'Awaiting Payment')
      return t('status.pending_payment') || 'Pending Payment'

    const key = `status.${status.toLowerCase().replace(/ /g, '_')}`
    return t(key)
  }

  return (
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
            <TableHead className="text-right">{t('common.actions')}</TableHead>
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
              const totalReceived = order.customer_payments.reduce((acc, p) => {
                if (p.currency === order.currency) return acc + p.amount
                // Conversion for progress bar only
                const rate = p.exchange_rate || 7.2
                if (order.currency === 'USD' && p.currency === 'RMB')
                  return acc + p.amount / rate
                if (order.currency === 'RMB' && p.currency === 'USD')
                  return acc + p.amount * rate
                return acc + p.amount
              }, 0)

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
                      variant={
                        order.status === 'Paid Total'
                          ? 'default'
                          : order.status === 'Paid Partial'
                            ? 'secondary'
                            : order.status === 'Awaiting Payment'
                              ? 'outline'
                              : 'secondary'
                      }
                      className={
                        order.status === 'Paid Total'
                          ? 'bg-green-500 hover:bg-green-600'
                          : ''
                      }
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
                    <Button size="sm" variant="ghost">
                      {t('common.details')}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
