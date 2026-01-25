import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, TrendingUp, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import useOrderStore from '@/stores/orderStore'
import { useUserStore } from '@/stores/userStore'
import { useCustomerStore } from '@/stores/customerStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { OrdersStats } from '@/components/orders/OrdersStats'
import { OrdersTable } from '@/components/orders/OrdersTable'
import { OrdersFilter, DateFilterType } from '@/components/orders/OrdersFilter'
import { exportToExcel, prepareGlobalExportData } from '@/lib/export'
import { calculatePaymentStatus } from '@/lib/utils'
import {
  format,
  isWithinInterval,
  isSameMonth,
  isSameYear,
  parseISO,
} from 'date-fns'
import { DateRange } from 'react-day-picker'

export default function OrdersList() {
  const { orders } = useOrderStore()
  const { customers } = useCustomerStore()
  const { currentUser } = useUserStore()
  const { t } = useLanguage()

  // Filter States
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('all')
  const [dateFilterType, setDateFilterType] = useState<DateFilterType>('all')
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [selectedMonth, setSelectedMonth] = useState<Date | undefined>(
    new Date(),
  )
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const canEdit =
    currentUser?.role === 'Admin' || currentUser?.role === 'Manager'

  // Pre-process orders to ensure status accuracy based on payments
  // This handles stale DB data by calculating status on the fly for display
  const processedOrders = useMemo(() => {
    return orders.map((order) => {
      // Logic to preserve workflow statuses
      if (
        order.status === 'Cancelled' ||
        order.status === 'Finished' ||
        order.status === 'Shipped' ||
        order.status === 'In Production'
      ) {
        return order
      }

      const calculated = calculatePaymentStatus(
        order.total_value,
        order.customer_payments,
        order.currency,
      )

      if (order.status !== calculated) {
        return { ...order, status: calculated }
      }
      return order
    })
  }, [orders])

  const filteredOrders = useMemo(() => {
    return processedOrders.filter((order) => {
      // 1. Customer Filter
      if (
        selectedCustomerId !== 'all' &&
        order.customer_id !== selectedCustomerId
      ) {
        return false
      }

      // 2. Status Filter
      if (statusFilter !== 'all') {
        const status = order.status
        if (statusFilter === 'Finished') {
          if (status !== 'Finished' && status !== 'Paid Total') return false
        } else if (statusFilter === 'In Production') {
          if (status !== 'In Production' && status !== 'Shipped') return false
        } else if (status !== statusFilter) {
          return false
        }
      }

      // 3. Date Filter
      if (dateFilterType !== 'all') {
        const orderDate = parseISO(order.order_date)
        if (dateFilterType === 'range' && dateRange?.from) {
          const from = dateRange.from
          const to = dateRange.to || dateRange.from
          if (
            !isWithinInterval(orderDate, {
              start: from,
              end: to,
            })
          ) {
            return false
          }
        } else if (dateFilterType === 'month' && selectedMonth) {
          if (
            !isSameMonth(orderDate, selectedMonth) ||
            !isSameYear(orderDate, selectedMonth)
          ) {
            return false
          }
        }
      }

      return true
    })
  }, [
    processedOrders,
    selectedCustomerId,
    statusFilter,
    dateFilterType,
    dateRange,
    selectedMonth,
  ])

  const handleClearFilters = () => {
    setSelectedCustomerId('all')
    setStatusFilter('all')
    setDateFilterType('all')
    setDateRange(undefined)
    setSelectedMonth(new Date())
  }

  const financialSummary = useMemo(() => {
    return filteredOrders.reduce(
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
  }, [filteredOrders])

  const handleExport = () => {
    // Export filtered orders and all customers
    const sheets = prepareGlobalExportData(filteredOrders, customers)
    exportToExcel(sheets, `orders_data_${format(new Date(), 'yyyy-MM-dd')}.xls`)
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

      <OrdersFilter
        customers={customers}
        selectedCustomerId={selectedCustomerId}
        onSelectCustomer={setSelectedCustomerId}
        dateFilterType={dateFilterType}
        onSelectDateFilterType={setDateFilterType}
        dateRange={dateRange}
        onSelectDateRange={setDateRange}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
        statusFilter={statusFilter}
        onSelectStatus={setStatusFilter}
        onClearFilters={handleClearFilters}
      />

      <OrdersStats
        financialSummary={financialSummary}
        activeOrdersCount={
          filteredOrders.filter(
            (o) =>
              o.status !== 'Finished' &&
              o.status !== 'Paid Total' &&
              o.status !== 'Cancelled',
          ).length
        }
        totalOrdersCount={filteredOrders.length}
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
        </div>
        <OrdersTable orders={filteredOrders} />
      </div>
    </div>
  )
}
