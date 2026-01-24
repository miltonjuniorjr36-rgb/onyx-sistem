import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  Filter,
  TrendingUp,
  TrendingDown,
  DollarSign,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { useLanguage } from '@/contexts/LanguageContext'

export default function OrdersList() {
  const { orders } = useOrderStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()
  const navigate = useNavigate()

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  const financialSummary = useMemo(() => {
    return orders.reduce(
      (acc, order) => {
        // 1. Customer Totals (Convert everything to USD for dashboard aggregate)
        const orderValueUSD =
          order.currency === 'USD' ? order.total_value : order.total_value / 7.2

        // Received Amount converted to USD
        const receivedUSD = order.customer_payments.reduce((sum, p) => {
          if (p.currency === 'USD') return sum + p.amount
          const rate = p.exchange_rate || 7.2
          return sum + p.amount / rate
        }, 0)

        const balanceUSD = Math.max(0, orderValueUSD - receivedUSD)

        // 2. Supplier Totals
        // Committed Payable (Total contract value with suppliers) - mostly in RMB but convert USD if needed for estimation
        const committedPayableRMB = order.suppliers.reduce((sum, s) => {
          const amount =
            s.currency === 'RMB' ? s.total_payable : s.total_payable * 7.2
          return sum + amount
        }, 0)

        // Paid to Suppliers (Actual Cash Out)
        const paidSupplierRMB = order.suppliers.reduce((sum, s) => {
          return (
            sum +
            s.payments.reduce((pSum, p) => {
              const amountRMB =
                p.currency === 'RMB'
                  ? p.amount
                  : p.amount * (p.exchange_rate || 7.2)
              return pSum + amountRMB
            }, 0)
          )
        }, 0)

        // Extra Costs (Cash Out)
        const extraCostsRMB = order.suppliers.reduce((sum, s) => {
          return (
            sum +
            s.extra_costs.reduce((cSum, c) => {
              const amountRMB = c.currency === 'RMB' ? c.amount : c.amount * 7.2
              return cSum + amountRMB
            }, 0)
          )
        }, 0)

        return {
          receivedUSD: acc.receivedUSD + receivedUSD,
          receivableUSD: acc.receivableUSD + balanceUSD,
          paidSupplierRMB:
            acc.paidSupplierRMB + paidSupplierRMB + extraCostsRMB, // Including extra costs in "Paid"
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

  const translateStatus = (status: string) => {
    const key = `status.${status.toLowerCase().replace(/ /g, '_')}`
    return t(key)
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

      {/* Dashboard Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('dashboard.total_received')}
            </CardTitle>
            <DollarSign className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${' '}
              {financialSummary.receivedUSD.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('dashboard.accumulated_cash_in')}
            </p>
            <div className="mt-3 text-xs font-medium text-blue-600 bg-blue-50 inline-block px-2 py-1 rounded">
              {t('dashboard.receivable')}: ${' '}
              {financialSummary.receivableUSD.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('dashboard.total_outflows')}
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ¥{' '}
              {financialSummary.paidSupplierRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('dashboard.suppliers_extra')}
            </p>
            <div className="mt-3 text-xs font-medium text-orange-600 bg-orange-50 inline-block px-2 py-1 rounded">
              {t('dashboard.total_committed')}: ¥{' '}
              {financialSummary.committedPayableRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {t('dashboard.active_orders')}
            </CardTitle>
            <div className="h-4 w-4 text-green-500 font-bold text-center leading-4">
              #
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {
                orders.filter(
                  (o) => o.status !== 'Finished' && o.status !== 'Paid Total',
                ).length
              }
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('dashboard.in_progress')}
            </p>
            <div className="mt-3 text-xs font-medium text-green-600 bg-green-50 inline-block px-2 py-1 rounded">
              {t('dashboard.total_registered')}: {orders.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b flex justify-between items-center bg-muted/30">
          <h3 className="font-semibold flex items-center gap-2">
            {t('dashboard.order_list')}
            <Badge variant="secondary" className="text-xs font-normal">
              {orders.length}
            </Badge>
          </h3>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1">
                <Filter className="h-3.5 w-3.5" />
                {t('common.filter')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>{t('common.all')}</DropdownMenuItem>
              <DropdownMenuItem>{t('status.partial')}</DropdownMenuItem>
              <DropdownMenuItem>{t('status.finished')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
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
                      // Conversion for progress bar only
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
      </div>
    </div>
  )
}
