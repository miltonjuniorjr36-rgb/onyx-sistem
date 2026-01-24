import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Filter, TrendingUp, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { OrdersStats } from '@/components/orders/OrdersStats'
import { OrdersTable } from '@/components/orders/OrdersTable'
import { exportToCSV } from '@/lib/export'
import { format } from 'date-fns'

type FilterStatus = 'all' | 'partial' | 'finished'

export default function OrdersList() {
  const { orders } = useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders
    if (statusFilter === 'partial') {
      return orders.filter(
        (o) => o.status === 'Paid Partial' || o.status === 'Partial',
      )
    }
    if (statusFilter === 'finished') {
      return orders.filter(
        (o) => o.status === 'Paid Total' || o.status === 'Finished',
      )
    }
    return orders
  }, [orders, statusFilter])

  const financialSummary = useMemo(() => {
    return orders.reduce(
      (acc, order) => {
        const orderValueUSD =
          order.currency === 'USD' ? order.total_value : order.total_value / 7.2

        const receivedUSD = order.customer_payments.reduce((sum, p) => {
          if (p.currency === 'USD') return sum + p.amount
          const rate = p.exchange_rate || 7.2
          return sum + p.amount / rate
        }, 0)

        const balanceUSD = Math.max(0, orderValueUSD - receivedUSD)

        const committedPayableRMB = order.suppliers.reduce((sum, s) => {
          const amount =
            s.currency === 'RMB' ? s.total_payable : s.total_payable * 7.2
          return sum + amount
        }, 0)

        const paidSupplierRMB = order.suppliers.reduce((sum, s) => {
          return (
            sum +
            s.payments.reduce((pSum, p) => {
              const amountRMB =
                p.currency === 'RMB'
                  ? p.amount
                  : p.amount * (p.exchange_rate || 7.2)
              return pSum + amountRMB
            }, 0) +
            s.extra_costs.reduce((cSum, c) => {
              const amountRMB = c.currency === 'RMB' ? c.amount : c.amount * 7.2
              return cSum + amountRMB
            }, 0)
          )
        }, 0)

        return {
          receivedUSD: acc.receivedUSD + receivedUSD,
          receivableUSD: acc.receivableUSD + balanceUSD,
          paidSupplierRMB: acc.paidSupplierRMB + paidSupplierRMB,
          committedPayableRMB: acc.committedPayableRMB + committedPayableRMB,
        }
      },
      {
        receivedUSD: 0,
        receivableUSD: 0,
        paidSupplierRMB: 0,
        committedPayableRMB: 0,
      },
    )
  }, [orders])

  const handleExport = () => {
    const data = filteredOrders.map((order) => {
      const received = order.customer_payments.reduce((sum, p) => {
        if (p.currency === order.currency) return sum + p.amount
        const rate = p.exchange_rate || 7.2
        return (
          sum + (order.currency === 'USD' ? p.amount / rate : p.amount * rate)
        )
      }, 0)

      return {
        'Order ID': order.internal_id,
        'Customer Name': order.customer_name,
        Date: order.order_date,
        Currency: order.currency,
        'Total Value': order.total_value,
        'Amount Paid': parseFloat(received.toFixed(2)),
        Balance: parseFloat(
          Math.max(0, order.total_value - received).toFixed(2),
        ),
        Status: t(`status.${order.status.toLowerCase().replace(/ /g, '_')}`),
      }
    })

    exportToCSV(data, `orders_list_${format(new Date(), 'yyyy-MM-dd')}.csv`)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-muted-foreground mt-1">
            {t('dashboard.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Link to="/orders-amount/reports">
            <Button variant="outline" className="gap-2">
              <TrendingUp className="h-4 w-4" /> {t('nav.reports')}
            </Button>
          </Link>
          {canEdit && (
            <Link to="/orders-amount/new">
              <Button className="gap-2 shadow-md">
                <Plus className="h-4 w-4" /> {t('order_form.title_new')}
              </Button>
            </Link>
          )}
        </div>
      </div>

      <OrdersStats
        financialSummary={financialSummary}
        activeOrdersCount={
          orders.filter(
            (o) => o.status !== 'Finished' && o.status !== 'Paid Total',
          ).length
        }
        totalOrdersCount={orders.length}
      />

      {/* Orders List */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center bg-muted/30">
          <h3 className="font-semibold flex items-center gap-2">
            {t('dashboard.order_list')}
            <Badge variant="secondary" className="text-xs font-normal">
              {filteredOrders.length}
            </Badge>
          </h3>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1">
                <Filter className="h-3.5 w-3.5" />
                {statusFilter === 'all'
                  ? t('common.all')
                  : statusFilter === 'partial'
                    ? t('status.partial')
                    : t('status.finished')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                {t('common.all')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('partial')}>
                {t('status.partial')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('finished')}>
                {t('status.finished')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <OrdersTable orders={filteredOrders} />
      </div>
    </div>
  )
}
