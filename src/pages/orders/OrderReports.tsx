import { useMemo, useState } from 'react'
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
  isWithinInterval,
  startOfDay,
  endOfDay,
} from 'date-fns'
import { useLanguage } from '@/contexts/LanguageContext'
import { Calendar as CalendarIcon, Filter, Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { OrderReportStats } from '@/components/orders/OrderReportStats'
import { OrderReportTable } from '@/components/orders/OrderReportTable'
import { exportToCSV } from '@/lib/export'

type FilterType = 'year' | 'month' | 'range' | 'custom'

export default function OrderReports() {
  const { orders } = useOrderStore()
  const { t, locale } = useLanguage()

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

  const reportData = useMemo(() => {
    const { start, end } = effectiveDateRange
    const interval = { start, end }
    const monthlyMap = new Map<string, any>()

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
      if (order.order_date) {
        const orderDate = parseISO(order.order_date)
        if (isValid(orderDate)) {
          const entry = getEntry(orderDate)
          if (entry) {
            entry.orderCount += 1
          }
        }
      }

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

  const handleExport = () => {
    const data = reportData.map((row) => ({
      Month: row.monthLabel,
      'Total Orders': row.orderCount,
      'Revenue (USD)': parseFloat(row.revenueUSD.toFixed(2)),
      'Revenue (RMB)': parseFloat(row.revenueRMB.toFixed(2)),
      'Expenses (RMB)': parseFloat(row.expensesRMB.toFixed(2)),
      'Net Profit (RMB)': parseFloat(row.profitRMB.toFixed(2)),
      'Margin %':
        row.revenueRMB > 0
          ? parseFloat(((row.profitRMB / row.revenueRMB) * 100).toFixed(1))
          : 0,
    }))

    // Add totals row
    data.push({
      Month: 'TOTAL',
      'Total Orders': totals.orderCount,
      'Revenue (USD)': parseFloat(totals.revenueUSD.toFixed(2)),
      'Revenue (RMB)': parseFloat(totals.revenueRMB.toFixed(2)),
      'Expenses (RMB)': parseFloat(totals.expensesRMB.toFixed(2)),
      'Net Profit (RMB)': parseFloat(totals.profitRMB.toFixed(2)),
      'Margin %':
        totals.revenueRMB > 0
          ? parseFloat(
              ((totals.profitRMB / totals.revenueRMB) * 100).toFixed(1),
            )
          : 0,
    })

    exportToCSV(data, `orders_report_${format(new Date(), 'yyyy-MM-dd')}.csv`)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {t('reports.title')}
            </h1>
            <p className="text-muted-foreground mt-1">
              {t('reports.subtitle')}
            </p>
          </div>
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>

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

      <OrderReportStats totals={totals} />
      <OrderReportTable reportData={reportData} totals={totals} />
    </div>
  )
}
