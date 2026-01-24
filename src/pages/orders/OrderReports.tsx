import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import useOrderStore from '@/stores/orderStore'
import {
  format,
  parseISO,
  isValid,
  startOfYear,
  endOfYear,
  startOfMonth,
  endOfMonth,
  setYear,
  setMonth,
  isWithinInterval,
  startOfDay,
  endOfDay,
} from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { Calendar as CalendarIcon, Filter } from 'lucide-react'
import { cn } from '@/lib/utils'

type FilterType = 'year' | 'month' | 'range' | 'custom'

export default function OrderReports() {
  const { orders } = useOrderStore()
  const { t, locale } = useLanguage()

  // State for Filters
  const [filterType, setFilterType] = useState<FilterType>('year')
  const [selectedYear, setSelectedYear] = useState<string>(
    new Date().getFullYear().toString(),
  )
  const [selectedMonth, setSelectedMonth] = useState<string>(
    new Date().getMonth().toString(),
  )
  const [rangeStartMonth, setRangeStartMonth] = useState<string>('0')
  const [rangeEndMonth, setRangeEndMonth] = useState<string>('11')
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>(
    startOfMonth(new Date()),
  )
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>(
    endOfMonth(new Date()),
  )

  // Generate list of years available in data
  const availableYears = useMemo(() => {
    const years = new Set<string>()
    years.add(new Date().getFullYear().toString())
    orders.forEach((o) => {
      if (o.order_date) years.add(o.order_date.split('-')[0])
      o.customer_payments.forEach(
        (p) => p.date && years.add(p.date.split('-')[0]),
      )
    })
    return Array.from(years).sort().reverse()
  }, [orders])

  const monthNames = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const date = new Date(parseInt(selectedYear), i, 1)
      return {
        value: i.toString(),
        label: format(date, 'MMMM', { locale }),
      }
    })
  }, [selectedYear, locale])

  // Determine Effective Date Range based on Filter Selection
  const effectiveDateRange = useMemo(() => {
    const year = parseInt(selectedYear)

    if (filterType === 'year') {
      return {
        start: startOfYear(new Date(year, 0, 1)),
        end: endOfYear(new Date(year, 0, 1)),
      }
    }

    if (filterType === 'month') {
      const date = new Date(year, parseInt(selectedMonth), 1)
      return {
        start: startOfMonth(date),
        end: endOfMonth(date),
      }
    }

    if (filterType === 'range') {
      const start = new Date(year, parseInt(rangeStartMonth), 1)
      const end = new Date(year, parseInt(rangeEndMonth), 1)
      return {
        start: startOfMonth(start),
        end: endOfMonth(end),
      }
    }

    if (filterType === 'custom') {
      return {
        start: customStartDate
          ? startOfDay(customStartDate)
          : startOfYear(new Date()),
        end: customEndDate ? endOfDay(customEndDate) : endOfYear(new Date()),
      }
    }

    return { start: new Date(), end: new Date() }
  }, [
    filterType,
    selectedYear,
    selectedMonth,
    rangeStartMonth,
    rangeEndMonth,
    customStartDate,
    customEndDate,
  ])

  // Process Data
  const reportData = useMemo(() => {
    const { start, end } = effectiveDateRange
    const interval = { start, end }
    const monthlyMap = new Map<
      string,
      {
        monthLabel: string
        sortKey: string
        revenueUSD: number
        revenueRMB: number
        expensesRMB: number
        profitRMB: number
        orderCount: number
      }
    >()

    // Helper to get or create month entry
    const getEntry = (date: Date) => {
      if (!isWithinInterval(date, interval)) return null
      const key = format(date, 'yyyy-MM')
      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          monthLabel: format(date, 'MMMM yyyy', { locale }),
          sortKey: key,
          revenueUSD: 0,
          revenueRMB: 0,
          expensesRMB: 0,
          profitRMB: 0,
          orderCount: 0,
        })
      }
      return monthlyMap.get(key)!
    }

    orders.forEach((order) => {
      // 1. Order Count (Based on Order Date)
      if (order.order_date) {
        const orderDate = parseISO(order.order_date)
        if (isValid(orderDate)) {
          const entry = getEntry(orderDate)
          if (entry) {
            entry.orderCount += 1
          }
        }
      }

      // 2. Revenue (Customer Payments)
      order.customer_payments.forEach((payment) => {
        if (!payment.date) return
        const date = parseISO(payment.date)
        if (isValid(date)) {
          const entry = getEntry(date)
          if (entry) {
            entry.revenueUSD += payment.amount
            const rate = payment.exchange_rate || 0
            entry.revenueRMB += payment.amount * rate
          }
        }
      })

      // 3. Expenses & FOB
      if (order.fob_cost && order.order_date) {
        const date = parseISO(order.order_date)
        if (isValid(date)) {
          const entry = getEntry(date)
          if (entry) {
            const costRMB =
              order.fob_currency === 'RMB'
                ? order.fob_cost
                : order.fob_cost * 7.2
            entry.expensesRMB += costRMB
          }
        }
      }

      order.suppliers.forEach((supplier) => {
        supplier.payments.forEach((p) => {
          if (!p.date) return
          const date = parseISO(p.date)
          if (isValid(date)) {
            const entry = getEntry(date)
            if (entry) {
              const amountRMB =
                p.currency === 'RMB'
                  ? p.amount
                  : p.amount * (p.exchange_rate || 7.2)
              entry.expensesRMB += amountRMB
            }
          }
        })

        supplier.extra_costs.forEach((c) => {
          if (!c.date) return
          const date = parseISO(c.date)
          if (isValid(date)) {
            const entry = getEntry(date)
            if (entry) {
              const amountRMB = c.currency === 'RMB' ? c.amount : c.amount * 7.2
              entry.expensesRMB += amountRMB
            }
          }
        })
      })
    })

    // Calculate Profit & Sort
    const data = Array.from(monthlyMap.values())
    data.forEach((item) => {
      item.profitRMB = item.revenueRMB - item.expensesRMB
    })

    return data.sort((a, b) => a.sortKey.localeCompare(b.sortKey))
  }, [orders, effectiveDateRange, locale])

  const totals = useMemo(() => {
    return reportData.reduce(
      (acc, curr) => ({
        revenueUSD: acc.revenueUSD + curr.revenueUSD,
        revenueRMB: acc.revenueRMB + curr.revenueRMB,
        expensesRMB: acc.expensesRMB + curr.expensesRMB,
        profitRMB: acc.profitRMB + curr.profitRMB,
        orderCount: acc.orderCount + curr.orderCount,
      }),
      {
        revenueUSD: 0,
        revenueRMB: 0,
        expensesRMB: 0,
        profitRMB: 0,
        orderCount: 0,
      },
    )
  }, [reportData])

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('reports.title')}
          </h1>
          <p className="text-muted-foreground mt-1">{t('reports.subtitle')}</p>
        </div>

        {/* Filter Bar */}
        <div className="p-4 bg-card border rounded-lg shadow-sm flex flex-wrap gap-4 items-end">
          <div className="space-y-2 min-w-[140px]">
            <label className="text-xs font-medium text-muted-foreground uppercase">
              {t('reports.filter_type')}
            </label>
            <Select
              value={filterType}
              onValueChange={(val: FilterType) => setFilterType(val)}
            >
              <SelectTrigger>
                <Filter className="w-3.5 h-3.5 mr-2 opacity-70" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="year">
                  {t('reports.filter_modes.year')}
                </SelectItem>
                <SelectItem value="month">
                  {t('reports.filter_modes.month')}
                </SelectItem>
                <SelectItem value="range">
                  {t('reports.filter_modes.range')}
                </SelectItem>
                <SelectItem value="custom">
                  {t('reports.filter_modes.custom')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filterType !== 'custom' && (
            <div className="space-y-2 min-w-[100px]">
              <label className="text-xs font-medium text-muted-foreground uppercase">
                {t('reports.select_year')}
              </label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {filterType === 'month' && (
            <div className="space-y-2 min-w-[140px]">
              <label className="text-xs font-medium text-muted-foreground uppercase">
                {t('reports.select_month')}
              </label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {filterType === 'range' && (
            <>
              <div className="space-y-2 min-w-[120px]">
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  {t('reports.from')}
                </label>
                <Select
                  value={rangeStartMonth}
                  onValueChange={setRangeStartMonth}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {monthNames.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 min-w-[120px]">
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  {t('reports.to')}
                </label>
                <Select value={rangeEndMonth} onValueChange={setRangeEndMonth}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {monthNames.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {filterType === 'custom' && (
            <>
              <div className="space-y-2 flex-1 min-w-[150px]">
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  {t('reports.start_date')}
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !customStartDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {customStartDate ? (
                        format(customStartDate, 'PPP', { locale })
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={customStartDate}
                      onSelect={setCustomStartDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2 flex-1 min-w-[150px]">
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  {t('reports.end_date')}
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !customEndDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {customEndDate ? (
                        format(customEndDate, 'PPP', { locale })
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={customEndDate}
                      onSelect={setCustomEndDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card className="bg-slate-50/80 border-slate-200">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-slate-700 uppercase tracking-wider">
              {t('reports.total_orders')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-bold text-slate-800">
              {totals.orderCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('dashboard.total_registered')}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-blue-50/50 border-blue-100">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-blue-800 uppercase tracking-wider">
              {t('reports.total_revenue_usd')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-blue-900">
              $ {totals.revenueUSD.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-indigo-50/50 border-indigo-100">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-indigo-800 uppercase tracking-wider">
              {t('reports.total_revenue_rmb')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-indigo-900">
              ¥{' '}
              {totals.revenueRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-orange-50/50 border-orange-100">
          <CardHeader className="pb-2 p-4">
            <CardTitle className="text-sm font-medium text-orange-800 uppercase tracking-wider">
              {t('reports.total_expenses_rmb')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-orange-900">
              ¥{' '}
              {totals.expensesRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
          </CardContent>
        </Card>
        <Card
          className={`border-l-4 ${totals.profitRMB >= 0 ? 'border-l-green-500 bg-green-50/50 border-green-100' : 'border-l-red-500 bg-red-50/50 border-red-100'}`}
        >
          <CardHeader className="pb-2 p-4">
            <CardTitle
              className={`text-sm font-medium uppercase tracking-wider ${totals.profitRMB >= 0 ? 'text-green-800' : 'text-red-800'}`}
            >
              {t('reports.net_profit_rmb')}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div
              className={`text-2xl font-bold ${totals.profitRMB >= 0 ? 'text-green-900' : 'text-red-900'}`}
            >
              ¥{' '}
              {totals.profitRMB.toLocaleString(undefined, {
                maximumFractionDigits: 0,
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {t('profit.margin')}:{' '}
              {totals.revenueRMB > 0
                ? ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(1)
                : 0}
              %
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle>{t('reports.monthly_details')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('reports.month')}</TableHead>
                <TableHead className="text-center">
                  {t('reports.total_orders')}
                </TableHead>
                <TableHead className="text-right">
                  {t('reports.revenue')} (USD)
                </TableHead>
                <TableHead className="text-right">
                  {t('reports.revenue')} (RMB)
                </TableHead>
                <TableHead className="text-right">
                  {t('reports.expenses')} (RMB)
                </TableHead>
                <TableHead className="text-right">
                  {t('reports.net_profit')} (RMB)
                </TableHead>
                <TableHead className="text-right">
                  {t('profit.margin')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((row) => (
                <TableRow key={row.sortKey}>
                  <TableCell className="font-medium capitalize">
                    {row.monthLabel}
                  </TableCell>
                  <TableCell className="text-center font-medium">
                    {row.orderCount}
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">
                    $ {row.revenueUSD.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ¥{' '}
                    {row.revenueRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-orange-600">
                    ¥{' '}
                    {row.expensesRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono font-bold ${row.profitRMB >= 0 ? 'text-green-600' : 'text-red-600'}`}
                  >
                    ¥{' '}
                    {row.profitRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    {row.revenueRMB > 0
                      ? ((row.profitRMB / row.revenueRMB) * 100).toFixed(1)
                      : 0}
                    %
                  </TableCell>
                </TableRow>
              ))}
              {reportData.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center py-6 text-muted-foreground"
                  >
                    No data for the selected period.
                  </TableCell>
                </TableRow>
              )}
              {reportData.length > 0 && (
                <TableRow className="bg-muted/50 font-bold border-t-2">
                  <TableCell>{t('reports.total_annual')}</TableCell>
                  <TableCell className="text-center">
                    {totals.orderCount}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    $ {totals.revenueUSD.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ¥{' '}
                    {totals.revenueRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-orange-700">
                    ¥{' '}
                    {totals.expensesRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono ${totals.profitRMB >= 0 ? 'text-green-700' : 'text-red-700'}`}
                  >
                    ¥{' '}
                    {totals.profitRMB.toLocaleString(undefined, {
                      maximumFractionDigits: 0,
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    {totals.revenueRMB > 0
                      ? ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(
                          1,
                        )
                      : 0}
                    %
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
